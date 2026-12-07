/* Population suite (cycle 011, M2). Node, no browser.
 * Covers: determinism and seed independence; legacy mode = unit multipliers;
 * distribution support bounds (never negative mass, rhoM <= 1); realized
 * statistics (V1.5 gates on REALIZED CV, not declared sd); correlations
 * (sign and magnitude of the declared pairs); bimodal modes; schema validation
 * (impossible distributions refused; partial merges; unknown corr keys).
 * Run: node lab/tests/population.test.mjs
 */
import { loadSim, makeSuite } from './loadcore.mjs';
const PE = loadSim();
const s = makeSuite('population');

function cfgWith(over) {
  const v = PE.Params.validate(PE.Params.defaults());
  if (!v.ok) { throw new Error('defaults invalid: ' + v.errors.join('; ')); }
  if (over) { over(v.config); }
  return v.config;
}

/* determinism: same config + seed -> same population; different seed -> different */
{
  const cfg = cfgWith();
  const a = PE.Population.generate(cfg, 200, 7);
  const b = PE.Population.generate(cfg, 200, 7);
  const c = PE.Population.generate(cfg, 200, 8);
  let same = true, diff = false;
  for (let i = 0; i < 200; i++) {
    if (a.attM[i] !== b.attM[i] || a.mass[i] !== b.mass[i]) { same = false; }
    if (a.attM[i] !== c.attM[i]) { diff = true; }
  }
  s.ok('M2-01 same seed -> identical population', same);
  s.ok('M2-01 different seed -> different population', diff);
}

/* legacy mode: all multipliers exactly 1, mass exactly 1 */
{
  const cfg = cfgWith((c) => { c.population.mode = 'legacy'; });
  const p = PE.Population.generate(cfg, 50, 3);
  let unit = true;
  for (const k of PE.Population.ORDER) { for (let i = 0; i < 50; i++) { if (p[k][i] !== 1) { unit = false; } } }
  s.ok('M2-02 legacy mode fills every multiplier with exactly 1', unit);
}

/* support bounds: mass > 0 everywhere, rhoM <= 1, everything within [min,max] */
{
  const cfg = cfgWith();
  const p = PE.Population.generate(cfg, 2000, 11);
  let inRange = true, massPos = true, rhoOk = true;
  for (const name of PE.Population.ORDER) {
    const spec = cfg.population.properties[name];
    for (let i = 0; i < 2000; i++) {
      const v = p[name][i];
      if (v < spec.min - 1e-12 || v > spec.max + 1e-12) { inRange = false; }
    }
  }
  for (let i = 0; i < 2000; i++) { if (p.mass[i] <= 0) { massPos = false; } if (p.rhoM[i] > 1) { rhoOk = false; } }
  s.ok('M2-03 every property stays inside its declared [min,max] (truncation)', inRange);
  s.ok('M2-03 mass is strictly positive everywhere', massPos);
  s.ok('M2-03 rhoM never exceeds 1 (grid radius contract)', rhoOk);
}

/* realized statistics: the CV is measurable and >= 0.1 where sd > 0 (V1.5 uses
 * the REALIZED values — clamping must not degenerate the population) */
{
  const cfg = cfgWith();
  const p = PE.Population.generate(cfg, 2000, 11);
  const st = PE.Population.stats(p, 2000);
  let allCV = true, detail = [];
  for (const name of ['attM', 'repM', 'mass', 'rhoM', 'bondPM', 'breakTM']) {
    if (st[name].cv < 0.1) { allCV = false; detail.push(name + '=' + st[name].cv.toFixed(3)); }
  }
  s.ok('M2-04 realized CV >= 0.1 for every property (V1.5, dist mode)', allCV, detail.join(','));
  s.ok('M2-04 realized mean of every multiplier is within 15% of 1', PE.Population.ORDER.every((n) => Math.abs(st[n].mean - 1) < 0.15), PE.Population.ORDER.map((n) => n + ':' + st[n].mean.toFixed(3)).join(' '));
}

/* correlations: declared pairs are realized with the right sign and magnitude */
{
  const cfg = cfgWith();
  const p = PE.Population.generate(cfg, 4000, 5);
  const st = PE.Population.stats(p, 4000);
  const cAB = st.corr['attM-bondPM'], cRB = st.corr['repM-breakTM'];
  s.ok('M2-05 declared corr attM-bondPM (+0.4) is realized positive and >= 0.2', cAB >= 0.2 && cAB <= 0.6, 'r=' + cAB.toFixed(3));
  s.ok('M2-05 declared corr repM-breakTM (-0.4) is realized negative and <= -0.2', cRB <= -0.2 && cRB >= -0.6, 'r=' + cRB.toFixed(3));
  /* zero correlation when removed */
  const cfg2 = cfgWith((c) => { c.population.corr = {}; });
  const p2 = PE.Population.generate(cfg2, 4000, 5);
  const st2 = PE.Population.stats(p2, 4000);
  s.ok('M2-05 without declared corr the realized correlation is ~0', Math.abs(st2.corr['attM-bondPM']) < 0.08, 'r=' + st2.corr['attM-bondPM'].toFixed(3));
}

/* bimodal shape: two modes visible in the realized histogram */
{
  const cfg = cfgWith((c) => {
    c.population.properties.attM = { shape: 'bimodal', mean: 1, sd: 0.7, min: 0.2, max: 1.8 };
    c.population.corr = {};
  });
  const p = PE.Population.generate(cfg, 4000, 9);
  let low = 0, high = 0;
  for (let i = 0; i < 4000; i++) { if (p.attM[i] < 0.7) { low++; } else if (p.attM[i] > 1.3) { high++; } }
  const total = low + high;
  s.ok('M2-06 bimodal attM puts >85% of particles near the two modes', total / 4000 > 0.85, 'in-mode=' + (total / 40) + '% low=' + (low / 40) + '% high=' + (high / 40) + '%');
}

/* uniform shape: approximately flat inside [min,max] */
{
  const cfg = cfgWith((c) => {
    c.population.properties.repM = { shape: 'uniform', mean: 1, sd: 0.2, min: 0.8, max: 1.5 };
  });
  const p = PE.Population.generate(cfg, 4000, 9);
  const st = PE.Population.stats({ repM: p.repM, mass: p.mass, attM: p.attM, rhoM: p.rhoM, bondPM: p.bondPM, breakTM: p.breakTM }, 4000);
  const um = (0.8 + 1.5) / 2, usd = (1.5 - 0.8) / Math.sqrt(12);
  s.ok('M2-07 uniform repM realizes ~uniform moments', Math.abs(st.repM.mean - um) < 0.03 && Math.abs(st.repM.sd - usd) < 0.03, 'mean=' + st.repM.mean.toFixed(3) + ' (exp ' + um.toFixed(3) + ') sd=' + st.repM.sd.toFixed(3) + ' (exp ' + usd.toFixed(3) + ')');
}

/* engine integration: the population enters the state and the hash;
   same seed -> same hash; population.seed changes the hash, positions equal */
{
  const mkEng = (over) => {
    const cfg = cfgWith(over);
    const eng = new PE.Engine(cfg);
    eng.reset(cfg.seed, cfg.count);
    return eng;
  };
  const a = mkEng(), b = mkEng();
  for (let k = 0; k < 300; k++) { a.substep(a.t); b.substep(b.t); }
  s.ok('M2-08 same seed -> same full-state hash (population included)', PE.Engine.hash(a) === PE.Engine.hash(b));
  const c = mkEng((cf) => { cf.population.seed = 999; });
  for (let k = 0; k < 300; k++) { c.substep(c.t); }
  s.ok('M2-08 a different population seed changes the hash', PE.Engine.hash(a) !== PE.Engine.hash(c));
  s.ok('M2-08 popStats are exposed with realized correlations', a.popStats && a.popStats.attM && typeof a.popStats.corr['attM-bondPM'] === 'number');
  const m = a.metrics();
  s.ok('M2-08 metrics expose the realized property CVs (V1.5 support)', m.pop && m.pop.attM.cv > 0.1 && m.pop.repM.cv > 0.1, m.pop ? 'attCV=' + m.pop.attM.cv.toFixed(3) + ' repCV=' + m.pop.repM.cv.toFixed(3) : 'no pop');
}

/* V1.5 on a real run: the effective coefficients stay non-uniform at every
   sample, for every property whose phase base is non-zero */
{
  const cfg = cfgWith();
  const eng = new PE.Engine(cfg); eng.reset(4, 400);
  const SPS = 1 / PE.Engine.getDt();
  let minCV = Infinity, where = '';
  for (let k = 0; k < Math.round(20 * SPS); k++) {
    eng.substep(eng.t);
    if (k % Math.round(0.5 * SPS) === 0) {
      const m = eng.metrics();
      const p = eng.currentGlobals;
      const checks = [];
      if (p.kRep > 0) { checks.push(['repM', m.pop.repM.cv]); }
      if (p.kAtt > 0) { checks.push(['attM', m.pop.attM.cv]); }
      if (p.bondForm > 0) { checks.push(['bondPM', m.pop.bondPM.cv]); }
      for (const [nm, cv] of checks) { if (cv < minCV) { minCV = cv; where = nm + '@t=' + eng.t.toFixed(1); } }
    }
  }
  s.ok('V1.5 effective coefficients keep CV >= 0.1 at every sample (active properties)', minCV >= 0.1, 'min=' + minCV.toFixed(3) + ' at ' + where);
}

/* validation: impossible distributions are refused; partial merges; unknown
   corr keys are refused; repulsion stability bound (D-813) is enforced */
{
  const bad1 = PE.Params.defaults(); bad1.population = { properties: { mass: { min: 2, max: 1 } } };
  s.ok('M2-09 min >= max is refused', !PE.Params.validate(bad1).ok);
  const bad2 = PE.Params.defaults(); bad2.population = { properties: { attM: { shape: 'weird' } } };
  s.ok('M2-09 unknown shape is refused', !PE.Params.validate(bad2).ok);
  const bad3 = PE.Params.defaults(); bad3.population = { corr: { 'nope-nada': 0.5 } };
  s.ok('M2-09 unknown corr key is refused', !PE.Params.validate(bad3).ok);
  const bad4 = PE.Params.defaults(); bad4.population = { corr: { 'attM-bondPM': 1.5 } };
  const v4 = PE.Params.validate(bad4);
  s.ok('M2-09 |corr| > 0.9 is clamped, not silently kept', v4.ok && Math.abs(v4.config.population.corr['attM-bondPM']) <= 0.9, 'corr=' + v4.config.population.corr['attM-bondPM']);
  const bad5 = PE.Params.defaults();
  bad5.phases.water.kRep = 120;
  bad5.population = { properties: { repM: { min: 0.8, max: 1.5 }, mass: { min: 0.01, max: 2.5 } } };
  s.ok('M2-09 D-813 repulsion worst case (Q_max/m_min*dt) is refused', !PE.Params.validate(bad5).ok, PE.Params.validate(bad5).errors.join('; '));
  const partial = PE.Params.defaults(); partial.population = { mode: 'legacy' };
  const vp = PE.Params.validate(partial);
  s.ok('M2-09 partial population merges with defaults (all properties present)', vp.ok && vp.config.population.properties.mass && vp.config.population.properties.breakTM);
  s.ok('M2-09 no population key survives unknown', (() => { const z = PE.Params.defaults(); z.population.evil = 'x'; const vz = PE.Params.validate(z); return !('evil' in vz.config.population); })());
}

process.exit(s.report() ? 1 : 0);
