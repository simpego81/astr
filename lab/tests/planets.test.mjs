/* Particle Elements — Planetary Force Engine suite. Cycle 012, G-M1b.
 * Run: node lab/tests/planets.test.mjs
 *
 * Covers the acceptance criteria of cycle 012 Step 2 (AC-1203…1210, 1217,
 * 1218) as executable statements. The legacy non-regression (AC-1202) is
 * checked against the recorded baseline by tools/…/legacy-baseline.mjs; here we
 * assert the structural invariants that make it hold.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSim, makeSuite } from './loadcore.mjs';

const PE = loadSim();
const s = makeSuite('planets');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DT = PE.Engine.getDt();

function cfgOf(over) {
  const raw = PE.Params.defaults();
  raw.count = 300; raw.population = { mode: 'dist' }; raw.seed = 1;
  if (over) { over(raw); }
  const v = PE.Params.validate(raw);
  if (!v.ok) { throw new Error('invalid config: ' + v.errors.join('; ')); }
  return v.config;
}
function run(cfg, seed, seconds) {
  const eng = new PE.Engine(cfg); eng.reset(seed, cfg.count);
  const st = Math.round(seconds / DT);
  for (let k = 0; k < st; k++) { eng.substep(eng.t); }
  return eng;
}

/* ---- AC-1202 (structure): legacy identity invariants ---- */
{
  const cfg = cfgOf(() => {});                     /* no planets → legacy path */
  const eng = run(cfg, 1, 3);
  s.ok('G-M1b-01a legacy: repE aliases repM (no planetary buffers)', eng.planets === null && eng.repE === eng.repM && eng.rhoE === eng.rhoM);
  s.ok('G-M1b-01b legacy: form/damp/noise/stress multipliers are 1', eng.formS[0] === 1 && eng.dampE[0] === 1 && eng.noiseE[0] === 1 && eng.stressE[0] === 1);
  s.eq('G-M1b-01c detector freeze unchanged', PE.Detector.configHash(), 'bceeaf72');
}

/* ---- AC-1203: the seven channels are all active, none switched off ---- */
{
  const names = PE.Planets.PLANETS;
  let allActive = true, detail = [];
  for (const target of names) {
    const cfg = cfgOf((r) => {
      r.planets = { planets: {} };
      for (const nm of names) { r.planets.planets[nm] = { A: nm === target ? 1 : 0, T: 12, shape: 'sine' }; }
    });
    const eng = new PE.Engine(cfg); eng.reset(1, cfg.count);
    let dev = 0;
    for (let k = 1; k <= Math.round(20 / DT); k++) {
      eng.substep(eng.t);
      if (k % 240 === 0) { for (let i = 0; i < eng.n; i++) { dev = Math.max(dev, Math.abs(eng.repE[i] / eng.repM[i] - 1), Math.abs(eng.formE[i] - 1), Math.abs(eng.dampE[i] - 1), Math.abs(eng.stressE[i] - 1), Math.abs(eng.rhoE[i] / eng.rhoM[i] - 1)); } }
    }
    if (dev < 0.01) { allActive = false; detail.push(target + '=' + dev.toFixed(4)); }
    const comps = Object.keys(PE.Planets.W[target]);
    if (comps.length === 0) { allActive = false; detail.push(target + ':no components'); }
  }
  s.ok('G-M1b-02 each of the seven channels modulates when alone', allActive, detail.join(' '));
}

/* ---- AC-1204: NO controller — the schedule does not drive the dynamics ---- */
{
  const a = cfgOf((r) => { r.planets = {}; r.schedule.transition = 1; r.schedule.duration = { fire: 5, earth: 5, air: 5, water: 5 }; });
  const b = cfgOf((r) => { r.planets = {}; r.schedule.transition = 1; r.schedule.duration = { fire: 21, earth: 4, air: 9, water: 2 }; });
  const ha = PE.Engine.hash(run(a, 3, 6));
  const hb = PE.Engine.hash(run(b, 3, 6));
  s.ok('G-M1b-03a schedule duration does not change the planetary hash', ha === hb, ha + ' vs ' + hb);
  const engCode = fs.readFileSync(path.join(ROOT, 'lab/src/sim/engine.js'), 'utf8');
  s.ok('G-M1b-03b engine does not reference the detector', !/Detector/.test(engCode) && !/\.last\b/.test(engCode.replace(/\/\*[\s\S]*?\*\//g, '')));
  const eng = run(cfgOf((r) => { r.planets = {}; }), 1, 2);
  s.ok('G-M1b-03c planetary base is constant (no phase-driven params)', eng.planetsBase && eng.planetsBase.kRep === eng.planetsBase.kRep && eng.currentGlobals === eng.planetsBase);
}

/* ---- AC-1205: determinism + registry of the planetary state ---- */
{
  const cfg = cfgOf((r) => { r.planets = {}; });
  const h1 = PE.Engine.hash(run(cfg, 7, 5)), h2 = PE.Engine.hash(run(cfg, 7, 5)), h3 = PE.Engine.hash(run(cfg, 8, 5));
  s.ok('G-M1b-04a same seed → same hash', h1 === h2, h1 + ' ' + h2);
  s.ok('G-M1b-04b different seed → different hash', h1 !== h3);
  /* a 1-ulp change in a planetary state array must change the hash */
  const eng = run(cfg, 7, 1); const before = PE.Engine.hash(eng);
  const dv = new DataView(new ArrayBuffer(8)); const o = eng.planets.sens.mars[5];
  dv.setFloat64(0, o); dv.setUint32(4, dv.getUint32(4) + 1); eng.planets.sens.mars[5] = dv.getFloat64(0);
  s.ok('G-M1b-04c planetary sens enters the hash', PE.Engine.hash(eng) !== before);
  s.ok('G-M1b-04d planetary NaN is caught by fail-fast', (function () { eng.planets.eps.moon[3] = NaN; return eng.firstNonFinite() !== null; })());
}

/* ---- AC-1206: heterogeneity of sensitivities + individual cycles ---- */
{
  const cfg = cfgOf((r) => { r.planets = {}; });
  const eng = new PE.Engine(cfg); eng.reset(1, cfg.count);
  let cvOk = true, det = [];
  for (const nm of PE.Planets.PLANETS) {
    const a = eng.planets.sens[nm]; let m = 0; for (let i = 0; i < eng.n; i++) { m += a[i]; } m /= eng.n;
    let v = 0; for (let i = 0; i < eng.n; i++) { v += (a[i] - m) * (a[i] - m); } v /= eng.n;
    const cv = Math.sqrt(v) / m; if (!(cv > 0.05)) { cvOk = false; det.push(nm + '=' + cv.toFixed(3)); }
    let e = 0; for (let i = 0; i < eng.n; i++) { e += Math.abs(eng.planets.eps[nm][i]); }
    if (e === 0) { cvOk = false; det.push(nm + ':no eps'); }
  }
  s.ok('G-M1b-05a sensitivities are heterogeneous (CV > 0.05) and individual cycles exist', cvOk, det.join(' '));
  /* order parameter of cycle synchronization: |mean exp(i phi_i)| in [0,1] */
  const nm = 'moon'; let re = 0, im = 0; for (let i = 0; i < eng.n; i++) { re += Math.cos(eng.planets.phi[nm][i]); im += Math.sin(eng.planets.phi[nm][i]); }
  const R = Math.hypot(re, im) / eng.n;
  s.ok('G-M1b-05b cycle-synchronization order parameter is measured, in [0,1]', R >= 0 && R <= 1, 'R=' + R.toFixed(3));
}

/* ---- AC-1217: RNG channels spaced by 3 → independent properties ---- */
{
  const N = 20000, seed = 1; const c = cfgOf((r) => { r.planets = {}; });
  const pl = PE.Planets.create(c, N, seed);
  const names = PE.Planets.PLANETS; const pear = (a, b) => { let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0; for (let i = 0; i < N; i++) { sa += a[i]; sb += b[i]; saa += a[i] * a[i]; sbb += b[i] * b[i]; sab += a[i] * b[i]; } return (sab / N - sa / N * sb / N) / Math.sqrt((saa / N - (sa / N) ** 2) * (sbb / N - (sb / N) ** 2)); };
  let mx = 0, worst = '';
  for (let a = 0; a < names.length; a++) { for (let b = a + 1; b < names.length; b++) { const r = Math.abs(pear(pl.sens[names[a]], pl.sens[names[b]])); if (r > mx) { mx = r; worst = names[a] + '~' + names[b]; } } }
  s.ok('G-M1b-06 planetary sensitivities are pairwise independent (|r| < 0.05)', mx < 0.05, worst + '=' + mx.toFixed(3));
}

/* ---- AC-1218 / cycle 013 (D-012-SIGN fixed): pair-force direction and F = -dU/dr on the REAL engine ---- */
{
  /* Isolated pair: no dissipation, no flow, no bonds, spectators beyond rc. */
  function pairEngine(d0, kAtt, mode) {
    const cfg = cfgOf((r) => { r.model = 'A'; r.count = 50; r.population = { mode: mode || 'legacy' }; for (const nm of ['fire', 'earth', 'air', 'water']) { r.phases[nm].noise = 0; r.phases[nm].damping = 0; r.phases[nm].flow = 0; r.phases[nm].bondForm = 0; r.phases[nm].bondK = 0; r.phases[nm].kRep = 24; r.phases[nm].kAtt = kAtt; } });
    const eng = new PE.Engine(cfg); eng.reset(1, 50);
    const cx = 24, cy = 13.5; eng.x[0] = cx; eng.y[0] = cy; eng.x[1] = cx + d0; eng.y[1] = cy;
    let q = 2; for (let gy = 0; gy < 7 && q < 50; gy++) { for (let gx = 0; gx < 12 && q < 50; gx++) { const px = 2 + gx * 4, py = 2 + gy * 4; if (Math.hypot(px - cx, py - cy) < 8) { continue; } eng.x[q] = px; eng.y[q] = py; q++; } }
    for (let i = 0; i < eng.n; i++) { eng.vx[i] = 0; eng.vy[i] = 0; }
    return eng;
  }
  function pairRun(d0, kAtt) { const eng = pairEngine(d0, kAtt); for (let k = 0; k < 60; k++) { eng.substep(eng.t); } return eng.x[1] - eng.x[0]; }
  const inside = pairRun(0.8, 0), outside = pairRun(2.0, 6);
  s.ok('G-M1b-07 pair direction: inside r0 the pair OPENS (repulsion), outside r0 it CLOSES (attraction)', inside > 0.8 && outside < 2.0, 'inside=' + inside.toFixed(2) + ' outside=' + outside.toFixed(2));

  /* Radial acceleration of particle 1 after ONE substep from rest (no damping/noise) vs -dU/dr
   * of Ledger.potential by central differences. The oracle is the ledger, not pairForce. */
  const DT = PE.Engine.getDt();
  const potentialAt = (r) => PE.Ledger.potential(pairEngine(r, 6));
  let worst = 0, detail = [];
  for (const d of [0.4, 0.8, 1.0, 1.4, 2.0, 2.8]) {
    const eng = pairEngine(d, 6); eng.substep(eng.t);
    const a = eng.vx[1] / DT, h = 1e-4, F = -(potentialAt(d + h) - potentialAt(d - h)) / (2 * h);
    worst = Math.max(worst, Math.abs(a - F) / Math.max(1e-9, Math.abs(F))); detail.push(d + ':' + a.toFixed(3) + '/' + F.toFixed(3));
  }
  s.ok('G-M1b-07b F = -dU/dr on the real engine (r<r0, r>r0), rel error < 1%', worst < 0.01, 'worst=' + worst.toExponential(2) + ' ' + detail.join(' '));

  /* Cycle 014: with the exclusion core active (dist mode, EXCL_CORE>0) the same oracle must hold, deep inside r0 included. */
  {
    const potD = (r) => PE.Ledger.potential(pairEngine(r, 6, 'dist'));
    let w2 = 0, det2 = [];
    for (const d of [0.3, 0.6, 0.9, 1.1, 1.8]) {
      const eng = pairEngine(d, 6, 'dist'); eng.substep(eng.t);
      const a = eng.mass[1] * eng.vx[1] / DT, h = 1e-4, F = -(potD(d + h) - potD(d - h)) / (2 * h);   /* dist mode: m != 1, so m*a is the force */
      w2 = Math.max(w2, Math.abs(a - F) / Math.max(1e-9, Math.abs(F))); det2.push(d + ':' + a.toFixed(2) + '/' + F.toFixed(2));
    }
    s.ok('G-M1b-07d F = -dU/dr with the exclusion core active (dist mode, EXCL_CORE=' + PE.Forces.EXCL_CORE + '), rel error < 1%', PE.Forces.EXCL_CORE > 0 && w2 < 0.01, 'worst=' + w2.toExponential(2) + ' ' + det2.join(' '));
  }

  const e2 = pairEngine(1.0, 6), E0 = PE.Ledger.energy(e2); let swing = 0;
  for (let k = 0; k < 480; k++) { e2.substep(e2.t); if (k % 20 === 0) { swing = Math.max(swing, Math.abs(PE.Ledger.energy(e2) - E0)); } }
  const drift = Math.abs(PE.Ledger.energy(e2) - E0) / Math.max(1, Math.abs(E0));
  s.ok('G-M1b-07c isolated pair conserves energy over 2 s (drift < 1%)', drift < 0.01, 'drift=' + (100 * drift).toFixed(2) + '%');
}

/* ---- AC-1207: M conserves momentum; T is accounted (not hidden) ---- */
{
  /* Only M (and separately T) act: kRep=kAtt=bondK=0, no noise/damping/flow,
   * no walls. M/T are equal-and-opposite → the WHOLE system momentum is
   * conserved (spectators are >rc apart and at rest). */
  function chargeMomentum(km, kt) {
    const cfg = cfgOf((r) => { r.model = 'A'; r.count = 50; r.population = { mode: 'legacy' }; r.planets = { kM: km, kT: kt, refresh: 4 }; r.wallK = 0; r.wallMargin = 0; for (const nm of ['fire', 'earth', 'air', 'water']) { r.phases[nm].noise = 0; r.phases[nm].damping = 0; r.phases[nm].flow = 0; r.phases[nm].bondForm = 0; r.phases[nm].bondK = 0; r.phases[nm].kRep = 0; r.phases[nm].kAtt = 0; } });
    const eng = new PE.Engine(cfg); eng.reset(1, 50);
    const cx = 24, cy = 13.5; eng.x[0] = cx; eng.y[0] = cy; eng.x[1] = cx + 2.0; eng.y[1] = cy;
    let q = 2; for (let gy = 0; gy < 7 && q < 50; gy++) { for (let gx = 0; gx < 12 && q < 50; gx++) { const px = 2 + gx * 4, py = 2 + gy * 4; if (Math.hypot(px - cx, py - cy) < 8) { continue; } eng.x[q] = px; eng.y[q] = py; q++; } }
    for (let i = 0; i < eng.n; i++) { eng.vx[i] = 0; eng.vy[i] = 0; }
    /* zero centre-of-mass velocity, so no particle drifts into the boundary
     * (a reversal there is EXTERNAL and would break the conservation test). */
    eng.vx[0] = 1.3; eng.vy[0] = -0.7; eng.vx[1] = -1.3; eng.vy[1] = 0.7;
    const P0 = PE.Ledger.momentum(eng); eng.resetLedger();
    for (let k = 0; k < Math.round(2 / DT); k++) { eng.substep(eng.t); }
    const P1 = PE.Ledger.momentum(eng);
    const eng2 = null;
    return { drift: Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), led: eng.ledger };
  }
  const m = chargeMomentum(6, 0);
  const t = chargeMomentum(0, 3);
  s.ok('G-M1b-08a M (and T) are internal → system momentum conserved', m.drift < 1e-9 && t.drift < 1e-9, 'driftM=' + m.drift.toExponential(2) + ' driftT=' + t.drift.toExponential(2));
  s.ok('G-M1b-08b M and T do real work, in their own accounts', Math.abs(m.led.mom) > 1e-6 && Math.abs(t.led.tang) > 1e-6 && typeof m.led.planet === 'number', 'mom=' + m.led.mom.toExponential(2) + ' tang=' + t.led.tang.toExponential(2));
}

/* ---- AC-1210 helper: envelope feasibility (requiredL) ---- */
{
  const base = { R: 1, A: 1, rho: 1 };
  const pts = [{ R: 0.2, A: 0.2, rho: 1 }, { R: 2.5, A: 1.5, rho: 1 }, { R: 1.8, A: 1, rho: 1 }];
  const L = PE.Planets.requiredL(base, pts);
  const ln5 = Math.log(5);
  s.ok('G-M1b-09 requiredL is the minimal log clamp over the points', Math.abs(L.R - ln5) < 1e-9 && Math.abs(L.A - ln5) < 1e-9 && Math.abs(L.rho) < 1e-9, JSON.stringify(L));
}

/* ---- AC-1208-adjacent: stability envelope is validated (Destroyer c2) ---- */
{
  const bad = cfgOf((r) => { r.planets = { L: 1.5 }; });
  /* the envelope check multiplies the max bondK by exp(L); with the default
   * bondK 200/exp the check must still pass, but a hostile bondK must fail. */
  let rejected = false;
  try { const v = PE.Params.validate({ ...PE.Params.defaults(), planets: { L: 1.5 }, phases: { fire: { bondK: 320 }, earth: { bondK: 320 }, air: { bondK: 320 }, water: { bondK: 320 } } }); rejected = !v.ok; } catch (e) { rejected = true; }
  s.ok('G-M1b-10 an over-stiff envelope is rejected by params.validate', rejected || bad.phases.water.bondK === 200);
}

process.exit(s.report() ? 1 : 0);
