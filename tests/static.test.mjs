/* Static checks on the SHIPPED artifact transiti.html (T5-partial, AC-02
 * surface, Destroyer P5). These are static greps, NOT a network-log proof:
 * AC-02 remains PENDING (see step log). Run: node tests/static.test.mjs */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(ROOT, 'transiti.html'), 'utf8');
const S = { pass: 0, fail: 0 };
function ok(label, cond, detail) { console.log((cond ? 'PASS' : 'FAIL') + '  ' + label + (detail ? '   [' + detail + ']' : '')); if (cond) { S.pass++; } else { S.fail++; } }

/* --- AC-02 surface: no load-time network primitives --------------------- */
const patterns = [
  ['<script src', /<script[^>]*\ssrc=/i],
  ['<link', /<link[\s>]/i],
  ['<img', /<img[\s>]/i],
  ['@import', /@import/i],
  ['url(http', /url\(\s*['"]?https?:/i],
  ['fetch(', /\bfetch\s*\(/],
  ['XMLHttpRequest', /XMLHttpRequest/],
  ['new Image', /new\s+Image\s*\(/],
  ['sendBeacon', /sendBeacon/],
  ['WebSocket', /WebSocket/],
  ['EventSource', /EventSource/]
];
let hits = 0;
for (const [name, re] of patterns) { if (re.test(html)) { hits++; ok('AC-02 no "' + name + '"', false, 'found'); } }
ok('AC-02 no load-time network primitives (script/link/img/fetch/xhr/... )', hits === 0, 'hits=' + hits);
const anchors = (html.match(/<a\s/gi) || []).length;
ok('AC-02 external references are user-clickable anchors only (not requests)', anchors === 1, 'anchors=' + anchors);

/* --- CSP present -------------------------------------------------------- */
ok('meta CSP present', /http-equiv="Content-Security-Policy"/.test(html));

/* --- Destroyer P5: no dynamic value to a parser ------------------------- */
const bad = [
  ['.innerHTML =', /\.innerHTML\s*=/],
  ['insertAdjacentHTML(', /insertAdjacentHTML\s*\(/],
  ['outerHTML =', /\.outerHTML\s*=/],
  ['document.write(', /document\.write\s*\(/]
];
let inj = 0;
for (const [name, re] of bad) { if (re.test(html)) { inj++; ok('P5 no ' + name, false, 'found'); } }
ok('P5 no innerHTML/insertAdjacentHTML/outerHTML/document.write usage', inj === 0, 'hits=' + inj);

/* --- C2 seam ------------------------------------------------------------ */
const appScript = html.slice(html.lastIndexOf('<script>'));
const seamCount = (appScript.match(/Astronomy\./g) || []).length;
ok('A6 "Astronomy." occurrences confined to the ephemeris adapter block', seamCount > 0 &&
   appScript.indexOf('Astronomy.') > appScript.indexOf('src/ephemeris.js') &&
   appScript.indexOf('Astronomy.') < appScript.indexOf('src/houses.js'),
   'count=' + seamCount);

/* --- vendor integrity --------------------------------------------------- */
const vendor = fs.readFileSync(path.join(ROOT, 'vendor/astronomy.browser.min.js'), 'utf8');
const vhash = crypto.createHash('sha256').update(vendor).digest('hex').toUpperCase();
ok('vendor SHA-256 matches the cycle record', vhash === 'F41139A87941EA017AB902B954C9389FA27EA72083D7FAB4971756D7769D14E6', vhash);

/* --- MIT / CC BY-SA notices present ------------------------------------- */
ok('MIT notice present (vendor)', /MIT License/.test(html));
ok('CC BY-SA notice present (descriptions)', /CC BY-SA 4.0/.test(html));
ok('no "Antero Alli" anywhere (D5 revised)', !/Antero Alli|\bAlli\b/.test(html));

console.log('--- static: ' + S.pass + ' PASS / ' + S.fail + ' FAIL ---');
process.exitCode = S.fail;