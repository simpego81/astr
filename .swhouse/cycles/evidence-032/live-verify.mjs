/* Cycle 032 — LIVE verification of the published site (AC-19), read-only.
 *
 * The host puts a JavaScript anti-bot challenge in front of everything, so only a real browser engine can
 * ask (curl gets the challenge page). This probe opens the REAL site with Firefox and checks, at 360x640:
 *   AC-01  the home is the shared run and starts by itself (no hash, no click): the first op=job;
 *   AC-13  no horizontal scrolling at phone width;
 *   AC-02/03  /popolazione.html really renders the individuals of op=population;
 *   AC-09  /corsa.html (the dashboard that asks for the history) still loads;
 *   AC-3207  /api/data/state.json is NOT served;
 *   and the Owner's constraint that the run already on the host is "migrated, not reset": op=state must
 *   still report the SAME run (generation and evaluations), not a fresh one.
 * It writes nothing and never calls op=reset.
 *
 *   node .swhouse/cycles/evidence-032/live-verify.mjs [--tag after]
 */
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PW = process.env.PW_DIR || path.join(os.tmpdir(), 'opencode', 'pw');
const require = createRequire(path.join(PW, 'package.json'));
const { firefox } = require('playwright');

const argv = process.argv.slice(2);
const TAG = argv.includes('--tag') ? argv[argv.indexOf('--tag') + 1] : 'after';
const base = (argv.find((a) => a.startsWith('http')) || 'https://astropeg.page.gd').replace(/\/$/, '');

const lines = [];
let fail = 0;
const check = (ok, msg) => { lines.push((ok ? 'PASS  ' : 'FAIL  ') + msg); if (!ok) { fail++; } };
const info = (msg) => lines.push('INFO  ' + msg);
const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) { h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; } return h.toString(16); };

/* Open a URL through the anti-bot challenge and return the page text. */
async function open(page, url) {
  await page.goto(url, { waitUntil: 'commit', timeout: 60000 }).catch(() => {});
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(2500);
    const html = await page.evaluate(() => (document.documentElement ? document.documentElement.outerHTML : '')).catch(() => '');
    if (html.length > 400 && !/Just a moment|Checking your browser|cf-browser-verification/i.test(html)) { return html; }
  }
  return '';
}

const jobs = [];
const t0 = Date.now();
const browser = await firefox.launch({ headless: true });
try {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e && e.message)));
  page.on('request', (r) => {
    const u = r.url();
    if (u.includes('op=job')) { jobs.push(Date.now() - t0); }
    if (u.includes('op=reset')) { lines.push('FAIL  the probe must never ask for a reset'); fail++; }
  });

  /* ---- AC-01 / AC-13: the home on a phone ---- */
  const home = await open(page, base + '/');
  const firstJob = jobs.length ? jobs[0] : null;
  /* The honest measurement of "it starts by itself" is the CLIENT's own clock: `firstJob` above is counted
   * from the probe's start and therefore includes the host's anti-bot challenge (several round trips), which
   * has nothing to do with the page. `performance` inside the page reports when the browser really issued the
   * request, relative to the document's navigation start. */
  const perf = await page.evaluate(() => {
    const e = performance.getEntriesByType('resource').filter((r) => r.name.includes('op=job'));
    const nav = performance.getEntriesByType('navigation')[0] || {};
    return { jobs: e.length, firstMs: e.length ? Math.round(e[0].startTime) : null, domMs: Math.round(nav.domContentLoadedEventEnd || 0) };
  }).catch(() => null);
  check(home.length > 1000, 'the home is served to a real browser (' + home.length + ' bytes of HTML)');
  check(/id="view"|lab3d/i.test(home), 'the home carries the simulation client (canvas/engine)');
  info('first op=job: ' + (firstJob === null ? 'NEVER' : firstJob + ' ms from the probe start (includes the anti-bot challenge)') +
    ' · from the page itself (navigation start): ' + (perf && perf.firstMs) + ' ms, DOM ready at ' + (perf && perf.domMs) + ' ms');
  check(!!perf && perf.firstMs !== null && perf.firstMs <= 5000,
    'AC-01 the published home starts the shared run BY ITSELF: first op=job ' + (perf && perf.firstMs) +
    ' ms after the navigation, 0 clicks, no hash');
  check(firstJob !== null, 'the request is really on the wire (probe clock: ' + firstJob + ' ms)');
  const c = await page.evaluate(() => (globalThis.__contrib ? globalThis.__contrib.info() : null)).catch(() => null);
  check(!!c && c.running === true, 'the contributor chain is running on the live home');
  /* A completed delivery on the LIVE site: the job there is the real one (far heavier than the local
   * test), and the server may hand this visitor nothing while every individual is leased to someone
   * else, so the window is generous and the outcome is reported with its reason instead of being
   * assumed. Evaluations are read from the endpoint before and after, so the run's progress is measured
   * independently of what this page believes. */
  const evBefore = await page.evaluate(async (u) => {
    try { const r = await fetch(u, { credentials: 'same-origin', cache: 'no-store' }); return (await r.json()).data.evaluations; } catch (e) { return null; }
  }, base + '/api/api.php?op=state').catch(() => null);
  let c2 = c, waited = 0;
  while (waited < 150000) {
    await page.waitForTimeout(5000); waited += 5000;
    c2 = await page.evaluate(() => (globalThis.__contrib ? globalThis.__contrib.info() : null)).catch(() => null);
    if (c2 && c2.done >= 1) { break; }
  }
  const evAfter = await page.evaluate(async (u) => {
    try { const r = await fetch(u, { credentials: 'same-origin', cache: 'no-store' }); return (await r.json()).data.evaluations; } catch (e) { return null; }
  }, base + '/api/api.php?op=state').catch(() => null);
  info('contrib on the live home after ' + Math.round(waited / 1000) + ' s: ' + JSON.stringify(c2 && { running: c2.running, done: c2.done, rejected: c2.rejected, workers: c2.workers, message: c2.message }));
  info('live evaluations: ' + evBefore + ' -> ' + evAfter + ' (read from the endpoint, not from the page)');
  check(!!c2 && c2.done >= 1,
    'a delivery really completed on the live site (' + (c2 ? c2.done : '?') + ' results, no user action needed)');
  check(!!c2 && c2.rejected === 0, 'no rejection from the live endpoint (rejected=' + (c2 ? c2.rejected : '?') + ')');
  const layout = await page.evaluate(() => ({
    sw: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth), iw: innerWidth,
    stage: (document.getElementById('stage') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect().height,
    ih: innerHeight, dir: getComputedStyle(document.querySelector('main')).flexDirection
  }));
  info('live layout at 360x640: ' + JSON.stringify(layout));
  check(layout.sw <= layout.iw + 1, 'AC-13 the live home has NO horizontal scrolling at 360 px (' + layout.sw + ' <= ' + layout.iw + ')');
  check(layout.dir === 'column', 'AC-13 the live home stacks the columns on a phone');
  check(layout.stage >= layout.ih * 0.45, 'AC-13 the live scene keeps at least 45% of the viewport (' + Math.round(layout.stage) + '/' + layout.ih + ')');

  /* ---- the endpoint answers, and the run on the host is the SAME one (migrated, not reset) ---- */
  const probe = (rel) => page.evaluate(async (u) => {
    try { const r = await fetch(u, { credentials: 'same-origin', cache: 'no-store' }); const t = await r.text(); return { status: r.status, bytes: t.length, text: t }; }
    catch (e) { return { error: String(e) }; }
  }, base + rel);

  const st = await probe('/api/api.php?op=state');
  let state = null;
  try { state = JSON.parse(st.text).data; } catch (e) { /* not json */ }
  check(st.status === 200 && !!state, 'op=state answers on the live site');
  if (state) {
    info('live run: gen=' + state.gen + ' evaluations=' + state.evaluations + ' / ' + state.budget + ' best=' + (state.best ? state.best.score : null));
    check(state.gen >= 22 && state.evaluations >= 300,
      'the run on the host is the SAME one (migrated, not reset): gen ' + state.gen + ', ' + state.evaluations + ' evaluations');
    check(state.history === undefined || state.history.length === undefined, 'op=state without full=1 carries no history (slim wire)');
  }

  const popApi = await probe('/api/api.php?op=population');
  let pop = null;
  try { pop = JSON.parse(popApi.text).data; } catch (e) { /* not json */ }
  check(popApi.status === 200 && !!pop && Array.isArray(pop.individuals) && pop.individuals.length > 0,
    'AC-02 op=population is published and answers with ' + (pop ? pop.individuals.length : '?') + ' individuals');
  check(!!pop && pop.history === undefined, 'AC-02 op=population carries no history');

  /* The identity of the two published copies must be judged on the RAW BYTES, not on the serialised DOM
   * the browser hands back (that one has been parsed and may have been touched) — a mistake of the first
   * run of this probe, corrected here. */
  const home2 = await probe('/lab3d.html');
  const homeRaw = await probe('/index.html');
  check(home2.status === 200 && homeRaw.status === 200, '/lab3d.html and /index.html are both published');
  check(homeRaw.text.length === home2.text.length && hash(homeRaw.text) === hash(home2.text),
    'the home (/index.html, ' + homeRaw.text.length + ' B) and /lab3d.html (' + home2.text.length + ' B) are the SAME page, byte for byte (hash ' + hash(home2.text) + ')');

  /* ---- AC-3207: the run's registry must not be downloadable ---- */
  const leak = await probe('/api/data/state.json');
  info('/api/data/state.json -> status=' + leak.status + ' bytes=' + leak.bytes + ' head=' + JSON.stringify(String(leak.text || '').slice(0, 90)));
  check(!(leak.status === 200 && /\{"version"/.test(String(leak.text))), 'AC-3207 the run registry is NOT downloadable from the live site');
  const leak2 = await probe('/api/data/');
  info('/api/data/ -> status=' + leak2.status + ' bytes=' + leak2.bytes);
  check(!(leak2.status === 200 && leak2.bytes > 200), 'AC-3207 the data directory is not listable');

  /* ---- AC-03: the population PAGE really renders that data ---- */
  const popPage = await ctx.newPage();
  const popErrors = [];
  popPage.on('pageerror', (e) => popErrors.push(String(e && e.message)));
  await open(popPage, base + '/popolazione.html');
  await popPage.waitForTimeout(4000);
  const rendered = await popPage.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('#grid .ind'));
    return {
      cards: cards.length,
      scored: cards.filter((x) => (x.querySelector('.tag') || {}).textContent === 'valutata').length,
      gen: (document.getElementById('gen') || {}).textContent,
      firstScore: (cards[0] && cards[0].querySelector('.score') ? cards[0].querySelector('.score').textContent : null),
      err: (document.getElementById('err') || {}).textContent,
      sw: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth), iw: innerWidth
    };
  });
  info('live /popolazione.html: ' + JSON.stringify(rendered));
  check(rendered.cards > 0 && !!pop && rendered.cards === pop.individuals.length,
    'AC-03 the live population page shows exactly the individuals of op=population (' + rendered.cards + ')');
  check(!!pop && rendered.gen === String(pop.gen), 'AC-03 the live page shows the generation the endpoint reports');
  check(rendered.scored > 0 && /[0-9]\.[0-9]/.test(String(rendered.firstScore)), 'AC-03 the live page shows real scores, not placeholders');
  check(rendered.sw <= rendered.iw + 1, 'AC-13 the live population page has no horizontal scrolling at 360 px');

  /* ---- AC-09: the dashboard ---- */
  const dash = await ctx.newPage();
  const dashErrors = [];
  dash.on('pageerror', (e) => dashErrors.push(String(e && e.message)));
  await open(dash, base + '/corsa.html');
  await dash.waitForTimeout(4000);
  const d = await dash.evaluate(() => ({
    gen: (document.getElementById('gen') || {}).textContent, ev: (document.getElementById('ev') || {}).textContent,
    status: (document.getElementById('status') || {}).textContent, err: (document.getElementById('err') || {}).textContent
  }));
  info('live /corsa.html: ' + JSON.stringify(d));
  check(d.gen !== null && d.gen !== '' && d.gen !== '\u2014', 'AC-09 the live dashboard reads the history and shows a generation (' + d.gen + ')');
  check(!/non raggiungibile/i.test(String(d.status)), 'AC-09 the live dashboard does not report an unreachable server');

  const how = await probe('/come-funziona.html');
  check(how.status === 200 && /Apri la corsa condivisa/.test(String(how.text)), 'the presentation page /come-funziona.html is published and links the run');

  check(errors.length === 0, 'no page error on the live home (' + (errors.length ? errors.slice(0, 3).join(' | ') : 'none') + ')');
  check(popErrors.length === 0 && dashErrors.length === 0, 'no page error on the live population/dashboard pages');

  fs.writeFileSync(path.join(HERE, 'live-verify-' + TAG + '.json'),
    JSON.stringify({ tag: TAG, base, firstJobMs: firstJob, jobs: jobs.length, contrib: c2, layout, state,
      population: pop ? { gen: pop.gen, individuals: pop.individuals.length } : null, rendered, dashboard: d,
      dataExposure: { status: leak.status, bytes: leak.bytes, dirStatus: leak2.status }, lines }, null, 1) + '\n');
} catch (e) {
  lines.push('FAIL  probe crashed: ' + (e && e.stack ? e.stack : String(e)));
  fail++;
} finally {
  await browser.close().catch(() => {});
}
fs.writeFileSync(path.join(HERE, 'live-verify-' + TAG + '.out.txt'), lines.join('\n') + '\n');
lines.forEach((l) => console.log(l));
console.log('--- live verification (' + TAG + '): ' + lines.filter((l) => l.startsWith('PASS')).length + ' PASS / ' + fail + ' FAIL ---');
process.exit(fail ? 1 : 0);
