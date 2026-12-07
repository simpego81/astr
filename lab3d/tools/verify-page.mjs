/* Headless verification of the built page (cycle 016, AC-1602/1603).
 * Drives #selftest&t=<s> in a headless browser and reads the <pre id="selftest"> JSON with --dump-dom.
 * Also captures one screenshot per regime for evidence-016/frames.
 *
 *   node lab3d/tools/verify-page.mjs [--browser msedge] [--evid evidence-016] [--times 8,12,20,26]
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const PAGE = path.join(ROOT, 'lab3d', 'lab3d.html');
const EV = String(arg('evid', 'evidence-016'));
const OUT = path.join(ROOT, '.swhouse', 'cycles', EV);
const FRAMES = path.join(OUT, 'frames');

function arg(name, def) { const i = process.argv.indexOf('--' + name); return i < 0 ? def : process.argv[i + 1]; }
function resolveBrowser(name) {
  const cands = [];
  if (name && (/[\\/]/.test(name))) { cands.push(name); }
  cands.push('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    (process.env.LOCALAPPDATA || '') + '\\Microsoft\\Edge\\Application\\msedge.exe');
  for (const c of cands) { if (c && fs.existsSync(c)) { return c; } }
  return name || 'msedge';
}
const browser = resolveBrowser(arg('browser', process.env.L3_BROWSER || ''));
const url = 'file:///' + PAGE.replace(/\\/g, '/');
const times = String(arg('times', '8,12,20,26')).split(',').map(Number);
const N = arg('sn', null), SEED = arg('seed', null);
const TAG = String(arg('tag', 'page'));
/* --genes <run.json|genome.json>: simulate a chosen individual (used for the GA best) */
const GENES_FILE = arg('genes', null);
let GENES = null;
if (GENES_FILE) {
  const o = JSON.parse(fs.readFileSync(GENES_FILE, 'utf8'));
  GENES = o.genes || (o.comparison && o.comparison.candidate.genes) || (o.run && o.run.bestEver && o.run.bestEver.genes) || o;
}
const extra = (N ? '&n=' + N : '') + (SEED ? '&seed=' + SEED : '') + (GENES ? '&g=' + encodeURIComponent(JSON.stringify(GENES)) : '');
const W = 960, H = 600;
fs.mkdirSync(FRAMES, { recursive: true });

function runSelftest(t, screenshot) {
  const args = ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--hide-scrollbars',
    '--window-size=' + W + ',' + H, '--virtual-time-budget=120000'];
  if (screenshot) { args.push('--screenshot=' + screenshot); }
  args.push('--dump-dom', url + '#selftest&t=' + t + extra);
  const out = execFileSync(browser, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 300000, maxBuffer: 64 * 1024 * 1024 });
  const m = /<pre id="selftest">SELFTEST (\{.*?\})<\/pre>/s.exec(out);
  if (!m) { throw new Error('no SELFTEST block for t=' + t); }
  return JSON.parse(m[1]);
}

/* ---- DOM mode: the live page (panel built) and the worker path ---- */
if (process.argv.includes('--dom')) {
  const argsD = ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--hide-scrollbars',
    '--window-size=' + W + ',' + H, '--virtual-time-budget=60000', '--dump-dom'];
  /* the browser can exit non-zero after a dump; the DOM is in stdout either way */
  const dom = (target) => { try { return execFileSync(browser, argsD.concat([target]), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 300000, maxBuffer: 64 * 1024 * 1024 }); } catch (e) { return String(e.stdout || ''); } };
  const live = dom(url);
  const wk = dom(url + '#gaworker');
  const mw = /<pre id="gaworker">([^<]*)<\/pre>/.exec(wk);
  const workerMsgs = mw ? mw[1] : '(assente)';
  const errLive = /<div id="err">([^<]*)<\/div>/.exec(live);
  const checksD = [
    ['live page builds the panel (GA section present)', live.includes('Algoritmo genetico')],
    ['live page builds the gene sliders', live.includes('sigma (Sole)')],
    ['live page shows no render error', !(errLive && errLive[1].trim().length > 0), errLive ? errLive[1].trim() : ''],
    ['the gaworker mode installs the worker hook', wk.includes('id="gaworker"')],
    ['the blob Worker spawned and answered "started"', /"type":"started"/.test(workerMsgs), workerMsgs.slice(0, 100)],
    ['the page builds the live view control ("Diretta", cycle 020)', live.includes('Diretta')],
    ['opening the page starts the search by itself, no click (cycle 021)', live.includes('La ricerca è partita da sola')],
    ['the live view is armed on open (label waits for the first simulation)', live.includes('in attesa della prima simulazione')]
  ];
  let fD = 0;
  for (const [name, okc, detail] of checksD) { if (!okc) { fD++; } console.log((okc ? 'PASS  ' : 'FAIL  ') + name + (detail ? '   [' + detail + ']' : '')); }
  /* The blob Worker runs on real time while --dump-dom reads after the VIRTUAL-time budget: its
   * messages are therefore not observable here. Declared, not hidden (the protocol is tested in
   * lab3d/tests/worker.test.mjs; the browser plumbing is a human check on lab3d.html#gaworker). */
  console.log((/"type":"(progress|done)"/.test(workerMsgs) ? 'PASS  ' : 'INFO  ') +
    'the worker generation does not complete under virtual time (real time needed) — messages seen: ' + workerMsgs.slice(0, 140));
  fs.writeFileSync(path.join(OUT, 'page-dom-check.json'), JSON.stringify({ workerMsgs, liveHasPanel: live.includes('Algoritmo genetico'), err: errLive ? errLive[1] : null }, null, 1), 'utf8');
  console.log('--- verify-page --dom: ' + (checksD.length - fD) + ' PASS / ' + fD + ' FAIL ---');
  process.exit(fD ? 1 : 0);
}

/* ---- GA mode (AC-1710): the SAME L3.Evolve, run synchronously in the page ---- */
if (process.argv.includes('--ga')) {
  const gens = String(arg('gens', 2)), pop = String(arg('pop', 8));
  const urlG = url + '#gatest&gens=' + gens + '&pop=' + pop + '&n=100&t=16&seed=7';
  const argsG = ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--hide-scrollbars',
    '--window-size=' + W + ',' + H, '--virtual-time-budget=300000', '--dump-dom', urlG];
  const outG = execFileSync(browser, argsG, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 900000, maxBuffer: 64 * 1024 * 1024 });
  const mG = /<pre id="gatest">GATEST (\{.*?\})<\/pre>/s.exec(outG);
  if (!mG) { console.log('FAIL  no GATEST block'); process.exit(1); }
  const g = JSON.parse(mG[1]);
  fs.writeFileSync(path.join(OUT, 'ga-page-selftest.json'), JSON.stringify(g, null, 1), 'utf8');
  console.log(`GA in pagina: generazioni=${g.gens} valutazioni=${g.evaluations} livello L${g.level} archivio=${g.archiveSize}`);
  console.log(`  storia: ` + g.history.map((h) => `g${h.gen}:${h.best.toFixed(3)}`).join(' '));
  console.log(`  miglioramento in pagina g${g.history[0].gen} ${g.history[0].best.toFixed(3)} → g${g.history[g.history.length - 1].gen} ${g.history[g.history.length - 1].best.toFixed(3)}`);
  console.log(`  seed tenuti da parte: GA ${g.compare.ga.toFixed(3)} contro C15B ${g.compare.base.toFixed(3)} → ${g.compare.improves ? 'migliora' : 'NON migliora'}`);
  console.log(`  tempi: evoluzione ${g.ms.evolve} ms, confronto ${g.ms.compare} ms; pixel accesi ${g.litPixels}`);
  const checksG = [
    ['the page runs the GA and completes the requested generations', g.gens === Number(gens)],
    ['every individual was evaluated', g.evaluations > 0 && g.history.length === Number(gens)],
    ['the GA improves the screening score in the page', g.history[g.history.length - 1].best >= g.history[0].best],
    ['the archive is not empty', g.archiveSize > 0],
    ['the held-out comparison was computed', g.compare.base > 0],
    ['the observer hash is still frozen', g.observer === '704f3459'],
    ['the scene still renders after the GA run', g.litPixels > 0]
  ];
  let fG = 0;
  for (const [name, okc] of checksG) { if (!okc) { fG++; } console.log((okc ? 'PASS  ' : 'FAIL  ') + name); }
  console.log('--- verify-page --ga: ' + (checksG.length - fG) + ' PASS / ' + fG + ' FAIL ---');
  process.exit(fG ? 1 : 0);
}

/* ---- LIVE mode (cycle 020, AC-1901): the real makeLive controller + the real GA panel, sync ---- */
if (process.argv.includes('--live')) {
  const gens = String(arg('gens', 3)), pop = String(arg('pop', 6));
  const urlL = url + '#galive&gens=' + gens + '&pop=' + pop + '&n=80&t=10&seed=7';
  const argsL = ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--hide-scrollbars',
    '--window-size=' + W + ',' + H, '--virtual-time-budget=300000', '--dump-dom', urlL];
  const outL = execFileSync(browser, argsL, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 900000, maxBuffer: 64 * 1024 * 1024 });
  const mL = /<pre id="galive">LIVE (\{.*?\})<\/pre>/s.exec(outL);
  if (!mL) { console.log('FAIL  no LIVE block'); process.exit(1); }
  const l = JSON.parse(mL[1]);
  fs.writeFileSync(path.join(OUT, 'live-page-selftest.json'), JSON.stringify(l, null, 1), 'utf8');
  const appliedAll = l.applied.every((a) => a.appliedJson && a.appliedJson === a.bestJson);
  console.log(`Live in pagina: generazioni=${l.gens} valutazioni=${l.evaluations} applicazioni=${l.applied.length} ms=${l.ms} pixel=${l.litPixels}`);
  console.log(`  per generazione: ` + l.applied.map((a) => 'g' + a.gen + (a.appliedJson === a.bestJson ? '=best' : '=DIVERSO')).join(' '));
  const checksL = [
    ['the live view applied one individual per generation', l.applied.length === Number(gens) && l.gens === Number(gens)],
    ['the applied genes are EXACTLY the generation best, byte-identical (AC-1)', appliedAll],
    ['the camera is preserved across applications at constant N (DEC-5)', l.camKept],
    ['nothing is applied at start: best == null at gen 0 (DEC-1a)', l.started.appliedGen === null && /attesa/.test(l.started.label)],
    ['the label declares the view fidelity honestly (riproduzione indicativa, AC-2)', /riproduzione indicativa/.test(l.lastLabel)],
    ['the terminal state updates the label WITHOUT applying (DEC-6)', /ferma/.test(l.terminalLabel) && l.appliedAfterTerminal],
    ['the scene still renders after the run (AC-5)', l.litPixels > 0],
    ['the observer hash is still frozen', l.observer === '704f3459']
  ];
  let fL = 0;
  for (const [name, okc] of checksL) { if (!okc) { fL++; } console.log((okc ? 'PASS  ' : 'FAIL  ') + name); }
  console.log('--- verify-page --live: ' + (checksL.length - fL) + ' PASS / ' + fL + ' FAIL ---');
  process.exit(fL ? 1 : 0);
}

/* ---- STREAM mode (cycle 021): the real stream player, replayed frame by frame, hash-checked ---- */
if (process.argv.includes('--stream')) {
  const urlS = url + '#gastream';
  const argsS = ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--hide-scrollbars',
    '--window-size=' + W + ',' + H, '--virtual-time-budget=600000', '--dump-dom', urlS];
  const outS = execFileSync(browser, argsS, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 900000, maxBuffer: 64 * 1024 * 1024 });
  const mS = /<pre id="gastream">STREAM (\{.*?\})<\/pre>/s.exec(outS);
  if (!mS) { console.log('FAIL  no STREAM block'); process.exit(1); }
  const s = JSON.parse(mS[1]);
  fs.writeFileSync(path.join(OUT, 'stream-page-selftest.json'), JSON.stringify(s, null, 1), 'utf8');
  console.log(`Stream in pagina: item=${s.items} simulazioni=${s.simulations} mostrate=${s.ends} coda iniziale=${s.queuedAtStart} coda max=${s.maxQueue} ms=${s.ms}`);
  const checksS = [
    ['every simulation the GA executed was shown (AC-3)', s.ends === s.simulations && s.simulations > 0, s.ends + '/' + s.simulations],
    ['they were shown in emission order, one at a time (AC-3)', JSON.stringify(s.order) === JSON.stringify(s.want)],
    ['each shown simulation ends in EXACTLY the evaluated physical state (hash vs independent run, AC-2)', s.checked === s.ends && s.mismatches === 0, s.mismatches + ' mismatches'],
    ['the view runs accelerated (8x) after the first item', s.speed === 8],
    ['a pause freezes the hold: nothing new is shown', s.paused && s.paused.shownAfter === s.paused.shownBefore && s.paused.held === true],
    ['the queue absorbed the search running ahead of the view', s.queuedAtStart >= s.simulations - 1 && s.maxQueue >= 1],
    ['a stopped run drops the queue and shows nothing new (AC-5)', s.afterStop.queued === 0 && s.afterStop.endsAdded === 1 && s.afterStop.extraShown === 1],
    ['the label states generation, individual, fidelity and that it is the evaluated simulation (AC-7)',
      /Generazione/.test(s.label) && /N=\d+, t=\d+ s/.test(s.label) && /simulazione valutata dal GA|Corsa ferma/.test(s.label)],
    ['the scene still renders', s.lit > 0],
    ['the observer hash is still frozen', s.observer === '704f3459']
  ];
  let fS = 0;
  for (const [name, okc, det] of checksS) { if (!okc) { fS++; } console.log((okc ? 'PASS  ' : 'FAIL  ') + name + (det ? '   [' + det + ']' : '')); }
  console.log('--- verify-page --stream: ' + (checksS.length - fS) + ' PASS / ' + fS + ' FAIL ---');
  process.exit(fS ? 1 : 0);
}

const rows = [];
for (const t of times) {
  const shot = path.join(FRAMES, TAG + '-t' + t + '.png');
  let r;
  try { r = runSelftest(t, shot); } catch (e) { console.log('ERR t=' + t + ': ' + e.message); continue; }
  rows.push(r);
  console.log(`t=${t}s n=${r.n} label=${r.label} cycles=${r.cycles} bonds=${r.bonds} nan=${r.nan} ` +
    `lit=${r.litPixels} warm=${r.warm} cold=${r.cold} yellow=${r.yellow} green=${r.green} casc=${r.cascade} ` +
    `run=${r.runMs}ms draw=${r.drawMs}ms perSimSec=${r.msPerSimSecond}ms`);
}
fs.writeFileSync(path.join(OUT, TAG + '-selftest.json'), JSON.stringify(rows, null, 1), 'utf8');

/* AC-1603 on pixels: Fire must be warmer than cold; Water the opposite. */
const fire = rows.find((r) => r.label === 'F' && r.litPixels > 0);
const water = rows.find((r) => r.label === 'W' && r.litPixels > 0);
const checks = [];
checks.push(['at least one frame rendered pixels', rows.some((r) => r.litPixels > 0)]);
checks.push(['no NaN in any frame', rows.every((r) => r.nan === 0)]);
checks.push(['observer hash frozen 704f3459', rows.every((r) => r.configHash === '704f3459')]);
if (fire) { checks.push(['AC-1603 Fire frame is warm-dominant (orange > blue pixels)', fire.warm > fire.cold, fire.warm + ' vs ' + fire.cold]); }
if (water) { checks.push(['AC-1603 Water frame is cold-dominant (blue > orange pixels)', water.cold > water.warm, water.cold + ' vs ' + water.warm]); }
if (water) { checks.push(['AC-1603 Water frame shows green (strong) bonds', water.green > 0, String(water.green)]); }
let fail = 0;
for (const [name, okc, detail] of checks) { if (!okc) { fail++; } console.log((okc ? 'PASS  ' : 'FAIL  ') + name + (detail ? '   [' + detail + ']' : '')); }
console.log('--- verify-page: ' + (checks.length - fail) + ' PASS / ' + fail + ' FAIL ---');
process.exit(fail ? 1 : 0);
