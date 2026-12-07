/* Cycle 006 — F5: how does Model A (pure elastic, global schedule only) close the Water -> Fire step?
 * The Fire phase lowers breakThr (0.08) and kRep rises; the Water->Fire blend lasts TRANS=4 s starting at the cycle wrap (t=46).
 * We print bonds / break rate / KE every 0.5 s for t = 44 .. 52 (cycle 1 -> 2), pure elastic (no stress variable).
 */
import { Sim, PH, DT } from './spike-feasibility.mjs';
const f = (v, d = 2) => v.toFixed(d);
const ph = JSON.parse(JSON.stringify(PH)); for (const k of Object.keys(ph)) { ph[k].stressRate = 0; ph[k].heat = 0; ph[k].gain = 0; }
const s = new Sim(500, 1, { ph }); let lastB = 0; const rows = [];
for (let k = 0; k < 54 / DT; k++) {
  s.step();
  if (k % Math.round(0.5 / DT) === 0 && s.t >= 43.9) {
    let ke = 0; for (let i = 0; i < 500; i++) { ke += 0.5 * (s.vx[i] ** 2 + s.vy[i] ** 2); }
    rows.push('t=' + f(s.t, 1) + ' ' + s.phase.padEnd(5) + ' bonds=' + String(s.bonds.size).padEnd(5) + ' broken(total)=' + String(s.broken).padEnd(6) + ' d(broken)/0.5s=' + String(s.broken - lastB).padEnd(5) + ' KE=' + f(ke / 500));
    lastB = s.broken;
  }
}
console.log(rows.join('\n'));
