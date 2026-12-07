/* Cross-engine end-to-end bit-identity proof for exact-v1 (cycle 029, evidence-029).
 *
 * Runs the INTEGRATED engine (the shipped src/sim/engine.js + its boxFor) in Node/V8, Firefox/SpiderMonkey
 * and WebKit/JavaScriptCore and compares the state fingerprint. Then runs the POSITIVE CONTROL: the same
 * page with the cycle-022 engine (native Math.exp/cbrt) MUST diverge across engines — otherwise the probe
 * would be measuring a broken channel, not a fixed one (E-2501).
 *
 * Run:  node .swhouse/cycles/evidence-029/crossengine.mjs
 * Needs Playwright; set PW_DIR to its install dir (default: %TEMP%/opencode/pw).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { loadL3, loadEngineFrom, ROOT } from '../../../lab3d/tests/load.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PW = process.env.PW_DIR || path.join(os.tmpdir(), 'opencode', 'pw');
const require = createRequire(path.join(PW, 'package.json'));
const { firefox, webkit } = require('playwright');

vm.runInThisContext(fs.readFileSync(path.join(HERE, 'hashstate.js'), 'utf8'), { filename: 'hashstate.js' });
const hashOf = globalThis.l3HashState;
const digestOf = globalThis.l3DigestF64;

function nodeMathTables() {
  const NE = 20000, expN = new Float64Array(NE), expE = new Float64Array(NE);
  for (let i = 0; i < NE; i++) { const x = -(i * 10 / NE) / 240; expN[i] = Math.exp(x); expE[i] = L3.MathExact.exp(x); }
  const NC = 6000, cbN = new Float64Array(NC), cbE = new Float64Array(NC);
  for (let j = 0; j < NC; j++) { const t = (j + 1) / 200; cbN[j] = Math.cbrt(t); cbE[j] = L3.MathExact.cbrt(t); }
  return { nativeExp: digestOf(expN), nativeCbrt: digestOf(cbN), exactExp: digestOf(expE), exactCbrt: digestOf(cbE) };
}

const L3 = loadL3();
const OldEngine = loadEngineFrom('.swhouse/cycles/evidence-029/engine-ref-cycle022.js');
const G = L3.Genome.PRESETS.C15B;

function nodeRun(mode, n, seed, steps) {
  const box = mode === 'old' ? 12 * Math.cbrt(n / 200) : L3.boxFor(n);
  const Eng = mode === 'old' ? OldEngine : L3.Engine;
  const e = new Eng(G, { seed, n, box });
  for (let s = 0; s < steps; s++) { e.substep(); }
  return { hash: hashOf(e), box, engine: mode === 'old' ? 'lab3d-engine/1' : L3.ENGINE_VERSION,
    profile: mode === 'old' ? null : L3.MathExact.PROFILE, formed: e.counters.formed, discharges: e.counters.discharges };
}

const CASES = [
  { n: 200, seed: 11, steps: 9600 },   // 40 s, box=12 exactly in every engine
  { n: 1000, seed: 11, steps: 2400 }   // 10 s, box comes from cbrt(5) -> the cbrt path is exercised
];

async function pageHash(browser, mode, c) {
  const page = await browser.newPage();
  const url = pathToFileURL(path.join(HERE, mode === 'old' ? 'probe-old.html' : 'probe-new.html')).href +
    '?m=' + mode + '&n=' + c.n + '&seed=' + c.seed + '&steps=' + c.steps;
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') { errors.push(m.text()); } });
  await page.goto(url);
  await page.waitForFunction(() => document.getElementById('o').textContent !== 'loading', null, { timeout: 120000 });
  const txt = await page.evaluate(() => document.getElementById('o').textContent);
  await page.close();
  if (errors.length) { throw new Error('console/page errors: ' + errors.join(' | ')); }
  return JSON.parse(txt);
}

const browsers = [['firefox', firefox], ['webkit', webkit]];
const newMath = {}, oldMath = {};
const lines = [];
let fail = 0;
function check(label, cond, detail) { lines.push((cond ? 'PASS' : 'FAIL') + '  ' + label + (detail ? '   [' + detail + ']' : '')); if (!cond) { fail++; } }

for (const c of CASES) {
  const node = { new: nodeRun('new', c.n, c.seed, c.steps), old: nodeRun('old', c.n, c.seed, c.steps) };
  const seenNew = {}, seenOld = {};
  for (const [name, type] of browsers) {
    const b = await type.launch();
    try {
      const rNew = await pageHash(b, 'new', c);
      const rOld = await pageHash(b, 'old', c);
      seenNew[name] = rNew; seenOld[name] = rOld;
      newMath[name] = rNew.math; oldMath[name] = rOld.math;
      check(`N=${c.n} ${name}: shipped engine hash == Node`, rNew.hash === node.new.hash, rNew.hash + ' vs ' + node.new.hash);
      check(`N=${c.n} ${name}: attribution (engine lab3d-engine/2, math exact-v1)`,
        rNew.engine === 'lab3d-engine/2' && rNew.profile === 'exact-v1', rNew.engine + '/' + rNew.profile);
      check(`N=${c.n} ${name}: control = native engine is the cycle-022 engine`,
        rOld.engine === 'lab3d-engine/1' && rOld.profile === null, rOld.engine);
    } finally { await b.close(); }
  }
  const newHashes = new Set(Object.values(seenNew).map((r) => r.hash));
  check(`N=${c.n} exact-v1 is bit-identical on all engines`, newHashes.size === 1, [...newHashes].join(','));
}

/* Function-level positive control: the native Math channel MUST differ across engines, the exact-v1 channel
 * MUST not. This is the E-2501 guard — an all-equal result must be shown to be capable of being unequal. */
{
  const nm = nodeMathTables();
  for (const [name] of browsers) {
    const m = newMath[name];
    check(`math channel ${name}: exact-v1 exp == Node`, m.exactExp === nm.exactExp, m.exactExp + ' vs ' + nm.exactExp);
    check(`math channel ${name}: exact-v1 cbrt == Node`, m.exactCbrt === nm.exactCbrt, m.exactCbrt + ' vs ' + nm.exactCbrt);
  }
  const nativeDiverges = browsers.some(([name]) => {
    const m = newMath[name];
    return m.nativeExp !== nm.nativeExp || m.nativeCbrt !== nm.nativeCbrt;
  });
  const detail = browsers.map(([name]) => {
    const m = newMath[name];
    return name + '(nativeExp ' + (m.nativeExp === nm.nativeExp ? '=Node' : '!=Node') +
      ', nativeCbrt ' + (m.nativeCbrt === nm.nativeCbrt ? '=Node' : '!=Node') + ')';
  }).join(', ');
  check('CONTROL: native Math diverges across engines (the channel CAN fail)', nativeDiverges, detail);
}

lines.forEach((l) => console.log(l));
console.log('--- cross-engine exact-v1: ' + (lines.length - fail) + ' PASS / ' + fail + ' FAIL ---');
process.exit(fail ? 1 : 0);
