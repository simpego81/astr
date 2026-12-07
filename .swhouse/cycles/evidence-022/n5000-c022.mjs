import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
const ROOT='C:/projects/astr';
for (const r of ['sim/rng.js','sim/genome.js','sim/engine.js','sim/observer.js']) vm.runInThisContext(fs.readFileSync(path.join(ROOT,'lab3d/src',r),'utf8'),{filename:r});
const L3=globalThis.L3, G=L3.Genome.PRESETS.C15B, O=L3.Observer;
const mk=(n,seed)=>new L3.Engine(G,{seed,n,box:12*Math.cbrt(n/200)});
// (a) chaos horizon: perturb ONE coordinate by 1e-13, follow both for 60 s
const A=mk(200,11), B=mk(200,11); B.x[0]+=1e-13;
const la=[],lb=[]; let na=0; const rep=[]; let firstLabel=null, first1e3=null, first1e1=null;
for(let s=0;s<14400;s++){ A.substep(); B.substep(); const t=A.step/240;
  if(t+1e-9>=na){ la.push(O.sample(A).label); lb.push(O.sample(B).label); na+=0.1; if(firstLabel===null&&la[la.length-1]!==lb[lb.length-1]) firstLabel=+t.toFixed(1);}
  if(s%240===239){ let m=0; for(let i=0;i<200;i++){m=Math.max(m,Math.abs(A.x[i]-B.x[i]),Math.abs(A.y[i]-B.y[i]),Math.abs(A.z[i]-B.z[i]));}
    if(first1e3===null&&m>1e-3) first1e3=(s+1)/240; if(first1e1===null&&m>1e-1) first1e1=(s+1)/240; if((s+1)%1200===0) rep.push(((s+1)/240)+'s:'+m.toExponential(1)); } }
const ca=O.cycles(O.dwells(la)), cb=O.cycles(O.dwells(lb));
console.log(JSON.stringify({chaos:{perturbation:'1e-13 on x[0]',maxPosDiffOverTime:rep,reach1em3_s:first1e3,reach0p1_s:first1e1,firstLabelDiff_s:firstLabel,cyclesA:ca.full,cyclesB:cb.full}}));
// (b) N=5000 and cell-size candidate counts
for (const n of [1000,2000,3000,5000]) {
  const e=mk(n,11); const t0=performance.now(); for(let s=0;s<720;s++) e.substep(); const warm=(performance.now()-t0)/720;
  const S=120; const t=performance.now(); for(let s=0;s<S;s++) e.substep(); const ms=(performance.now()-t)/S;
  let cand=0,useful=0,contact=0; e.forPairs((a,b,dx,dy,dz,d2)=>{cand++; if(d2<9)useful++; if(d2<1)contact++;});
  const mem=process.memoryUsage();
  console.log(JSON.stringify({n,warmMsPerSubstep:+warm.toFixed(2),msPerSubstep:+ms.toFixed(2),nc:e.nc,cand,usefulFrac:+(useful/cand).toFixed(3),contact,bonds:e.bondCount(),heapMB:Math.round(mem.heapUsed/1e6),sim6s_wall_s:+(ms*1440/1000).toFixed(1)}));
}

