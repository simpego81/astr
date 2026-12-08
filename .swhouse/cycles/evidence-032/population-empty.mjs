/* Cycle 032 — AC-04 clean check: the population page on a run with NOTHING scored yet.
 *
 * It serves the real `dist/` with a FRESH data directory and opens `/popolazione.html` directly (not the
 * home: no contributor is running, so no result can arrive and the state cannot change under the probe).
 * It asserts that the page (a) renders one card per individual, (b) labels every one of them "in attesa",
 * (c) states the empty condition instead of inventing a score, and (d) shows no number where there is none.
 *
 *   node .swhouse/cycles/evidence-032/population-empty.mjs --tag after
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
const TAG = (() => { const i = process.argv.indexOf('--tag'); return i >= 0 ? process.argv[i + 1] : 'after'; })();
const PORT = 8813, BASE = 'http://127.0.0.1:' + PORT;
const PW = process.env.PW_DIR || path.join(os.tmpdir(), 'opencode', 'pw');
const require = createRequire(path.join(PW, 'package.json'));
const { firefox } = require('playwright');
const php = process.env.PHP || path.join(process.env.TEMP, 'opencode', 'php83', 'bin', 'php.exe');

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lab3d-empty-'));
const server = spawn(php, ['-S', '127.0.0.1:' + PORT, '-t', DIST],
  { env: { ...process.env, LAB3D_DATA_DIR: dataDir }, stdio: ['ignore', 'ignore', 'ignore'] });

const lines = [];
let fail = 0;
const check = (ok, msg) => { lines.push((ok ? 'PASS  ' : 'FAIL  ') + msg); if (!ok) { fail++; } };
const info = (msg) => lines.push('INFO  ' + msg);
let browser = null;

try {
  let up = false;
  for (let i = 0; i < 80 && !up; i++) {
    try { up = (await (await fetch(BASE + '/api/api.php?op=health')).json()).ok === true; } catch (e) { /* wait */ }
    if (!up) { await new Promise((r) => setTimeout(r, 150)); }
  }
  if (!up) { throw new Error('php server did not start'); }

  browser = await firefox.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e && e.message)));
  await page.goto(BASE + '/popolazione.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);

  const api = await (await fetch(BASE + '/api/api.php?op=population')).json();
  const view = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('#grid .ind'));
    return {
      cards: cards.length,
      scored: cards.filter((c) => c.querySelector('.tag') && c.querySelector('.tag').textContent === 'valutata').length,
      pending: cards.filter((c) => c.querySelector('.tag') && c.querySelector('.tag').textContent === 'in attesa').length,
      scores: cards.map((c) => (c.querySelector('.score') || {}).textContent),
      message: (document.getElementById('err') || {}).textContent,
      gen: (document.getElementById('gen') || {}).textContent,
      when: (document.getElementById('when') || {}).textContent
    };
  });
  info('fresh run: gen=' + view.gen + ' cards=' + view.cards + ' pending=' + view.pending +
    ' scored=' + view.scored + ' api individuals=' + (api.data ? api.data.individuals.length : '?'));

  check(!!api.data && view.cards === api.data.individuals.length && view.cards > 0,
    'the page renders one card per individual of the current generation (' + view.cards + ')');
  check(view.scored === 0 && view.pending === view.cards, 'every individual is labelled "in attesa" (' + view.pending + '/' + view.cards + ')');
  check(/Nessun individuo ancora valutato/.test(view.message), 'the page says nothing has been scored yet');
  check(view.scores.every((s) => s === '\u2014' || s === '—'), 'no score is invented: every card shows the em dash (' + JSON.stringify(view.scores.slice(0, 4)) + ')');
  check(!/\d\.\d/.test(view.message), 'the empty message carries no number that could be read as a measurement');
  check(/dati cambiati alle|—/.test(view.when), 'the freshness line is present (' + JSON.stringify(view.when) + ')');
  check(errors.length === 0, 'no page error (' + (errors.length ? errors.join(' | ') : 'none') + ')');

  /* ---- AC-06: with the server unreachable the page must SAY SO and empty the grid ----
   * A stale reading must never be presented as current: the grid is cleared and the last SUCCESSFUL
   * update time is shown instead. The request count is instrumented so a "nothing happened" result cannot
   * be mistaken for a correct behaviour. */
  let popReq = 0, popRes = 0;
  page.on('request', (r) => { if (r.url().includes('op=population')) { popReq++; } });
  page.on('response', (r) => { if (r.url().includes('op=population')) { popRes++; } });
  server.kill();
  await new Promise((r) => setTimeout(r, 1000));
  await page.locator('#refresh').click();
  await page.waitForTimeout(12000);            /* longer than the page's own 8 s bound (AC-06 fix) */
  const down = await page.evaluate(() => ({
    cards: document.querySelectorAll('#grid .ind').length,
    err: (document.getElementById('err') || {}).textContent,
    color: (document.getElementById('err') || {}).style ? document.getElementById('err').style.color : ''
  }));
  info('server killed: requests=' + popReq + ' responses=' + popRes + ' cards left=' + down.cards +
    ' message=' + JSON.stringify(down.err));
  check(popReq >= 2, 'AC-06 the refresh really asked the server (' + popReq + ' requests, ' + popRes + ' responses)');
  check(down.cards === 0, 'AC-06 server unreachable: the grid is EMPTIED instead of showing a stale reading (' + down.cards + ' cards left)');
  check(/non raggiungibile/i.test(down.err), 'AC-06 the page states the failure plainly');
  check(/ultimo aggiornamento riuscito/i.test(down.err), 'AC-06 the page says WHEN the last successful update was');

  fs.writeFileSync(path.join(HERE, 'population-empty-' + TAG + '.json'),
    JSON.stringify({ tag: TAG, view, apiIndividuals: api.data ? api.data.individuals.length : null, lines }, null, 1) + '\n');
} catch (e) {
  lines.push('FAIL  probe crashed: ' + (e && e.stack ? e.stack : String(e)));
  fail++;
} finally {
  if (browser) { await browser.close().catch(() => {}); }
  server.kill();
  fs.rmSync(dataDir, { recursive: true, force: true });
}
fs.writeFileSync(path.join(HERE, 'population-empty-' + TAG + '.out.txt'), lines.join('\n') + '\n');
lines.forEach((l) => console.log(l));
console.log('--- population empty state (' + TAG + '): ' + lines.filter((l) => l.startsWith('PASS')).length + ' PASS / ' + fail + ' FAIL ---');
process.exit(fail ? 1 : 0);
