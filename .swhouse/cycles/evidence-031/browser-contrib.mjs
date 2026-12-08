/* Browser verification of the shared-run contributor (cycle 031). Serves the PUBLISHED dist/ with
 * `php -S` and drives lab3d.html#contribuisci in a REAL browser engine (Firefox/Playwright): the page
 * must fetch jobs, compute them with its own workers and deliver them, and the shared run must advance.
 *
 *   node .swhouse/cycles/evidence-031/browser-contrib.mjs
 * PW_DIR defaults to %TEMP%/opencode/pw.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST = path.join(ROOT, 'dist');
const PW = process.env.PW_DIR || path.join(os.tmpdir(), 'opencode', 'pw');
const require = createRequire(path.join(PW, 'package.json'));
const { firefox } = require('playwright');

function phpBin() {
  if (process.env.PHP) { return process.env.PHP; }
  const t = process.env.TEMP || process.env.TMP || '';
  const p = path.join(t, 'opencode', 'php83', 'bin', 'php.exe');
  return fs.existsSync(p) ? p : 'php';
}

const PORT = Number(process.env.PORT || 8794);
const BASE = 'http://127.0.0.1:' + PORT;
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'lab3d-browser-'));
const runCfg = { popSize: 4, topK: 2, budget: 8, seed: 3,
  fidelity: { n: 48, t: 4, seeds: [11], minCycle: 1 },
  validation: { n: 48, t: 4, seeds: [11, 22], minCycle: 1 } };

const child = spawn(phpBin(), ['-S', '127.0.0.1:' + PORT, '-t', DIST],
  { env: { ...process.env, LAB3D_DATA_DIR: DATA, LAB3D_RUN: JSON.stringify(runCfg) }, stdio: ['ignore', 'ignore', 'ignore'] });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const getState = async () => { try { return (await (await fetch(BASE + '/api/api.php?op=state')).json()).data; } catch (e) { return null; } };

const lines = [];
let fail = 0;
const check = (ok, msg) => { lines.push((ok ? 'PASS' : 'FAIL') + '  ' + msg); if (!ok) { fail++; } };

let browser = null;
try {
  let up = false;
  for (let i = 0; i < 60 && !up; i++) { try { up = (await (await fetch(BASE + '/api/api.php?op=health')).json()).ok === true; } catch (e) { /* wait */ } if (!up) { await wait(200); } }
  check(up, 'the PHP server serves dist/ (job endpoint answers)');
  if (!up) { throw new Error('server did not start'); }

  const before = await getState();
  browser = await firefox.launch({ headless: true });
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') { errs.push(m.text()); } });

  await page.goto(BASE + '/lab3d.html#contribuisci&workers=2', { waitUntil: 'domcontentloaded', timeout: 60000 });
  const hasContrib = await page.waitForFunction(() => !!globalThis.__contrib, null, { timeout: 30000 }).then(() => true).catch(() => false);
  check(hasContrib, 'the contributor mode starts (window.__contrib present)');

  const asText = await page.evaluate(() => { const e = document.querySelector('.contrib-stats'); return e ? e.textContent : ''; }).catch(() => '');
  check(/Consegnate/.test(asText), 'the contributor shows its own counters (' + (asText || 'none') + ')');

  let info = null;
  for (let i = 0; i < 120; i++) { info = await page.evaluate(() => globalThis.__contrib && globalThis.__contrib.info()).catch(() => null); if (info && info.done >= 6) { break; } await wait(500); }
  check(info && info.done >= 1, 'the browser delivered results (done=' + (info ? info.done : 'null') + ')');
  check(info && info.rejected === 0, 'no result was rejected (rejected=' + (info ? info.rejected : 'null') + ')');

  const after = await getState();
  check(after && after.oracleSize >= 4, 'the shared run recorded the delivered proofs (oracle=' + (after && after.oracleSize) + ')');
  check(after && after.evaluations > 0, 'a full screening phase advanced the run (ev ' + (before && before.evaluations) + ' -> ' + (after && after.evaluations) + ')');
  check(after && after.contributors >= 1, 'a contributor is counted server-side (' + (after && after.contributors) + ')');
  check(!errs.some((e) => /connect-src|script-src|worker-src/.test(e)), 'no connect/script/worker CSP violation in the browser');
  lines.push('INFO  page errors: ' + (errs.length ? errs.slice(0, 3).join(' | ') : 'none'));
  lines.push('INFO  state after: gen=' + (after && after.gen) + ' ev=' + (after && after.evaluations) + ' best=' + (after && after.best ? after.best.score.toFixed(4) : 'null'));
} finally {
  if (browser) { await browser.close().catch(() => {}); }
  child.kill();
  try { fs.rmSync(DATA, { recursive: true, force: true }); } catch (e) { /* ignore */ }
}

lines.forEach((l) => console.log(l));
console.log('--- browser contributor: ' + lines.filter((l) => l.startsWith('PASS')).length + ' PASS / ' + fail + ' FAIL ---');
process.exit(fail ? 1 : 0);
