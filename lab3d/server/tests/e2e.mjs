/* Lab3D server — end-to-end test (cycle 031): a REAL browser-engine result delivered to the REAL
 * PHP endpoint. It starts `php -S`, asks for jobs, computes each one with the very same L3 engine the
 * browser uses (exact-v1, in Node), submits it and checks that the PHP validator accepts it and the
 * shared run advances. This is the proof that client and server agree on the fitness arithmetic.
 *
 *   node lab3d/server/tests/e2e.mjs            # uses PHP from PATH or %TEMP%/opencode/php83
 *   PHP=C:\php\php.exe node lab3d/server/tests/e2e.mjs
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadL3 } from '../../tests/load.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const API_DIR = path.join(ROOT, 'lab3d', 'server', 'api');
const L3 = loadL3();

function phpBin() {
  if (process.env.PHP) { return process.env.PHP; }
  const t = process.env.TEMP || process.env.TMP || '';
  const p = path.join(t, 'opencode', 'php83', 'bin', 'php.exe');
  return fs.existsSync(p) ? p : 'php';
}

const PORT = Number(process.env.PORT || 8791);
const BASE = 'http://127.0.0.1:' + PORT + '/api.php';
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'lab3d-e2e-'));
const runCfg = { popSize: 4, topK: 2, budget: 12, seed: 3,
  fidelity: { n: 48, t: 4, seeds: [11], minCycle: 1 },
  validation: { n: 48, t: 4, seeds: [11, 22], minCycle: 1 } };

const child = spawn(phpBin(), ['-S', '127.0.0.1:' + PORT, '-t', API_DIR], {
  env: { ...process.env, LAB3D_DATA_DIR: DATA, LAB3D_RUN: JSON.stringify(runCfg) },
  stdio: ['ignore', 'ignore', 'ignore'],
});

const get = async (op) => (await fetch(BASE + '?op=' + op)).json();
const post = async (op, body) => {
  const r = await fetch(BASE + '?op=' + op, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, json: await r.json() };
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let pass = 0; let fail = 0;
const ok = (label, cond, detail = '') => { console.log((cond ? 'PASS  ' : 'FAIL  ') + label + (detail ? '   [' + detail + ']' : '')); if (cond) { pass++; } else { fail++; } };

try {
  let up = false;
  for (let i = 0; i < 60 && !up; i++) {
    try { const h = await get('health'); up = !!(h && h.ok); } catch (e) { /* not up yet */ }
    if (!up) { await wait(200); }
  }
  ok('the PHP endpoint answers op=health', up);
  if (!up) { throw new Error('server did not start'); }

  let accepted = 0; let rejected = 0; let real = 0;
  for (let i = 0; i < 16; i++) {
    const r = await get('job');
    if (!r.job) { if (r.stopped) { break; } await wait(30); continue; }
    const job = r.job;
    const result = L3.Fitness.evaluate(job.genes, job.cfg);   /* REAL physics, the same engine as the page */
    real++;
    const sr = await post('submit', { jobId: job.jobId, result });
    if (sr.json.ok && sr.json.accepted) { accepted++; }
    else { rejected++; console.log('  rejected: ' + JSON.stringify(sr.json).slice(0, 200)); }
    if (sr.json.state && sr.json.state.stopped) { break; }
  }

  const st = (await get('state')).data;
  ok('a real engine result passes the PHP validator every time', accepted > 0 && rejected === 0, 'accepted=' + accepted + ' rejected=' + rejected);
  ok('the delivered results advanced the shared run', st.evaluations > 0, 'ev=' + st.evaluations + ' gen=' + st.gen);
  ok('the run is coherent (best score in [0,1])', st.gen >= 0 && (st.best === null || (st.best.score >= 0 && st.best.score <= 1)));
  ok('the run reaches its budget stop', st.stopped === 'budget', 'stopped=' + st.stopped);
  const exp = (await get('export')).data;
  const oracleN = exp && exp.oracle ? Object.keys(exp.oracle).length : 0;
  ok('the registro exports a non-empty oracle', oracleN > 0, 'oracle=' + oracleN);
  ok('a contributor is counted', st.contributors >= 1, 'contributors=' + st.contributors);
} finally {
  child.kill();
  try { fs.rmSync(DATA, { recursive: true, force: true }); } catch (e) { /* ignore */ }
}
console.log('\n--- lab3d server e2e: ' + pass + ' PASS / ' + fail + ' FAIL ---');
process.exit(fail === 0 ? 0 : 1);
