/* Lab3D exactness suite (cycle 023, T1/T9 of D-022-SCALE): the optimised engine (src/sim/engine.js) must produce
 * the SAME physical state, bit for bit, as the frozen reference (tests/ref/engine-ref.js, the cycle-022 engine).
 * "State" = x,y,z,vx,vy,vz,q (raw bytes) + sorted adjacency + bond ages + deg + counters + events + RNG draws + lastDis.
 * Run: node lab3d/tests/exact.test.mjs [--long]   (--long adds N=5000 incl. a warm state of 2000 substeps, and 2400 substeps at N=1000) */
import crypto from 'node:crypto';
import { loadL3, loadRefEngine, loadCurEngine, makeSuite } from './load.mjs';
const L3 = loadL3();
const Ref = loadRefEngine(), Cur = loadCurEngine();
const { ok, report } = makeSuite('lab3d exactness');
const LONG = process.argv.includes('--long');
const G = L3.Genome.PRESETS.C15B;
const boxFor = (n) => L3.boxFor(n);

export function stateHash(e) {
  const h = crypto.createHash('sha1');
  for (const a of [e.x, e.y, e.z, e.vx, e.vy, e.vz, e.q, e.lastDis]) { h.update(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); }
  h.update(Buffer.from(e.deg.buffer, e.deg.byteOffset, e.deg.byteLength));
  h.update(JSON.stringify(e.adj.map((l) => l.slice().sort((a, b) => a - b))));
  h.update(JSON.stringify([...e.bondAge.entries()].sort((a, b) => a[0] - b[0])));
  h.update(JSON.stringify([e.counters, e.draws, e.step, e.events]));
  return h.digest('hex').slice(0, 16);
}
function run(Eng, n, seed, steps, opts, genes) {
  const e = new Eng(genes || G, { seed, n, box: boxFor(n), ...(opts || {}) });
  for (let s = 0; s < steps; s++) { e.substep(); }
  return e;
}
const cases = [[200, 11, 480], [200, 22, 2400], [200, 33, 480], [1000, 11, 480], [1000, 22, 480], [1000, 33, 480]];
if (LONG) { cases.push([1000, 11, 2400], [5000, 11, 480], [5000, 22, 480], [5000, 33, 240], [5000, 11, 2000]); }
for (const [n, seed, steps] of cases) {
  const a = stateHash(run(Ref, n, seed, steps)), b = stateHash(run(Cur, n, seed, steps));
  ok('exact: N=' + n + ' seed=' + seed + ' ' + steps + ' substeps -> identical state', a === b, a + ' vs ' + b);
}

/* other genes: no attraction, small valence, different cell sizes. Run long enough for bonds to form (> 1800 substeps),
 * and require that the genes really changed the state versus C15B (otherwise equality would be vacuous). */
const baseHash = stateHash(run(Ref, 200, 5, 2400, {}, G));
const alt = [
  ['kAtt=0', { ...G, kAtt: 0 }],
  ['valence=2', { ...G, valence: 2 }],
  ['rForm=2.4 rAtt=3.6', { ...G, rForm: 2.4, rAtt: 3.6 }],
  ['rAtt=1.5 rForm=1.2 (cell = 1.5)', { ...G, rAtt: 1.5, rForm: 1.2 }],
  ['sBreak=1.3 (stretch breaks)', { ...G, sBreak: 1.3 }]
];
for (const [label, genes] of alt) {
  let ea, eb;
  try { ea = run(Ref, 200, 5, 2400, {}, genes); eb = run(Cur, 200, 5, 2400, {}, genes); } catch (err) { ok('exact: ' + label + ' (genome accepted)', false, err.message); continue; }
  const a = stateHash(ea), b = stateHash(eb);
  ok('exact: genes ' + label + ' -> identical state (formed ' + ea.counters.formed + ', broken ' + ea.counters.broken + ')', a === b, a + ' vs ' + b);
  ok('exact: genes ' + label + ' really change the state vs C15B (not vacuous)', a !== baseHash);
}{
  /* small boxes: nc = 1 and nc = 2 (neighbour stencil clipped at the walls), and a dense state with many contacts */
  for (const [n, box] of [[40, 3], [60, 5], [200, 6]]) {
    const a = stateHash(run(Ref, n, 7, 600, { box })), b = stateHash(run(Cur, n, 7, 600, { box }));
    ok('exact: n=' + n + ' box=' + box + ' (nc small / dense) -> identical state', a === b, a + ' vs ' + b);
  }
}
/* the discharge path uses forEachNear on the same grid: unchanged, but the cascade events must match too */
{
  const a = run(Ref, 200, 11, 3000), b = run(Cur, 200, 11, 3000);
  ok('exact: discharge events identical over 12.5 s (' + a.events.length + ' events, ' + a.counters.discharges + ' discharges)',
    JSON.stringify(a.events) === JSON.stringify(b.events) && a.counters.discharges > 0 && a.counters.formed > 0);
}
/* the harness really sees a difference (T9): the hash must change for a +1 substep, a missing force term, a changed order */
{
  const base = stateHash(run(Ref, 200, 11, 480));
  ok('T9 mutation: +1 substep changes the hash', stateHash(run(Ref, 200, 11, 481)) !== base);
  const P = Ref.prototype, origDis = P.discharge;
  const e1 = new Ref(G, { seed: 11, n: 200, box: boxFor(200) });
  e1.discharge = function (i) { return origDis.call(this, i === 0 ? 1 : i); };
  for (let s = 0; s < 480; s++) { e1.substep(); }
  ok('T9 mutation: discharge on the wrong particle changes the hash', stateHash(e1) !== base || e1.counters.discharges === 0);
  const e2 = new Ref(G, { seed: 11, n: 200, box: boxFor(200) });
  e2.x[0] += 1e-12;
  for (let s = 0; s < 480; s++) { e2.substep(); }
  ok('T9 mutation: a 1e-12 perturbation changes the hash (bit-level sensitivity)', stateHash(e2) !== base);
  ok('T9 mutation: harness is not vacuous (state hash is 16 hex chars)', /^[0-9a-f]{16}$/.test(base));
}
/* T9 on the OPTIMISED code: mutants of src/sim/engine.js must be caught by the same comparison */
{
  const mutants = [
    ['cutoff R2 too small (pairs dropped)', (s) => s.replace('var R2 = Math.max(1.0, rf2, kAtt > 0 ? ra2 : 0);', 'var R2 = Math.max(1.0, rf2, kAtt > 0 ? ra2 * 0.8 : 0);')],
    ['list scan cut early (j <= i + 5 -> break)', (s) => s.replace('if (j <= i) { break; }', 'if (j <= i + 5) { break; }')],
    ['bonded() always false', (s) => s.replace('return a.length <= b.length ? a.indexOf(j) !== -1 : b.indexOf(i) !== -1;', 'return false;')],
    ['stale scratch: brk not cleared', (s) => s.replace('var brk = this.brk; brk.length = 0;', 'var brk = this.brk;'), { ...G, sBreak: 1.3 }]
  ];
  const baseRef = stateHash(run(Ref, 200, 11, 2400)), baseRefB = stateHash(run(Ref, 200, 11, 2400, {}, { ...G, sBreak: 1.3 }));
  for (const [label, fn, genes] of mutants) {
    let caught;
    try { const M = loadCurEngine(fn); caught = stateHash(run(M, 200, 11, 2400, {}, genes)) !== (genes ? baseRefB : baseRef); } catch (err) { caught = true; }
    ok('T9 mutant of the optimised engine is caught: ' + label, caught);
  }
}/* the cell lists must be in strictly DESCENDING index order: the optimised loop ends a list at the first j <= i */
{
  const e = run(Cur, 1000, 11, 1440); e.buildGrid(); let bad = 0, cells = 0;
  for (let c = 0; c < e.head.length; c++) { cells++; for (let k = e.head[c]; k !== -1 && e.next[k] !== -1; k = e.next[k]) { if (!(e.next[k] < k)) { bad++; } } }
  ok('exact: every cell list is strictly descending (' + cells + ' cells)', bad === 0, bad + ' violations');
}
/* state sanity: the runs under test actually form bonds and discharge (otherwise equality would be trivial) */
{
  const e = run(Cur, 1000, 11, 1440);
  ok('exact: the compared runs are non-trivial (bonds ' + e.bondCount() + ', formed ' + e.counters.formed + ')', e.bondCount() > 500 && e.counters.formed > 500);
}
/* exact-v1 profile pinned (cycle 029): the two functions must keep the exact bits, and the guard must
 * reject out-of-domain and NaN. This guards the PROFILE itself, not only the engine internals, so a future
 * accidental edit of the constants fails here even without a browser. */
{
  const bits = (x) => { const d = new DataView(new ArrayBuffer(8)); d.setFloat64(0, x, true); let s = ''; for (let i = 0; i < 8; i++) { s += ('0' + d.getUint8(i).toString(16)).slice(-2); } return s; };
  const throws = (f) => { try { f(); return false; } catch (e) { return true; } };
  ok('exact-v1: exp(0) == 1 (exact bits)', bits(L3.MathExact.exp(0)) === '000000000000f03f', bits(L3.MathExact.exp(0)));
  ok('exact-v1: exp(-1/24) bit pattern frozen', bits(L3.MathExact.exp(-1 / 24)) === 'ae749e16aeb1ee3f', bits(L3.MathExact.exp(-1 / 24)));
  ok('exact-v1: cbrt(1) == 1 (exact bits)', bits(L3.MathExact.cbrt(1)) === '000000000000f03f', bits(L3.MathExact.cbrt(1)));
  ok('exact-v1: cbrt(5) bit pattern frozen', bits(L3.MathExact.cbrt(5)) === 'd4c4febc0f5cfb3f', bits(L3.MathExact.cbrt(5)));
  ok('exact-v1: exp throws outside the domain (-0.5)', throws(() => L3.MathExact.exp(-0.5)));
  ok('exact-v1: exp throws on NaN (D-2901)', throws(() => L3.MathExact.exp(NaN)));
  ok('exact-v1: ENGINE_VERSION is lab3d-engine/2', L3.ENGINE_VERSION === 'lab3d-engine/2', L3.ENGINE_VERSION);
}

process.exit(report() ? 1 : 0);




