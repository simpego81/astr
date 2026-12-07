import { PE, cfgOf, DT } from './common.mjs';
// Emulates what an exp(clamp(.,-L,L)) multiplier can do to R (repM) and Bs (bondK) beyond the ranges params.validate checks.
function runOne(label, mutateCfg, mutateEng) {
  const cfg = cfgOf((r) => { r.count = 200; });
  mutateCfg && mutateCfg(cfg);
  const eng = new PE.Engine(cfg); eng.reset(3, 200);
  mutateEng && mutateEng(eng);
  const steps = Math.round(10 / DT);
  let firstNan = -1;
  for (let k = 1; k <= steps; k++) { eng.substep(eng.t); if (eng.nan !== false) { firstNan = k; break; } }
  const m = eng.nan === false ? eng.metrics() : null;
  console.log(label.padEnd(34), 'nan=' + (eng.nan === false ? 'no' : eng.nanField + '@step' + firstNan), 'vmax=' + eng.safety.vmax, 'amax=' + eng.safety.amax, 'bnd=' + eng.safety.boundary, 'esc=' + eng.safety.escaped, m ? 'overlap=' + m.overlap.toFixed(2) + ' meanNN=' + m.meanNN.toFixed(3) + ' KE=' + m.meanKE.toExponential(2) : '');
}
runOne('baseline');
for (const F of [2.7, 7.4, 20, 55, 148]) runOne('repM x' + F + ' (exp(L), L=' + Math.log(F).toFixed(1) + ')', null, (e) => { for (let i = 0; i < e.n; i++) e.repM[i] *= F; });
for (const F of [8, 30, 100, 500, 2000]) runOne('bondK x' + F + ' (=' + (200 * F) + ')', (c) => { for (const n of ['fire','earth','air','water']) c.phases[n].bondK *= F; });
for (const F of [30, 100, 500]) runOne('mass /' + F + ' (inertia mod)', null, (e) => { for (let i = 0; i < e.n; i++) e.mass[i] /= F; });
