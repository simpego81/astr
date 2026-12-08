/* Cycle 032 — where does the browser time go, and does a stop/start multiply the work?
 * Serves dist/ with `php -S`, opens the contributor page in a REAL browser engine (Firefox/Playwright).
 *   Phase A (baseline): main-thread time per real second spent in the physics of the scene, the draw,
 *     the pixel read-back and the observer bookkeeping; frames; jobs fetched / delivered.
 *   Phase B (after N stop/start clicks made while a job is being computed): the same figures, plus how
 *     many times the SAME job is fetched and how many deliveries come back "already-done".
 * The page is not modified: the timers are wrapped around the page's own functions from outside.
 *
 *   node .swhouse/cycles/evidence-032/browser-attrib.mjs [--seconds 60] [--restarts 3] [--tag before]
 *        [--url lab3d.html#contribuisci] [--button "details.contrib button"] [--viewport 1280x720]
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const DIST = path.join(ROOT, 'dist');
const PW = process.env.PW_DIR || path.join(os.tmpdir(), 'opencode', 'pw');
const require = createRequire(path.join(PW, 'package.json'));
const { firefox } = require('playwright');

function arg(name, def) { const i = process.argv.indexOf('--' + name); return i < 0 ? def : process.argv[i + 1]; }
const SECONDS = Number(arg('seconds', 60));
const RESTARTS = Number(arg('restarts', 3));
const TAG = String(arg('tag', 'before'));
const PAGE = String(arg('url', 'lab3d.html#contribuisci'));
const BUTTON = String(arg('button', 'details.contrib button'));
const VIEW = String(arg('viewport', '1280x720')).split('x').map(Number);
const PORT = Number(arg('port', 8797));
const BASE = 'http://127.0.0.1:' + PORT;

function phpBin() {
  if (process.env.PHP) { return process.env.PHP; }
  const p = path.join(process.env.TEMP || process.env.TMP || '', 'opencode', 'php83', 'bin', 'php.exe');
  return fs.existsSync(p) ? p : 'php';
}
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'lab3d-attrib-'));
const child = spawn(phpBin(), ['-S', '127.0.0.1:' + PORT, '-t', DIST], { env: { ...process.env, LAB3D_DATA_DIR: DATA }, stdio: ['ignore', 'ignore', 'ignore'] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const netProbe = () => {
  const P = (globalThis.__probe = { t0: performance.now(), net: [], frames: [], lastFrame: 0 });
  const realFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = function (url, init) {
    const t = performance.now();
    const op = (/[?&]op=([a-z]+)/.exec(String(url)) || [])[1] || '?';
    const reqBytes = init && init.body ? String(init.body).length : 0;
    return realFetch(url, init).then((r) => r.clone().text().then((txt) => {
      let j = null; try { j = JSON.parse(txt); } catch (e) { /* not json */ }
      const jobs = j && j.jobs ? j.jobs : (j && j.job ? [j.job] : []);
      P.net.push({ op, at: t - P.t0, ms: performance.now() - t, reqBytes, respBytes: txt.length,
        jobIds: jobs.map((x) => String(x.jobId || x.id)), accepted: j ? j.accepted : undefined, reason: j ? j.reason : undefined });
      return r;
    }));
  };
  const tick = (now) => { if (P.lastFrame) { P.frames.push([now - P.t0, now - P.lastFrame]); } P.lastFrame = now; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
};
const wrapTimers = () => {
  const L3 = globalThis.L3;
  const A = (globalThis.__attr = { ms: {}, calls: {} });
  const wrap = (obj, name, key) => {
    if (!obj || typeof obj[name] !== 'function') { return; }
    const f = obj[name]; A.ms[key] = 0; A.calls[key] = 0;
    obj[name] = function () { const t = performance.now(); try { return f.apply(this, arguments); } finally { A.ms[key] += performance.now() - t; A.calls[key]++; } };
  };
  wrap(L3.Engine.prototype, 'substep', 'physics (scene, main thread)');
  wrap(L3.Renderer.prototype, 'draw', 'draw');
  wrap(L3.Renderer.prototype, 'countLit', 'pixel read-back (countLit)');
  wrap(L3.Observer, 'sample', 'observer sample');
  wrap(L3.Observer, 'dwells', 'observer dwells (whole history)');
  wrap(L3.Observer, 'cycles', 'observer cycles (whole history)');
  return Object.keys(A.ms);
};

const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const q = (a, p) => { if (!a.length) { return null; } const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const lines = [];
const say = (s) => { lines.push(s); console.log(s); };
const result = { page: PAGE, seconds: SECONDS, restarts: RESTARTS, phases: [] };

async function phase(page, name) {
  const start = await page.evaluate(() => ({ attr: JSON.parse(JSON.stringify(globalThis.__attr)), now: performance.now() - globalThis.__probe.t0,
    net: globalThis.__probe.net.length, frames: globalThis.__probe.frames.length }));
  await wait(SECONDS * 1000);
  const end = await page.evaluate(([n0, f0]) => ({ attr: JSON.parse(JSON.stringify(globalThis.__attr)), now: performance.now() - globalThis.__probe.t0,
    net: globalThis.__probe.net.slice(n0), frames: globalThis.__probe.frames.slice(f0).map((f) => f[1]) }), [start.net, start.frames]);
  const secs = (end.now - start.now) / 1000;
  const jobs = end.net.filter((n) => n.op === 'job');
  const subs = end.net.filter((n) => n.op === 'submit');
  const ids = jobs.flatMap((j) => j.jobIds);
  const distinct = new Set(ids).size;
  const row = { name, seconds: +secs.toFixed(1), attribution: {}, frameMs: mean(end.frames), frameP95: q(end.frames, 0.95), fps: end.frames.length / secs,
    jobRequests: jobs.length, jobsReceived: ids.length, distinctJobs: distinct, duplicateJobs: ids.length - distinct,
    submits: subs.length, accepted: subs.filter((s) => s.accepted === true).length,
    alreadyDone: subs.filter((s) => s.accepted === false).length,
    jobRespBytes: mean(jobs.map((j) => j.respBytes)), submitReqBytes: mean(subs.map((s) => s.reqBytes)), submitRespBytes: mean(subs.map((s) => s.respBytes)) };
  say('--- ' + name + ' (' + row.seconds + ' s) ---');
  let total = 0;
  for (const k of Object.keys(end.attr.ms)) {
    const msPerS = (end.attr.ms[k] - start.attr.ms[k]) / secs;
    const calls = end.attr.calls[k] - start.attr.calls[k];
    row.attribution[k] = { msPerSecond: +msPerS.toFixed(1), calls, msPerCall: calls ? +(((end.attr.ms[k] - start.attr.ms[k]) / calls)).toFixed(3) : null };
    total += msPerS;
    say('  ' + k.padEnd(36) + (msPerS.toFixed(1) + ' ms/s').padStart(12) + '   ' + String(calls).padStart(7) + ' calls   ' + (row.attribution[k].msPerCall === null ? '—' : row.attribution[k].msPerCall + ' ms/call'));
  }
  row.mainThreadAccountedMsPerSecond = +total.toFixed(1);
  say('  main thread accounted: ' + total.toFixed(0) + ' ms per second   frames: ' + row.fps.toFixed(1) + ' fps, mean ' + (row.frameMs || 0).toFixed(1) + ' ms, p95 ' + (row.frameP95 || 0).toFixed(1) + ' ms');
  say('  jobs: ' + row.jobRequests + ' requests, ' + row.jobsReceived + ' received, ' + row.distinctJobs + ' distinct, ' + row.duplicateJobs + ' DUPLICATES   submits: ' + row.submits +
    ' (accepted ' + row.accepted + ', already-done ' + row.alreadyDone + ')   per minute accepted: ' + (row.accepted * 60 / secs).toFixed(1));
  say('  bytes: job response ' + (row.jobRespBytes || 0).toFixed(0) + ', submit request ' + (row.submitReqBytes || 0).toFixed(0) + ', submit response ' + (row.submitRespBytes || 0).toFixed(0));
  result.phases.push(row);
  return row;
}

let browser = null;
try {
  let up = false;
  for (let i = 0; i < 60 && !up; i++) { try { up = (await (await fetch(BASE + '/api/api.php?op=health')).json()).ok === true; } catch (e) { /* wait */ } if (!up) { await wait(200); } }
  if (!up) { throw new Error('php server did not start'); }
  browser = await firefox.launch({ headless: true, firefoxUserPrefs: { 'privacy.reduceTimerPrecision': false } });
  const page = await browser.newPage({ viewport: { width: VIEW[0], height: VIEW[1] } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.addInitScript(netProbe);
  await page.goto(BASE + '/' + PAGE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !!(globalThis.L3 && globalThis.L3.Engine && globalThis.L3.Renderer), null, { timeout: 30000 });
  await wait(8000); /* let the first job answers arrive before timing */
  const keys = await page.evaluate(wrapTimers);
  say('page=' + PAGE + '  viewport=' + VIEW.join('x') + '  hardwareConcurrency=' + await page.evaluate(() => navigator.hardwareConcurrency) + '  timers on: ' + keys.length);
  await phase(page, 'A baseline');
  if (RESTARTS > 0) {
    const has = await page.evaluate((sel) => !!document.querySelector(sel), BUTTON);
    if (!has) { say('no stop/start button (' + BUTTON + '): phase B skipped'); }
    else {
      for (let i = 0; i < RESTARTS; i++) {
        await page.evaluate((sel) => document.querySelector(sel).click(), BUTTON); /* stop */
        await wait(200);
        await page.evaluate((sel) => document.querySelector(sel).click(), BUTTON); /* start again */
        await wait(2500);
      }
      await phase(page, 'B after ' + RESTARTS + ' stop/start');
    }
  }
  say('page errors: ' + (errs.length ? errs.slice(0, 3).join(' | ') : 'none'));
} finally {
  if (browser) { await browser.close().catch(() => {}); }
  child.kill();
  try { fs.rmSync(DATA, { recursive: true, force: true }); } catch (e) { /* ignore */ }
}
fs.writeFileSync(path.join(HERE, 'browser-attrib-' + TAG + '.json'), JSON.stringify(result, null, 1) + '\n');
fs.writeFileSync(path.join(HERE, 'browser-attrib-' + TAG + '.out.txt'), lines.join('\n') + '\n');
