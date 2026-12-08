/* Build (lab3d/tools/build.mjs). Concatenates the Lab3D sources, in a declared order, into ONE
 * self-contained HTML file that opens by double click (file://). No runtime build, no dependency.
 * Enforces the purity seam (src/sim must not touch DOM/clock/unseeded RNG) and the anti-injection rule.
 * Run: node lab3d/tools/build.mjs   ->  lab3d/lab3d.html */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

export const JS_ORDER = [
  'lab3d/src/sim/rng.js', 'lab3d/src/sim/genome.js', 'lab3d/src/sim/engine.js', 'lab3d/src/sim/observer.js',
  'lab3d/src/ga/fitness.js', 'lab3d/src/ga/evolve.js', 'lab3d/src/ga/pool.js',
  'lab3d/src/render/palette.js', 'lab3d/src/render/webgl.js', 'lab3d/src/ui/panel.js', 'lab3d/src/ui/ga-panel.js',
  'lab3d/src/ui/live-view.js', 'lab3d/src/ui/contributor.js', 'lab3d/src/app.js'
];

/* The worker bundle carries the pure core + the GA (it must not need the renderer or the DOM). */
export const GA_ORDER = [
  'lab3d/src/sim/rng.js', 'lab3d/src/sim/genome.js', 'lab3d/src/sim/engine.js', 'lab3d/src/sim/observer.js',
  'lab3d/src/ga/fitness.js', 'lab3d/src/ga/evolve.js', 'lab3d/src/ga/pool.js', 'lab3d/src/ga/worker.js'
];

const PURE_PREFIXES = ['lab3d/src/sim/', 'lab3d/src/ga/'];
const FORBIDDEN = ['Math.random', 'Date.', 'performance.', 'document.', 'window.', 'localStorage', 'XMLHttpRequest', 'fetch('];
for (const rel of JS_ORDER) {
  if (!PURE_PREFIXES.some((p) => rel.startsWith(p))) { continue; }
  const code = read(rel);
  for (const tok of FORBIDDEN) {
    if (code.includes(tok)) { console.error('BUILD FAILED: `' + tok + '` found in pure module ' + rel); process.exit(1); }
  }
}
for (const rel of JS_ORDER) {
  const code = read(rel);
  for (const tok of ['innerHTML', 'insertAdjacentHTML', 'outerHTML', 'document.write']) {
    if (code.includes(tok)) { console.error('BUILD FAILED: `' + tok + '` in ' + rel + ' (use textContent/createElement)'); process.exit(1); }
  }
}
/* D2 (Destroyer): no scene timers anywhere in the page sources */
for (const rel of JS_ORDER) {
  const code = read(rel);
  for (const tok of ['setTimeout', 'setInterval']) {
    if (code.includes(tok)) { console.error('BUILD FAILED: `' + tok + '` in ' + rel + ' (no scene timers allowed)'); process.exit(1); }
  }
}

const css = read('lab3d/src/page.css');
const app = JS_ORDER.map((rel) => '/* ==== ' + rel + ' ==== */\n' + read(rel)).join('\n\n');
const ga = GA_ORDER.map((rel) => '/* ==== ' + rel + ' ==== */\n' + read(rel)).join('\n\n');
if (ga.includes('</' + 'script')) { console.error('BUILD FAILED: the worker bundle contains a script end tag'); process.exit(1); }
const tpl = read('lab3d/src/page.template.html');
const out = tpl.replace('/*__CSS__*/', () => css).replace('/*__APP__*/', () => app).replace('/*__GA__*/', () => ga);
const dest = path.join(ROOT, 'lab3d/lab3d.html');
fs.writeFileSync(dest, out, 'utf8');
const hash = crypto.createHash('sha256').update(out).digest('hex').toUpperCase();
console.log('Wrote ' + dest);
console.log('size: ' + Buffer.byteLength(out, 'utf8') + ' bytes');
console.log('sha256: ' + hash);
console.log('seam OK: sim/ is DOM/clock/RNG free; no innerHTML with a variable; no scene timers');
