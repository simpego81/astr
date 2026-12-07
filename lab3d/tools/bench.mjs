/* Lab3D - permanent performance bench (cycle 023, T6 of the D-022-SCALE plan).
 *
 * Measures ms/substep of the current engine against the frozen reference (tests/ref/engine-ref.js),
 * interleaved in the SAME session (ratios, not absolute times, are the result), in two states:
 *   cold = the first `--cold` substeps from the initial state (no bonds)
 *   warm = after `--warm` substeps (default 1440 = 6 s simulated), when bonds exist and the cost doubles.
 * Reports median, min, max over --reps repetitions, heapUsed, and the log-log scale exponent.
 *
 *   node lab3d/tools/bench.mjs [--n 200,1000,2000,5000] [--reps 5] [--steps 240] [--warm 1440] [--cold 120] [--noref]
 *                              [--out .swhouse/cycles/evidence-023/bench.json]
 */
import fs from 'node:fs';
import path from 'node:path';
import { loadL3, loadRefEngine, loadCurEngine, ROOT } from '../tests/load.mjs';

const L3 = loadL3();
function arg(name, def) { const i = process.argv.indexOf('--' + name); if (i < 0) { return def; } const v = process.argv[i + 1]; return (v === undefined || v.startsWith('--')) ? true : v; }
const NS = String(arg('n', '200,1000,2000,5000')).split(',').map(Number);
const REPS = Number(arg('reps', 5)), STEPS = Number(arg('steps', 240)), WARM = Number(arg('warm', 1440)), COLD = Number(arg('cold', 120));
const NOREF = !!arg('noref', false);
const OUT = arg('out', null);
const G = L3.Genome.PRESETS.C15B;
const boxFor = (n) => 12 * Math.cbrt(n / 200);
const now = () => performance.now();
const med = (a) => { const s = a.slice().sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

const kinds = NOREF ? { cur: loadCurEngine() } : { ref: loadRefEngine(), cur: loadCurEngine() };

function once(Eng, n, seed) {
  const e = new Eng(G, { seed, n, box: boxFor(n) });
  let t = now(); for (let s = 0; s < COLD; s++) { e.substep(); } const cold = (now() - t) / COLD;
  for (let s = COLD; s < WARM; s++) { e.substep(); }
  t = now(); for (let s = 0; s < STEPS; s++) { e.substep(); } const warm = (now() - t) / STEPS;
  return { cold, warm, bonds: e.bondCount() };
}

/* JIT warm-up for each kind, outside the measurement */
for (const k in kinds) { once(kinds[k], 200, 99); }

const rows = [];
for (const n of NS) {
  const acc = {}; for (const k in kinds) { acc[k] = { cold: [], warm: [], bonds: [], heap: [] }; }
  for (let r = 0; r < REPS; r++) {
    for (const k in kinds) {
      if (globalThis.gc) { globalThis.gc(); }
      const x = once(kinds[k], n, 11 + r);
      acc[k].cold.push(x.cold); acc[k].warm.push(x.warm); acc[k].bonds.push(x.bonds); acc[k].heap.push(process.memoryUsage().heapUsed / 1e6);
    }
  }
  const row = { n };
  for (const k in kinds) {
    const a = acc[k];
    row[k] = { cold: { med: med(a.cold), min: Math.min(...a.cold), max: Math.max(...a.cold) }, warm: { med: med(a.warm), min: Math.min(...a.warm), max: Math.max(...a.warm) },
      bondsMed: med(a.bonds), heapMB: Math.round(med(a.heap)) };
  }
  if (kinds.ref) { row.speedup = { cold: row.ref.cold.med / row.cur.cold.med, warm: row.ref.warm.med / row.cur.warm.med }; }
  rows.push(row);
  console.log(JSON.stringify(row, (kk, v) => (typeof v === 'number' ? +v.toFixed(3) : v)));
}
function slope(pts) { const xs = pts.map((p) => Math.log(p[0])), ys = pts.map((p) => Math.log(p[1])); const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
  let num = 0, den = 0; for (let i = 0; i < xs.length; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) ** 2; } return num / den; }
const exps = {};
for (const k in kinds) { if (rows.length >= 2) { exps[k] = { cold: +slope(rows.map((r) => [r.n, r[k].cold.med])).toFixed(3), warm: +slope(rows.map((r) => [r.n, r[k].warm.med])).toFixed(3) }; } }
console.log('scale exponents (log-log of ms/substep vs N):', JSON.stringify(exps));
if (OUT) { const f = path.isAbsolute(OUT) ? OUT : path.join(ROOT, OUT); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify({ node: process.version, reps: REPS, steps: STEPS, warm: WARM, cold: COLD, rows, exps }, null, 1)); }
