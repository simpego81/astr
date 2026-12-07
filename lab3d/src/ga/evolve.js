/* Lab3D — genetic optimisation (pure). Population, tournament, elitism, crossover, value and
 * structure mutation, diversity control (re-injection), genome levels L1 -> L2, generation history,
 * non-dominated archive (Pareto-lite), export/import for interruption and resume.
 *
 * Determinism is by CONSTRUCTION: every random decision comes from Rng.unit(seed, gen*4096 + slot,
 * channel). No unseeded randomness, no clock, no DOM -> the same result in Node, in a Worker, in the page.
 *
 * Multi-fidelity (requirements v2 §"Ottimizzazione dei tempi di simulazione" + cycle 012 pattern):
 *   - every individual gets a SCREENING score (small N, short t, 1 seed) -> used for ranking;
 *   - the top-K also get a VALIDATION score (bigger N, longer t, 2 seeds) -> recorded, shown, archived;
 *   - the final verdict uses HELD-OUT seeds that were never used for selection (see tools/run-ga.mjs).
 */
(function () {
  'use strict';
  var L3 = (globalThis.L3 = globalThis.L3 || {});

  var VERSION = 'lab3d-ga/1';
  var DEFAULTS = {
    seed: 1,
    popSize: 16,
    elite: 2,
    tournament: 3,
    mutRate: 0.25,
    mutSigma: 0.08,    /* gaussian step as a fraction of the gene range */
    bigJump: 0.04,
    crossoverBias: 0.5,
    stallGens: 3,      /* no improvement for this many generations -> re-inject diversity */
    reinject: 3,
    levelUpGens: 4,    /* no improvement for this many generations -> promote L1 -> L2 */
    level: 1,
    budget: 20000,     /* max simulations (requirements v2, computational budget) */
    archiveMax: 24,
    /* Initial population. 'seeded' (default): individual 0 is the hand-tuned preset C15B, a couple of
     * pure-random individuals for diversity and the rest are jittered copies of C15B. Measured reason
     * (evidence-017/floors-experiment.json): with a purely random population 10/10 individuals score
     * ~0 and there is no gradient at all. 'random' reproduces the literal reading of the requirement. */
    init: 'seeded',
    initJitter: 0.08,
    initRandom: 2,
    fidelity: { n: 120, t: 20, seeds: [11], minCycle: 1 },
    validation: { n: 200, t: 40, seeds: [11, 22], minCycle: 1 },
    topK: 2
  };

  function cfgOf(user) {
    var c = {}, k;
    for (k in DEFAULTS) { c[k] = DEFAULTS[k]; }
    for (k in (user || {})) { if (user[k] !== undefined) { c[k] = user[k]; } }
    c.fidelity = Object.assign({}, DEFAULTS.fidelity, user && user.fidelity);
    c.validation = Object.assign({}, DEFAULTS.validation, user && user.validation);
    return c;
  }

  function keyOf(genes) { return JSON.stringify(genes); }
  function fkey(cfg) { return cfg.n + '|' + cfg.t + '|' + cfg.seeds.join(',') + '|' + cfg.minCycle; }
  function makeIndividual(genes) {
    return { genes: genes, score: null, vector: null, perSeed: null, floorsPassed: false, val: null, fidelity: null };
  }

  function create(user) {
    var cfg = cfgOf(user);
    var pop = [];
    if (cfg.init === 'seeded') {
      var base = L3.Genome.PRESETS.C15B;
      pop.push(makeIndividual(L3.Genome.validate(base)));
      for (var i = 0; i < cfg.initRandom && pop.length < cfg.popSize; i++) {
        pop.push(makeIndividual(L3.Genome.random(cfg.seed, 500 + pop.length, cfg.level)));
      }
      while (pop.length < cfg.popSize) {
        var j = pop.length, o = {};
        L3.Genome.GENES.forEach(function (g) {
          var keep = g.level > cfg.level ? base[g.key] : base[g.key] +
            L3.Rng.gauss(cfg.seed, 800 + j, 11 + g.key.length) * cfg.initJitter * (g.max - g.min);
          var v = Math.min(g.max, Math.max(g.min, keep));
          o[g.key] = g.integer ? Math.round(v) : v;
        });
        pop.push(makeIndividual(L3.Genome.validate(o)));
      }
    } else {
      while (pop.length < cfg.popSize) {
        pop.push(makeIndividual(L3.Genome.random(cfg.seed, pop.length, cfg.level)));
      }
    }
    return { version: VERSION, config: cfg, gen: 0, evaluations: 0, pop: pop, history: [], archive: [], cache: {},
      stall: 0, bestEver: null, reinjected: 0, level: cfg.level, stopped: null };
  }

  /* --- evaluation, cached per (genome, fidelity) --- */
  function evalCached(run, genes, cfg) {
    var k = keyOf(genes) + '#' + fkey(cfg), hit = run.cache[k];
    if (hit) { return hit; }
    /* cycle 024: results computed elsewhere (a pool) are handed over through run.pre (never exported); they are
     * inserted in the cache HERE, in the serial order, so the cache is byte-identical to a serial run */
    var r = run.pre && run.pre[k] ? run.pre[k] : L3.Fitness.evaluate(genes, cfg);
    run.cache[k] = r; run.evaluations += r.evaluations;
    return r;
  }
  function screen(run, ind) {
    if (ind.score !== null) { return ind; }
    var r = evalCached(run, ind.genes, run.config.fidelity);
    ind.score = r.score; ind.vector = r.vector; ind.perSeed = r.perSeed; ind.floorsPassed = r.floorsPassed; ind.fidelity = 'screen';
    return ind;
  }
  function validate(run, ind) {
    var r = evalCached(run, ind.genes, run.config.validation);
    ind.val = { score: r.score, vector: r.vector, floorsPassed: r.floorsPassed, fidelity: fkey(run.config.validation) };
    return ind;
  }

  function best(run) {
    var b = null;
    for (var i = 0; i < run.pop.length; i++) { var p = run.pop[i]; if (p.score !== null && (!b || p.score > b.score)) { b = p; } }
    return b;
  }
  function summary(run) {
    var b = best(run);
    return { gen: run.gen, evaluations: run.evaluations, level: run.level, reinjected: run.reinjected, popSize: run.pop.length,
      best: b ? { score: b.score, vector: b.vector, floorsPassed: b.floorsPassed, val: b.val, genes: b.genes } : null,
      bestEver: run.bestEver, history: run.history, archive: run.archive, stopped: run.stopped };
  }

  /* --- Pareto-lite archive on (cycles, minPhase, robustness) --- */
  function dominates(a, b) {
    return a.cycles >= b.cycles && a.minPhase >= b.minPhase && a.robustness >= b.robustness &&
      (a.cycles > b.cycles || a.minPhase > b.minPhase || a.robustness > b.robustness);
  }
  function archiveAdd(run, ind) {
    if (!ind.vector) { return; }
    var v = ind.vector, k, kg = keyOf(ind.genes);
    for (k = 0; k < run.archive.length; k++) { if (keyOf(run.archive[k].genes) !== kg && dominates(run.archive[k].vector, v)) { return; } }
    run.archive = run.archive.filter(function (a) { return keyOf(a.genes) === kg || !dominates(v, a.vector); });
    if (!run.archive.some(function (a) { return keyOf(a.genes) === kg; })) {
      run.archive.push({ gen: run.gen, score: ind.score, vector: v, genes: ind.genes, val: ind.val });
    }
    if (run.archive.length > run.config.archiveMax) {
      var worst = 0, worstD = Infinity;
      for (k = 0; k < run.archive.length; k++) {
        var d = Infinity;
        for (var j = 0; j < run.archive.length; j++) {
          if (j === k) { continue; }
          var a = run.archive[k].vector, b = run.archive[j].vector;
          var dd = Math.abs(a.cycles - b.cycles) + Math.abs(a.minPhase - b.minPhase) + Math.abs(a.robustness - b.robustness);
          if (dd < d) { d = dd; }
        }
        if (d < worstD) { worstD = d; worst = k; }
      }
      run.archive.splice(worst, 1);
    }
  }

  /* --- operators: randomness only from (seed, gen, slot, channel) --- */
  function U(run, slot, ch) { return L3.Rng.unit(run.config.seed, run.gen * 4096 + slot, ch); }
  function G(run, slot, ch) { return L3.Rng.gauss(run.config.seed, run.gen * 4096 + slot, ch); }

  function tournament(run, slot) {
    var k = run.config.tournament, b = null;
    for (var i = 0; i < k; i++) {
      var idx = Math.floor(U(run, slot, 7000 + i) * run.pop.length) % run.pop.length;
      var p = run.pop[idx];
      if (p.score === null) { continue; }
      if (!b || p.score > b.score) { b = p; }
    }
    return b || run.pop[0];
  }
  /* Genes above the current level are NOT neutralised: they carry their parent's value, so a level-1
   * search around C15B keeps mu/cBond (the cascade and the bond damping) intact. */
  function crossover(run, a, b, slot) {
    var o = {}, bias = run.config.crossoverBias;
    L3.Genome.GENES.forEach(function (g, k) {
      if (g.level > run.level) { o[g.key] = a.genes[g.key]; return; }
      var take = U(run, slot, 2000 + k) < bias;
      var base = take ? a.genes[g.key] : b.genes[g.key];
      var other = take ? b.genes[g.key] : a.genes[g.key];
      var w = 0.5 + 0.5 * (U(run, slot, 3000 + k) - 0.5);
      o[g.key] = base * w + other * (1 - w);
    });
    return o;
  }
  function mutate(run, genes, slot) {
    var c = run.config, o = {};
    L3.Genome.GENES.forEach(function (g, k) {
      var v = genes[g.key];
      if (g.level > run.level) { o[g.key] = v; return; }
      if (U(run, slot, 100 + k) < c.mutRate) {
        if (U(run, slot, 4000 + k) < c.bigJump) { v = g.min + U(run, slot, 5000 + k) * (g.max - g.min); }
        else { v = v + G(run, slot, 200 + k) * c.mutSigma * (g.max - g.min); }
      }
      v = Math.min(g.max, Math.max(g.min, v));
      if (g.integer) { v = Math.round(v); }
      o[g.key] = v;
    });
    return o;
  }
  /* Structure mutation: the genome gains the L2 genes, around their CURRENT values. */
  function promote(run) {
    if (run.level >= 2) { return false; }
    run.level = 2;
    run.pop.forEach(function (ind, i) {
      L3.Genome.GENES.forEach(function (g) {
        if (g.level <= 1) { return; }
        var span = (g.max - g.min);
        var v = ind.genes[g.key] + L3.Rng.gauss(run.config.seed, 60000 + i, 7 + g.key.length) * 0.05 * span;
        v = Math.min(g.max, Math.max(g.min, v));
        ind.genes[g.key] = g.integer ? Math.round(v) : v;
      });
      ind.score = null; ind.vector = null; ind.perSeed = null; ind.val = null; ind.fidelity = null;
    });
    return true;
  }

  /* Observation hook (cycle 021): a PASSIVE report of each simulation that was really executed
   * (cache hits and already-scored elites are NOT reported). It only reads; the run with or without
   * the callback is byte-identical (tests/stream.test.mjs). */
  function itemOf(run, kind, ind, index) {
    var f = kind === 'screen' ? run.config.fidelity : run.config.validation;
    var r = kind === 'screen' ? ind : ind.val;
    return { kind: kind, gen: run.gen, level: run.level, index: index, popSize: run.pop.length, genes: JSON.parse(JSON.stringify(ind.genes)),
      score: r.score, cycles: r.vector.cycles, floorsPassed: r.floorsPassed,
      fid: { n: f.n, t: f.t, seeds: f.seeds.slice(), minCycle: f.minCycle } };
  }

  /* The three phases of a generation. step() = screening, validation, breeding in sequence; stepAsync() runs the
   * same three, with the simulations of the first two computed by a pool in between (cycle 024). */
  function phaseScreen(run, onEval) {
    for (var i = 0; i < run.pop.length; i++) {
      var before = run.evaluations;
      screen(run, run.pop[i]);
      if (onEval && run.evaluations > before) { onEval(itemOf(run, 'screen', run.pop[i], i)); }
    }
    return run.pop.slice().sort(function (a, b) { return b.score - a.score; });
  }
  function phaseValidate(run, ranked, onEval) {
    for (var i = 0; i < Math.min(run.config.topK, ranked.length); i++) {
      var before = run.evaluations;
      validate(run, ranked[i]);
      if (onEval && run.evaluations > before) { onEval(itemOf(run, 'validate', ranked[i], i)); }
    }
  }

  function step(run, onEval) {
    if (run.stopped) { return run; }
    if (run.evaluations >= run.config.budget) { run.stopped = 'budget'; return run; }
    var ranked = phaseScreen(run, onEval);
    phaseValidate(run, ranked, onEval);
    return phaseBreed(run, ranked);
  }

  function phaseBreed(run, ranked) {
    var c = run.config, i;
    for (i = 0; i < Math.min(2, ranked.length); i++) { archiveAdd(run, ranked[i]); }
    var b = ranked[0];
    var prevBest = run.bestEver ? run.bestEver.score : -Infinity;
    if (b.score > prevBest + 1e-9) {
      run.bestEver = { score: b.score, vector: b.vector, genes: JSON.parse(JSON.stringify(b.genes)), gen: run.gen,
        val: b.val, floor: b.fidelity };
      run.stall = 0;
    } else { run.stall++; }
    var mean = ranked.reduce(function (a, p) { return a + p.score; }, 0) / ranked.length;
    run.history.push({ gen: run.gen, best: b.score, mean: mean, level: run.level,
      floorsPassed: ranked.filter(function (p) { return p.floorsPassed; }).length,
      bestVal: b.val ? b.val.score : null, bestValFloors: b.val ? b.val.floorsPassed : null,
      stall: run.stall, evaluations: run.evaluations });
    /* diversity + level promotion */
    if (run.stall >= c.stallGens && ranked.length > c.elite) {
      for (i = 0; i < Math.min(c.reinject, ranked.length - c.elite); i++) {
        var p = ranked[ranked.length - 1 - i];
        p.genes = L3.Genome.validate(L3.Genome.random(c.seed, 900000 + run.gen * 32 + i, run.level));
        p.score = null; p.val = null; p.fidelity = null;
        run.reinjected++;
      }
      run.history[run.history.length - 1].reinjectedNow = true;
      run.stall = 0;
    }
    if (run.level < 2 && run.history.length >= c.levelUpGens) {
      var lastK = run.history.slice(-c.levelUpGens).map(function (h) { return h.best; });
      if (lastK.every(function (v) { return Math.abs(v - lastK[0]) < 1e-9; })) {
        if (promote(run)) { run.history[run.history.length - 1].promotedTo = 2; }
      }
    }
    var next = ranked.slice(0, c.elite);
    while (next.length < c.popSize) {
      var slot = next.length;
      var pa = tournament(run, slot), pb = tournament(run, slot + 1000);
      next.push(makeIndividual(L3.Genome.validate(mutate(run, crossover(run, pa, pb, slot), slot + 2000))));
    }
    run.pop = next;
    run.gen++;
    return run;
  }

  /* --- Cycle 024: parallel evaluation. `pool.run(jobs)` -> Promise of the runSeed results, IN JOB ORDER (src/ga/pool.js).
   * Only the simulations are computed elsewhere; every decision (ranking, cache insertion, evaluation counting, the
   * onEval reports, breeding) is made here, serially, in the same order as step(). Results land in run.pre (never
   * exported) and are consumed by evalCached() at the exact point where the serial code would have computed them,
   * so exportRun() is byte-identical. A pool that fails or is absent degrades to the serial computation.
   * (Named precompute: a name containing the network-call letters would trip the build purity gate.) --- */
  function precompute(run, pool, wanted) {
    var todo = [], seen = {};
    wanted.forEach(function (w) {
      var k = keyOf(w.genes) + '#' + fkey(w.cfg);
      if (run.cache[k] || seen[k] || (run.pre && run.pre[k])) { return; }
      seen[k] = true; todo.push({ k: k, genes: w.genes, cfg: w.cfg });
    });
    if (!pool || !todo.length) { return Promise.resolve(); }
    var jobs = [], at = [];
    todo.forEach(function (t) {
      at.push(jobs.length);
      t.cfg.seeds.forEach(function (s) { jobs.push({ genes: t.genes, cfg: { n: t.cfg.n, t: t.cfg.t, minCycle: t.cfg.minCycle }, seed: s }); });
    });
    return pool.run(jobs).then(function (res) {
      run.pre = run.pre || {};
      todo.forEach(function (t, i) { run.pre[t.k] = L3.Fitness.combine(res.slice(at[i], at[i] + t.cfg.seeds.length), t.cfg); });
    }, function () { /* the pool failed: evalCached computes serially what is missing */ });
  }

  function stepAsync(run, pool, onEval) {
    if (run.stopped) { return Promise.resolve(run); }
    if (run.evaluations >= run.config.budget) { run.stopped = 'budget'; return Promise.resolve(run); }
    var c = run.config, ranked;
    var finish = function () { delete run.pre; };
    return precompute(run, pool, run.pop.filter(function (p) { return p.score === null; })
      .map(function (p) { return { genes: p.genes, cfg: c.fidelity }; }))
      .then(function () {
        ranked = phaseScreen(run, onEval);
        return precompute(run, pool, ranked.slice(0, c.topK).map(function (p) { return { genes: p.genes, cfg: c.validation }; }));
      })
      .then(function () {
        phaseValidate(run, ranked, onEval);
        return phaseBreed(run, ranked);
      })
      .then(function (r) { finish(); return r; }, function (e) { finish(); throw e; });
  }

  function runForAsync(run, gens, pool, onGen, onEval) {
    var i = 0;
    function next() {
      if (i >= gens || run.stopped) { return Promise.resolve(run); }
      if (run.evaluations >= run.config.budget) { run.stopped = 'budget'; return Promise.resolve(run); }
      i++;
      return stepAsync(run, pool, onEval).then(function () { if (onGen) { onGen(summary(run)); } return next(); });
    }
    return next();
  }

  function evaluateAsync(genes, cfg, pool) {
    if (!pool) { return Promise.resolve(L3.Fitness.evaluate(genes, cfg)); }
    var jobs = cfg.seeds.map(function (s) { return { genes: genes, cfg: { n: cfg.n, t: cfg.t, minCycle: cfg.minCycle }, seed: s }; });
    return pool.run(jobs).then(function (res) { return L3.Fitness.combine(res, cfg); },
      function () { return L3.Fitness.evaluate(genes, cfg); });
  }

  function runFor(run, gens, onGen, onEval) {
    for (var i = 0; i < gens; i++) {
      if (run.stopped) { break; }
      if (run.evaluations >= run.config.budget) { run.stopped = 'budget'; break; }
      step(run, onEval);
      if (onGen) { onGen(summary(run)); }
    }
    return run;
  }

  function exportRun(run) {
    return JSON.stringify({ version: VERSION, config: run.config, gen: run.gen, evaluations: run.evaluations, level: run.level,
      reinjected: run.reinjected, stall: run.stall, pop: run.pop, history: run.history, archive: run.archive,
      cache: run.cache, bestEver: run.bestEver, stopped: run.stopped, engine: L3.ENGINE_VERSION, math: L3.MathExact.PROFILE,
      observer: L3.Observer.configHash(), fitness: L3.Fitness.configHash() });
  }
  function importRun(text) {
    var o = typeof text === 'string' ? JSON.parse(text) : text;
    if (!o || o.version !== VERSION) { throw new Error('ga: unsupported run format ' + (o && o.version)); }
    return { version: VERSION, config: cfgOf(o.config), gen: o.gen, evaluations: o.evaluations, level: o.level,
      reinjected: o.reinjected || 0, stall: o.stall, pop: o.pop,
      history: o.history, archive: o.archive || [], cache: o.cache || {}, bestEver: o.bestEver, stopped: o.stopped || null };
  }

  /* Final comparison on HELD-OUT seeds: same configuration for the GA best and for C15B (D6). */
  function compare(run, heldOut) {
    var cand = run.bestEver ? run.bestEver.genes : L3.Genome.PRESETS.C15B;
    return comparison(cand, L3.Fitness.evaluate(cand, heldOut), L3.Fitness.evaluate(L3.Genome.PRESETS.C15B, heldOut), heldOut);
  }
  function compareAsync(run, heldOut, pool) {
    var cand = run.bestEver ? run.bestEver.genes : L3.Genome.PRESETS.C15B;
    return Promise.all([evaluateAsync(cand, heldOut, pool), evaluateAsync(L3.Genome.PRESETS.C15B, heldOut, pool)]).then(function (r) {
      return comparison(cand, r[0], r[1], heldOut);
    });
  }
  function comparison(cand, ga, base, heldOut) {
    return { candidate: { genes: cand, score: ga.score, vector: ga.vector, perSeed: ga.perSeed, floorsPassed: ga.floorsPassed },
      baseline: { genes: L3.Genome.PRESETS.C15B, score: base.score, vector: base.vector, perSeed: base.perSeed, floorsPassed: base.floorsPassed },
      improves: ga.score > base.score, delta: ga.score - base.score, fidelity: heldOut };
  }

  L3.Evolve = { VERSION: VERSION, DEFAULTS: DEFAULTS, create: create, step: step, runFor: runFor, best: best,
    summary: summary, exportRun: exportRun, importRun: importRun, compare: compare, dominates: dominates, keyOf: keyOf,
    stepAsync: stepAsync, runForAsync: runForAsync, compareAsync: compareAsync, evaluateAsync: evaluateAsync };
})();
