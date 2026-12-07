import { pathToFileURL } from 'node:url';
const { loadSim } = await import(pathToFileURL('C:/projects/astr/lab/tests/loadcore.mjs').href);
export const PE = loadSim();
export const FIRE  = { kRep: 24, kAtt: 0,  noise: 6,   damping: 0.4, flow: 0,    bondK: 120, bondForm: 0,  bondBreak: 0.12, stressRate: 0,    stressDecay: 0.5,  actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 };
export const EARTH = { kRep: 24, kAtt: 12, noise: 1.5, damping: 3.0, flow: 0, bondK: 120, bondForm: 5, bondBreak: 0.35, stressRate: 0, stressDecay: 0.5, actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 };
export const AIR   = { kRep: 24, kAtt: 5, noise: 1.4, damping: 2.2, flow: 10, bondK: 25, bondForm: 2, bondBreak: 0.2, stressRate: 0, stressDecay: 0.3, actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 };
export const WATER = { kRep: 24, kAtt: 12, noise: 0,    damping: 6.0, flow: 0.15, bondK: 200, bondForm: 24, bondBreak: 0.5,  stressRate: 0.07, stressDecay: 0,    actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 };
export function constRun(G, seed, n, secs, mode) {
  const raw = PE.Params.defaults();
  for (const ph of ['fire','earth','air','water']) Object.assign(raw.phases[ph], G);
  raw.schedule.transition = 0; raw.count = n; raw.seed = seed;
  if (mode) raw.population = { mode };
  const v = PE.Params.validate(raw); if (!v.ok) throw new Error(v.errors.join(';'));
  const eng = new PE.Engine(v.config); eng.reset(seed, n);
  const det = PE.Detector.create(); const DT = PE.Engine.getDt(); const PER = Math.round(0.25/DT);
  const steps = Math.round(secs/DT); const rows=[];
  for (let k=1;k<=steps;k++){ eng.substep(eng.t); if(k%PER===0){ const d=PE.Detector.observe(det,eng); rows.push({t:eng.t,label:d.label,z:d.z,mu:d.mu}); } }
  return { rows, eng };
}
export function summarize(rows, tFrom) {
  const r = rows.filter(x=>x.t>=tFrom); const c={}; for(const x of r){ c[x.label===null?'null':x.label]=(c[x.label===null?'null':x.label]||0)+1; }
  const f={}; for(const k in c) f[k]=+(c[k]/r.length).toFixed(2);
  const m=(k)=>+(r.reduce((s,x)=>s+x.z[k],0)/r.length).toFixed(2);
  return { f, keN:m('keN'), degN:m('degN'), per:m('per'), coh:m('coh'), mob:m('mob') };
}
