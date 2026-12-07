/* Particle Elements — M3/M4 optimizer runner (Node-only CLI; NOT bundled).
 *
 * Runs the evolutionary search (level-1 screening) and then does the ROBUSTNESS
 * validation (level 2, held-out seeds): the best candidate and the current default
 * are both re-measured on seeds NEVER used during the search (§6.4, §10.4). The
 * candidate is only "promising" if it wins on held-out seeds AND keeps every phase
 * above its mandatory floor.
 *
 *   node lab/tools/optimize.mjs --population 10 --generations 6 --valcount 300
 *
 * Traceable, append-only records (§12):
 *   .swhouse/cycles/evidence-010/optimization.jsonl   every candidate, every gen
 *   .swhouse/cycles/evidence-010/best-known.jsonl     historical best (never overwritten)
 *   .swhouse/cycles/evidence-010/opt-<date>-<hash>.json   full run report
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSim, ROOT } from '../tests/loadcore.mjs';
import { evolve, screeningConfig } from './evolve.mjs';
import { instrument } from './instrument.mjs';
import { evaluate } from './fitness.mjs';
import { decode, describe } from './genome.mjs';
import * as Admin from './admin.mjs';

const PE = loadSim();
const EVID = path.join(ROOT, '.swhouse', 'cycles', 'evidence-010');

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  if (i < 0) { return def; }
  const v = process.argv[i + 1];
  return (v === undefined || v.startsWith('--')) ? true : v;
}

const screeningSeeds = String(arg('seeds', '7,42')).split(',').map(Number);
const validationSeeds = String(arg('valseeds', '201,202,203,204,205')).split(',').map(Number);
const valcount = Number(arg('valcount', 300));
const generations = Number(arg('generations', 6));
const population = Number(arg('population', 10));

console.log('=== OPTIMIZATION (level 1 screening) ===');
console.log('population=' + population + ' generations=' + generations + ' screeningSeeds=' + screeningSeeds.join(','));
const t0 = Date.now();
const run = evolve({ population, generations, screeningSeeds, seed: 1234 });
const secs = ((Date.now() - t0) / 1000).toFixed(1);
console.log('evaluated ' + run.evaluated + ' unique candidates in ' + secs + 's');
console.log('screening best total=' + run.best.total.toFixed(3) + '  floorsOk=' + run.best.floorsOk + '  phases=' + JSON.stringify(run.best.phaseScores));
console.log('history:');
run.history.forEach((h) => console.log('  gen ' + h.gen + '  best=' + h.best.toFixed(3) + '  mean=' + h.mean.toFixed(3) + '  diversity=' + h.diversity.toFixed(3) + '  valid=' + h.valid + '/' + population));

/* ---- M4: held-out robustness validation (level 2) ---- */
function validateOn(cfg, seeds, count) {
  const c = JSON.parse(JSON.stringify(cfg)); c.count = count;
  const inst = instrument(c, seeds, { dtSample: 0.5, cycles: 2 });
  const ev = evaluate(inst);
  return { count, seeds, total: ev.total, V: ev.V, E: ev.E, T: ev.T, R: ev.R, D: ev.D, P: ev.P, floorsOk: ev.floorsOk, phaseScores: ev.phaseScores, perSeed: ev.perSeed };
}

const bestCfg = decode(run.best.rawGenome, PE.Params.defaults());
const defaultCfg = PE.Params.validate(PE.Params.defaults()).config;
let validation = null;
if (bestCfg) {
  const best = validateOn(bestCfg, validationSeeds, valcount);
  const base = validateOn(defaultCfg, validationSeeds, valcount);
  validation = { best, base, improvement: best.total - base.total, bestWins: best.total > base.total && best.floorsOk };
  console.log('\n=== HELD-OUT VALIDATION (level 2, seeds ' + validationSeeds.join(',') + ', count ' + valcount + ') ===');
  console.log('candidate: total=' + best.total.toFixed(3) + ' floorsOk=' + best.floorsOk + ' phases=' + JSON.stringify(best.phaseScores) + ' R=' + best.R.toFixed(3));
  console.log('default  : total=' + base.total.toFixed(3) + ' floorsOk=' + base.floorsOk + ' phases=' + JSON.stringify(base.phaseScores) + ' R=' + base.R.toFixed(3));
  console.log('improvement=' + validation.improvement.toFixed(3) + '  candidate wins on held-out seeds: ' + validation.bestWins);
} else {
  console.log('\nWARNING: best genome did not decode to a valid config; no validation run.');
}

/* ---- traceability (append-only) ---- */
fs.mkdirSync(EVID, { recursive: true });
const jsonl = path.join(EVID, 'optimization.jsonl');
run.log.forEach((row) => fs.appendFileSync(jsonl, JSON.stringify(Object.assign({ run: Admin.DATE() + '-' + generations + 'g' + population + 'p', mode: 'screening' }, row)) + '\n', 'utf8'));
if (bestCfg) {
  fs.appendFileSync(path.join(EVID, 'best-known.jsonl'), JSON.stringify({
    run: Admin.DATE() + '-' + generations + 'g' + population + 'p', level: 1,
    screeningTotal: run.best.total, validationTotal: validation.best.total, validationSeeds,
    floorsOk: validation.best.floorsOk, phaseScores: validation.best.phaseScores, genome: run.best.genome
  }) + '\n', 'utf8');
}

const report = {
  tool: 'optimize.mjs', cycle: 10, date: Admin.DATE(), level1: { population, generations, screeningSeeds, evaluated: run.evaluated, seconds: +secs, best: run.best, history: run.history },
  level2: validation ? { validationSeeds, valcount, ...validation, bestGenome: run.best.genome, bestConfig: bestCfg } : null,
  shortlist: run.log.filter((r) => r.gen === generations - 1).sort((a, b) => (b.total || -1e9) - (a.total || -1e9)).slice(0, 5)
};
const body = JSON.stringify(report, null, 1);
const hash = Admin.shortHash(body);
const w = Admin.writeReport(EVID, 'opt-' + Admin.DATE() + '-' + hash + '.json', body);
console.log('\nreport: ' + w.path + (w.refused ? ' (REFUSED — already existed)' : ''));
console.log('trace: ' + jsonl);