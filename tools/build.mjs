/* Build / assembly step (tools/build.mjs).
 * Produces the SINGLE shipped artifact C:\projects\astr\transiti.html by inlining
 * the vendor blob, the CSS and the app. There is NO runtime build: the shipped
 * file is one self-contained HTML page.
 * Run: node tools/build.mjs
 *
 * Also enforces the C2 seam (Critic A6): the string `Astronomy.` must appear
 * only inside src/ephemeris.js among the src files.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const JS_ORDER = [
  'src/data.js', 'src/ephemeris.js', 'src/houses.js', 'src/timeres.js',
  'src/format.js', 'src/describe.js', 'src/engine.js', 'src/view.js', 'src/fx.js', 'src/app.js'
];

/* --- C2 seam guard ------------------------------------------------------- */
let seamViolations = [];
for (const rel of JS_ORDER) {
  if (rel === 'src/ephemeris.js') { continue; }
  const code = read(rel);
  if (code.includes('Astronomy.')) { seamViolations.push(rel); }
}
if (seamViolations.length) {
  console.error('BUILD FAILED: `Astronomy.` found outside src/ephemeris.js in: ' + seamViolations.join(', '));
  process.exit(1);
}

const vendor = read('vendor/astronomy.browser.min.js');
if (vendor.includes('</script') || vendor.includes('<!--')) {
  console.error('BUILD FAILED: vendor blob contains a sequence unsafe for inlining.');
  process.exit(1);
}
const css = read('src/page.css');
const app = JS_ORDER.map((rel) => '/* ==== ' + rel + ' ==== */\n' + read(rel)).join('\n\n');
const tpl = read('src/page.template.html');

const out = tpl
  .replace('/*__CSS__*/', () => css)
  .replace('/*__VENDOR__*/', () => vendor)
  .replace('/*__APP__*/', () => app);

const dest = path.join(ROOT, 'transiti.html');
fs.writeFileSync(dest, out, 'utf8');

const hash = crypto.createHash('sha256').update(out).digest('hex').toUpperCase();
const vendorHash = crypto.createHash('sha256').update(vendor).digest('hex').toUpperCase();
console.log('Wrote ' + dest);
console.log('size: ' + Buffer.byteLength(out, 'utf8') + ' bytes');
console.log('sha256(transiti.html): ' + hash);
console.log('sha256(vendor/astronomy.browser.min.js): ' + vendorHash);
console.log('seam OK: `Astronomy.` only in src/ephemeris.js');