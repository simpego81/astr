/* Cycle 032 — characterise WHY /api/data/state.json is not reachable on the live host.
 * It compares several paths through the anti-bot challenge, so the conclusion is not "it failed" but
 * "it fails like THIS, and here is what still answers". Read-only.
 *
 *   node .swhouse/cycles/evidence-032/live-paths.mjs
 */
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const PW = process.env.PW_DIR || path.join(os.tmpdir(), 'opencode', 'pw');
const require = createRequire(path.join(PW, 'package.json'));
const { firefox } = require('playwright');
const base = 'https://astropeg.page.gd';

const PATHS = [
  '/api/api.php?op=health', '/api/api.php?op=state', '/api/api.php?op=population',
  '/api/data/state.json', '/api/data/', '/api/data/nonexistent.json',
  '/api/nonexistent.json', '/api/data/state.json.bak', '/nope.html',
  '/lab3d.html', '/corsa.html', '/popolazione.html', '/come-funziona.html', '/index.html'
];

const browser = await firefox.launch({ headless: true });
const rows = [];
try {
  const page = await browser.newPage();
  await page.goto(base + '/', { waitUntil: 'commit', timeout: 60000 }).catch(() => {});
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(2500);
    const h = await page.evaluate(() => document.documentElement ? document.documentElement.outerHTML.length : 0).catch(() => 0);
    if (h > 1000) { break; }
  }
  for (const p of PATHS) {
    const r = await page.evaluate(async (u) => {
      try {
        const res = await fetch(u, { credentials: 'same-origin', cache: 'no-store' });
        const t = await res.text();
        return { status: res.status, type: res.headers.get('content-type'), bytes: t.length, head: t.slice(0, 70).replace(/\s+/g, ' ') };
      } catch (e) { return { networkError: String(e && e.message) }; }
    }, base + p);
    rows.push({ path: p, ...r });
    console.log(p.padEnd(34) + (r.status !== undefined ? ('status=' + r.status + '  ' + String(r.type).padEnd(26) + r.bytes + ' B  ' + JSON.stringify(r.head)) : ('network error: ' + r.networkError)));
  }
} finally {
  await browser.close().catch(() => {});
}
console.log('\n--- interpretation ---');
const d = rows.find((r) => r.path === '/api/data/state.json');
const n = rows.find((r) => r.path === '/api/data/nonexistent.json');
console.log('state.json:      ' + (d && d.status !== undefined ? 'status ' + d.status : 'network error'));
console.log('nonexistent.json ' + (n && n.status !== undefined ? 'status ' + n.status : 'network error'));
console.log('=> ' + (d && n && d.status === n.status && d.networkError === n.networkError
  ? 'the two behave the SAME: that path prefix does not serve files at all on this host (not "a file we can read")'
  : 'the two behave DIFFERENTLY: state.json is treated as a real (protected) file'));
