/* Cost of exact-v1 (cycle 029, AC-2905): (a) a stable MICRO-benchmark of the per-call cost of the damping
 * function over the real argument distribution, and (b) an end-to-end run of the whole engine with exact vs
 * native exp. Node/V8 only (declared). Interleaved, several reps; min and median reported (min is the
 * least-noisy estimator; the machine is shared).
 *   node .swhouse/cycles/evidence-029/cost.mjs                                                                    */
import { loadL3, loadCurEngine } from '../../../lab3d/tests/load.mjs';

const L3 = loadL3();
const Current = loadCurEngine();                                                   // exact-v1 (shipped)
const Native = loadCurEngine((s) => s.replace('exp: expExact', 'exp: Math.exp'));  // same engine, native exp
const G = L3.Genome.PRESETS.C15B;
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const min = (a) => Math.min(...a);
function run(Eng, n, seed, steps, box) { const e = new Eng(G, { seed, n, box }); for (let s = 0; s < steps; s++) { e.substep(); } return e; }

/* --- (a) micro: the damping argument is exp(-gamma*dt); read it from an array so the JIT cannot
 * constant-fold/hoist the call (the naive version measured loop overhead, not the function). --- */
{
  const N = 2e8, MASK = 1023, A = new Float64Array(MASK + 1), REPS = 5;
  for (let k = 0; k <= MASK; k++) { A[k] = -(k / MASK * 10) / 240; }   // the real domain [-10/240, 0]
  const bench = (f) => { let acc = 0; for (let i = 0; i < N; i++) { acc += f(A[i & MASK]); } return acc; };
  const ex = (v) => L3.MathExact.exp(v);
  const tN = [], tE = [];
  bench(Math.exp); bench(ex);                                          // warm up / JIT
  for (let r = 0; r < REPS; r++) {
    let t = performance.now(); bench(Math.exp); tN.push(performance.now() - t);
    t = performance.now(); bench(ex); tE.push(performance.now() - t);
  }
  console.log('micro exp (2e8 calls) | native ns/call | exact ns/call | delta ns/call');
  console.log(`  ${((min(tN) / N) * 1e6).toFixed(3)} | ${((min(tE) / N) * 1e6).toFixed(3)} | ${(((min(tE) - min(tN)) / N) * 1e6).toFixed(3)}`);
}

/* --- (b) end-to-end: the whole engine, exact vs native exp, same box. --- */
console.log('\nend-to-end engine | native exp (min/med ms) | exact-v1 (min/med ms) | ratio(min)');
for (const [n, seed, steps] of [[200, 11, 9600], [1000, 11, 2400]]) {
  const box = L3.boxFor(n), REPS = 9, tN = [], tE = [];
  run(Native, n, seed, 120, box); run(Current, n, seed, 120, box);
  for (let r = 0; r < REPS; r++) {
    let t = performance.now(); run(Native, n, seed, steps, box); tN.push(performance.now() - t);
    t = performance.now(); run(Current, n, seed, steps, box); tE.push(performance.now() - t);
  }
  console.log(`  N=${String(n).padEnd(5)} ${steps} steps | ${min(tN).toFixed(0)} / ${med(tN).toFixed(0)} | ${min(tE).toFixed(0)} / ${med(tE).toFixed(0)} | ${(min(tE) / min(tN)).toFixed(4)}`);
}
