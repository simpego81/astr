import { Sim, DT } from './spike-feasibility.mjs';
const s = new Sim(200, 1);
for (let k = 0; k < 200; k++) s.step();
s.x[5] = NaN;
let err = null, hung = false;
const t0 = Date.now();
try { for (let k = 0; k < 50; k++) { s.step(); if (Date.now() - t0 > 20000) { hung = true; break; } } } catch (e) { err = e.message; }
let nanCount = 0; for (let i = 0; i < 200; i++) if (!Number.isFinite(s.x[i] + s.y[i])) nanCount++;
console.log('threw=' + err + ' hung=' + hung + ' nanParticlesAfter50Steps=' + nanCount + ' of 200 (s.nan flag=' + s.nan + ') head[NaN]=' + s.head[NaN]);
