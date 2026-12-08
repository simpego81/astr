/* Lab3D core suite (cycle 015): genome, engine invariants, frozen observer, existence of the cycle.
 * Run: node lab3d/tests/core.test.mjs */
import { loadL3, makeSuite } from './load.mjs';
const L3 = loadL3();
const { ok, report } = makeSuite('lab3d core');

/* candidate C-15A (fixed in cycle 015 before the reserved seeds were run) */
const C15A = { sigma: 1, vS: 0.8, drain: 0, qTh: 4, qBond: 0.4, kRep: 50, eta: 3, kBond: 30, rForm: 1.5, vCap: 5,
  kAtt: 1, rAtt: 3, gamma: 0.5, mu: 0.8, cBond: 1, valence: 12, sBreak: 10, sunFree: 1 };

/* ---------- genome ---------- */
{
  const G = L3.Genome;
  ok('genome: defaults validate', !!G.validate(G.defaults()));
  const thr = (f) => { try { f(); return false; } catch (e) { return true; } };
  ok('genome: unknown key rejected', thr(() => G.validate({ ...G.defaults(), evil: 1 })));
  ok('genome: NaN rejected', thr(() => G.validate({ ...G.defaults(), sigma: NaN })));
  ok('genome: Infinity rejected', thr(() => G.validate({ ...G.defaults(), kRep: Infinity })));
  ok('genome: out of range rejected (no silent clamp)', thr(() => G.validate({ ...G.defaults(), gamma: -1 })));
  ok('genome: non-integer valence rejected', thr(() => G.validate({ ...G.defaults(), valence: 2.5 })));
  const l1 = {}; G.GENES.filter((g) => g.level === 1).forEach((g) => { l1[g.key] = G.defaults()[g.key]; });
  const filled = G.validate(l1);
  ok('genome: missing L2 genes take the neutral value', G.GENES.filter((g) => g.level === 2).every((g) => filled[g.key] === g.neutral));
  const rt = G.importJSON(G.exportJSON(C15A, { seed: 1 }));
  ok('genome: export/import round trip', JSON.stringify(rt.genes) === JSON.stringify(G.validate(C15A)) && rt.meta.seed === 1);
  ok('genome: wrong format rejected', thr(() => G.importJSON(JSON.stringify({ format: 'x', genes: C15A }))));
  const r1 = G.random(5, 0, 1), r2 = G.random(5, 0, 1);
  ok('genome: random is deterministic and valid', JSON.stringify(r1) === JSON.stringify(r2) && !!G.validate(r1));
  ok('genome: random level-1 keeps L2 at neutral', G.GENES.filter((g) => g.level === 2).every((g) => r1[g.key] === g.neutral));
}

/* ---------- engine ---------- */
function snapshot(e) { return Array.from(e.x).concat(Array.from(e.vx), Array.from(e.q)).join(','); }
{
  const a = new L3.Engine(C15A, { seed: 7, n: 120, box: 10 }), b = new L3.Engine(C15A, { seed: 7, n: 120, box: 10 });
  a.run(5); b.run(5);
  ok('engine: deterministic for equal seed', snapshot(a) === snapshot(b));
  const c = new L3.Engine(C15A, { seed: 8, n: 120, box: 10 }); c.run(5);
  ok('engine: different seed -> different trajectory', snapshot(a) !== snapshot(c));

  /* AC-1501: no clock. Shifting the step counter must not change the dynamics. */
  const s1 = new L3.Engine(C15A, { seed: 3, n: 120, box: 10 }), s2 = new L3.Engine(C15A, { seed: 3, n: 120, box: 10 });
  s2.step = 987654321;
  s1.run(8); s2.run(8);
  ok('engine AC-1501: trajectory invariant under a shift of the clock/step counter', snapshot(s1) === snapshot(s2));
  ok('engine: no NaN, particles inside the box', s1.counters.nan === 0 && Array.from(s1.x).every((v) => v >= 0.5 && v <= 9.5));
  ok('engine: default particle count is 1000 and its box matches', L3.ENGINE_DEFAULTS.n === 1000 && Math.abs(L3.ENGINE_DEFAULTS.box - L3.boxFor(1000)) < 1e-12, 'n=' + L3.ENGINE_DEFAULTS.n + ' box=' + L3.ENGINE_DEFAULTS.box);

  /* contact repulsion is pairwise: total momentum conserved with no walls hit, no bonds, no discharges */
  const g0 = { ...C15A, sigma: 0, gamma: 0, kAtt: 0 };
  /* dense box, very short run so no particle can reach a wall; strict (no exemption) */
  const P = (e) => [e.vx, e.vy, e.vz].map((v) => v.reduce((s, x) => s + x, 0));
  const m = new L3.Engine(g0, { seed: 4, n: 300, box: 8, v0: 0.2 });
  for (let i = 0; i < m.n; i++) { m.x[i] = 2 + (m.x[i] - 0.5) * 4 / 7; m.y[i] = 2 + (m.y[i] - 0.5) * 4 / 7; m.z[i] = 2 + (m.z[i] - 0.5) * 4 / 7; }
  const p0 = P(m); m.run(0.25);
  const p1 = P(m), dp = Math.max(...p0.map((v, i) => Math.abs(v - p1[i])));
  ok('engine: pair forces conserve momentum (strict: 0 wall hits, overlaps present)', m.counters.wallHits === 0 && dp < 1e-9, 'dp=' + dp.toExponential(2) + ' walls=' + m.counters.wallHits);
  /* positive twin: an asymmetric kick must be detected by the same measure */
  const p2 = P(m); m.vx[0] += 0.1; const p3 = P(m);
  ok('engine: momentum check twin detects an injected asymmetric kick', Math.abs(p3[0] - p2[0]) > 1e-3);

  /* charge gate: with qBond = 1 nobody can attract/capture before reaching the discharge threshold */
  const gate = new L3.Engine({ ...C15A, qBond: 1, sigma: 0 }, { seed: 2, n: 120, box: 10 });
  gate.run(5);
  ok('engine: Venere gated by charge (sigma=0 -> no bonds ever)', gate.counters.formed === 0);
}

/* ---------- palette (display) ---------- */
{
  const P = L3.Palette;
  const still = P.particle(0), fast = P.particle(P.V_REF);
  ok('palette: still particle is blue (b > r)', still[2] > still[0]);
  ok('palette: fast particle is orange (r > b and r > g)', fast[0] > fast[2] && fast[0] > fast[1]);
  const mid = P.particle(P.V_REF / 2);
  ok('palette: warmth is monotone in speed', still[0] < mid[0] && mid[0] < fast[0] && still[2] > mid[2] && mid[2] > fast[2]);
  const young = P.bond(0, 1), old = P.bond(P.AGE_REF, 1), stretched = P.bond(P.AGE_REF, 1.5);
  ok('palette: young bond is yellow (r,g high, b low)', young[0] > 0.7 && young[1] > 0.7 && young[2] < 0.3);
  ok('palette: old relaxed bond is green (g > r)', old[1] > old[0]);
  ok('palette: a stretched old bond stays yellower than a relaxed one',
    stretched[0] > old[0] && (stretched[1] - stretched[0]) < (old[1] - old[0]));
}

/* ---------- observer (frozen) ---------- */
{
  const O = L3.Observer;
  ok('observer: config hash frozen at 704f3459', O.configHash() === '704f3459', O.configHash());
  const rep = (s, k) => s.split('').map((c) => c.repeat(k)).join('');
  ok('observer: synthetic F,T,A,W,F = 1 cycle', O.cycles(O.dwells(rep('FTAWF', 5).split(''))).full === 1);
  ok('observer: two cycles back to back = 2', O.cycles(O.dwells(rep('FTAWFTAWF', 5).split(''))).full === 2);
  ok('observer: reverse order = 0 cycles', O.cycles(O.dwells(rep('FWATFWATF', 5).split(''))).full === 0);
  ok('observer: Earth skipped (F,A,W,F) = 0 cycles', O.cycles(O.dwells(rep('FAWFAWF', 5).split(''))).full === 0);
  ok('observer: short flicker (< minDwell) is ignored', O.cycles(O.dwells((rep('F', 5) + 'TT' + rep('A', 5) + 'WW' + rep('F', 5)).split(''))).full === 0);
  ok('observer: "-" between dwells does not break a cycle', O.cycles(O.dwells(rep('F-T-A-W-F', 4).split(''))).full === 1);
}

/* ---------- existence (AC-1503/1504), reduced in time for the suite: 40 s, fresh seed 404 ---------- */
{
  const O = L3.Observer;
  const C15B = L3.Genome.PRESETS.C15B;
  ok('preset C15B validates and equals C15A except kRep=200', JSON.stringify(L3.Genome.validate({ ...C15A, kRep: 200 })) === JSON.stringify(L3.Genome.validate(C15B)));
  /* pinned to N=200/box=12: this is the documented existence baseline (cycle 015/031); the engine default
   * is N=1000, asserted separately below. */
  const e = new L3.Engine(C15B, { seed: 404, n: 200, box: 12 });
  let maxOverlap = 0;
  const r = (() => {
    const labels = [], frames = [];
    e.run(40, O.CONFIG.sampleEvery, (en) => {
      const s = O.sample(en); labels.push(s.label); frames.push(s);
      let o = 0;
      for (let i = 0; i < en.n; i++) { for (let j = i + 1; j < en.n; j++) { const dx = en.x[j] - en.x[i], dy = en.y[j] - en.y[i], dz = en.z[j] - en.z[i]; if (dx * dx + dy * dy + dz * dz < 0.25) { o++; } } }
      if (o / en.n > maxOverlap) { maxOverlap = o / en.n; }
    });
    const runs = O.dwells(labels);
    return { runs, cycles: O.cycles(runs), cascade: O.cascade(e.events), counters: e.counters };
  })();
  ok('existence: C15B completes >= 2 full cycles in 40 s (fresh seed 404)', r.cycles.full >= 2, r.cycles.seq);
  ok('existence: no NaN', r.counters.nan === 0);
  ok('existence: no interpenetration (pairs closer than 0.5 per particle < 0.1 at every sample)', maxOverlap < 0.1, maxOverlap.toFixed(3));

  /* negative control D1: same dwells, shuffled order (20 permutations) -> cycles collapse */
  let tot = 0;
  for (let p = 0; p < 20; p++) {
    const runs = r.runs.slice();
    for (let i = runs.length - 1; i > 0; i--) { const j = Math.floor(L3.Rng.unit(99, p, i) * (i + 1)); [runs[i], runs[j]] = [runs[j], runs[i]]; }
    /* merge equal neighbours created by the shuffle */
    const merged = []; runs.forEach((x) => { if (!merged.length || merged[merged.length - 1].label !== x.label) { merged.push(x); } });
    tot += O.cycles(merged).full;
  }
  ok('existence D1: shuffled dwell order gives far fewer cycles (mean < 1/3 of real)', tot / 20 < r.cycles.full / 3, 'shuffled mean=' + (tot / 20) + ' real=' + r.cycles.full);

  const off = O.observe(new L3.Engine({ ...C15B, sigma: 0 }, { seed: 404, n: 200, box: 12 }), 40);
  ok('existence AC-1504: Sun off (sigma=0) -> 0 cycles', off.cycles.full === 0, off.cycles.seq);
  const noMerc = O.observe(new L3.Engine({ ...C15B, mu: 0 }, { seed: 404, n: 200, box: 12 }), 40);
  ok('existence: Mercurio off (mu=0) -> 0 cycles (the cascade is necessary)', noMerc.cycles.full === 0, noMerc.cycles.seq);
  ok('existence: cascade fraction > 0.5 with Mercurio on', r.cascade.frac > 0.5, r.cascade.frac.toFixed(2));
}

/* ---------- page-contract checks (D6, C-1504a/b) ---------- */
{
  const G = L3.Genome;
  /* D6: export -> import reproduces the SAME individual */
  const text = G.exportJSON(C15A, { seed: 7 }); const back = G.importJSON(text);
  const a = new L3.Engine(C15A, { seed: 7, n: 120, box: 10 }), b = new L3.Engine(back.genes, { seed: 7, n: 120, box: 10 });
  a.run(4); b.run(4);
  ok('D6: exported/imported genome reproduces the same trajectory', Array.from(a.x).join() === Array.from(b.x).join());

  /* C-1504a: the discharge-event buffer is bounded */
  const hot = new L3.Engine({ ...C15A, sigma: 10, qTh: 0.5, qBond: 0, kRep: 20, gamma: 0 }, { seed: 5, n: 200, box: 12 });
  hot.run(20);
  ok('C-1504a: event buffer bounded (<= 4000)', hot.events.length <= 4000, String(hot.events.length));
  ok('C-1504a: discharges still counted beyond the buffer', hot.counters.discharges > 4000, String(hot.counters.discharges));

  /* C-1504b: an isolated (unbonded) discharge still pushes a neighbour found with the grid */
  function kick(q0) {
    const e = new L3.Engine({ ...C15A, sigma: 0, kAtt: 0, qBond: 1, qTh: 1, eta: 1, gamma: 0, kRep: 5 }, { seed: 9, n: 2, box: 8, v0: 0.05 });
    e.x[0] = 4; e.y[0] = 4; e.z[0] = 4; e.x[1] = 5.2; e.y[1] = 4; e.z[1] = 4;
    e.q[0] = q0; e.q[1] = 0;
    e.substep();
    return e.vx[1];
  }
  const vOff = kick(0), vOn = kick(2);
  ok('C-1504b: unbonded discharge pushes the neighbour (grid lookup)', Math.abs(vOn - vOff) > 0.3, 'dv=' + (vOn - vOff).toFixed(3));
  /* twin: with the charge below the threshold the neighbour must not move */
  ok('C-1504b twin: below qTh nothing happens', Math.abs(kick(0.5) - vOff) < 1e-9);
}

/* ---------- fitness (cycle 017) ---------- */
const L1 = { n: 120, t: 20, seeds: [11], minCycle: 1 };
{
  const F = L3.Fitness, G = L3.Genome;
  const a = F.evaluate(G.PRESETS.C15B, L1);
  ok('fitness: C15B scores > 0 and passes the floors at the screening fidelity', a.score > 0.5 && a.floorsPassed, a.score.toFixed(3));
  ok('fitness: the vector carries cycles/minPhase/robustness/cascade',
    a.vector.cycles > 0 && a.vector.minPhase > 0 && a.vector.robustness >= 0 && a.vector.cascade > 0);
  /* determinism: the same genome and seed give the same score */
  const b = F.evaluate(G.PRESETS.C15B, L1);
  ok('fitness AC-1701: deterministic for the same genome and seed', a.score === b.score);
  /* the score does not read the genome: a frozen random individual that produces no cycle scores ~0 */
  const bad = F.evaluate(G.random(1, 0, 1), L1);
  ok('fitness: a random individual that never closes a cycle is gated', bad.score < 0.2 * a.score, bad.score.toFixed(4));
  /* floors: remove the cascade (mu=0) -> no cycle -> the "cycles" floor is violated */
  const noCycle = F.evaluate({ ...G.PRESETS.C15B, mu: 0 }, L1);
  ok('fitness AC-1702: no cycle -> floor violated -> hard penalty', !noCycle.floorsPassed && noCycle.score < a.score / 2,
    noCycle.score.toFixed(3));
  /* anti-shortcut AC-1703: a frozen system (friction huge, no charges) must be flagged, not rewarded */
  const frozen = F.evaluate({ ...G.PRESETS.C15B, sigma: 0, kAtt: 0, kRep: 5, gamma: 10 }, L1);
  ok('fitness AC-1703: a frozen system is flagged (frozen or no cycle) and scores low', frozen.score < 0.25 * a.score, frozen.score.toFixed(4));
  const fr = F.runSeed({ ...G.PRESETS.C15B, sigma: 0, kAtt: 0, kRep: 5, gamma: 10 }, L1, 11);
  ok('fitness AC-1703: the frozen flag is actually set by the measure', fr.flags.frozen || fr.flags.rigid, JSON.stringify(fr.flags));
  ok('fitness: trapezoid rises then falls (a monopolising phase is not perfect)', F.trapezoid(0.02, 0.08, 0.5) < 1 && F.trapezoid(0.2, 0.08, 0.5) === 1 && F.trapezoid(0.9, 0.08, 0.5) < 0.5);
  ok('fitness: config hash is recorded', /^[0-9a-f]{8}$/.test(F.configHash()));
}

/* ---------- evolve (cycle 017) ---------- */
{
  const E = L3.Evolve, G = L3.Genome;
  const cfg = { seed: 5, popSize: 6, fidelity: { n: 100, t: 12, seeds: [11], minCycle: 1 }, validation: { n: 100, t: 12, seeds: [11], minCycle: 1 } };
  const r1 = E.create(cfg);
  ok('evolve: the seeded population starts from C15B', E.keyOf(r1.pop[0].genes) === E.keyOf(G.validate(G.PRESETS.C15B)));
  ok('evolve: config defaults are complete and the genome is valid', r1.pop.length === 6 && r1.pop.every((p) => !!G.validate(p.genes)));
  E.step(r1);
  ok('evolve: a generation evaluates everybody and records history',
    r1.gen === 1 && r1.evaluations >= 6 && r1.history.length === 1 && r1.history[0].best !== null);
  ok('evolve: the archive keeps the non-dominated best', r1.archive.length >= 1);

  /* AC-1706: determinism and exact resume */
  const r2 = E.create(cfg); E.step(r2); E.step(r2);
  const r3 = E.create(cfg); E.step(r3);
  const back = E.importRun(E.exportRun(r3)); E.step(back);
  ok('evolve AC-1706: resume from export == direct run (genes)', E.keyOf(back.pop.map((p) => p.genes)) === E.keyOf(r2.pop.map((p) => p.genes)));
  ok('evolve AC-1706: resume from export == direct run (scores)',
    JSON.stringify(back.pop.map((p) => p.score)) === JSON.stringify(r2.pop.map((p) => p.score)));
  ok('evolve AC-1706: the run is reproducible from (seed, config)',
    E.keyOf(E.runFor(E.create(cfg), 2).pop.map((p) => p.genes)) === E.keyOf(r2.pop.map((p) => p.genes)));

  /* operators: genes above the level keep their value (the bug found in this cycle) */
  const mut = E.create({ ...cfg, seed: 3, initRandom: 0 });
  E.step(mut);
  ok('evolve: level-1 children keep the L2 genes of their parent (mu/cBond not neutralised)',
    mut.pop.every((p) => p.genes.mu === 0.8 && p.genes.cBond === 1), JSON.stringify(mut.pop.map((p) => [p.genes.mu, p.genes.cBond])));
  ok('evolve: with a pure random start the L2 genes ARE neutral (the two starts differ, as measured)',
    E.create({ ...cfg, init: 'random' }).pop.every((p) => p.genes.mu === 0));
  ok('evolve: every child is a valid genome inside the ranges', mut.pop.every((p) => {
    try { G.validate(p.genes); return true; } catch (e) { return false; }
  }));
  /* structure mutation: promotion to L2 leaves the genes searchable and valid */
  const pr = E.create({ ...cfg, levelUpGens: 1, popSize: 4 });
  E.step(pr); E.step(pr);
  ok('evolve: no unseeded randomness (Rng-only operators) — repeated runs agree',
    E.keyOf(E.runFor(E.create({ ...cfg, levelUpGens: 1, popSize: 4 }), 2).pop.map((p) => p.genes)) ===
    E.keyOf(E.runFor(E.create({ ...cfg, levelUpGens: 1, popSize: 4 }), 2).pop.map((p) => p.genes)));
  /* budget stops the run */
  const bud = E.create({ ...cfg, budget: 6 });
  E.runFor(bud, 5);
  ok('evolve: the evaluation budget stops the search', bud.stopped === 'budget' && bud.evaluations >= 6, String(bud.evaluations));

  /* the comparison uses the same configuration for both (D6) and reports a verdict either way */
  const cmp = E.compare(r1, { n: 100, t: 12, seeds: [11], minCycle: 1 });
  ok('evolve: compare() returns a verdict on held-out seeds with the baseline in the population',
    typeof cmp.improves === 'boolean' && cmp.baseline.score > 0 && cmp.fidelity.seeds[0] === 11);
}

process.exit(report() ? 1 : 0);
