/* Particle Elements — R1..R7 relation report (WP3 gate). Not shipped, not a gate:
 * it REPORTS whether the pre-registered ordering relations hold on the default
 * config, across the tuning seeds and (separately) the held-out validation seeds.
 * node lab/tools/relations.mjs --seeds 1,2,3,4,5
 */
import { loadSim } from '../tests/loadcore.mjs';
const PE = loadSim();
const args = process.argv.slice(2);
const si = args.indexOf('--seeds');
const seeds = si >= 0 ? args[si + 1].split(',').map(Number) : [1, 2, 3, 4, 5];
const f = (v, d = 2) => (typeof v === 'number' && isFinite(v) ? v.toFixed(d) : String(v));

function windowOf(cfg) { const d = cfg.schedule.duration, o = cfg.schedule.order; const CYC = o.reduce((a, n) => a + d[n], 0); const w = {}; let acc = 0; o.forEach((n) => { w[n] = [CYC + acc + d[n] - 3, CYC + acc + d[n]]; acc += d[n]; }); return w; }

function alignmentAt(eng) {
  var n = eng.n, sum = 0, c = 0;
  for (var i = 0; i < n; i++) {
    var nb = eng.bonds.adj[i];
    var si = Math.hypot(eng.vx[i], eng.vy[i]); if (si < 0.05) { continue; }
    for (var k = 0; k < nb.length; k++) {
      var j = nb[k], sj = Math.hypot(eng.vx[j], eng.vy[j]); if (sj < 0.05) { continue; }
      sum += (eng.vx[i] * eng.vx[j] + eng.vy[i] * eng.vy[j]) / (si * sj); c++;
    }
  }
  return c ? sum / c : 0;
}
function bondOrder(eng) {
  var within = 0, tot = eng.bonds.n;
  for (var s = 0; s < eng.bonds.n; s++) {
    var a = eng.bonds.a[s], b = eng.bonds.b[s];
    var r = Math.hypot(eng.x[a] - eng.x[b], eng.y[a] - eng.y[b]);
    if (Math.abs(r - eng.bonds.rest[s]) / eng.bonds.rest[s] < 0.10) { within++; }
  }
  return tot ? within / tot : 0;
}

function run(seed, model, rupture, flowZero) {
  const v = PE.Params.validate(PE.Params.defaults()); const cfg = v.config;
  cfg.model = model; cfg.rupture = rupture; cfg.seed = seed;
  if (flowZero) { cfg.phases.air.flow = 0; }
  const eng = new PE.Engine(cfg); eng.reset(seed, cfg.count);
  const w = windowOf(cfg);
  const rep = {}; ['fire', 'earth', 'air', 'water'].forEach((n) => { rep[n] = { ke: [], sp: [], bonds: [], deg: [], cv: [], within: [], align: [], largest: [], rg: [] }; });
  const CYC = cfg.schedule.order.reduce((a, n) => a + cfg.schedule.duration[n], 0);
  for (let k = 1; k <= Math.round(2 * CYC / PE.Engine.getDt()); k++) {
    eng.substep(eng.t);
    if (k % Math.round(0.5 / PE.Engine.getDt()) === 0) {
      const t = eng.t;
      for (const n of ['fire', 'earth', 'air', 'water']) {
        if (t > w[n][0] && t <= w[n][1]) {
          const m = eng.metrics(); const R = rep[n];
          R.ke.push(m.meanKE); R.sp.push(m.meanSpeed); R.bonds.push(m.bonds); R.deg.push(m.meanDegree);
          R.cv.push(m.bondStrainCV); R.within.push(bondOrder(eng)); R.align.push(alignmentAt(eng));
          R.largest.push(m.largestFraction); R.rg.push(m.rgRatio);
        }
      }
    }
  }
  const out = {};
  for (const n of Object.keys(rep)) { const R = rep[n]; const mean = (k) => R[k].reduce((a, b) => a + b, 0) / Math.max(1, R[k].length); out[n] = { ke: mean('ke'), sp: mean('sp'), bonds: mean('bonds'), deg: mean('deg'), cv: mean('cv'), within: mean('within'), align: mean('align'), largest: mean('largest'), rg: mean('rg') }; }
  return out;
}

function meanAcross(model, rupture, flowZero, key) {
  const rows = seeds.map((s) => run(s, model, rupture, flowZero));
  const acc = {};
  ['fire', 'earth', 'air', 'water'].forEach((n) => { acc[n] = rows.reduce((a, r) => a + r[n][key], 0) / rows.length; });
  return acc;
}

function check(label, cond, detail) { console.log((cond ? 'PASS' : 'FAIL') + '  ' + label + '   [' + detail + ']'); }

console.log('=== R1..R7 relations, model C / rupture S1, seeds ' + seeds.join(',') + ' ===');
const ke = meanAcross('C', 'S1', false, 'ke');
const sp = meanAcross('C', 'S1', false, 'sp');
const bonds = meanAcross('C', 'S1', false, 'bonds');
const align = meanAcross('C', 'S1', false, 'align');
const alignNoFlow = meanAcross('C', 'S1', true, 'align');
const cv = meanAcross('C', 'S1', false, 'cv');
const within = meanAcross('C', 'S1', false, 'within');
const largest = meanAcross('C', 'S1', false, 'largest');
const rg = meanAcross('C', 'S1', false, 'rg');

console.log('KE      ' + JSON.stringify(Object.fromEntries(Object.entries(ke).map(([k, v]) => [k, +v.toFixed(3)]))));
console.log('speed   ' + JSON.stringify(Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, +v.toFixed(3)]))));
console.log('bonds   ' + JSON.stringify(Object.fromEntries(Object.entries(bonds).map(([k, v]) => [k, +v.toFixed(1)]))));
console.log('align   ' + JSON.stringify(Object.fromEntries(Object.entries(align).map(([k, v]) => [k, +v.toFixed(3)]))) + '   (flow=0: ' + JSON.stringify(Object.fromEntries(Object.entries(alignNoFlow).map(([k, v]) => [k, +v.toFixed(3)]))) + ')');
console.log('strainCV ' + JSON.stringify(Object.fromEntries(Object.entries(cv).map(([k, v]) => [k, +v.toFixed(3)]))) + '   within10% ' + JSON.stringify(Object.fromEntries(Object.entries(within).map(([k, v]) => [k, +v.toFixed(2)]))));
console.log('largest ' + JSON.stringify(Object.fromEntries(Object.entries(largest).map(([k, v]) => [k, +v.toFixed(2)]))) + '   rgRatio ' + JSON.stringify(Object.fromEntries(Object.entries(rg).map(([k, v]) => [k, +v.toFixed(2)]))));
console.log('');
check('R1 Fuoco > Aria (KE)', ke.fire > ke.air, f(ke.fire) + ' > ' + f(ke.air));
check('R1 Aria > Terra (KE)', ke.air > ke.earth, f(ke.air) + ' > ' + f(ke.earth));
check('R1 Aria > Terra (velocità media)', sp.air > sp.earth, f(sp.air) + ' > ' + f(sp.earth));
check('R1 Acqua non congelata (velocità > 0.05)', sp.water > 0.05, f(sp.water));
check('R1 Terra >= Acqua (velocità media; KE puo superare per micro-vibrazioni)', sp.earth >= sp.water * 0.9, f(sp.earth) + ' vs ' + f(sp.water));
check('R2 Fuoco senza legami', bonds.fire < 1, f(bonds.fire));
check('R2 Terra forma legami', bonds.earth > 100, f(bonds.earth));
check('R2 Acqua >= Terra (legami)', bonds.water >= bonds.earth * 0.9, f(bonds.water) + ' vs ' + f(bonds.earth));
check('R3 Aria allineata tra legami >= 2x Terra', align.air >= 2 * align.earth, f(align.air) + ' vs ' + f(align.earth));
check('R3 ablazione flusso=0 riduce l allineamento in Aria', alignNoFlow.air < align.air, f(alignNoFlow.air) + ' < ' + f(align.air));
check('R4 Acqua strainCV <= 0.7 x Aria', cv.water <= 0.7 * cv.air, f(cv.water) + ' <= 0.7*' + f(cv.air));
check('R4 Acqua >= 60% legami entro 10% del riposo', within.water >= 0.60, f(within.water));
check('R6 Aria: componente max >= 50% di N', largest.air >= 0.5, f(largest.air));
check('R6 Acqua: componente max >= 60% di N', largest.water >= 0.6, f(largest.water));
check('R7 nessun collasso (rgRatio >= 0.6 in tutte le fasi)', Math.min(rg.fire, rg.earth, rg.air, rg.water) >= 0.6, f(Math.min(rg.fire, rg.earth, rg.air, rg.water)));