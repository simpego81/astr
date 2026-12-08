/* Cycle 032 — browser evidence for the HOME, the responsive layout and the touch gestures.
 *
 * Serves the REAL `dist/` with PHP (like the host does: static files + api/api.php), opens it in a real
 * Firefox with NO hash and NO click, and measures, on the served page:
 *   - AC-01  the shared run starts by itself: the first op=job appears within a few seconds, zero clicks;
 *   - AC-10  three stop/start clicks on the panel button produce no duplicated job (before: 42 duplicates
 *            out of 58 requests) and no unnecessary `already-done`;
 *   - AC-13  at 360x640 there is no horizontal scrolling, the scene keeps a usable height, and the canvas
 *            attribute does not grow frame after frame (the feedback loop the Architect warned about);
 *   - AC-14  touch targets are at least 44 px and the form text is 16 px (no iOS auto-zoom);
 *   - AC-15  a one-finger drag and a two-finger pinch really change the rendered scene (Pointer Events).
 *
 *   node .swhouse/cycles/evidence-032/browser-home.mjs --tag after [--viewport 360x640] [--restarts 3]
 *
 * It writes browser-home-<tag>.json and .out.txt. Nothing is written to the live site.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const DIST = path.join(ROOT, 'dist');

function arg(name, def) { const i = process.argv.indexOf('--' + name); return i >= 0 ? process.argv[i + 1] : def; }
const TAG = arg('tag', 'after');
const [VW, VH] = String(arg('viewport', '360x640')).split('x').map(Number);
const RESTARTS = Number(arg('restarts', '3'));
const SETTLE = Number(arg('seconds', '6'));
const PORT = Number(process.env.PORT || 8799);
const BASE = 'http://127.0.0.1:' + PORT;

const PW = process.env.PW_DIR || path.join(os.tmpdir(), 'opencode', 'pw');
const require = createRequire(path.join(PW, 'package.json'));
const { firefox } = require('playwright');

function phpBin() {
  if (process.env.PHP) { return process.env.PHP; }
  const p = path.join(process.env.TEMP || process.env.TMP || '', 'opencode', 'php83', 'bin', 'php.exe');
  return fs.existsSync(p) ? p : 'php';
}

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lab3d-home-'));
const lines = [];
let fail = 0;
const check = (ok, msg) => { lines.push((ok ? 'PASS  ' : 'FAIL  ') + msg); if (!ok) { fail++; } };
const info = (msg) => lines.push('INFO  ' + msg);
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);

const server = spawn(phpBin(), ['-S', '127.0.0.1:' + PORT, '-t', DIST],
  { env: { ...process.env, LAB3D_DATA_DIR: dataDir }, stdio: ['ignore', 'ignore', 'ignore'] });

const jobs = [];        /* {t, jobId} */
const submits = [];     /* {t, accepted, reason} */
const t0 = Date.now();
let browser = null;

try {
  let up = false;
  for (let i = 0; i < 80 && !up; i++) {
    try { const j = await (await fetch(BASE + '/api/api.php?op=health')).json(); up = j.ok === true; } catch (e) { /* wait */ }
    if (!up) { await new Promise((r) => setTimeout(r, 150)); }
  }
  if (!up) { throw new Error('php server did not start'); }

  browser = await firefox.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e && e.message)));
  page.on('request', (r) => {
    if (!r.url().includes('op=job')) { return; }
    jobs.push({ t: Date.now() - t0, jobId: null });
  });
  page.on('response', async (r) => {
    const u = r.url();
    try {
      if (u.includes('op=job')) {
        const j = await r.json();
        const last = jobs[jobs.length - 1];
        if (last && j && j.job) { last.jobId = j.job.jobId; last.phase = j.job.phase; }
        else if (last) { last.jobId = null; last.reason = j.reason; }
      } else if (u.includes('op=submit')) {
        const j = await r.json();
        submits.push({ t: Date.now() - t0, accepted: !!(j && j.accepted), reason: j && j.reason });
      }
    } catch (e) { /* body not JSON (e.g. challenge page) */ }
  });

  /* The home is the server's index.html and NOTHING is clicked: no hash, no path, no interaction. */
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  const url = page.url();
  await page.waitForTimeout(SETTLE * 1000);

  check(url === BASE + '/' || url === BASE, 'the published home is served at / (no hash, no query): ' + url);
  const firstJob = jobs.length ? jobs[0].t : null;
  check(firstJob !== null && firstJob <= 5000,
    'AC-01 the shared run starts by itself: first op=job after ' + (firstJob === null ? 'NEVER' : firstJob + ' ms') + ' (limit 5000, 0 clicks)');

  const panelText = await page.locator('#panel').innerText().catch(() => '');
  const panelAll = await page.locator('#panel').textContent().catch(() => '');
  check(/corsa condivisa/i.test(panelText), 'the panel states the mode (shared run) on open');
  check(/Ferma|Avvia/.test(panelAll), 'the panel offers the stop/start control');
  await page.locator('details.contrib summary').first().click().catch(() => {});
  const panelOpen = await page.locator('#panel').innerText().catch(() => '');
  check(/Consegnate/.test(panelOpen), 'the panel shows the delivery counter once opened');

  const c0 = await page.evaluate(() => (globalThis.__contrib ? globalThis.__contrib.info() : null));
  check(!!c0 && c0.running === true, 'the contributor chain is running without any click');
  check(!!c0 && (c0.workers || 0) >= 1, 'the contributor built ' + (c0 ? c0.workers : 0) + ' compute worker(s)');

  /* Let it deliver something: a delivery proves the whole path (job -> physics in a worker -> per-seed submit). */
  await page.waitForTimeout(20000);
  const c1 = await page.evaluate(() => (globalThis.__contrib ? globalThis.__contrib.info() : null));
  check(!!c1 && c1.done >= 1, 'delivered ' + (c1 ? c1.done : 0) + ' result(s) with no user action' +
    (c1 && c1.message ? ' [' + String(c1.message).slice(0, 80) + ']' : ''));
  check(!!c1 && c1.rejected === 0, 'no rejection while working on its own (rejected=' + (c1 ? c1.rejected : '?') + ')');

  /* ---- AC-10: stop/start must not leave chains behind (the before probe found 42 duplicated jobs) ---- */
  const jobsBeforeClicks = jobs.length;
  const btn = page.locator('details.contrib button').first();
  for (let i = 0; i < RESTARTS; i++) {
    await btn.click();
    await page.waitForTimeout(1200);
    await btn.click();
    await page.waitForTimeout(1200);
  }
  await page.waitForTimeout(6000);
  const jobsAfter = jobs.slice(jobsBeforeClicks);
  const ids = jobsAfter.map((j) => j.jobId).filter(Boolean);
  const distinct = new Set(ids);
  const dups = ids.length - distinct.size;
  const alreadyDone = submits.filter((s) => s.accepted === false && s.reason === 'already-done').length;
  info('stop/start clicks: ' + RESTARTS + ' · job requests after clicks=' + jobsAfter.length +
    ' · with a jobId=' + ids.length + ' · distinct=' + distinct.size + ' · duplicates=' + dups +
    ' · already-done submits=' + alreadyDone);
  check(dups === 0, 'AC-10 no duplicated job after ' + RESTARTS + ' stop/start clicks (duplicates=' + dups + ')');
  check(alreadyDone <= 1, 'AC-10 no chain of pointless already-done deliveries (already-done=' + alreadyDone + ')');
  const c2 = await page.evaluate(() => (globalThis.__contrib ? globalThis.__contrib.info() : null));
  check(!!c2 && c2.running === true, 'the contributor is running again after the restarts');
  /* The Optimizer's finding (cycle 032): with a job IN FLIGHT, «Ferma» + «Avvia» left the page saying
   * "running" while asking the server for nothing more (the new loop exited on inflight, the old chain on
   * its epoch). The only way to see it is to check that WORK CONTINUES, not that the flag is true. */
  const doneA = c2 && typeof c2.done === 'number' ? c2.done : -1;
  await page.waitForTimeout(9000);
  const c3 = await page.evaluate(() => (globalThis.__contrib ? globalThis.__contrib.info() : null));
  const doneB = c3 && typeof c3.done === 'number' ? c3.done : -2;
  check(doneB > doneA, 'the contributor KEEPS DELIVERING after the restarts (' + doneA + ' -> ' + doneB + ')');

  /* ---- AC-13/AC-14: the narrow layout ---- */
  const layout = await page.evaluate(() => {
    const de = document.documentElement, cv = document.getElementById('view'), st = document.getElementById('stage');
    const btnEl = document.querySelector('details.contrib button');
    const inp = document.querySelector('input');
    const cs = (el) => (el ? getComputedStyle(el) : null);
    return {
      innerWidth: innerWidth, innerHeight: innerHeight,
      scrollWidth: Math.max(de.scrollWidth, document.body.scrollWidth),
      stageH: st ? st.getBoundingClientRect().height : 0,
      canvasAttrH: cv ? cv.height : null, canvasCssH: cv ? cv.getBoundingClientRect().height : null,
      canvasCssW: cv ? cv.getBoundingClientRect().width : null,
      dpr: devicePixelRatio,
      btnH: btnEl ? btnEl.getBoundingClientRect().height : null,
      inpFont: inp ? parseFloat(cs(inp).fontSize) : null,
      mainDir: getComputedStyle(document.querySelector('main')).flexDirection,
      panelW: document.getElementById('panel') ? document.getElementById('panel').getBoundingClientRect().width : null
    };
  });
  info('layout: ' + JSON.stringify(layout));
  check(layout.scrollWidth <= layout.innerWidth + 1,
    'AC-13 no horizontal scrolling at ' + VW + 'x' + VH + ' (' + layout.scrollWidth + ' <= ' + layout.innerWidth + ')');
  check(layout.mainDir === 'column', 'AC-13 the two columns are stacked on a narrow screen (flex-direction=' + layout.mainDir + ')');
  check(layout.stageH >= layout.innerHeight * 0.45,
    'AC-13 the scene keeps at least 45% of the viewport height (' + Math.round(layout.stageH) + ' of ' + layout.innerHeight + ' px)');
  check(layout.btnH === null || layout.btnH >= 44, 'AC-14 the primary button is a 44 px target (' + layout.btnH + ' px)');
  check(layout.inpFont === null || layout.inpFont >= 16, 'AC-14 the form text is at least 16 px (' + layout.inpFont + ' px)');

  /* the canvas attribute must be stable: resize() runs every frame, so an auto height would inflate the page */
  const h1 = layout.canvasAttrH;
  await page.waitForTimeout(3000);
  const h2 = await page.evaluate(() => document.getElementById('view').height);
  check(h1 === h2, 'the canvas backing store does not grow frame after frame (' + h1 + ' -> ' + h2 + ')');

  /* ---- AC-15: one finger rotates, two fingers pinch (Pointer Events, synthetic but real events) ---- */
  const shot = async () => sha(await page.locator('#view').screenshot());
  const before = await shot();
  await page.evaluate(() => {
    const c = document.getElementById('view');
    const ev = (t, id, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', isPrimary: id === 1,
      clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: 1 }));
    ev('pointerdown', 1, 120, Math.round(innerHeight * 0.25));
    for (let k = 1; k <= 6; k++) { ev('pointermove', 1, 120 + k * 14, Math.round(innerHeight * 0.25) + k * 4); }
    ev('pointerup', 1, 204, Math.round(innerHeight * 0.25) + 24);
  });
  await page.waitForTimeout(400);
  const afterDrag = await shot();
  check(afterDrag !== before, 'AC-15 a one-finger drag changes the rendered scene (rotate)');

  await page.evaluate(() => {
    const c = document.getElementById('view');
    const ev = (t, id, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', isPrimary: id === 1,
      clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: 1 }));
    const y = Math.round(innerHeight * 0.3);
    ev('pointerdown', 1, 140, y); ev('pointerdown', 2, 220, y);
    for (let k = 1; k <= 6; k++) { ev('pointermove', 1, 140 - k * 8, y); ev('pointermove', 2, 220 + k * 8, y); }
    ev('pointerup', 2, 268, y); ev('pointerup', 1, 92, y);
  });
  await page.waitForTimeout(400);
  const afterPinch = await shot();
  check(afterPinch !== afterDrag, 'AC-15 a two-finger pinch changes the rendered scene (zoom)');

  check(errors.length === 0, 'no page error during the whole run (' + (errors.length ? errors.slice(0, 3).join(' | ') : 'none') + ')');
  info('submit responses observed: ' + submits.length + ' (accepted ' + submits.filter((s) => s.accepted).length + ')');

  /* ---- the population page (point 2 of the Owner's request): real data, real values, no invention ----
   * The contributors are stopped AND the page is waited for QUIESCENCE: a delivery already in flight when
   * «Ferma» is pressed is still made on purpose (the job is leased to us), so reading the DOM and the API
   * too early would compare two different moments of the run — a race in the probe, not in the page.
   * `running === false && inflight === false` is the observable condition that nothing more is coming. */
  await btn.click();
  let quiet = null;
  for (let i = 0; i < 90; i++) {
    quiet = await page.evaluate(() => (globalThis.__contrib ? globalThis.__contrib.info() : null));
    if (quiet && quiet.running === false && quiet.inflight === false) { break; }
    await page.waitForTimeout(1000);
  }
  info('quiescent after ' + (quiet ? (quiet.running === false && quiet.inflight === false) : '?') +
    ': running=' + (quiet && quiet.running) + ' inflight=' + (quiet && quiet.inflight) +
    ' done=' + (quiet && quiet.done));
  /* and the run itself must not move any more: two reads of the same value */
  const s1 = (await (await fetch(BASE + '/api/api.php?op=state')).json()).data;
  await new Promise((r) => setTimeout(r, 2000));
  const s2 = (await (await fetch(BASE + '/api/api.php?op=state')).json()).data;
  check(!!s1 && !!s2 && s1.gen === s2.gen && s1.evaluations === s2.evaluations,
    'the shared run is frozen before comparing the page with the endpoint (gen ' + (s1 && s1.gen) + ', ev ' + (s1 && s1.evaluations) + ')');
  const pop = await ctx.newPage();
  const popErrors = [];
  pop.on('pageerror', (e) => popErrors.push(String(e && e.message)));
  await pop.goto(BASE + '/popolazione.html', { waitUntil: 'domcontentloaded' });
  await pop.waitForTimeout(2500);
  const api = await (await fetch(BASE + '/api/api.php?op=population')).json();
  const rendered = await pop.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('#grid .ind'));
    return {
      cards: cards.length,
      tags: cards.map((c) => (c.querySelector('.tag') || {}).textContent || ''),
      scores: cards.map((c) => (c.querySelector('.score') || {}).textContent || ''),
      /* the four vector components, in the order the page draws them (cycles, minPhase, robustness, cascade) */
      vectors: cards.map((c) => Array.from(c.querySelectorAll('.vec .n')).map((n) => n.textContent)),
      gen: (document.getElementById('gen') || {}).textContent,
      err: (document.getElementById('err') || {}).textContent,
      scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
      innerWidth: innerWidth
    };
  });
  const apiData = api && api.data ? api.data : null;
  info('population page: cards=' + rendered.cards + ' api individuals=' + (apiData ? apiData.individuals.length : '?') +
    ' gen=' + rendered.gen);
  check(!!apiData && rendered.cards === apiData.individuals.length, 'AC-02/03 the page shows exactly the individuals of op=population');
  check(!!apiData && rendered.gen === String(apiData.gen), 'the page shows the generation reported by the server');
  const apiScored = apiData ? apiData.individuals.filter((i) => i.status === 'scored').length : -1;
  const shownScored = rendered.tags.filter((t) => t === 'valutata').length;
  check(apiScored === shownScored, 'each individual is labelled by its real state (scored ' + shownScored + ' of ' + apiScored + ')');

  /* AC-03, in the letter: "punteggio e vettore uguali a quelli di op=population, controllati valore per
   * valore in un browser reale". The card order is the page's (score descending, then index), so the
   * comparison is done position by position on the same sort, with the same number formatting. */
  if (apiData) {
    const fix = (x, d) => (x === null || x === undefined) ? '\u2014' : Number(x).toFixed(d);
    const VEC = [['cycles', 2], ['minPhase', 3], ['robustness', 2], ['cascade', 3]];
    const rows = apiData.individuals.slice().sort((a, b) => {
      const sa = (a.score === null || a.score === undefined) ? -1 : a.score;
      const sb = (b.score === null || b.score === undefined) ? -1 : b.score;
      return sa === sb ? a.i - b.i : sb - sa;
    });
    const wantScore = rows.map((r) => fix(r.score, 4));
    const scoreOk = JSON.stringify(wantScore) === JSON.stringify(rendered.scores);
    let compared = 0, bad = 0, firstBad = '';
    rows.forEach((r, i) => {
      if (!r.vector) { return; }
      VEC.forEach(([k, d], j) => {
        const want = fix(r.vector[k], d);
        const got = (rendered.vectors[i] || [])[j];
        compared++;
        if (want !== got) { bad++; if (!firstBad) { firstBad = k + ': server ' + want + ' vs page ' + got; } }
      });
    });
    check(scoreOk, 'AC-03 every rendered score equals op=population value by value (' +
      wantScore.filter((s) => s !== '\u2014').length + ' scores compared)');
    check(bad === 0, 'AC-03 every rendered vector component equals op=population value by value (' +
      compared + ' numbers compared, ' + bad + ' different' + (firstBad ? '; ' + firstBad : '') + ')');
  }
  check(rendered.scrollWidth <= rendered.innerWidth + 1, 'the population page has no horizontal scrolling at ' + VW + ' px');
  check(popErrors.length === 0, 'no page error on the population page');
  if (apiData && apiScored === 0) {
    check(/Nessun individuo ancora valutato/.test(rendered.err), 'AC-04 with nothing scored the page says so instead of inventing values');
  }
  await pop.close();

  const result = {
    tag: TAG, viewport: VW + 'x' + VH, restarts: RESTARTS, url,
    firstJobMs: firstJob, jobRequests: jobs.length, distinctJobs: new Set(jobs.map((j) => j.jobId).filter(Boolean)).size,
    duplicates: dups, submitted: submits.filter((s) => s.accepted).length, alreadyDone,
    contrib: c2, layout, errors, lines
  };
  fs.writeFileSync(path.join(HERE, 'browser-home-' + TAG + '.json'), JSON.stringify(result, null, 1) + '\n');
} catch (e) {
  lines.push('FAIL  probe crashed: ' + (e && e.stack ? e.stack : String(e)));
  fail++;
} finally {
  if (browser) { await browser.close().catch(() => {}); }
  server.kill();
  fs.rmSync(dataDir, { recursive: true, force: true });
}
fs.writeFileSync(path.join(HERE, 'browser-home-' + TAG + '.out.txt'), lines.join('\n') + '\n');
lines.forEach((l) => console.log(l));
console.log('--- browser home (' + TAG + '): ' + lines.filter((l) => l.startsWith('PASS')).length + ' PASS / ' + fail + ' FAIL ---');
process.exit(fail ? 1 : 0);
