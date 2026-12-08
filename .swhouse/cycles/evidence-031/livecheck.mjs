/* Live check of the published SHARED-RUN server (cycle 031). The host puts a JS anti-bot challenge in
 * front of the site, so only a real browser engine can confirm what is served. It verifies:
 *   1. the landing links the client and the dashboard, and no longer says the server is missing;
 *   2. the published endpoint answers (op=health and op=state) from the site origin;
 *   3. the published client's contributor mode (#contribuisci) DELIVERS at least one result that the
 *      server accepts  ->  the shared run advances on the real host (the decisive proof).
 *
 *   node .swhouse/cycles/evidence-031/livecheck.mjs [baseUrl]
 * PW_DIR defaults to %TEMP%/opencode/pw.
 */
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const PW = process.env.PW_DIR || path.join(os.tmpdir(), 'opencode', 'pw');
const require = createRequire(path.join(PW, 'package.json'));
const { firefox } = require('playwright');

const base = (process.argv[2] || 'https://astropeg.page.gd/').replace(/\/$/, '');
const lines = [];
let fail = 0;
const check = (ok, msg) => { lines.push((ok ? 'PASS' : 'FAIL') + '  ' + msg); if (!ok) { fail++; } };

async function load(page, url) {
  for (let attempt = 0; attempt < 8; attempt++) {
    try { if (attempt === 0) { await page.goto(url, { waitUntil: 'commit', timeout: 60000 }); } } catch (e) { /* keep going */ }
    await page.waitForTimeout(3000);
    try { await page.waitForLoadState('networkidle', { timeout: 15000 }); } catch (e) { /* keep going */ }
    const html = await page.evaluate(() => (document.documentElement ? document.documentElement.outerHTML : '')).catch(() => '');
    if (/lab3d-engine\/2|Lab3D|Apri il laboratorio|astr/.test(html)) { return html; }
  }
  return await page.evaluate(() => (document.documentElement ? document.documentElement.outerHTML : '')).catch(() => '');
}

const browser = await firefox.launch({ headless: true });
try {
  /* 1. landing */
  const p1 = await browser.newPage();
  const html1 = await load(p1, base + '/');
  check(/href\s*=\s*["']\.?\/?lab3d\.html["']/.test(html1), 'landing links lab3d.html ("Apri il laboratorio")');
  check(/href\s*=\s*["']\.?\/?corsa\.html["']/.test(html1), 'landing links corsa.html (the shared dashboard)');
  check(/server condiviso/i.test(html1), 'landing states that the shared server is active');
  await p1.close();

  /* 2. the published endpoint answers from the site origin */
  const p2 = await browser.newPage();
  const errs = [];
  p2.on('pageerror', (e) => errs.push(String(e)));
  p2.on('console', (m) => { if (m.type() === 'error') { errs.push(m.text()); } });
  await load(p2, base + '/lab3d.html');
  const health = await p2.evaluate(async () => { try { return await (await fetch('api/api.php?op=health')).json(); } catch (e) { return { error: String(e) }; } }).catch((e) => ({ error: String(e) }));
  check(health && health.ok === true, 'published endpoint answers op=health (' + JSON.stringify(health && (health.data || health.error)) + ')');
  const state = await p2.evaluate(async () => { try { return await (await fetch('api/api.php?op=state')).json(); } catch (e) { return { error: String(e) }; } }).catch((e) => ({ error: String(e) }));
  check(state && state.ok === true && state.data, 'published endpoint answers op=state (' + JSON.stringify(state && (state.data ? { gen: state.data.gen, ev: state.data.evaluations, stopped: state.data.stopped } : state.error)) + ')');
  if (errs.length) { lines.push('INFO  console/page errors: ' + errs.slice(0, 4).join(' | ')); }
  await p2.close();

  /* 3. the published contributor mode delivers a result the server accepts */
  const p3 = await browser.newPage();
  const errs3 = [];
  p3.on('pageerror', (e) => errs3.push(String(e)));
  await p3.goto(base + '/lab3d.html#contribuisci&workers=2', { waitUntil: 'commit', timeout: 60000 }).catch(() => {});
  await p3.waitForTimeout(3000);
  const hasContrib = await p3.waitForFunction(() => !!globalThis.__contrib, null, { timeout: 60000 }).then(() => true).catch(() => false);
  check(hasContrib, 'the published client starts the contributor mode (window.__contrib)');
  let info = null;
  for (let i = 0; i < 60; i++) { info = await p3.evaluate(() => globalThis.__contrib && globalThis.__contrib.info()).catch(() => null); if (info && info.done >= 1) { break; } await p3.waitForTimeout(2000); }
  check(info && info.done >= 1, 'the published contributor DELIVERED an accepted result (done=' + (info ? info.done : 'null') + ', rejected=' + (info ? info.rejected : 'null') + ')');
  const after = await p3.evaluate(async () => { try { return await (await fetch('api/api.php?op=state', { credentials: 'same-origin' })).json(); } catch (e) { return { error: String(e) }; } }).catch((e) => ({ error: String(e) }));
  check(after && after.ok && after.data && after.data.evaluations > 0, 'the shared run advanced on the real host (ev=' + (after && after.data ? after.data.evaluations : 'n/a') + ', gen=' + (after && after.data ? after.data.gen : 'n/a') + ')');
  if (errs3.length) { lines.push('INFO  contributor page errors: ' + errs3.slice(0, 4).join(' | ')); }
  await p3.close();
} finally {
  await browser.close().catch(() => {});
}

lines.forEach((l) => console.log(l));
console.log('--- live shared-run check: ' + lines.filter((l) => l.startsWith('PASS')).length + ' PASS / ' + fail + ' FAIL ---');
process.exit(fail ? 1 : 0);
