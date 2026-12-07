/* Cycle 014 - core scan. Reproduces the three collapse metrics of lab/tests/sim.test.mjs (AC-603 block)
 * WITHOUT modifying the test: same cycle length, same sampling, same thresholds, same Params.defaults()
 * timeline and population. Thresholds: meanNN >= 0.5*r0, max overlap < 0.45, pinning(d<0.05*r0) < 0.05, rgRatio >= 0.6.
 *
 * usage (repo root or a copy root):  node core-scan.mjs --root <dir containing lab/> --dt 240 --kscale 1 --seeds 1,7,42 [--label x]
 *   --dt N      sub-steps per second (dt = 1/N)            [240]
 *   --kscale s  multiplies kAtt in earth/air/water (fire is 0) [1]
 *   --seeds     comma list                                  [1]
 * EXCL_CORE is a module constant of forces.js: vary it by scanning a COPY of the root (see run-scan.ps1).
 * Output: one line per seed + JSON on the last line. */
import { pathToFileURL } from 'node:url';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i >= 0 ? process.argv[i + 1] : d; };
const ROOT = arg('root', process.cwd());
const { loadSim } = await import(pathToFileURL(ROOT + '/lab/tests/loadcore.mjs').href);
const PE = loadSim();
const NDT = Number(arg('dt', 240)), KS = Number(arg('kscale', 1)), SEEDS = String(arg('seeds', '1')).split(',').map(Number), LABEL = arg('label', '');
PE.Engine.setDt(1 / NDT);
const SPS = 1 / PE.Engine.getDt();
const out = [];
for (const seed of SEEDS) {
  const raw = PE.Params.defaults(); raw.seed = seed;
  for (const nm of ['earth', 'air', 'water']) { raw.phases[nm].kAtt *= KS; }
  const v = PE.Params.validate(raw);
  if (!v.ok) { out.push({ seed, invalid: v.errors.join('; ') }); console.log('seed ' + seed + ' INVALID ' + v.errors.join('; ')); continue; }
  const cfg = v.config; const eng = new PE.Engine(cfg); eng.reset(cfg.seed, cfg.count);
  const CYC = 8 + 12 + 12 + 14; let maxOv = 0; const t0 = process.hrtime.bigint();
  for (let i = 0; i < Math.round(CYC * SPS); i++) {
    eng.substep(eng.t);
    if (i % Math.round(SPS * 5) === 0) { const m = eng.metrics(); if (m.overlap > maxOv) { maxOv = m.overlap; } }
  }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  const m = eng.metrics(); const thr2 = (0.05 * cfg.r0) * (0.05 * cfg.r0); let pinned = 0;
  for (let p = 0; p < eng.n; p++) { let best = Infinity; for (let q = 0; q < eng.n; q++) { if (p === q) { continue; } const dx = eng.x[p] - eng.x[q], dy = eng.y[p] - eng.y[q]; const d2 = dx * dx + dy * dy; if (d2 < best) { best = d2; } } if (best < thr2) { pinned++; } }
  const r = { seed, meanNN: +m.meanNN.toFixed(3), rgRatio: +m.rgRatio.toFixed(3), maxOverlap: +maxOv.toFixed(3), pinned: +(pinned / eng.n).toFixed(3), bonds: m.bonds, meanSpeed: +m.meanSpeed.toFixed(3), bondStrainCV: +m.bondStrainCV.toFixed(3), escaped: eng.safety.escaped, nan: eng.nan, ms: Math.round(ms) };
  r.pass = r.meanNN >= 0.5 * cfg.r0 && r.rgRatio >= 0.6 && r.maxOverlap < 0.45 && r.pinned < 0.05 && !r.nan && r.escaped === 0;
  out.push(r);
  console.log((LABEL ? LABEL + ' ' : '') + 'dt=1/' + NDT + ' ks=' + KS + ' seed ' + seed + ': meanNN=' + r.meanNN + ' rg=' + r.rgRatio + ' maxOv=' + (100 * r.maxOverlap).toFixed(1) + '% pinned=' + (100 * r.pinned).toFixed(1) + '% bonds=' + r.bonds + ' spd=' + r.meanSpeed + ' ' + (r.pass ? 'PASS' : 'FAIL') + ' (' + r.ms + ' ms)');
}
console.log('JSON ' + JSON.stringify({ label: LABEL, dt: NDT, kscale: KS, results: out }));
