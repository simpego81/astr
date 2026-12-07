/* Particle Elements — M1 baseline (Node-only CLI; NOT bundled into the page).
 *
 * Produces a REPRODUCIBLE baseline of the full cycle: the config is serialised,
 * the seed set and the source version are recorded, and per-phase / per-transition
 * indicators are measured and aggregated. It also emits a quantitative DEFECT
 * report (which criteria fail, in which phase) as the "what does not work" half of
 * the visual protocol (spec M1–M2 / §16.4).
 *
 *   node lab/tools/baseline.mjs [--seeds 1,2,3] [--count 500] [--config file.json] [--dtSample 0.5]
 *
 * Reports are APPEND-ONLY in .swhouse/cycles/evidence-010/ (M0-11).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSim, ROOT, SIM_ORDER } from '../tests/loadcore.mjs';
import { instrument } from './instrument.mjs';
import { evaluate, evaluateSeed } from './fitness.mjs';
import * as Admin from './admin.mjs';

const PE = loadSim();
const EVID = path.join(ROOT, '.swhouse', 'cycles', 'evidence-010');

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  if (i < 0) { return def; }
  const v = process.argv[i + 1];
  return (v === undefined || v.startsWith('--')) ? true : v;
}

function sourceHash() {
  const parts = SIM_ORDER.map((rel) => rel + ':' + fs.readFileSync(path.join(ROOT, rel), 'utf8'));
  return Admin.shortHash(parts.join('\n'));
}

function loadConfig() {
  const cf = arg('config', null);
  if (cf && cf !== true) { return JSON.parse(fs.readFileSync(cf, 'utf8')); }
  return PE.Params.defaults();
}

/* Map a low sub-criterion to a candidate cause (calibration vs model). */
const HINT = {
  expansion: 'Fuoco non si espande: rivedere kRep/noise della fase Fuoco (calibrazione).',
  dispersion: 'Fuoco non disperde: attrazione residua o damping troppo alto (calibrazione).',
  agitation: 'Fuoco troppo fermo: alzare noise (calibrazione).',
  runaway: 'Fuoco perde particelle: pareti/kRep (calibrazione) o fuga non voluta (modello).',
  contraction: 'Terra non condensa: alzare kAtt o abbassare noise (calibrazione).',
  clustering: 'Terra non aggrega in cluster: bondForm/rForm (calibrazione).',
  bonding: 'Terra non forma legami: bondForm (calibrazione).',
  slowing: 'Terra non rallenta: alzare damping (calibrazione).',
  mobility: 'Aria: cluster immobili: serve flusso/selezione piu espressivi (possibile modello, §8B).',
  coherence: 'Aria: movimento incoerente: trasferimento del moto via legami debole (possibile modello, §8B).',
  churn: 'Aria: nessun ricambio di legami: bondForm/bondBreak (calibrazione).',
  align: 'Aria: assenza di trasferimento del moto: legami elastici (possibile modello, §8B).',
  connectivity: 'Acqua: rete poco connessa: riformazione legami (calibrazione).',
  persistence: 'Acqua: legami effimeri: bondBreak/bondForm (calibrazione).',
  lowChurn: 'Acqua: rete instabile: ridurre rotture (calibrazione).',
  microMotion: 'Acqua congelata o troppo viva: damping/bondK (calibrazione).',
  deformation: 'Acqua rigida come griglia: legami troppo rigidi o stress assente (possibile modello, §8B).'
};

/* 'frozen'/'rigid' are 0/1 flags (0 = healthy); they are NOT quality scores, so
 * they must never appear in the "failing criteria" list. */
const FLAGS = new Set(['frozen', 'rigid']);
function diagnosis(entry, count) {
  const ev = evaluateSeed(entry, count, undefined);
  const rows = [];
  ['fire', 'earth', 'air', 'water'].forEach((n) => {
    const parts = ev.phases[n].parts;
    Object.keys(parts).forEach((k) => {
      if (FLAGS.has(k)) { return; }
      if (typeof parts[k] === 'number' && parts[k] < 0.5) {
        rows.push({ phase: n, criterion: k, value: +parts[k].toFixed(3), hint: HINT[k] || '' });
      }
    });
  });
  return { phaseScores: ev.phaseScores, failing: rows, total: ev.total };
}

const seeds = String(arg('seeds', '1,2,3')).split(',').map(Number);
const count = Number(arg('count', 500));
const dtSample = Number(arg('dtSample', 0.5));
const raw = loadConfig();
const v = PE.Params.validate(raw);
if (!v.ok) { console.error('config non valida: ' + v.errors.join('; ')); process.exit(2); }
const cfg = v.config;
cfg.count = count;

const inst = instrument(cfg, seeds, { dtSample, cycles: 2 });
const ev = evaluate(inst);
const perSeedDiag = inst.perSeed.map((e) => ({ seed: e.seed, nan: e.nan, ...diagnosis(e, count) }));

console.log('=== BASELINE (dt=1/' + Math.round(1 / PE.Engine.getDt()) + ', count=' + count + ', seeds=' + seeds.join(',') + ') ===');
console.log('fitness total=' + ev.total.toFixed(3) + '  V=' + ev.V.toFixed(3) + ' E=' + ev.E.toFixed(3) + ' T=' + ev.T.toFixed(3) + ' R=' + ev.R.toFixed(3) + ' D=' + ev.D.toFixed(3) + ' P=' + ev.P.toFixed(3));
console.log('phaseScores ' + JSON.stringify(ev.phaseScores) + '  floorsOk=' + ev.floorsOk);
perSeedDiag.forEach((d) => {
  console.log('seed ' + d.seed + ': ' + (!d.failing.length ? 'nessun criterio sotto 0.5' : d.failing.length + ' criteri sotto 0.5'));
  d.failing.forEach((f) => console.log('   [' + f.phase + '] ' + f.criterion + '=' + f.value + '  -> ' + f.hint));
});

const summary = {
  tool: 'baseline.mjs', level: 1, cycle: 10, date: Admin.DATE(),
  version: { sourceHash: sourceHash(), engineVersion: cfg.engineVersion, schema: cfg.schema, dt: PE.Engine.getDt() },
  seeds, count, dtSample, config: cfg, fitness: ev, diagnosis: perSeedDiag
};
const body = JSON.stringify(summary, null, 1);
const hash = Admin.shortHash(body);
const w = Admin.writeReport(EVID, 'baseline-' + Admin.DATE() + '-' + hash + '.json', body);
console.log('\nreport: ' + w.path + (w.refused ? ' (REFUSED — already existed)' : ''));
console.log('sourceHash ' + summary.version.sourceHash);
process.exit(ev.floorsOk ? 0 : 1);