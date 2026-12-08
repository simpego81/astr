/* Cycle 032 — is the shared run's state file reachable on the REAL site? (read-only probe)
 *
 * The host puts a JS anti-bot challenge in front of everything, so only a real browser engine can ask.
 * From inside the site origin (so the challenge cookie is present) it requests the data file that the
 * PHP store creates at runtime and reports what comes back. It changes nothing: no op=job, no op=submit.
 *
 *   node .swhouse/cycles/evidence-032/live-data-exposure.mjs [baseUrl] [--tag before]
 */
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const PW = process.env.PW_DIR || path.join(os.tmpdir(), 'opencode', 'pw');
const require = createRequire(path.join(PW, 'package.json'));
const { firefox } = require('playwright');

const argv = process.argv.slice(2);
const TAG = argv.includes('--tag') ? argv[argv.indexOf('--tag') + 1] : 'before';
const positional = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--tag') { i++; continue; }
  if (!argv[i].startsWith('--')) { positional.push(argv[i]); }
}
const base = (positional[0] || 'https://astropeg.page.gd/').replace(/\/$/, '');
const lines = [];
let fail = 0;
const check = (ok, msg) => { lines.push((ok ? 'PASS' : 'FAIL') + '  ' + msg); if (!ok) { fail++; } };

const browser = await firefox.launch({ headless: true });
try {
  const page = await browser.newPage();
  for (let attempt = 0; attempt < 8; attempt++) {
    try { if (attempt === 0) { await page.goto(base + '/', { waitUntil: 'commit', timeout: 60000 }); } } catch (e) { /* keep going */ }
    await page.waitForTimeout(3000);
    const html = await page.evaluate(() => (document.documentElement ? document.documentElement.outerHTML : '')).catch(() => '');
    if (/lab3d|Apri il laboratorio|astr/.test(html)) { break; }
  }
  const probe = async (rel) => page.evaluate(async (u) => {
    try {
      const r = await fetch(u, { credentials: 'same-origin' });
      const t = await r.text();
      return { status: r.status, type: r.headers.get('content-type'), bytes: t.length, head: t.slice(0, 120) };
    } catch (e) { return { error: String(e) }; }
  }, base + rel).catch((e) => ({ error: String(e) }));

  const health = await probe('/api/api.php?op=health');
  check(health.status === 200, 'the published endpoint answers (' + JSON.stringify(health) + ')');
  for (const rel of ['/api/data/state.json', '/api/data/']) {
    const r = await probe(rel);
    lines.push('INFO  ' + rel + ' -> ' + JSON.stringify(r));
    const exposed = r.status === 200 && /\{/.test(r.head || '');
    check(!exposed, 'the runtime data is NOT served by the live host: ' + rel);
  }
  const cand = await probe('/src/coordinator.php');
  lines.push('INFO  /src/coordinator.php -> ' + JSON.stringify(cand));
} finally {
  await browser.close().catch(() => {});
}
lines.forEach((l) => console.log(l));
console.log('--- live data exposure: ' + lines.filter((l) => l.startsWith('PASS')).length + ' PASS / ' + fail + ' FAIL ---');
process.exit(fail ? 1 : 0);
