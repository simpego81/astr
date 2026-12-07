/* Static purity / safety suite. Run: node lab/tests/static.test.mjs
 * The simulation core must be free of DOM, clock and un-seeded RNG (AC-608/609);
 * the whole app must avoid innerHTML with a variable (Destroyer hardening). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeSuite } from './loadcore.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const s = makeSuite('static');

const SIM = ['rng', 'population', 'planets', 'registry', 'params', 'grid', 'forces', 'bonds', 'ledger', 'phase', 'metrics', 'snapshot', 'engine', 'detector'].map((f) => 'lab/src/sim/' + f + '.js');
const ALL = SIM.concat(['lab/src/render/export.js', 'lab/src/render/palette.js', 'lab/src/render/canvas.js', 'lab/src/ui/panels.js', 'lab/src/app.js']);

const FORBIDDEN = ['Math.random', 'Date.', 'performance.', 'document.', 'window.', 'localStorage', 'XMLHttpRequest', 'fetch('];
let clean = true, offenders = [];
for (const rel of SIM) {
  const code = read(rel);
  for (const tok of FORBIDDEN) { if (code.includes(tok)) { clean = false; offenders.push(rel + ':' + tok); } }
}
s.ok('sim/ is free of DOM / clock / un-seeded RNG / network', clean, offenders.join(' '));

let inj = [];
for (const rel of ALL) {
  const code = read(rel);
  for (const tok of ['innerHTML', 'insertAdjacentHTML', 'outerHTML', 'document.write']) { if (code.includes(tok)) { inj.push(rel + ':' + tok); } }
}
s.ok('no innerHTML-like sink anywhere in the lab sources', inj.length === 0, inj.join(' '));

const html = read('lab/particle-elements.html');
s.ok('the built page has a strict CSP with no network', html.includes("default-src 'none'") && html.includes("connect-src 'none'"));
s.ok('the built page references no external script/link', !/<script[^>]+src=/i.test(html) && !/<link[^>]+href=/i.test(html));

process.exit(s.report() ? 1 : 0);