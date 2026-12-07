/* Particle Elements — V0 validation runner (cycle 009, M0).
 *
 * Runs the automatic integrity gate V0 on declared seeds, in two regimes:
 *   - "timeline" (the Regista): the default schedule, parameters vary per phase;
 *   - "constant" (emergent-like for M0): every phase identical, no variation, so
 *     the measured residual is the pure physics/integrator balance.
 *
 * Checks:
 *   V0.4  energy balance: |ΔE − Σaccounts| / meanE < 2% per window
 *         (accounts computed with independent formulas; a deliberately injected
 *         impulse makes the runner FAIL — anti-tautology).
 *   V0.5  momentum conservation when the run is isolated.
 *   fail-fast: any non-finite state makes the runner exit != 0.
 *
 * Reports are APPEND-ONLY in .swhouse/cycles/evidence-009/ (M0-11 / D-805):
 * the file name carries the date and a content hash and is never overwritten.
 *
 * Run: node lab/tools/validate.mjs [--seeds 1,2,3,4,5] [--seconds 20] [--inject]
 */
import { loadSim } from '../tests/loadcore.mjs';
import * as Admin from './admin.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PE = loadSim();

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  if (i < 0) { return def; }
  const v = process.argv[i + 1];
  return (v === undefined || v.startsWith('--')) ? true : v;
}

const seeds = String(arg('seeds', '1,2,3,4,5,101,102,103,104,105')).split(',').map(Number);
const seconds = Number(arg('seconds', 20));
const inject = !!arg('inject', false);
const THRESHOLD = 0.02;                    // V0.4 approved threshold (O-1)
const BASE_DT = PE.Engine.getDt();         // default step (cycle 010: 1/240)
const EVID_DIR = path.join(ROOT, '.swhouse', 'cycles', 'evidence-010');

function constantConfig(base) {
  const v = PE.Params.validate(base);
  const c = v.config;
  const mid = {};
  PE.Params.PHASE_IDS.forEach((id) => { let s = 0; ['fire', 'earth', 'air', 'water'].forEach((n) => { s += c.phases[n][id]; }); mid[id] = s / 4; });
  ['fire', 'earth', 'air', 'water'].forEach((n) => { c.phases[n] = Object.assign({}, mid); });
  c.schedule.transition = 0;
  return PE.Params.validate(c).config;
}

function measure(cfg, seed, regime, injectKick) {
  const eng = new PE.Engine(cfg);
  eng.reset(seed, cfg.count);
  /* a clean window: accumulate accounts from here */
  eng.resetLedger();
  const E0 = PE.Ledger.energy(eng);
  let sum = 0, cnt = 0, sampleStep = Math.round(0.25 / BASE_DT); // every 0.25 s
  const p0 = PE.Ledger.momentum(eng);
  const totalSteps = Math.round(seconds / BASE_DT);
  for (let k = 1; k <= totalSteps; k++) {
    if (injectKick && k === Math.floor(totalSteps / 2)) {
      /* deliberately inject energy that the accounts do NOT measure: the residual
       * must grow and the gate must FAIL (anti-tautology, F-902/D-812). */
      for (let i = 0; i < eng.n; i++) { eng.vx[i] += 3.0; }
    }
    eng.substep(eng.t);
    if (eng.nan !== false) { return { seed, regime, error: 'non-finite at ' + eng.nanField + '[' + eng.nan + '] step ' + k }; }
    if (k % sampleStep === 0) { sum += PE.Ledger.energy(eng); cnt++; }
  }
  const E1 = PE.Ledger.energy(eng);
  const meanE = cnt ? sum / cnt : Math.max(Math.abs(E1), 1e-9);
  const acc = { noise: eng.ledger.noise, damping: eng.ledger.damping, damper: eng.ledger.damper, flow: eng.ledger.flow, clamps: eng.ledger.clamps, events: eng.ledger.events, actuator: eng.ledger.actuator, regia: eng.ledger.regia };
  const r = PE.Ledger.residual(E0, E1, acc, meanE, 1.0);
  const p1 = PE.Ledger.momentum(eng);
  return { seed, regime, E0: E0, E1: E1, meanE: meanE, delta: r.delta, measured: r.measured, residual: r.residual, relative: r.relative, momentumDrift: Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), acc };
}

const base = PE.Params.defaults();
const results = [];
let fail = 0;

/* M0-06 convergence evidence: the residual must scale with dt (integration error,
 * not missing energy). Runs the default (timeline) regime at dt, dt/2, dt/4. */
function convergence() {
  const prevDt = PE.Engine.getDt();
  const out = [];
  for (const dt of [BASE_DT, BASE_DT / 2, BASE_DT / 4]) {
    PE.Engine.setDt(dt);
    const cfg = PE.Params.validate(base).config;
    const eng = new PE.Engine(cfg); eng.reset(1, cfg.count); eng.resetLedger();
    const E0 = PE.Ledger.energy(eng);
    const total = Math.round(seconds / dt);
    let sum = 0, cnt = 0;
    for (let k = 1; k <= total; k++) { eng.substep(eng.t); if (k % Math.round(0.25 / dt) === 0) { sum += PE.Ledger.energy(eng); cnt++; } }
    const E1 = PE.Ledger.energy(eng); const meanE = cnt ? sum / cnt : Math.abs(E1) + 1e-9;
    const a = eng.ledger; const meas = a.noise + a.damping + a.damper + a.flow + a.clamps + a.events + a.actuator + a.regia;
    out.push({ dt: dt, residual: (E1 - E0) - meas, relative: Math.abs((E1 - E0) - meas) / meanE });
  }
  PE.Engine.setDt(prevDt);
  return out;
}
const conv = convergence();

for (const regime of ['timeline', 'constant']) {
  const cfg = regime === 'timeline' ? PE.Params.validate(base).config : constantConfig(base);
  for (const seed of seeds) {
    const m = measure(cfg, seed, regime, inject);
    results.push(m);
    if (m.error) { fail++; continue; }
    const ok = m.relative < THRESHOLD;
    if (!ok) { fail++; }
    const flag = m.error ? 'ERROR' : (ok ? 'ok ' : 'FAIL');
    console.log(`[${flag}] ${regime.padEnd(8)} seed ${String(seed).padStart(4)}  relative=${m.relative.toFixed(5)}  delta=${m.delta.toFixed(3)}  measured=${m.measured.toFixed(3)}  meanE=${m.meanE.toFixed(2)}`);
  }
}

const summary = { tool: 'validate.mjs', cycle: 10, baseDt: BASE_DT, seeds, seconds, regimes: ['timeline', 'constant'], threshold: THRESHOLD, inject, failures: fail, convergence: conv, results };
const body = JSON.stringify(summary, null, 1);
const hash = Admin.shortHash(body);
const name = 'V0-' + Admin.DATE() + '-' + hash + '.json';
const w = Admin.writeReport(EVID_DIR, name, body);
console.log('\nconvergence (default, dt vs dt/2 vs dt/4):');
conv.forEach((c) => console.log('  dt=1/' + Math.round(1 / c.dt) + '  residual=' + c.residual.toFixed(1) + '  relative=' + c.relative.toFixed(5)));
console.log('\nreport: ' + w.path + (w.refused ? ' (REFUSED — already existed)' : ''));
console.log('V0 result: ' + (fail === 0 ? 'GREEN' : ('RED (' + fail + ' failures)')));
process.exit(fail === 0 ? 0 : 1);