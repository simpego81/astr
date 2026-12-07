/* AC-1207 (ledger residual with planets) + AC-1208 (cost planetary vs legacy). Cycle 012.
 * Run from repo root: node .swhouse/cycles/evidence-012/planet-cost-ledger.mjs */
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
const { loadSim } = await import(pathToFileURL(process.cwd() + '/lab/tests/loadcore.mjs').href);
const PE = loadSim();
const DT = PE.Engine.getDt();
const N = 500, SECONDS = 20, REPS = 7;

function make(mode, seed, extra) {
  const raw = PE.Params.defaults(); raw.count = N; raw.seed = seed; raw.population = { mode: 'dist' };
  if (mode === 'planetary') { raw.planets = extra || {}; }
  const v = PE.Params.validate(raw); if (!v.ok) { throw new Error(v.errors.join('; ')); }
  const eng = new PE.Engine(v.config); eng.reset(seed, N); return eng;
}

const out = { tool: 'planet-cost-ledger.mjs', cycle: 12, date: new Date().toISOString(), node: process.version, N, SECONDS, cost: [], ledger: [] };

/* cost: warm-up 3 s then time 12 s, alternating order to limit drift */
function timeRun(mode) {
  const eng = make(mode, 7);
  const warm = Math.round(3 / DT), steps = Math.round(12 / DT);
  for (let k = 0; k < warm; k++) { eng.substep(eng.t); }
  const t0 = process.hrtime.bigint();
  for (let k = 0; k < steps; k++) { eng.substep(eng.t); }
  return Number(process.hrtime.bigint() - t0) / 1e6 / steps;
}
for (let r = 0; r < REPS; r++) {
  const order = r % 2 === 0 ? ['legacy', 'planetary'] : ['planetary', 'legacy'];
  const row = {};
  for (const m of order) { row[m] = +timeRun(m).toFixed(4); }
  row.ratio = +(row.planetary / row.legacy).toFixed(3);
  out.cost.push(row);
  console.log('cost rep', r, JSON.stringify(row));
}
const ratios = out.cost.map((c) => c.ratio).sort();
out.costMedianRatio = ratios[1];
console.log('AC-1208 median ratio planetary/legacy =', out.costMedianRatio, '(calibration <= 1.5)');

/* ledger: residual over the run, planetary vs legacy, with and without M/T */
function ledgerRun(label, mode, extra) {
  const eng = make(mode, 7, extra);
  PE.Ledger.zero(eng.ledger);
  const E0 = PE.Ledger.energy(eng);
  const steps = Math.round(SECONDS / DT);
  let acc = 0, cnt = 0;
  for (let k = 0; k < steps; k++) { eng.substep(eng.t); }
  const E1 = PE.Ledger.energy(eng);
  const meanKE = eng.metrics().meanKE;
  const res = PE.Ledger.residual(E0, E1, eng.ledger, Math.max(1, Math.abs(E0 + E1) / 2));
  const a = eng.ledger;
  const r = { label, relative: +res.relative.toFixed(4), residual: +res.residual.toFixed(3), delta: +res.delta.toFixed(3), planet: +a.planet.toFixed(3), mom: +a.mom.toFixed(3), tang: +a.tang.toFixed(3), clamps: +a.clamps.toFixed(3), regia: +a.regia.toFixed(3), safetyVmax: eng.safety.vmaxClamps };
  out.ledger.push(r); console.log('ledger', JSON.stringify(r));
}
ledgerRun('legacy', 'legacy');
ledgerRun('planetary kM=kT=0', 'planetary', {});
ledgerRun('planetary kM=2 kT=1', 'planetary', { kM: 2, kT: 1 });
fs.writeFileSync('.swhouse/cycles/evidence-012/planet-cost-ledger-' + out.date.slice(0, 10) + '.json', JSON.stringify(out, null, 1));


