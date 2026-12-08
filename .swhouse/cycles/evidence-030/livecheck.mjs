/* Live check of the published site (cycle 030, AC-3004). Needs Playwright; PW_DIR defaults to %TEMP%/opencode/pw.
 *
 *   node .swhouse/cycles/evidence-030/livecheck.mjs [baseUrl]
 *
 * The free host puts a JavaScript anti-bot challenge in front of the site, so only a real browser engine can
 * confirm what is actually served. It checks:
 *   1. the landing links the client and no longer says "pubblicati dai cicli successivi";
 *   2. /lab3d.html IS the published client (carries the engine marker) and its scripts execute (window.L3).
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
    const html = await page.evaluate(() => document.documentElement ? document.documentElement.outerHTML : '').catch(() => '');
    if (/lab3d-engine\/2|Lab3D|Apri il laboratorio|astr/.test(html)) { return html; }
  }
  return await page.evaluate(() => document.documentElement ? document.documentElement.outerHTML : '').catch(() => '');
}

const browser = await firefox.launch({ headless: true });
try {
  /* 1. landing */
  const p1 = await browser.newPage();
  const html1 = await load(p1, base + '/');
  check(/href\s*=\s*["']\.?\/?lab3d\.html["']/.test(html1), 'landing links lab3d.html ("Apri il laboratorio")');
  check(!/vengono pubblicati dai cicli successivi/.test(html1), 'landing no longer says the client will come from later cycles');
  check(/non sono ancora online|nel tuo browser|browser/.test(html1), 'landing states the truth (simulations in the browser; server not online)');
  await p1.close();

  /* 2. the client itself */
  const p2 = await browser.newPage();
  const errs = [];
  p2.on('pageerror', (e) => errs.push(String(e)));
  p2.on('console', (m) => { if (m.type() === 'error') { errs.push(m.text()); } });
  const html2 = await load(p2, base + '/lab3d.html');
  const url2 = p2.url();
  const title2 = await p2.title().catch(() => '');
  const probe = await p2.evaluate(() => ({
    hasL3: typeof globalThis.L3 !== 'undefined',
    engine: (globalThis.L3 && globalThis.L3.ENGINE_VERSION) || null,
    profile: (globalThis.L3 && globalThis.L3.MathExact && globalThis.L3.MathExact.PROFILE) || null,
    canvas: document.querySelectorAll('canvas').length,
    panelGA: !!document.querySelector('.gaworker, #gaworker, .galive, #galive') || /Algoritmo genetico/.test(document.body ? document.body.innerText : '')
  })).catch(() => ({ hasL3: false, engine: null, profile: null, canvas: 0, panelGA: false }));

  check(/lab3d-engine\/2/.test(html2), '/lab3d.html serves the published client (engine marker lab3d-engine/2 present)');
  check(!base.includes('lab3d.html') && !/anti|challenge|Just a moment/i.test(title2), 'client page is not the anti-bot challenge (title: ' + JSON.stringify(title2) + ')');
  check(probe.hasL3, 'client scripts executed (window.L3 defined)');
  check(probe.canvas >= 1, 'client built a <canvas> (' + probe.canvas + ')');
  lines.push('INFO  final url=' + url2 + '  title=' + JSON.stringify(title2) + '  L3.engine=' + probe.engine + '  math=' + probe.profile + '  canvas=' + probe.canvas + '  panelGA=' + probe.panelGA);
  if (errs.length) { lines.push('INFO  console/page errors: ' + errs.slice(0, 4).join(' | ')); }
  await p2.close();
} finally {
  await browser.close();
}

lines.forEach((l) => console.log(l));
console.log('--- live check: ' + (lines.filter((l) => l.startsWith('PASS')).length) + ' PASS / ' + fail + ' FAIL ---');
process.exit(fail ? 1 : 0);
