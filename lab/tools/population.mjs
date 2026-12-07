/* Particle Elements — M2 population experiments A/F (cycle 011).
 *
 * Constant-globals condensation regime, N=500, seed 7. Two measurement times:
 *   t=2 s  — SLOW formation (bondForm 3): the network is still attraction/
 *            propensity-limited (degree ~3.5 of the cap 6), the regime where
 *            selective bonding would be visible;
 *   t=20 s — steady saturated network (degree ~5): geometry-limited.
 * Four populations: legacy (homogeneous), uncorr, correlated (default),
 * bimodal attM.
 *
 * RESULT (cycle 011, honest negative — see the cycle record and the report):
 * the bonded pairs do NOT assort on attraction (Aatt 0.89-1.00; the bimodal
 * population is ANTI-assortative, 0.89) and assort only ~5% on the direct
 * bondPM propensity channel at the earliest sampling (Abp 1.04-1.05),
 * decaying to 1.00 at saturation. Mechanisms (measured):
 *   1. the anti-collapse clamp K <= 0.6*Q compresses the per-pair attraction
 *      differences (most high-att pairs are clamped to identical K);
 *   2. the bonding rule requires relative speed < 2, which ANTI-selects the
 *      deep-well (high-att) pairs — they oscillate faster;
 *   3. the degree cap (6) plus geometric eligibility (d < rForm) dominates
 *      within seconds at any bondForm.
 * The integration's §4.1/§5.3 pathway (selective attraction -> assorting
 * groups) therefore needs an M3/M4 bonding-rule redesign; this gate stays RED
 * until then. The homogeneous control (legacy, Aatt = 1.000) is green.
 *
 * Append-only report (D-805) in evidence-011/.
 * Run: node lab/tools/population.mjs
 */
import { loadSim } from '../tests/loadcore.mjs';
import * as Admin from './admin.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PE = loadSim();
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const EVID = path.join(ROOT, '.swhouse/cycles/evidence-011');
const DT = PE.Engine.getDt();
const N = 500, SEED = 7;

const REGIME = { kRep: 24, kAtt: 12, noise: 0.8, damping: 3.0, flow: 0, bondK: 120, bondForm: 3, bondBreak: 0.5, stressRate: 0, stressDecay: 0.5, actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 };

const VARIANTS = {
  legacy: (c) => { c.population.mode = 'legacy'; },
  uncorr: (c) => { c.population.corr = {}; },
  correlated: () => { /* the shipped default */ },
  bimodal: (c) => { c.population.properties.attM = { shape: 'bimodal', mean: 1, sd: 0.7, min: 0.2, max: 1.8 }; c.population.corr = {}; }
};

function snapshot(eng) {
  const b = eng.bonds;
  let sA = 0, sP = 0;
  for (let s2 = 0; s2 < b.n; s2++) {
    sA += (eng.attM[b.a[s2]] + eng.attM[b.b[s2]]) / 2;
    sP += (eng.bondPM[b.a[s2]] + eng.bondPM[b.b[s2]]) / 2;
  }
  let mA = 0, mP = 0;
  for (let i = 0; i < N; i++) { mA += eng.attM[i]; mP += eng.bondPM[i]; }
  mA /= N; mP /= N;
  const m = eng.metrics();
  return {
    bonds: b.n, meanDegree: +(2 * b.n / N).toFixed(2),
    assortAtt: b.n ? +((sA / b.n) / mA).toFixed(3) : null,
    assortBP: b.n ? +((sP / b.n) / mP).toFixed(3) : null,
    clustersGte3: m.clustersGte3, largestFraction: +m.largestFraction.toFixed(3),
    meanNN: +m.meanNN.toFixed(3), overlapPct: +(m.overlap * 100).toFixed(1),
    formed: b.formed, broken: b.broken
  };
}

function runVariant(name, over) {
  const raw = PE.Params.defaults();
  for (const ph of ['fire', 'earth', 'air', 'water']) { Object.assign(raw.phases[ph], REGIME); }
  raw.schedule.transition = 0;
  raw.count = N;
  const v = PE.Params.validate(raw);
  if (!v.ok) { throw new Error('config invalid: ' + v.errors.join('; ')); }
  over(v.config);
  const eng = new PE.Engine(v.config);
  eng.reset(SEED, N);
  const steps = Math.round(20 / DT);
  const at = {};
  for (let k = 1; k <= steps; k++) {
    eng.substep(eng.t);
    if (eng.t >= 2 && !at.formation) { at.formation = snapshot(eng); }
    if (k === steps) { at.steady = snapshot(eng); }
  }
  const ps = eng.popStats;
  return { variant: name, formation: at.formation, steady: at.steady, cv: { attM: +ps.attM.cv.toFixed(3), bondPM: +ps.bondPM.cv.toFixed(3), repM: +ps.repM.cv.toFixed(3), mass: +ps.mass.cv.toFixed(3) } };
}

const results = [];
for (const [name, over] of Object.entries(VARIANTS)) {
  const r = runVariant(name, over);
  results.push(r);
  console.log('=== ' + name + ' (constant condensation, N=' + N + ', seed ' + SEED + ') ===');
  for (const [when, snap] of [['formation t=2s', r.formation], ['steady t=20s', r.steady]]) {
    console.log('  ' + when + ': deg=' + snap.meanDegree + ' · Aatt=' + snap.assortAtt + ' · Abp=' + snap.assortBP +
      ' · clusters>=3=' + snap.clustersGte3 + ' · largest=' + (snap.largestFraction * 100).toFixed(0) + '%' +
      ' · meanNN=' + snap.meanNN + ' · overlap=' + snap.overlapPct + '%');
  }
  console.log('  realized CV: attM=' + r.cv.attM + ' bondPM=' + r.cv.bondPM + ' repM=' + r.cv.repM + ' mass=' + r.cv.mass);
}

/* gates: AC-1107 assortativity expectation — honestly RED this cycle */
const hetero = results.filter((r) => r.variant !== 'legacy');
const legacy = results.find((r) => r.variant === 'legacy');
const gateHetero = hetero.every((r) => r.formation.assortAtt >= 1.15);
const gateLegacy = Math.abs(legacy.formation.assortAtt - 1) <= 0.10;
console.log('=== GATES (AC-1107) ===');
console.log('  heterogeneous assortativity on attraction >= 1.15 (formation): ' + (gateHetero ? 'GREEN' : 'RED') +
  ' [' + hetero.map((r) => r.variant + '=' + r.formation.assortAtt).join(' ') + ']');
console.log('  homogeneous (legacy) = 1.000 (+-0.10): ' + (gateLegacy ? 'GREEN' : 'RED') + ' [' + legacy.formation.assortAtt + ']');
console.log('  NEGATIVE FINDING (declared): no pair-level assortativity is realized — clamp K<=0.6Q compresses');
console.log('  selectivity, the rel-speed<2 rule anti-selects deep-well pairs, degree cap dominates. M3/M4 scope.');

const report = {
  what: 'M2 population experiments A/F (cycle 011): selective attraction and assortativity — HONEST NEGATIVE',
  date: new Date().toISOString(), regime: REGIME, n: N, seed: SEED,
  measurementTimes: { formation: 2, steady: 20 }, results,
  gates: { heteroAssortAtt: gateHetero, legacyControl: gateLegacy },
  negativeFinding: 'bonded pairs do not assort on attraction (Aatt 0.89-1.00; bimodal anti-assortative 0.89); the direct bondPM channel enriches only ~5% at formation and decays to 1.00 at saturation. Mechanisms: K<=0.6Q clamp, rel-speed<2 anti-selection of deep wells, degree-cap dominance. The integration 4.1/5.3 pathway needs an M3/M4 bonding-rule redesign; gate stays RED until then.',
  verdict: gateHetero && gateLegacy ? 'GREEN' : 'RED'
};
const name = 'POP-' + Admin.DATE() + '-' + Admin.shortHash(JSON.stringify(report)).slice(0, 8) + '.json';
const w = Admin.writeReport(EVID, name, JSON.stringify(report, null, 2));
Admin.appendReservedIndex(EVID, { kind: 'POP', name, verdict: report.verdict, date: report.date });
console.log('report: ' + w.path + (w.refused ? ' (REFUSED — append-only)' : ''));
process.exit(gateHetero && gateLegacy ? 0 : 1);
