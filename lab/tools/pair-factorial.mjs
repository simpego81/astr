/* G-M1a factorial experiment (AC-1201). Cycle 012.
 *
 * 2×2: SIGN {as-is (engine inverts forces.js), corrected} × PROFILE
 * {discontinuous (current), continuous (attraction null at r0 and rc)}.
 * The variants are patches applied IN MEMORY to PE.Forces.pairForce; `lab/` is
 * NOT modified. Forces are written in the ENGINE convention (f > 0 pushes the
 * pair together, because the engine does ax[i] += dx·f/d).
 *
 * Run: node lab/tools/pair-factorial.mjs [--seed 7] [--n 300] [--seconds 46]
 * Writes a JSON report to .swhouse/cycles/evidence-012/pair-factorial-<date>.json
 */
import { loadSim, ROOT } from '../tests/loadcore.mjs';
import fs from 'node:fs';
import path from 'node:path';

const PE = loadSim();
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i >= 0 ? process.argv[i + 1] : d; };
const SEED = Number(arg('seed', 7));
const N = Number(arg('n', 300));
const SECONDS = Number(arg('seconds', 46));
const DT = PE.Engine.getDt();

/* --- force variants, in the engine's sign convention (f>0 = toward) --- */
function fAsIs(r, r0, rc, kR, kA) { if (r < r0) { return kR * (r0 - r) / r0; } const u = (r - r0) / (rc - r0); return u >= 1 ? 0 : -kA * (1 - u); }
function fCorrected(r, r0, rc, kR, kA) { if (r < r0) { return -kR * (r0 - r) / r0; } const u = (r - r0) / (rc - r0); return u >= 1 ? 0 : kA * (1 - u); }
function fContAsIs(r, r0, rc, kR, kA) { if (r < r0) { return kR * (r0 - r) / r0; } const u = (r - r0) / (rc - r0); return u >= 1 ? 0 : -kA * Math.sin(Math.PI * u); }
function fContCorrected(r, r0, rc, kR, kA) { if (r < r0) { return -kR * (r0 - r) / r0; } const u = (r - r0) / (rc - r0); return u >= 1 ? 0 : kA * Math.sin(Math.PI * u); }

const ORIG_FORCE = PE.Forces.pairForce, ORIG_POT = PE.Forces.pairPotential;
function install(fn) { PE.Forces.pairForce = function (r, r0, rc, kR, kA, ex) { return fn(r, r0, rc, kR, kA, ex); }; }
function restore() { PE.Forces.pairForce = ORIG_FORCE; PE.Forces.pairPotential = ORIG_POT; }

function runOnce() {
  const raw = PE.Params.defaults(); raw.count = N; raw.seed = SEED; raw.population = { mode: 'dist' };
  const v = PE.Params.validate(raw); if (!v.ok) { throw new Error(v.errors.join('; ')); }
  const eng = new PE.Engine(v.config); eng.reset(SEED, N);
  const det = PE.Detector.create();
  const per = Math.round(0.25 / DT), phLen = Math.round(SECONDS / DT);
  const windows = {}; /* phase name -> {labels, metrics} */
  let escaperSeen = false;
  for (let k = 1; k <= phLen; k++) {
    eng.substep(eng.t);
    if (eng.safety.escaped > 0) { escaperSeen = true; }
    if (k % per === 0) {
      const d = PE.Detector.observe(det, eng);
      const ph = eng.phase.at(eng.t).name;
      (windows[ph] || (windows[ph] = { labels: {}, n: 0 })).labels[d.label === null ? 'null' : d.label] = ((windows[ph] || {}).labels[d.label === null ? 'null' : d.label] || 0) + 1;
      windows[ph].n++;
    }
  }
  const m = eng.metrics();
  const E0 = 0, acc = eng.ledger;
  return { overlap: +m.overlap.toFixed(3), meanNN: +m.meanNN.toFixed(3), rgRatio: +m.rgRatio.toFixed(3), bonds: m.bonds, meanKE: +m.meanKE.toFixed(2), escapeSeen: escaperSeen, windows };
}
function summarize(w) {
  const out = {};
  for (const ph of Object.keys(w)) { const L = w[ph].labels; let top = '-', tv = 0, tot = 0; for (const k in L) { tot += L[k]; if (L[k] > tv) { tv = L[k]; top = k; } } out[ph] = top + ' ' + Math.round(100 * tv / (tot || 1)) + '%'; }
  return out;
}

const variants = [
  ['as-is sign / discontinuous', fAsIs],
  ['corrected sign / discontinuous', fCorrected],
  ['as-is sign / continuous', fContAsIs],
  ['corrected sign / continuous', fContCorrected]
];
const report = { tool: 'pair-factorial.mjs', cycle: 12, date: new Date().toISOString(), seed: SEED, n: N, seconds: SECONDS, results: [] };
for (const [name, fn] of variants) {
  install(fn);
  const r = runOnce();
  restore();
  report.results.push({ variant: name, overlap: r.overlap, meanNN: r.meanNN, rgRatio: r.rgRatio, bonds: r.bonds, meanKE: r.meanKE, escapeSeen: r.escapeSeen, phaseLabels: summarize(r.windows) });
  console.log(name.padEnd(34), 'overlap=' + r.overlap.toFixed(2), 'meanNN=' + r.meanNN.toFixed(2), 'rgRatio=' + r.rgRatio.toFixed(2), 'bonds=' + String(r.bonds).padStart(4), '| labels', JSON.stringify(summarize(r.windows)));
}
const EVID = path.join(ROOT, '.swhouse/cycles/evidence-012');
fs.writeFileSync(path.join(EVID, 'pair-factorial-' + report.date.slice(0, 10) + '.json'), JSON.stringify(report, null, 1));
console.log('written: evidence-012/pair-factorial-' + report.date.slice(0, 10) + '.json');
