/* Cycle 032 — browser profile of the contributor page over time (diagnosis and, later, verification).
 * Serves dist/ with `php -S`, opens the contributor page in a REAL browser engine (Firefox/Playwright)
 * and records, in time windows: the latency and size of every API exchange, the time the browser spends
 * computing a job, the cadence of the frames on the main thread, how fast the scene advances, and the
 * memory of the browser processes. Nothing in the page is modified: the probes are injected from outside.
 *
 *   node .swhouse/cycles/evidence-032/browser-profile.mjs [--minutes 6] [--url lab3d.html#contribuisci]
 *        [--tag before] [--window 30] [--run '{"popSize":16}'] [--viewport 1280x720]
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const DIST = path.join(ROOT, 'dist');
const PW = process.env.PW_DIR || path.join(os.tmpdir(), 'opencode', 'pw');
const require = createRequire(path.join(PW, 'package.json'));
const { firefox } = require('playwright');

function arg(name, def) { const i = process.argv.indexOf('--' + name); return i < 0 ? def : process.argv[i + 1]; }
const MINUTES = Number(arg('minutes', 6));
const PAGE = String(arg('url', 'lab3d.html#contribuisci'));
const TAG = String(arg('tag', 'before'));
const WINDOW = Number(arg('window', 30));
const RUN = arg('run', null);
const VIEW = String(arg('viewport', '1280x720')).split('x').map(Number);
const PORT = Number(arg('port', 8796));
const BASE = 'http://127.0.0.1:' + PORT;

function phpBin() {
  if (process.env.PHP) { return process.env.PHP; }
  const p = path.join(process.env.TEMP || process.env.TMP || '', 'opencode', 'php83', 'bin', 'php.exe');
  return fs.existsSync(p) ? p : 'php';
}
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'lab3d-profile-'));
const env = { ...process.env, LAB3D_DATA_DIR: DATA };
if (RUN) { env.LAB3D_RUN = RUN; }
const child = spawn(phpBin(), ['-S', '127.0.0.1:' + PORT, '-t', DIST], { env, stdio: ['ignore', 'ignore', 'ignore'] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* memory of every firefox process (the page lives in one of them): coarse, but it is the only
 * memory figure available without a debugging protocol on this machine */
function firefoxMemMB() {
  try {
    const out = execFileSync('powershell', ['-NoProfile', '-Command',
      "(Get-Process firefox -ErrorAction SilentlyContinue | Measure-Object WorkingSet64 -Sum).Sum"], { encoding: 'utf8' });
    return Math.round(Number(out.trim() || 0) / 1048576);
  } catch (e) { return null; }
}

const probes = () => {
  const P = (globalThis.__probe = { t0: performance.now(), net: [], frames: [], lastFrame: 0 });
  const realFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = function (url, init) {
    const t = performance.now();
    const op = (/[?&]op=([a-z]+)/.exec(String(url)) || [])[1] || '?';
    const reqBytes = init && init.body ? String(init.body).length : 0;
    return realFetch(url, init).then((r) => r.clone().text().then((txt) => {
      P.net.push({ op, at: t - P.t0, ms: performance.now() - t, reqBytes, respBytes: txt.length });
      return r;
    }));
  };
  const tick = (now) => { if (P.lastFrame) { P.frames.push([now - P.t0, now - P.lastFrame]); } P.lastFrame = now; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
};

const q = (arr, p) => { if (!arr.length) { return null; } const s = arr.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const mean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
const f1 = (x) => (x === null || x === undefined ? '—' : Number(x).toFixed(1));

let browser = null;
const rows = [];
const lines = [];
try {
  let up = false;
  for (let i = 0; i < 60 && !up; i++) { try { up = (await (await fetch(BASE + '/api/api.php?op=health')).json()).ok === true; } catch (e) { /* wait */ } if (!up) { await wait(200); } }
  if (!up) { throw new Error('php server did not start'); }

  browser = await firefox.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: VIEW[0], height: VIEW[1] } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') { errs.push(m.text()); } });
  await page.addInitScript(probes);
  await page.goto(BASE + '/' + PAGE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const hc = await page.evaluate(() => navigator.hardwareConcurrency);
  lines.push('page=' + PAGE + '  viewport=' + VIEW.join('x') + '  hardwareConcurrency=' + hc + '  minutes=' + MINUTES + '  window=' + WINDOW + 's');
  lines.push(['win', 't(s)', 'jobs', 'job ms', 'submit ms', 'compute ms', 'job B', 'sub req B', 'sub resp B', 'frame ms', 'frame p95', 'sim s/s', 'ff MB'].join('\t'));

  let netSeen = 0, frameSeen = 0, lastSim = null, lastAt = null;
  const end = Date.now() + MINUTES * 60000;
  for (let w = 0; Date.now() < end; w++) {
    await wait(WINDOW * 1000);
    const snap = await page.evaluate(([n0, f0]) => {
      const P = globalThis.__probe;
      const m = document.querySelector('.metrics');
      const sim = m ? Number((/t ([0-9.]+) s/.exec(m.textContent) || [])[1]) : null;
      return { net: P.net.slice(n0), frames: P.frames.slice(f0), now: performance.now() - P.t0, sim,
        info: globalThis.__contrib && globalThis.__contrib.info ? globalThis.__contrib.info() : null };
    }, [netSeen, frameSeen]).catch(() => null);
    if (!snap) { lines.push('window ' + w + ': page not reachable'); continue; }
    netSeen += snap.net.length; frameSeen += snap.frames.length;
    const jobs = snap.net.filter((n) => n.op === 'job');
    const subs = snap.net.filter((n) => n.op === 'submit');
    /* compute time = from the end of a job answer to the start of the next submit */
    const compute = [];
    const ordered = snap.net.slice().sort((a, b) => a.at - b.at);
    for (let i = 1; i < ordered.length; i++) {
      if (ordered[i].op === 'submit' && ordered[i - 1].op === 'job') { compute.push(ordered[i].at - (ordered[i - 1].at + ordered[i - 1].ms)); }
    }
    const fr = snap.frames.map((f) => f[1]);
    const simRate = (lastSim !== null && snap.sim !== null && snap.sim >= lastSim) ? (snap.sim - lastSim) / ((snap.now - lastAt) / 1000) : null;
    lastSim = snap.sim; lastAt = snap.now;
    const row = { window: w, t: Math.round(snap.now / 1000), delivered: subs.length,
      jobMs: mean(jobs.map((n) => n.ms)), submitMs: mean(subs.map((n) => n.ms)), computeMs: mean(compute),
      jobRespBytes: mean(jobs.map((n) => n.respBytes)), submitReqBytes: mean(subs.map((n) => n.reqBytes)), submitRespBytes: mean(subs.map((n) => n.respBytes)),
      frameMs: mean(fr), frameP95: q(fr, 0.95), frameMax: fr.length ? Math.max(...fr) : null, frames: fr.length,
      simRate, memMB: firefoxMemMB(), info: snap.info ? { done: snap.info.done, rejected: snap.info.rejected } : null };
    rows.push(row);
    const line = [w, row.t, row.delivered, f1(row.jobMs), f1(row.submitMs), f1(row.computeMs), f1(row.jobRespBytes), f1(row.submitReqBytes),
      f1(row.submitRespBytes), f1(row.frameMs), f1(row.frameP95), row.simRate === null ? '—' : row.simRate.toFixed(2), row.memMB].join('\t');
    lines.push(line);
    console.log(line);
  }
  const state = await (await fetch(BASE + '/api/api.php?op=state')).json().catch(() => null);
  const gen = state && state.data ? state.data.gen : (state && state.gen);
  lines.push('final server generation: ' + gen + '   page errors: ' + (errs.length ? errs.slice(0, 3).join(' | ') : 'none'));
  const total = rows.reduce((a, r) => a + r.delivered, 0);
  lines.push('delivered in total: ' + total + '  (' + (total / (MINUTES)).toFixed(1) + ' per minute)');
} finally {
  if (browser) { await browser.close().catch(() => {}); }
  child.kill();
  try { fs.rmSync(DATA, { recursive: true, force: true }); } catch (e) { /* ignore */ }
}
fs.writeFileSync(path.join(HERE, 'browser-profile-' + TAG + '.json'), JSON.stringify({ page: PAGE, minutes: MINUTES, rows }, null, 1) + '\n');
fs.writeFileSync(path.join(HERE, 'browser-profile-' + TAG + '.out.txt'), lines.join('\n') + '\n');
console.log(lines.slice(-2).join('\n'));
