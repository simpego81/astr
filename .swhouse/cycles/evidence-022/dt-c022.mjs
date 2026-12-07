import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
const ROOT='C:/projects/astr';
for (const r of ['sim/rng.js','sim/genome.js','sim/engine.js','sim/observer.js']) vm.runInThisContext(fs.readFileSync(path.join(ROOT,'lab3d/src',r),'utf8'),{filename:r});
const L3=globalThis.L3, G=L3.Genome.PRESETS.C15B, O=L3.Observer;
function run(n,seed,dt,secs){
  const e=new L3.Engine(G,{seed,n,box:12*Math.cbrt(n/200),dt}); const labels=[]; let next=0; const steps=Math.round(secs/dt); let sp=0,spn=0;
  const t=performance.now();
  for(let s=0;s<steps;s++){ e.substep(); const tt=e.step*dt; if(tt+1e-9>=next){labels.push(O.sample(e).label); next+=O.CONFIG.sampleEvery;} }
  const ms=performance.now()-t; const runs=O.dwells(labels), c=O.cycles(runs);
  const occ={F:0,T:0,A:0,W:0}; labels.forEach(l=>{if(occ[l]!==undefined)occ[l]++;});
  return {cycles:c.full, ms:Math.round(ms), occ:['F','T','A','W'].map(k=>+(occ[k]/labels.length).toFixed(2)).join('/'), bonds:e.bondCount(), clamps:e.counters.clamps, nan:e.counters.nan};
}
const seeds=[11,22,33,44,55,66];
const res={};
for (const dtDen of [240,120,60,40]) {
  const row=seeds.map(s=>run(200,s,1/dtDen,60));
  res['dt=1/'+dtDen]={cyclesPerSeed:row.map(r=>r.cycles).join(','), meanCycles:+(row.reduce((a,r)=>a+r.cycles,0)/row.length).toFixed(2),
    occ:row.map(r=>r.occ).slice(0,3).join(' | '), msPer60s:Math.round(row.reduce((a,r)=>a+r.ms,0)/row.length), clamps:row.reduce((a,r)=>a+r.clamps,0), nan:row.reduce((a,r)=>a+r.nan,0)};
}
console.log(JSON.stringify(res,null,1));
