import { loadSim } from 'file:///C:/projects/astr/lab/tests/loadcore.mjs';
export const PE = loadSim();
export const DT = PE.Engine.getDt();
export function cfgOf(over) {
  const raw = PE.Params.defaults();
  if (over) over(raw);
  const v = PE.Params.validate(raw);
  if (!v.ok) throw new Error('invalid: ' + v.errors.join('; '));
  return v.config;
}
export const KEY = {
  fire:  { kRep: 24, kAtt: 0,  noise: 6,   damping: 0.4, flow: 0,  bondK: 120, bondForm: 0,  bondBreak: 0.12 },
  earth: { kRep: 24, kAtt: 12, noise: 1.5, damping: 3.0, flow: 0,  bondK: 120, bondForm: 5,  bondBreak: 0.35 },
  air:   { kRep: 24, kAtt: 5,  noise: 1.4, damping: 2.2, flow: 10, bondK: 25,  bondForm: 2,  bondBreak: 0.2 },
  water: { kRep: 24, kAtt: 12, noise: 0,   damping: 6.0, flow: 0.15, bondK: 200, bondForm: 24, bondBreak: 0.5 }
};
export function constCfg(G, n) {
  return cfgOf((raw) => {
    for (const ph of ['fire','earth','air','water']) Object.assign(raw.phases[ph], G);
    raw.schedule.transition = 0; raw.count = n || 200;
  });
}
export function run(eng, det, seconds, every, cb) {
  const steps = Math.round(seconds / DT), per = Math.round(every / DT), out = [];
  for (let k = 1; k <= steps; k++) {
    eng.substep(eng.t);
    if (k % per === 0) { const d = PE.Detector.observe(det, eng); out.push(d); if (cb) cb(eng, d); }
  }
  return out;
}
