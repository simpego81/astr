import { PE, FIRE, EARTH, AIR, WATER, constRun, summarize } from './common.mjs';
function series(name,G,seed,secs,n=400){ const {rows,eng}=constRun(G,seed,n,secs); let s='';
  for(let a=0;a<secs;a+=3){ const r=rows.filter(x=>x.t>=a&&x.t<a+3); const c={}; r.forEach(x=>{const k=x.label===null?'-':x.label[0]; c[k]=(c[k]||0)+1}); s+='['+a+'-'+(a+3)+':'+Object.entries(c).map(([k,v])=>k+Math.round(100*v/r.length)).join(',')+'] '; }
  const m=eng.metrics(); console.log(name,'seed',seed,s,'| overlap',m.overlap.toFixed(2),'meanNN',m.meanNN.toFixed(2)); }
for (const seed of [1,7,42]) series('EARTH(V) const',EARTH,seed,24);
const WATER_V23 = { kRep: 24, kAtt: 12, noise: 0, damping: 6, flow: 0, bondK: 200, bondForm: 24, bondBreak: 2, stressRate: 0.02, stressDecay: 0.5, actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 };
for (const seed of [1,7,42]) series('WATER V2.3 const',WATER_V23,seed,24);
for (const seed of [1,7]) series('WATER keyframe bondBreak .5',WATER,seed,24);
for (const seed of [1,7]) series('AIR(V) flow=0',{...AIR,flow:0},seed,24);
for (const seed of [1,7]) series('AIR(V) flow=10',AIR,seed,24);
console.log('--- Water noise tolerance (V2.3 point)');
for (const nz of [0,0.05,0.2,0.6,1.5]) { const {rows}=constRun({...WATER_V23,noise:nz},7,400,24); const s=summarize(rows,12); console.log('noise',nz,JSON.stringify(s.f),'keN',s.keN,'degN',s.degN); }
