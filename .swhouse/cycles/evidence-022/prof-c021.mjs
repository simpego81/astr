import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
const ROOT='C:/projects/astr';
for (const r of ['sim/rng.js','sim/genome.js','sim/engine.js','sim/observer.js','ga/fitness.js']) vm.runInThisContext(fs.readFileSync(path.join(ROOT,'lab3d/src',r),'utf8'),{filename:r});
const L3=globalThis.L3, E=L3.Engine.prototype, now=()=>performance.now();
const acc={}; 
function wrap(name){ const f=E[name]; E[name]=function(...a){const t=now(); const r=f.apply(this,a); acc[name]=(acc[name]||0)+now()-t; return r;}; }
const boxFor=n=>12*Math.cbrt(n/200);
const out=[];
for (const n of [200,500,1000,2000,4000]) {
  const t0=now(); const e=new L3.Engine(L3.Genome.PRESETS.C15B,{seed:11,n,box:boxFor(n)}); const initMs=now()-t0;
  // warm up 6 s sim (bonds form), unwrapped
  for (let s=0;s<1440;s++) e.substep();
  for (const k of ['buildGrid','forPairs','discharge']) { for (const kk in acc) delete acc[kk]; }
  wrap('buildGrid'); wrap('forPairs'); wrap('discharge');
  const S=240; const t1=now(); for (let s=0;s<S;s++) e.substep(); const tot=now()-t1;
  out.push({n, initMs:+initMs.toFixed(0), msPerSubstep:+(tot/S).toFixed(3), msPerSimSec:+tot.toFixed(0), bonds:e.bondCount(), 
    grid:+(acc.buildGrid/S).toFixed(3), pairs:+(acc.forPairs/S).toFixed(3), disch:+((acc.discharge||0)/S).toFixed(3), nc:e.nc});
  // unwrap for next iteration
  delete E.buildGrid; delete E.forPairs; delete E.discharge;
  vm.runInThisContext(fs.readFileSync(path.join(ROOT,'lab3d/src/sim/engine.js'),'utf8'));
  Object.assign(E, globalThis.L3.Engine.prototype);
}
console.table(out);
