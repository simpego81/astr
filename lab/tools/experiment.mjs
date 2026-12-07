/* Particle Elements — model comparison runner (WP3). Not shipped.
 * Runs an experiment against the pure core in Node and prints the indicator
 * table per phase window. Held-out seeds (101..110) must NOT be used for tuning.
 *
 * Usage:
 *   node lab/tools/experiment.mjs                       # default sweep, seeds 1..5
 *   node lab/tools/experiment.mjs --seeds 101,102       # validation seeds
 *   node lab/tools/experiment.mjs --model A --rupture S2
 */
import { loadSim } from '../tests/loadcore.mjs';
const PE = loadSim();

const args = process.argv.slice(2);
function arg(name, def) { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; }
const seeds = (arg('seeds', '1,2,3,4,5')).split(',').map(Number);
const modelFilter = arg('model', null);
const ruptureFilter = arg('rupture', null);
const CYCLES = Number(arg('cycles', '2'));

const f = (v, d = 2) => (typeof v === 'number' ? v.toFixed(d) : String(v));

function runOne(model, rupture, seed, count) {
  const v = PE.Params.validate(PE.Params.defaults());
  const cfg = v.config;
  cfg.model = model; cfg.rupture = rupture; cfg.seed = seed; cfg.count = count || cfg.count;
  const eng = new PE.Engine(cfg);
  eng.reset(seed, cfg.count);
  const dur = cfg.schedule.duration, order = cfg.schedule.order, CYC = order.reduce((a, n) => a + dur[n], 0);
  const total = CYCLES * CYC;
  const sampleEvery = Math.round(0.5 / PE.Engine.getDt());
  const rows = [];
  let formedPrev = 0, brokenPrev = 0, simSteps = 0;
  for (let k = 1; k <= Math.round(total / PE.Engine.getDt()); k++) {
    eng.substep(eng.t); simSteps++;
    if (k % sampleEvery === 0) {
      const m = eng.metrics();
      m.formedPerSec = (eng.bonds.formed - formedPrev) * 2;
      m.brokenPerSec = (eng.bonds.broken - brokenPrev) * 2;
      formedPrev = eng.bonds.formed; brokenPrev = eng.bonds.broken;
      rows.push(m);
    }
  }
  return { eng, rows, CYC, dur, order };
}

function phaseMeans(rows, CYC, dur, order, window = 3) {
  const out = {}; let acc = 0;
  order.forEach((name) => {
    const lo = CYC + acc + dur[name] - window, hi = CYC + acc + dur[name];
    const rs = rows.filter((m) => m.time > lo && m.time <= hi);
    const mean = (k, d = 2) => rs.length ? rs.reduce((a, m) => a + (typeof m[k] === 'number' && isFinite(m[k]) ? m[k] : 0), 0) / rs.length : NaN;
    out[name] = { ke: mean('meanKE'), speed: mean('meanSpeed'), nn: mean('meanNN'), bonds: mean('bonds', 0), deg: mean('meanDegree'), clus3: mean('clustersGte3', 0), largest: mean('largestFraction', 2), collapse: mean('collapse'), strain: mean('meanBondStrain', 3), cv: mean('bondStrainCV', 3), slow: mean('fractionSlow'), stress: mean('meanStress'), brk: mean('brokenPerSec', 0), formed: mean('formedPerSec', 0) };
    acc += dur[name];
  });
  return out;
}

const models = modelFilter ? [modelFilter] : ['A', 'B', 'C'];
const ruptures = ruptureFilter ? [ruptureFilter] : ['S2', 'S1', 'S3', 'S4'];

console.log('Model/rupture | phase | KE    speed  NN    bonds  deg   clus3 largest coll%  strain CV    slow%  stress brk/s form/s   | NaN');
for (const model of models) {
  for (const rupture of ruptures) {
    const agg = {};
    let nanAny = false;
    for (const seed of seeds) {
      const r = runOne(model, rupture, seed);
      if (r.eng.nan !== false) { nanAny = true; }
      const pm = phaseMeans(r.rows, r.CYC, r.dur, r.order);
      for (const name of r.order) {
        agg[name] = agg[name] || [];
        agg[name].push(pm[name]);
      }
    }
    for (const name of ['fire', 'earth', 'air', 'water']) {
      const list = agg[name];
      const mean = (k) => list.reduce((a, x) => a + x[k], 0) / list.length;
      console.log([model + '/' + rupture, name.padEnd(5)].join(' | ').padEnd(16) + ' ' +
        [f(mean('ke')), f(mean('speed')), f(mean('nn')), f(mean('bonds'), 0), f(mean('deg')), f(mean('clus3'), 0), f(mean('largest')), f(mean('collapse') * 100, 0), f(mean('strain'), 3), f(mean('cv'), 3), f(mean('slow') * 100, 0), f(mean('stress')), f(mean('brk'), 0), f(mean('formed'), 0)].join(' ') + '   | ' + (nanAny ? 'YES' : 'no'));
    }
    console.log('');
  }
}