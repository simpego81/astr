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
  cwd: ROOT,
  stdio: ['ignore', 'ignore', 'ignore'],
});

let cookie = '';
const get = async (op) => {
  const h = cookie ? { Cookie: cookie } : {};
  const r = await fetch(BASE + '?op=' + op, { headers: h });
  const sc = r.headers.get('set-cookie');
  if (sc) { const m = sc.match(/l3cid=([a-f0-9]{16})/); if (m) { cookie = 'l3cid=' + m[1]; } }
  return r.json();
};
const post = async (op, body) => {
  const h = { 'Content-Type': 'application/json' };
  if (cookie) { h.Cookie = cookie; }
  const r = await fetch(BASE + '?op=' + op, { method: 'POST', headers: h, body: JSON.stringify(body) });
  return { status: r.status, json: await r.json() };
};
const workPost = async (body) => {
  const h = { 'Content-Type': 'application/json' };
  if (cookie) { h.Cookie = cookie; }
  const r = await fetch(BASE + '?op=work', { method: 'POST', headers: h, body: JSON.stringify(body) });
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
  let jobStateKeys = null; let subStateKeys = null; let jobRespBytes = 0;
  for (let i = 0; i < 16; i++) {
    const r = await get('job&v=3');
    if (!r.job) { if (r.stopped) { break; } await wait(30); continue; }
    const job = r.job;
    if (!jobStateKeys) { jobStateKeys = Object.keys(r.state).sort(); jobRespBytes = JSON.stringify(r).length; }
    const result = L3.Fitness.evaluate(job.genes, job.cfg);   /* REAL physics, the same engine as the page */
    real++;
    /* Cycle 032: exactly the shape the page sends — the per-seed projection only. The aggregate is
     * recomputed by the server, so sending it (cycle 031) was wasted traffic. */
    const sr = await post('submit', { jobId: job.jobId, perSeed: result.perSeed });
    if (!subStateKeys && sr.json.state) { subStateKeys = Object.keys(sr.json.state).sort(); }
    if (sr.json.ok && sr.json.accepted) { accepted++; }
    else { rejected++; console.log('  rejected: ' + JSON.stringify(sr.json).slice(0, 200)); }
    if (sr.json.state && sr.json.state.stopped) { break; }
  }

  const st = (await get('state')).data;
  ok('a real engine result passes the PHP validator every time', accepted > 0 && rejected === 0, 'accepted=' + accepted + ' rejected=' + rejected);
  ok('the delivered results advanced the shared run', st.evaluations > 0, 'ev=' + st.evaluations + ' gen=' + st.gen);
  ok('the run is coherent (best score in [0,1])', st.gen >= 0 && (st.best === null || (st.best.score >= 0 && st.best.score <= 1)));
  ok('the run reaches its budget stop', st.stopped === 'budget', 'stopped=' + st.stopped);
  ok('a job answer carries the 5-field state, not the history',
    jobStateKeys !== null && JSON.stringify(jobStateKeys) === JSON.stringify(['best', 'budget', 'contributors', 'evaluations', 'gen']),
    JSON.stringify(jobStateKeys));
  ok('a submit answer carries the 5-field state too', subStateKeys !== null &&
    JSON.stringify(subStateKeys) === JSON.stringify(['best', 'budget', 'contributors', 'evaluations', 'gen']), JSON.stringify(subStateKeys));
  ok('the whole job answer stays small (no history: < 900 B)', jobRespBytes > 0 && jobRespBytes < 900, jobRespBytes + ' B');
  const full = (await get('state&full=1')).data;
  ok('the dashboard can still ask for the history explicitly', Array.isArray(full.history) && !Array.isArray(st.history));
  const pop = (await get('population')).data;
  ok('op=population answers with the individuals of the current generation',
    pop && Array.isArray(pop.individuals) && pop.individuals.length === pop.popSize && pop.individuals.length > 0,
    pop ? 'rows=' + pop.individuals.length + ' popSize=' + pop.popSize : 'missing');
  ok('op=population carries the gene intervals (the page scales its bars from them)',
    pop && Array.isArray(pop.geneSpec) && pop.geneSpec.length > 0 && 'min' in pop.geneSpec[0]);
  ok('op=population never carries the history',
    pop && pop.history === undefined && pop.individuals.every((r) => r.perSeed === undefined));
  ok('the population is marked by the real state of each individual',
    pop && pop.individuals.every((r) => ['scored', 'leased', 'pending'].includes(r.status)) &&
      pop.individuals.some((r) => r.status === 'scored'));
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
