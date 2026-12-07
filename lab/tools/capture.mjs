/* Particle Elements — M2 frame capture (Node-only CLI; NOT bundled into the page).
 *
 * Captures REPRESENTATIVE frames with a SAME-RESOLUTION, SAME-FRAMING protocol
 * (spec §5.1) by driving the built page's deterministic `#selftest&t=<sec>` in a
 * headless browser: the simulation advances to time t with no rAF, renders one
 * frame, and the browser screenshots it. Comparability is the point: the same
 * canvas, the same field, the same palette for every phase and transition.
 *
 *   node lab/tools/capture.mjs [--browser "msedge"] [--w 960 --h 540]
 *
 * Writes PNGs to .swhouse/cycles/evidence-010/frames/ plus a labels.json mapping
 * (kept separate so a BLIND evaluation can be done without the labels, §5.4).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadSim, ROOT } from '../tests/loadcore.mjs';
import { windows } from './instrument.mjs';

const PE = loadSim();
const EVID_NAME = String(arg('evid', 'evidence-011'));
const FRAMES = path.join(ROOT, '.swhouse', 'cycles', EVID_NAME, 'frames');
const PAGE = path.join(ROOT, 'lab', 'particle-elements.html');

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  if (i < 0) { return def; }
  const v = process.argv[i + 1];
  return (v === undefined || v.startsWith('--')) ? true : v;
}

const browserArg = String(arg('browser', process.env.PE_BROWSER || ''));
const W = Number(arg('w', 960));
const H = Number(arg('h', 540));

/* Resolve a browser executable: an explicit path, an env var, or a known install. */
function resolveBrowser(name) {
  const pathCands = [];
  if (name && (name.indexOf('\\') >= 0 || name.indexOf('/') >= 0)) { pathCands.push(name); }
  pathCands.push('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    (process.env.LOCALAPPDATA || '') + '\\Microsoft\\Edge\\Application\\msedge.exe',
    (process.env.LOCALAPPDATA || '') + '\\Google\\Chrome\\Application\\chrome.exe');
  for (const c of pathCands) { if (c && fs.existsSync(c)) { return c; } }
  return name || 'msedge';
}
const browser = resolveBrowser(browserArg);
const cfg = PE.Params.validate(PE.Params.defaults()).config;
const w = windows(cfg);
const offset = w.cycle; // second cycle: settled state

/* targets: phase midpoints + transition midpoints */
const targets = [];
w.phases.forEach((p) => { targets.push({ label: 'phase-' + p.name, t: offset + (p.start + p.end) / 2 }); });
w.transitions.forEach((tr) => { targets.push({ label: 'transition-' + tr.from + '-' + tr.to, t: offset + (tr.start + tr.end) / 2 }); });

fs.mkdirSync(FRAMES, { recursive: true });
const labels = { protocol: { url: 'file:///' + PAGE.replace(/\\/g, '/'), size: W + 'x' + H, page: 'lab/particle-elements.html' }, frames: [] };
const url = 'file:///' + PAGE.replace(/\\/g, '/');
for (const tg of targets) {
  const out = path.join(FRAMES, tg.label + '.png');
  const target = url + '#selftest&t=' + tg.t.toFixed(2);
  const args = ['--headless=new', '--disable-gpu', '--allow-file-access-from-files',
    '--hide-scrollbars', '--window-size=' + W + ',' + H, '--virtual-time-budget=30000',
    '--screenshot=' + out, target];
  try {
    execFileSync(browser, args, { stdio: 'ignore', timeout: 120000 });
    const ok = fs.existsSync(out) && fs.statSync(out).size > 0;
    labels.frames.push({ label: tg.label, t: +tg.t.toFixed(2), file: path.basename(out), ok });
    console.log((ok ? 'OK  ' : 'MISS') + ' ' + tg.label + '  t=' + tg.t.toFixed(2) + 's  -> ' + path.basename(out));
  } catch (e) {
    labels.frames.push({ label: tg.label, t: +tg.t.toFixed(2), file: path.basename(out), ok: false, error: String(e && e.message) });
    console.log('ERR ' + tg.label + ': ' + (e && e.message));
  }
}
fs.writeFileSync(path.join(FRAMES, 'labels.json'), JSON.stringify(labels, null, 1), 'utf8');
console.log('\nlabels: ' + path.join(FRAMES, 'labels.json'));
console.log('captured ' + labels.frames.filter((f) => f.ok).length + '/' + labels.frames.length + ' frames');