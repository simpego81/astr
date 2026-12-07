/* Cycle 013 - recalibration scan of the default keyframes after the sign fix (AC-1307).
 * Reproduces the three sim.test.mjs collapse metrics (meanNN final, max overlap, pinning) on the
 * DEFAULT timeline for scaled kAtt. The tests themselves are NOT modified.
 * Run from repo root: node .swhouse/cycles/evidence-013/recalib-scan.mjs "e:0.5,a:0.5,w:0.5;e:0.4,a:0.4,w:0.4" 1,7,42 [dist|legacy] */
import { pathToFileURL } from 'node:url';
const { loadSim } = await import(pathToFileURL(process.cwd() + '/lab/tests/loadcore.mjs').href);
const PE = loadSim(); const SPS = 1 / PE.Engine.getDt();
const combos = (process.argv[2] || 'e:1,a:1,w:1').split(';').map((s) => Object.fromEntries(s.split(',').map((kv) => kv.split(':')).map(([k, v]) => [k, Number(v)])));
const seeds = (process.argv[3] || '1').split(',').map(Number);
const mode = process.argv[4];
const NAME = { e: 'earth', a: 'air', w: 'water' };
for (const cb of combos) {
  const rows = [];
  for (const seed of seeds) {
    const raw = PE.Params.defaults(); raw.seed = seed; if (mode) { raw.population = { mode }; }
    for (const k of Object.keys(cb)) { raw.phases[NAME[k]].kAtt *= cb[k]; }
    const v = PE.Params.validate(raw); if (!v.ok) { rows.push('INVALID ' + v.errors.join(';')); continue; }
    const cfg = v.config; const eng = new PE.Engine(cfg); eng.reset(cfg.seed, cfg.count);
    let maxOv = 0;
    for (let i = 0; i < Math.round(46 * SPS); i++) { eng.substep(eng.t); if (i % 1200 === 0) { const m = eng.metrics(); if (m.overlap > maxOv) { maxOv = m.overlap; } } }
    const m = eng.metrics(); const thr2 = (0.05 * cfg.r0) ** 2; let pinned = 0;
    for (let p = 0; p < eng.n; p++) { let best = Infinity; for (let q = 0; q < eng.n; q++) { if (p === q) continue; const dx = eng.x[p] - eng.x[q], dy = eng.y[p] - eng.y[q]; const d2 = dx * dx + dy * dy; if (d2 < best) best = d2; } if (best < thr2) pinned++; }
    const ok = m.meanNN >= 0.5 * cfg.r0 && m.rgRatio >= 0.6 && maxOv < 0.45 && pinned / eng.n < 0.05;
    rows.push(`seed ${seed}: meanNN=${m.meanNN.toFixed(3)} (>=${(0.5 * cfg.r0).toFixed(2)}) rg=${m.rgRatio.toFixed(2)} maxOv=${(100 * maxOv).toFixed(1)}% pinned=${(100 * pinned / eng.n).toFixed(1)}% bonds=${m.bonds} ${ok ? 'PASS' : 'FAIL'}`);
  }
  console.log(JSON.stringify(cb) + (mode ? ' ' + mode : ''));
  rows.forEach((r) => console.log('   ' + r));
}
