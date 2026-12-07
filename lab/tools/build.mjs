/* Build / assembly (lab/tools/build.mjs). Concatenates the lab sources, in a
 * declared order, into ONE self-contained HTML file that opens by double click
 * (file://). There is no runtime build and no dependency.
 *
 * Also enforces the purity seam: the files under lab/src/sim/ must not touch the
 * DOM, the clock or an un-seeded RNG. Run: node lab/tools/build.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

export const JS_ORDER = [
  'lab/src/sim/rng.js', 'lab/src/sim/population.js', 'lab/src/sim/planets.js', 'lab/src/sim/registry.js', 'lab/src/sim/params.js',
  'lab/src/sim/grid.js', 'lab/src/sim/forces.js', 'lab/src/sim/bonds.js', 'lab/src/sim/ledger.js',
  'lab/src/sim/phase.js', 'lab/src/sim/metrics.js', 'lab/src/sim/snapshot.js', 'lab/src/sim/engine.js',
  'lab/src/sim/detector.js',
  'lab/src/render/export.js', 'lab/src/render/palette.js', 'lab/src/render/canvas.js',
  'lab/src/ui/panels.js', 'lab/src/app.js'
];

/* purity seam */
const FORBIDDEN = ['Math.random', 'Date.', 'performance.', 'document.', 'window.', 'localStorage', 'XMLHttpRequest', 'fetch('];
for (const rel of JS_ORDER) {
  if (!rel.startsWith('lab/src/sim/')) { continue; }
  const code = read(rel);
  for (const tok of FORBIDDEN) {
    if (code.includes(tok)) {
      console.error('BUILD FAILED: `' + tok + '` found in pure module ' + rel);
      process.exit(1);
    }
  }
}
/* anti-injection rule over the whole app */
for (const rel of JS_ORDER) {
  const code = read(rel);
  for (const tok of ['innerHTML', 'insertAdjacentHTML', 'outerHTML', 'document.write']) {
    if (code.includes(tok)) { console.error('BUILD FAILED: `' + tok + '` in ' + rel + ' (use textContent/createElement)'); process.exit(1); }
  }
}

const css = read('lab/src/page.css');
const app = JS_ORDER.map((rel) => '/* ==== ' + rel + ' ==== */\n' + read(rel)).join('\n\n');
const tpl = read('lab/src/page.template.html');
const out = tpl.replace('/*__CSS__*/', () => css).replace('/*__APP__*/', () => app);
const dest = path.join(ROOT, 'lab/particle-elements.html');
fs.writeFileSync(dest, out, 'utf8');
const hash = crypto.createHash('sha256').update(out).digest('hex').toUpperCase();
console.log('Wrote ' + dest);
console.log('size: ' + Buffer.byteLength(out, 'utf8') + ' bytes');
console.log('sha256: ' + hash);
console.log('seam OK: sim/ is DOM/clock/RNG free; no innerHTML with a variable');