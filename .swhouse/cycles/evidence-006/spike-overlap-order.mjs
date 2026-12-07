/* Cycle 006 — G1: does the soft-core repulsion prevent overlap/collapse? G2: how ordered is Water (pure elastic)?
 * G3: is the Water rupture a propagating front or a simultaneous burst (spatial test with per-particle heterogeneity)?
 */
import { Sim, PH, CYC, DT, R0, L0, W, H } from './spike-feasibility.mjs';
const f = (v, d = 2) => v.toFixed(d);

function nnStats(s) {
  const n = s.n; let sum = 0, lt03 = 0, lt05 = 0, min = 1e9;
  for (let i = 0; i < n; i++) { let b = 1e9; for (let j = 0; j < n; j++) { if (i !== j) { const d = Math.hypot(s.x[i] - s.x[j], s.y[i] - s.y[j]); if (d < b) { b = d; } } } sum += b; if (b < 0.3 * R0) { lt03++; } if (b < 0.5 * R0) { lt05++; } if (b < min) { min = b; } }
  return { nn: sum / n, p03: 100 * lt03 / n, p05: 100 * lt05 / n, min };
}
/* order: share of bonds whose length is within +-10% of L0, and degree histogram */
function order(s) {
  let ok = 0, tot = 0; for (const b of s.bonds.values()) { const r = Math.hypot(s.x[b.a] - s.x[b.b], s.y[b.a] - s.y[b.b]); tot++; if (Math.abs(r - L0) / L0 < 0.1) { ok++; } }
  const hist = [0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < s.n; i++) { hist[Math.min(6, s.adj[i].length)]++; }
  return { within10: tot ? 100 * ok / tot : 0, hist: hist.join('/') };
}

console.log('=== G1 overlap vs repulsion strength (pure elastic variant, N=500, seed 1), sampled at end of each phase ===');
for (const kRep of [4, 15, 40]) {
  const ph = JSON.parse(JSON.stringify(PH)); for (const k of Object.keys(ph)) { ph[k].kRep = ph[k].kRep * kRep / 4; ph[k].stressRate = 0; ph[k].heat = 0; ph[k].gain = 0; }
  const s = new Sim(500, 1, { ph }); const marks = { 8: 'fire', 20: 'earth', 32: 'air', 46: 'water' }; const rows = [];
  for (let k = 1; k <= 46 / DT; k++) { s.step(); const t = Math.round(s.t * 1000) / 1000; for (const m of Object.keys(marks)) { if (Math.abs(t - m) < DT / 2) { const o = nnStats(s); rows.push(marks[m].padEnd(6) + 'NN=' + f(o.nn) + ' min=' + f(o.min, 3) + ' <0.3R0=' + f(o.p03, 0) + '% <0.5R0=' + f(o.p05, 0) + '% bonds=' + s.bonds.size); } } }
  console.log('kRep base ' + kRep + ':\n  ' + rows.join('\n  '));
}

console.log('\n=== G2 order of the Water network (pure elastic, kRep 15): bonds within +-10 % of L0, degree histogram 0..6+ ===');
{ const ph = JSON.parse(JSON.stringify(PH)); for (const k of Object.keys(ph)) { ph[k].kRep = ph[k].kRep * 15 / 4; ph[k].stressRate = 0; ph[k].heat = 0; ph[k].gain = 0; }
  const s = new Sim(500, 1, { ph }); const rows = [];
  for (let k = 1; k <= 46 / DT; k++) { s.step(); const t = Math.round(s.t * 1000) / 1000; if ([20, 32, 40, 46].some((m) => Math.abs(t - m) < DT / 2)) { const o = order(s); rows.push('t=' + f(t, 0) + ' ' + s.phase.padEnd(6) + 'bonds within 10% of L0: ' + f(o.within10, 0) + '%   degree hist ' + o.hist); } }
  console.log(rows.join('\n')); }

console.log('\n=== G3 rupture: simultaneous or propagating? per-particle stress heterogeneity + local sharing (N=500) ===');
/* take the Solution-1 system, compare burst width with uniform vs heterogeneous initial stress, measured as the time between the 10 % and 90 % cumulative breaks (after t=32) */
function burst(seedStress) {
  const ph = JSON.parse(JSON.stringify(PH)); ph.water.stressRate = 0.12;
  const s = new Sim(500, 1, { ph }); const rnd = (() => { let a = 99; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; })();
  const susc = new Float64Array(500).fill(1); if (seedStress) { for (let i = 0; i < 500; i++) { susc[i] = 0.4 + 1.2 * rnd(); } }
  const breaks = []; const origDelete = s.bonds.delete.bind(s.bonds); s.bonds.delete = (key) => { const ok = origDelete(key); if (ok && s.t > 32) { breaks.push(s.t); } return ok; };
  /* heterogeneity: scale each particle's stress accumulation via its susceptibility */
  const origStep = s.step.bind(s);
  s.step = () => { const before = Float64Array.from(s.s); origStep(); if (seedStress) { for (let i = 0; i < 500; i++) { s.s[i] = before[i] + (s.s[i] - before[i]) * susc[i]; } } };
  for (let k = 0; k < 46 / DT; k++) { s.step(); }
  breaks.sort((a, b) => a - b); const n = breaks.length; const q = (p) => breaks[Math.min(n - 1, Math.floor(p * n))];
  return 'breaks=' + n + ' t10=' + f(q(0.1)) + ' t50=' + f(q(0.5)) + ' t90=' + f(q(0.9)) + '  burst width t90-t10 = ' + f(q(0.9) - q(0.1)) + ' s';
}
console.log('uniform susceptibility:        ' + burst(false));
console.log('heterogeneous susceptibility:  ' + burst(true));
