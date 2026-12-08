/* Cycle 032 — read-only probe of the LIVE site (diagnosis and, later, verification).
 * The host stands behind a JavaScript anti-bot challenge, so the requests are made from inside a real
 * browser engine, on the site's own origin. It only issues GETs that do not hand out work
 * (op=health, op=state, and op=population when the server has it): no job is leased, nothing is submitted.
 *
 *   node .swhouse/cycles/evidence-032/live-probe.mjs [baseUrl] [--tag before]
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PW = process.env.PW_DIR || path.join(os.tmpdir(), 'opencode', 'pw');
const require = createRequire(path.join(PW, 'package.json'));
const { firefox } = require('playwright');

const args = process.argv.slice(2);
const ti = args.indexOf('--tag');
const TAG = ti >= 0 ? args[ti + 1] : 'before';
const base = ((args[0] && !args[0].startsWith('--')) ? args[0] : 'https://astropeg.page.gd/').replace(/\/$/, '');
const lines = [];

const browser = await firefox.launch({ headless: true });
try {
  const page = await browser.newPage();
  for (let attempt = 0; attempt < 8; attempt++) {
    try { if (attempt === 0) { await page.goto(base + '/corsa.html', { waitUntil: 'commit', timeout: 60000 }); } } catch (e) { /* keep going */ }
    await page.waitForTimeout(3000);
    const html = await page.evaluate(() => document.documentElement.outerHTML).catch(() => '');
    if (/Corsa condivisa|Popolazione|astr/.test(html)) { break; }
  }
  lines.push('origin: ' + base + '   page title: ' + JSON.stringify(await page.title().catch(() => '?')));
  const probe = async (op, n) => page.evaluate(async ([o, k]) => {
    const out = [];
    for (let i = 0; i < k; i++) {
      const t = performance.now();
      try {
        const r = await fetch('api/api.php?op=' + o, { credentials: 'same-origin' });
        const txt = await r.text();
        let j = null; try { j = JSON.parse(txt); } catch (e) { /* not json */ }
        out.push({ ms: performance.now() - t, status: r.status, bytes: txt.length, json: j });
      } catch (e) { out.push({ ms: performance.now() - t, error: String(e) }); }
    }
    return out;
  }, [op, n]);
  const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  for (const op of ['health', 'state', 'population']) {
    const res = await probe(op, 5);
    const okRes = res.filter((r) => !r.error);
    const last = okRes[okRes.length - 1];
    lines.push('op=' + op + ': status ' + (last ? last.status : 'n/a') + ', median ' + (okRes.length ? med(okRes.map((r) => r.ms)).toFixed(0) : 'n/a') +
      ' ms, min ' + (okRes.length ? Math.min(...okRes.map((r) => r.ms)).toFixed(0) : 'n/a') + ' ms, ' + (last ? last.bytes : 'n/a') + ' B');
    const d = last && last.json ? (last.json.data || last.json) : null;
    if (op === 'health' && d) { lines.push('  health: ' + JSON.stringify(d)); }
    if (op === 'state' && d && d.gen !== undefined) {
      lines.push('  state: gen=' + d.gen + ' evaluations=' + d.evaluations + '/' + d.budget + ' stopped=' + d.stopped + ' oracle=' + d.oracleSize +
        ' contributors=' + d.contributors + ' history=' + (d.history ? d.history.length : 'n/a') + ' best=' + (d.best ? d.best.score : null));
    }
    if (op === 'population' && d && d.pop) {
      lines.push('  population: gen=' + d.gen + ' individuals=' + d.pop.length + ' evaluated=' + d.pop.filter((p) => p.score !== null && p.score !== undefined).length +
        ' history=' + (d.history ? d.history.length : 'n/a'));
    }
  }
} finally {
  await browser.close().catch(() => {});
}
lines.forEach((l) => console.log(l));
fs.writeFileSync(path.join(HERE, 'live-probe-' + TAG + '.out.txt'), lines.join('\n') + '\n');
