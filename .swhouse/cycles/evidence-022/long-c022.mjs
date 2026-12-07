import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import os from 'node:os';
const ROOT='C:/projects/astr';
for (const r of ['sim/rng.js','sim/genome.js','sim/engine.js','sim/observer.js']) vm.runInThisContext(fs.readFileSync(path.join(ROOT,'lab3d/src',r),'utf8'),{filename:r});
const L3=globalThis.L3, G=L3.Genome.PRESETS.C15B, O=L3.Observer;
console.log('cores', os.availableParallelism());
function trace(n,seed,secs){
  const e=new L3.Engine(G,{seed,n,box:12*Math.cbrt(n/200)}); const dt=e.opts.dt, labels=[]; let next=0, dis0=0; const rows=[];
  const steps=Math.round(secs/dt);
  for(let s=0;s<steps;s++){ e.substep(); const tt=e.step*dt;
    if(tt+1e-9>=next){ const sm=O.sample(e); labels.push(sm.label); next+=O.CONFIG.sampleEvery;
      if(labels.length%10===0){ const sec=labels.length/10; rows.push(sec%10===0? `${sec}s:${sm.label}[F${sm.F.toFixed(2)} T${sm.T.toFixed(2)} A${sm.A.toFixed(2)} W${sm.W.toFixed(2)}] dis/s=${(e.counters.discharges-dis0)}` :null); dis0=e.counters.discharges; } } }
  const runs=O.dwells(labels), c=O.cycles(runs);
  return {n,seed,secs,cycles:c.full,seq:c.seq,dash:labels.filter(l=>l==='-').length/labels.length, rows:rows.filter(Boolean)};
}
for (const [n,seed,secs] of [[200,11,60],[1000,11,150]]) { const r=trace(n,seed,secs); console.log(JSON.stringify({n:r.n,secs:r.secs,cycles:r.cycles,fracNoMajority:+r.dash.toFixed(2),seq:r.seq})); console.log(r.rows.join('\n')); }
