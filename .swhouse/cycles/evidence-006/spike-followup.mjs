/* Cycle 006 — follow-up measurements correcting spike-feasibility.mjs
 *  F1 cost per step WITH bonds present (state at t=26 s, end of Air)
 *  F2 how progressively do bonds appear during Earth (is "formation" visible or instantaneous?)
 *  F3 form/break churn on the same pair in Water-with-stress (visual flicker risk): re-form count within 0.5 s of a break
 *  F4 Water (Solution 1) with a gentler stress drive: does rupture land in the LAST part of Water?
 */
import { Sim, PH, CYC, DT } from './spike-feasibility.mjs';
const f = (v, d = 2) => v.toFixed(d);

console.log('=== F1 cost per step with bonds (state advanced to t=26 s) ===');
for (const n of [500, 1000, 2000]) {
  for (const grid of [false, true]) {
    if (!grid && n > 1000) { continue; }
    const s = new Sim(n, 3, { grid }); for (let k = 0; k < 26 / DT; k++) { s.step(); }
    const t0 = process.hrtime.bigint(); const N = 200; for (let k = 0; k < N; k++) { s.step(); } const ms = Number(process.hrtime.bigint() - t0) / 1e6 / N;
    console.log('N=' + String(n).padEnd(5) + (grid ? 'grid ' : 'naive') + ' ' + f(ms, 3) + ' ms/step  bonds=' + s.bonds.size + '  (phase ' + s.phase + ')');
  }
}

console.log('\n=== F2 bonds during Earth (t=8..20), N=500 ===');
{ const s = new Sim(500, 1); const out = [];
  for (let k = 0; k < 24 / DT; k++) { s.step(); const t = s.t; if (Math.abs(t - Math.round(t * 2) / 2) < DT / 2 && t >= 7.5 && t <= 20.5 && Number.isInteger(Math.round(t * 2))) { out.push('t=' + f(t, 1) + ' ' + s.phase + ' bonds=' + s.bonds.size); } }
  console.log(out.filter((_, i) => i % 2 === 0).join('\n')); }

console.log('\n=== F3 re-bond churn in Water (Solution 1 as parametrised) ===');
{ const s = new Sim(500, 1); const brokenAt = new Map(); let rebound = 0, totalBreaks = 0, windowBreaks = 0;
  const origDelete = s.bonds.delete.bind(s.bonds);
  s.bonds.delete = (key) => { const ok = origDelete(key); if (ok && s.t > 34) { brokenAt.set(key, s.t); totalBreaks++; } return ok; };
  const origSet = s.bonds.set.bind(s.bonds);
  s.bonds.set = (key, v) => { if (s.t > 34 && brokenAt.has(key) && s.t - brokenAt.get(key) < 0.5) { rebound++; } return origSet(key, v); };
  for (let k = 0; k < 46 / DT; k++) { s.step(); }
  console.log('breaks after t=34: ' + totalBreaks + '   of which the same pair re-bonded within 0.5 s: ' + rebound + ' (' + f(100 * rebound / Math.max(1, totalBreaks), 0) + ' %)'); }

console.log('\n=== F4 Water with gentler stress drive (stressRate 0.12, gain 6, heat 1.5) ===');
{ const ph = JSON.parse(JSON.stringify(PH)); ph.water.stressRate = 0.12;
  const s = new Sim(500, 1, { ph }); const rows = []; let lastB = 0;
  for (let k = 0; k < 46 / DT; k++) { s.step(); if (s.t >= 30 && k % Math.round(1 / DT) === 0) { rows.push('t=' + f(s.t, 0) + ' ' + s.phase + ' bonds=' + s.bonds.size + ' brk/s=' + (s.broken - lastB) + ' s=' + f(s.s.reduce((a, b) => a + b, 0) / 500, 2)); } if (k % Math.round(1 / DT) === 0) { lastB = s.broken; } }
  console.log(rows.join('\n')); }
