/* Cycle 006 — robustness of the key spike claims across seeds 2..5 (N=500, 1 cycle = 46 s).
 *  C1 Earth vs Air: topology (degree, bonds, clusters, largest) vs dynamics (KE, align)  -> mean of last 3 s of each phase
 *  C2 pure-elastic Water: breaks/s and strain (does the network accumulate rupture on its own?)
 *  C3 stress variant: time of first sample with >100 breaks/s after Water start (t=32)
 *  C4 Water ordering: bondCV Water vs Earth (pure elastic)
 */
import { Sim, PH, CYC, DT } from './spike-feasibility.mjs';
const f = (v, d = 2) => v.toFixed(d);
const PH2 = JSON.parse(JSON.stringify(PH)); for (const k of Object.keys(PH2)) { PH2[k].stressRate = 0; PH2[k].heat = 0; PH2[k].gain = 0; }

function runSeed(seed, ph) {
  const s = new Sim(500, seed, { ph }); const samples = []; let lastB = 0; const step = Math.round(0.5 / DT);
  for (let k = 1; k <= CYC / DT; k++) { s.step(); if (k % step === 0) { const m = s.metrics(); m.t = s.t; m.brk = (s.broken - lastB) * 2; lastB = s.broken; samples.push(m); } }
  return samples;
}
const win = (S, lo, hi, key) => { const r = S.filter((m) => m.t > lo && m.t <= hi); return r.reduce((a, m) => a + m[key], 0) / r.length; };

console.log('seed | Earth(deg bonds clus3 largest KE align bondCV) | Air(deg bonds clus3 largest KE align) | Water pure-elastic (brk/s strain bondCV slow%)');
const firstBurst = [];
for (const seed of [2, 3, 4, 5]) {
  const S = runSeed(seed, PH2);
  const e = (k) => win(S, 17, 20, k), a = (k) => win(S, 29, 32, k), w = (k) => win(S, 43, 46, k);
  console.log(seed + '    | ' + [e('degree'), e('bonds'), e('clusters3'), e('largest'), e('ke'), e('align'), e('bondCV')].map((v, i) => f(v, [2, 0, 0, 2, 2, 2, 3][i])).join(' ') + ' | ' + [a('degree'), a('bonds'), a('clusters3'), a('largest'), a('ke'), a('align')].map((v, i) => f(v, [2, 0, 0, 2, 2, 2][i])).join(' ') + ' | ' + [w('brk'), w('strain'), w('bondCV'), w('slow') * 100].map((v, i) => f(v, [1, 3, 3, 0][i])).join(' '));
}
console.log('\nstress variant (Solution 1): first 0.5 s sample with > 100 breaks/s after Water start (t=32); Water ends t=46');
for (const seed of [2, 3, 4, 5]) {
  const S = runSeed(seed, PH); const b = S.find((m) => m.t > 32 && m.brk > 100);
  const churn = S.filter((m) => m.t > 40 && m.t <= 46); console.log('seed ' + seed + ': first burst at t=' + (b ? f(b.t, 1) : 'none') + '   mean breaks/s in t=40..46: ' + f(churn.reduce((a, m) => a + m.brk, 0) / churn.length, 0) + '   bonds at t=46: ' + S[S.length - 1].bonds);
}
