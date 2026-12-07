/* Parameter-schema suite. Run: node lab/tests/params.test.mjs */
import { loadSim, makeSuite } from './loadcore.mjs';
const PE = loadSim();
const s = makeSuite('params');

const ids = PE.Params.SCHEMA.map((p) => p.id);
s.eq('no duplicate parameter id', ids.length, new Set(ids).size);
s.ok('every parameter has a valid range and a default inside it',
  PE.Params.SCHEMA.every((p) => p.min < p.max && p.def >= p.min && p.def <= p.max),
  PE.Params.SCHEMA.filter((p) => !(p.min < p.max && p.def >= p.min && p.def <= p.max)).map((p) => p.id).join(','));
s.ok('every parameter has a label and a description', PE.Params.SCHEMA.every((p) => p.label && p.desc));
s.ok('14 phase parameters are declared', PE.Params.PHASE_IDS.length === 14, 'n=' + PE.Params.PHASE_IDS.length);

const good = PE.Params.validate(PE.Params.defaults());
s.ok('defaults validate cleanly', good.ok, good.errors.join('; '));
s.ok('validated config has all four phases', ['fire', 'earth', 'air', 'water'].every((n) => good.config.phases[n]));

s.ok('null is rejected', !PE.Params.validate(null).ok);
s.ok('unknown schema is rejected', !PE.Params.validate({ schema: 'nope' }).ok);

/* cross constraints (AC-643) */
{
  const bad = PE.Params.defaults(); bad.phases.earth.kAtt = 30; bad.phases.earth.kRep = 24;
  s.ok('kAtt >= 0.6*kRep is rejected', !PE.Params.validate(bad).ok);
  const t = PE.Params.defaults(); t.schedule.transition = 30;
  s.ok('transition longer than the shortest phase is rejected', !PE.Params.validate(t).ok);
  const r = PE.Params.defaults(); r.rForm = 0.8;
  s.ok('rForm < r0 is rejected', !PE.Params.validate(r).ok);
}
/* M0-09: parameter-safety rules (cycle 009) */
{
  const z = PE.Params.defaults(); ['fire', 'earth', 'air', 'water'].forEach((n) => { z.phases[n].kRep = 0; z.phases[n].kAtt = 0; });
  s.ok('M0-09 kRep=0 with kAtt=0 is accepted', PE.Params.validate(z).ok, PE.Params.validate(z).errors.join('; '));
  const z2 = PE.Params.defaults(); ['fire', 'earth', 'air', 'water'].forEach((n) => { z2.phases[n].kRep = 0; z2.phases[n].kAtt = 60; });
  s.ok('M0-09 kRep=0 with kAtt>0 is REJECTED (no exception)', !PE.Params.validate(z2).ok);

  const dup = PE.Params.defaults(); dup.schedule.order = ['fire', 'fire', 'air', 'water'];
  s.ok('M0-09 duplicate schedule.order is rejected', !PE.Params.validate(dup).ok);

  const rf = PE.Params.defaults(); rf.rForm = 5; rf.rc = 3.5;
  s.ok('M0-09 rForm > rc is rejected', !PE.Params.validate(rf).ok);

  const ad = PE.Params.defaults(); ad.schedule.mode = 'adaptive';
  s.ok('M0-08 adaptive mode is rejected', !PE.Params.validate(ad).ok);

  /* M0-09/D-808: the stability bound is omega*dt < 2 (margin 0.95). The runaway
   * case therefore scales with dt: pick the minimum mass that puts omega*dt just
   * OVER the margin with the maximum bondK, so the test stays valid at any dt. */
  const dt = PE.Engine.getDt(), lim = PE.Params.STABILITY_LIMIT * PE.Params.STABILITY_MARGIN;
  const ub = PE.Params.defaults();
  ub.phases.water.bondK = PE.Params.BY_ID.bondK.max;
  ub.population = { properties: { mass: { min: PE.Params.BY_ID.bondK.max / Math.pow(lim * 1.05 / dt, 2) } } };
  s.ok('M0-09 worst-case instability (min mass + max bondK) is rejected', !PE.Params.validate(ub).ok);

  s.ok('M0-09 selftest time within the limit is accepted', PE.Params.validateSelftestTime('120').ok);
  s.ok('M0-09 selftest time beyond the limit is rejected', !PE.Params.validateSelftestTime(String(PE.Params.SELFTEST_MAX_SECONDS + 1)).ok);
  s.ok('M0-09 a non-numeric selftest time is rejected', !PE.Params.validateSelftestTime('abc').ok);
}

/* clamping, and no unknown key survives into the config */
{
  const c = PE.Params.defaults(); c.count = 999999; c.evil = 'x'; c.__proto__polluted = true;
  const v = PE.Params.validate(c);
  s.eq('count is clamped to the schema max', v.config.count, PE.Params.BY_ID.count.max);
  s.ok('unknown keys are not copied into the config', !('evil' in v.config) && !('__proto__polluted' in v.config));
}

process.exit(s.report() ? 1 : 0);