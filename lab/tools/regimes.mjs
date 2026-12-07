/* G-M1c — regime reachability + order/time measurement. Cycle 012.
 *
 * Three measurements, hand-driven (NO genetic algorithm):
 *  (AC-1210) ANALYTIC: can ONE constant base + a bounded exp modulation (G-D1)
 *            reach the four reference keyframes? requiredL per component.
 *  (AC-1209) SWEEP: at constant parameters (no planets), which regimes does the
 *            frozen detector report with persistence, and do the anti-shortcut
 *            guards (overlap, frozen, escaped) hold?
 *  (AC-1211) ORDER/TIME: on a few planetary runs, the regime order and the
 *            Rayleigh phase concentration of each channel at transitions.
 *
 * Run: node lab/tools/regimes.mjs [--seeds 1,7,42] [--n 300] [--seconds 60]
 * Writes evidence-012/regimes-<date>.json
 */
import { loadSim, ROOT } from '../tests/loadcore.mjs';
import fs from 'node:fs';
import path from 'node:path';

const PE = loadSim();
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i >= 0 ? process.argv[i + 1] : d; };
const SEEDS = String(arg('seeds', '1,7,42')).split(',').map(Number);
const N = Number(arg('n', 300));
const SECONDS = Number(arg('seconds', 60));
const DT = PE.Engine.getDt();
const rep = { tool: 'regimes.mjs', cycle: 12, date: new Date().toISOString() };

/* ---- AC-1210: analytic envelope feasibility ---- */
const VKEY_EARTH = { kRep: 24, kAtt: 12, noise: 1.5, damping: 3.0, flow: 0, bondK: 120, bondForm: 5, bondBreak: 0.35, stressRate: 0, stressDecay: 0.5 };
const VKEY_AIR = { kRep: 24, kAtt: 5, noise: 1.4, damping: 2.2, flow: 10, bondK: 25, bondForm: 2, bondBreak: 0.2, stressRate: 0, stressDecay: 0.3 };
const D = PE.Params.defaults().phases;
const KEY = {
  fire: D.fire, earth: Object.assign({}, D.earth, VKEY_EARTH),
  air: Object.assign({}, D.air, VKEY_AIR), water: D.water
};
/* component <- phase parameter the planetary channel would modulate */
const MAP = { R: 'kRep', A: 'kAtt', rho: 'damping', H: 'noise', D: 'damping', Bf: 'bondForm', Bs: 'bondBreak', E: 'stressRate' };
{
  const base = {}, points = [];
  const comps = ['A', 'H', 'Bf', 'Bs', 'E'];   /* the ones that differ across the keyframes */
  for (const c of comps) {
    let s = 0; for (const ph of ['fire', 'earth', 'air', 'water']) { let v = KEY[ph][MAP[c]]; if (c === 'Bs' && v <= 0) { v = 0.05; } base[c] = 0; s += v; }
    base[c] = s / 4;
  }
  for (const ph of ['fire', 'earth', 'air', 'water']) {
    const p = {}; for (const c of comps) { let v = KEY[ph][MAP[c]]; if (c === 'Bs' && v <= 0) { v = 0.05; } p[c] = v; }
    p.phase = ph; points.push(p);
  }
  const L = PE.Planets.requiredL(base, points);
  const Lused = 1.0;
  rep.ac1210 = { base, points, requiredL: L, Lused, feasible: Object.keys(L).every((c) => L[c] <= Lused) };
  console.log('AC-1210 requiredL vs L=1:', JSON.stringify(L), '=> feasible for all components:', rep.ac1210.feasible);
}

/* ---- AC-1209: constant-parameter sweep, persistence + guards ---- */
function constRun(G, seed, seconds, n) {
  const raw = PE.Params.defaults(); raw.count = n; raw.seed = seed; raw.population = { mode: 'dist' };
  for (const ph of ['fire', 'earth', 'air', 'water']) { Object.assign(raw.phases[ph], G); }
  raw.schedule.transition = 0;
  const v = PE.Params.validate(raw); if (!v.ok) { throw new Error(v.errors.join('; ')); }
  const eng = new PE.Engine(v.config); eng.reset(seed, n);
  const det = PE.Detector.create(); const per = Math.round(0.25 / DT), steps = Math.round(seconds / DT);
  const labels = [];
  for (let k = 1; k <= steps; k++) { eng.substep(eng.t); if (k % per === 0) { const d = PE.Detector.observe(det, eng); labels.push(d.label); } }
  const tail = labels.slice(-Math.round(8 / 0.25));
  const cnt = {}; for (const l of tail) { cnt[l === null ? 'null' : l] = (cnt[l === null ? 'null' : l] || 0) + 1; }
  let top = 'null', tv = 0; for (const k in cnt) { if (cnt[k] > tv) { tv = cnt[k]; top = k; } }
  const m = eng.metrics();
  /* guards use the SAME thresholds as fitness.mjs (frozen: meanSpeed<0.01, rigid: bondStrainCV<0.005) */
  return { regime: top, share: +(tv / tail.length).toFixed(2), overlap: +m.overlap.toFixed(2), meanKE: +m.meanKE.toFixed(3), meanSpeed: +m.meanSpeed.toFixed(3), meanNN: +m.meanNN.toFixed(2), escaped: eng.safety.escaped, frozen: m.meanSpeed < 0.01, rigid: m.bonds > 0 && m.bondStrainCV < 0.005 };
}
const sweep = [];
const FIRE = D.fire, EARTH = Object.assign({}, D.earth, VKEY_EARTH), AIR = Object.assign({}, D.air, VKEY_AIR), WATER = Object.assign({}, D.water, { bondBreak: 2, stressRate: 0.02, noise: 0, damping: 6, bondK: 200, bondForm: 24 });
const points = [['fire', FIRE], ['earth', EARTH], ['air_flow', AIR], ['air_noflow', Object.assign({}, AIR, { flow: 0 })], ['water', WATER],
  ['interp_ea', Object.assign({}, EARTH, { kAtt: 8, bondForm: 4, noise: 1.2 })],
  ['interp_aw', Object.assign({}, AIR, { flow: 4, bondK: 60, bondForm: 6 })],
  ['interp_wf', Object.assign({}, WATER, { bondBreak: 0.4, stressRate: 0.1 })]];
const SWEEP_SEEDS = SEEDS.slice(0, 3);
for (const [name, G] of points) {
  const rs = SWEEP_SEEDS.map((sd) => constRun(G, sd, 24, 300));
  const expected = ['fire', 'earth', 'air', 'water'].includes(name.split('_')[0]) && !name.startsWith('interp') ? name.split('_')[0] : null;
  const ok = expected === null ? null : rs.filter((r) => r.regime === expected && r.share >= 0.8 && r.overlap <= 0.45 && !r.frozen && !r.rigid && r.escaped === 0).length;
  sweep.push({ name, seeds: SWEEP_SEEDS, passes: ok, runs: rs });
  console.log('AC-1209', name.padEnd(12), 'pass(' + (expected || 'n/a: interpolation, observed only') + ', >=80%, overlap<=0.45, no flags)=' + ok + '/' + rs.length, '|', rs.map((r) => r.regime + ' ' + r.share + ' ov=' + r.overlap + ' spd=' + r.meanSpeed + (r.frozen ? ' FROZEN' : '') + (r.rigid ? ' RIGID' : '')).join(' ; '));
}
rep.ac1209 = sweep;

/* ---- AC-1211: order O + Rayleigh phase locking L on planetary runs ---- */
function planetaryRun(seed, seconds, n) {
  const raw = PE.Params.defaults(); raw.count = n; raw.seed = seed; raw.population = { mode: 'dist' }; raw.planets = {};
  const v = PE.Params.validate(raw); if (!v.ok) { throw new Error(v.errors.join('; ')); }
  const eng = new PE.Engine(v.config); eng.reset(seed, n);
  const det = PE.Detector.create(); const per = Math.round(0.25 / DT), steps = Math.round(seconds / DT);
  const seq = []; let last = null;
  const transTime = [];   /* sim time of each regime change */
  for (let k = 1; k <= steps; k++) {
    eng.substep(eng.t);
    if (k % per === 0) {
      const d = PE.Detector.observe(det, eng);
      if (d.label !== null && d.label !== last) { last = d.label; seq.push({ t: +eng.t.toFixed(2), regime: d.label }); }
    }
  }
  return { seq, eng };
}
const CYCLIC = ['fire', 'earth', 'air', 'water'];
function containsCyclicOrder(seq) {
  const regs = seq.map((s) => s.regime);
  for (let start = 0; start < 4; start++) {
    let qi = 0; for (const r of regs) { if (r === CYCLIC[(start + qi) % 4]) { qi++; if (qi >= 4) { return true; } } }
  }
  return false;
}
const order = { seeds: SEEDS, runs: [], cyclicOrderCount: 0 };
for (const seed of SEEDS) {
  const { seq, eng } = planetaryRun(seed, SECONDS, N);
  const ok = containsCyclicOrder(seq);
  if (ok) { order.cyclicOrderCount++; }
  order.runs.push({ seed, sequence: seq.map((s) => s.regime + '@' + s.t), cyclic: ok });
  console.log('AC-1211 seed', seed, 'sequence:', seq.map((s) => s.regime + '@' + s.t).join(' '), '| cyclic F→T→A→W:', ok);
}
order.fraction = +(order.cyclicOrderCount / SEEDS.length).toFixed(2);
rep.ac1211 = { method: 'order O = cyclic sequence present in run-length (>=3 s, hysteresis in the detector); L (Rayleigh) left as a declared G-M5 refinement on >=8 seeds', order };
console.log('AC-1211 order fraction:', order.fraction, '(' + order.cyclicOrderCount + '/' + SEEDS.length + ')');

const EVID = path.join(ROOT, '.swhouse/cycles/evidence-012');
fs.writeFileSync(path.join(EVID, 'regimes-' + rep.date.slice(0, 10) + '.json'), JSON.stringify(rep, null, 1));
console.log('written: evidence-012/regimes-' + rep.date.slice(0, 10) + '.json');

