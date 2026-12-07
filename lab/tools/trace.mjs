import { loadSim } from '../tests/loadcore.mjs';
const PE = loadSim();
const v = PE.Params.validate(PE.Params.defaults()); const cfg = v.config;
cfg.phases.water = Object.assign(cfg.phases.water, { noise:0, damping:6, bondK:200, kAtt:12, bondForm:24, stressRate:0.07, stressDecay:0, activationBreak:0.9 });
const eng = new PE.Engine(cfg); eng.reset(1, cfg.count);
let brkPrev = 0;
for (let k = 1; k <= Math.round(54*120); k++) { eng.substep(eng.t); if (k % 120 === 0 && eng.t >= 40) { const m = eng.metrics(); console.log('t=' + eng.t.toFixed(1) + ' ' + eng.phase.at(eng.t).name.padEnd(5) + ' bonds=' + String(m.bonds).padEnd(5) + ' stress=' + m.meanStress.toFixed(2) + ' brk/s=' + (eng.bonds.broken - brkPrev) + ' KE=' + m.meanKE.toFixed(2)); brkPrev = eng.bonds.broken; } }
console.log('causes', JSON.stringify(eng.bonds.brokenByCause));
