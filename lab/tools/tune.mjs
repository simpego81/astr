/* Particle Elements — quick tuning probe (not shipped).
 * node lab/tools/tune.mjs '{"water":{"bondK":300}}' [--seeds 1]
 * Prints per-phase means (cycle 2) and the rupture onset time relative to the
 * start of the Water phase. Used to shape the defaults; NOT a validation tool.
 */
import { loadSim } from '../tests/loadcore.mjs';
const PE = loadSim();
const args = process.argv.slice(2);
import fs from 'node:fs';
const raw = (args[0] && !args[0].startsWith('--')) ? (args[0].startsWith('@') ? fs.readFileSync(args[0].slice(1), 'utf8') : args[0]) : '{}';
const overrides = JSON.parse(raw.replace(/^\uFEFF/, ''));
const seedArg = args.indexOf('--seeds');
const seeds = seedArg >= 0 ? args[seedArg + 1].split(',').map(Number) : [1];
const f = (v, d = 2) => (typeof v === 'number' && isFinite(v) ? v.toFixed(d) : String(v));

function apply(cfg) {
  Object.keys(overrides).forEach((k) => {
    if (k === 'phases') { Object.keys(overrides.phases).forEach((n) => Object.assign(cfg.phases[n], overrides.phases[n])); }
    else { cfg[k] = overrides[k]; }
  });
}
function run(model, rupture, seed) {
  const v = PE.Params.validate(PE.Params.defaults()); const cfg = v.config;
  cfg.model = model; cfg.rupture = rupture; cfg.seed = seed;
  apply(cfg);
  const eng = new PE.Engine(cfg); eng.reset(seed, cfg.count);
  const dur = cfg.schedule.duration, order = cfg.schedule.order, CYC = order.reduce((a, n) => a + dur[n], 0);
  const startIdx = {}; let acc = 0; order.forEach((n) => { startIdx[n] = [CYC + acc, CYC + acc + dur[n]]; acc += dur[n]; });
  const rows = []; const sampleEvery = Math.round(0.5 / PE.Engine.getDt()); let prev = 0;
  for (let k = 1; k <= Math.round(2 * CYC / PE.Engine.getDt()); k++) {
    eng.substep(eng.t);
    if (k % sampleEvery === 0) {
      const m = eng.metrics(); m.formedPerSec = (eng.bonds.formed - prev) * 2; prev = eng.bonds.formed; rows.push(m);
    }
  }
  const phase = {};
  order.forEach((n) => {
    const [lo, hi] = startIdx[n];
    const rs = rows.filter((m) => m.time > hi - 3 && m.time <= hi);
    const mean = (k, d = 2) => rs.length ? rs.reduce((a, m) => a + (isFinite(m[k]) ? m[k] : 0), 0) / rs.length : NaN;
    phase[n] = { ke: mean('meanKE'), sp: mean('meanSpeed'), bonds: mean('bonds', 0), deg: mean('meanDegree'), largest: mean('largestFraction'), coll: mean('collapse'), strain: mean('meanBondStrain', 3), cv: mean('bondStrainCV', 3), slow: mean('fractionSlow'), stress: mean('meanStress'), brk: mean('brokenPerSec', 0) };
  });
  const w = startIdx.water;
  const firstBurst = rows.find((m) => m.time > w[0] && m.brokenPerSec > 20);
  return { eng, phase, waterFrom: w[0], onset: firstBurst ? firstBurst.time : null };
}

console.log('overrides = ' + JSON.stringify(overrides));
console.log('model | phase | KE     speed  bonds  deg   largest coll% strain CV    slow%  stress brk/s');
for (const model of ['A', 'B', 'C']) {
  for (const seed of seeds) {
    const r = run(model, overrides.rupture || 'S1', seed);
    for (const n of ['fire', 'earth', 'air', 'water']) {
      const p = r.phase[n];
      console.log([model, n.padEnd(5)].join('/').padEnd(9) + [f(p.ke), f(p.sp), f(p.bonds, 0), f(p.deg), f(p.largest), f(p.coll * 100, 0), f(p.strain), f(p.cv), f(p.slow * 100, 0), f(p.stress), f(p.brk, 0)].join(' ').padStart(60) + (n === 'water' ? '  onset=' + (r.onset ? f(r.onset, 1) + ' (water starts ' + f(r.waterFrom, 0) + ', +' + f(r.onset - r.waterFrom, 1) + 's)' : 'NONE') : ''));
    }
    console.log('  nan=' + r.eng.nan + '  safety=' + JSON.stringify(r.eng.safety));
  }
}