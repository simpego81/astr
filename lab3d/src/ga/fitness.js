/* Lab3D — fitness (pure). A heuristic measure of the emergence of the
 * Fuoco -> Terra -> Aria -> Acqua -> Fuoco cycle, taken ONLY from the frozen observer (704f3459)
 * applied to the simulated state (requirements v2, "Fitness function"; cycle 010 pattern:
 * per-phase floors, never a single metric).
 *
 * The genome is never read by the score: two individuals with the same genome score the same, and
 * changing a gene does not change the score at a fixed state (AC-1701).
 *
 * No clock, no DOM: the caller measures wall time (the cost is NOT part of the score, C8).
 */
(function () {
  'use strict';
  var L3 = (globalThis.L3 = globalThis.L3 || {});
  var O = L3.Observer, ORDER = 'FTAW';

  var CONFIG = Object.freeze({
    phaseLo: 0.08,     /* a phase is "present" from 8% of the sampled time */
    phaseHi: 0.50,     /* ... and monopolises above 50% */
    floorPhase: 0.5,   /* per-phase floor */
    floorGate: [1.0, 0.4, 0.15, 0.02], /* penalty by number of violated floors (C2: still a gradient) */
    weights: { phase: 1, cycles: 2, chain: 1, transitions: 1, regularity: 1, cascade: 0.5 },
    frozenSpeed: 0.05, /* mean speed below this in the last third = frozen */
    rigidChurn: 0.05,  /* broken/formed below this = rigid */
    dispersion: 0.15   /* penalty on the across-seed coefficient of variation */
  });
  function configHash() {
    var s = JSON.stringify(CONFIG), h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; }
    return ('00000000' + h.toString(16)).slice(-8);
  }
  function hashOf(x) { var s = typeof x === 'string' ? x : JSON.stringify(x), h = 0; for (var i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; } return s.length > 40 ? 'json:' + hashOf(s.slice(0, 4000)) + ':' + s.length : s; }

  function clamp01(x) { return x < 0 ? 0 : (x > 1 ? 1 : x); }
  function trapezoid(f, lo, hi) {
    if (!(f > 0)) { return 0; }
    if (f < lo) { return f / lo; }
    if (f <= hi) { return 1; }
    return clamp01(1 - (f - hi) / (1 - hi));
  }

  /* One seed: returns the sub-scores, the flags and the counts. */
  function runSeed(genes, cfg, seed) {
    var n = cfg.n, t = cfg.t, dt = 1 / 240;
    var eng = new L3.Engine(genes, { seed: seed, n: n, box: 12 * Math.cbrt(n / 200) });
    var labels = [], next = 0, speedTail = [], box = eng.opts.box, outside = 0;
    var steps = Math.round(t / dt), tailFrom = Math.floor(steps * 0.66);
    var speedSum = 0, speedN = 0;
    for (var s = 0; s < steps; s++) {
      eng.substep();
      var tt = eng.step * dt;
      if (tt + 1e-9 >= next) { labels.push(O.sample(eng).label); next += O.CONFIG.sampleEvery; }
      var sv = 0;
      for (var i = 0; i < n; i++) {
        sv += Math.sqrt(eng.vx[i] * eng.vx[i] + eng.vy[i] * eng.vy[i] + eng.vz[i] * eng.vz[i]);
        if (s >= tailFrom) {
          if (eng.x[i] < -1e-6 || eng.x[i] > box + 1e-6 || eng.y[i] < -1e-6 || eng.y[i] > box + 1e-6 ||
              eng.z[i] < -1e-6 || eng.z[i] > box + 1e-6) { outside++; }
        }
      }
      speedSum += sv / n; speedN++;
      if (s >= tailFrom) { speedTail.push(sv / n); }
    }
    var runs = O.dwells(labels), cyc = O.cycles(runs);
    var occ = { F: 0, T: 0, A: 0, W: 0 }, total = labels.length;
    for (i = 0; i < total; i++) { if (occ[labels[i]] !== undefined) { occ[labels[i]]++; } }
    var phase = {};
    ORDER.split('').forEach(function (q) { phase[q] = trapezoid(occ[q] / Math.max(1, total), CONFIG.phaseLo, CONFIG.phaseHi); });
    var minPhase = Math.min(phase.F, phase.T, phase.A, phase.W);
    var transitions = 0, correct = 0;
    for (i = 1; i < runs.length; i++) {
      transitions++;
      if ((ORDER.indexOf(runs[i - 1].label) + 1) % 4 === ORDER.indexOf(runs[i].label)) { correct++; }
    }
    /* regularity: periods between consecutive Fire dwells (in seconds) */
    var fireStarts = [];
    for (i = 0; i < runs.length; i++) { if (runs[i].label === 'F') { fireStarts.push(runs[i].start * O.CONFIG.sampleEvery); } }
    var regularity = 0;
    if (fireStarts.length >= 3) {
      var per = [], k;
      for (k = 1; k < fireStarts.length; k++) { per.push(fireStarts[k] - fireStarts[k - 1]); }
      var m = per.reduce(function (a, b) { return a + b; }, 0) / per.length;
      var v = per.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / per.length;
      regularity = m > 0 ? clamp01(1 - Math.sqrt(v) / m) : 0;
    }
    var tailSpeed = speedTail.length ? speedTail.reduce(function (a, b) { return a + b; }, 0) / speedTail.length : 0;
    var churn = eng.counters.broken / (eng.counters.formed + 1);
    var maxOcc = Math.max(occ.F, occ.T, occ.A, occ.W) / Math.max(1, total);

    var flags = {
      invalid: eng.counters.nan > 0 || outside > 0,
      frozen: tailSpeed < CONFIG.frozenSpeed,
      rigid: eng.counters.formed > 20 && churn < CONFIG.rigidChurn,
      monopoly: maxOcc > CONFIG.phaseHi,
      nan: eng.counters.nan, outside: outside, clamps: eng.counters.clamps
    };
    var W = CONFIG.weights;
    var raw = (W.phase * (phase.F + phase.T + phase.A + phase.W) / 4
      + W.cycles * clamp01(cyc.full / Math.max(1, cfg.minCycle))
      + W.chain * clamp01(cyc.bestChain / 4)
      + W.transitions * (transitions ? correct / transitions : 0)
      + W.regularity * regularity
      + W.cascade * O.cascade(eng.events).frac) / (W.phase + W.cycles + W.chain + W.transitions + W.regularity + W.cascade);

    var violations = 0;
    if (!(cyc.full >= cfg.minCycle)) { violations++; }
    ORDER.split('').forEach(function (q) { if (phase[q] < CONFIG.floorPhase) { violations++; } });
    if (flags.monopoly) { violations++; }
    if (flags.invalid || flags.frozen || flags.rigid) { violations++; }
    var factor = CONFIG.floorGate[Math.min(violations, CONFIG.floorGate.length - 1)];
    return { seed: seed, raw: raw, score: raw * factor, factor: factor, violations: violations, phase: phase, minPhase: minPhase,
      cycles: cyc.full, chain: cyc.bestChain, seq: cyc.seq, transitions: transitions, correct: correct,
      regularity: regularity, cascade: O.cascade(eng.events).frac, flags: flags, bonds: eng.bondCount(),
      meanSpeed: speedSum / Math.max(1, speedN), tailSpeed: tailSpeed, floorsPassed: violations === 0 };
  }

  /* cfg = { n, t, seeds: [..], minCycle } */
  function evaluate(genes, cfg) {
    return combine(cfg.seeds.map(function (s) { return runSeed(genes, cfg, s); }), cfg);
  }

  /* Cycle 024: the aggregation over seeds, split from evaluate() so that the per-seed runs can be done anywhere
   * (a pool of workers) and combined here, in seed order. evaluate() = combine(runSeed...) byte for byte. */
  function combine(perSeed, cfg) {
    var scores = perSeed.map(function (r) { return r.score; });
    var mean = scores.reduce(function (a, b) { return a + b; }, 0) / scores.length;
    var sd = 0;
    if (scores.length > 1) {
      var v = scores.reduce(function (a, b) { return a + (b - mean) * (b - mean); }, 0) / scores.length;
      sd = Math.sqrt(v);
    }
    var cv = mean > 1e-9 ? sd / mean : 0;
    var robustness = perSeed.filter(function (r) { return r.floorsPassed; }).length / perSeed.length;
    var minPhase = Math.min.apply(null, perSeed.map(function (r) { return r.minPhase; }));
    var cycles = perSeed.reduce(function (a, r) { return a + r.cycles; }, 0) / perSeed.length;
    var cascade = perSeed.reduce(function (a, r) { return a + r.cascade; }, 0) / perSeed.length;
    return {
      score: mean * (1 - CONFIG.dispersion * clamp01(cv)),
      raw: mean, dispersion: cv, robustness: robustness,
      vector: { cycles: cycles, minPhase: minPhase, robustness: robustness, cascade: cascade },
      perSeed: perSeed.map(function (r) { return { seed: r.seed, score: r.score, cycles: r.cycles, seq: r.seq,
        flags: r.flags, violations: r.violations, minPhase: r.minPhase, cascade: r.cascade, passes: r.floorsPassed }; }),
      floorsPassed: perSeed.every(function (r) { return r.floorsPassed; }),
      evaluations: cfg.seeds.length, simSeconds: cfg.seeds.length * cfg.t
    };
  }

  L3.Fitness = { CONFIG: CONFIG, configHash: configHash, evaluate: evaluate, combine: combine, runSeed: runSeed, trapezoid: trapezoid };
})();
