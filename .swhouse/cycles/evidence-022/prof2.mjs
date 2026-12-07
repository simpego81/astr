import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
const ROOT='C:/projects/astr'; const n=Number(process.argv[2]), secs=Number(process.argv[3]||2);
for (const r of ['sim/rng.js','sim/genome.js','sim/engine.js','sim/observer.js']) vm.runInThisContext(fs.readFileSync(path.join(ROOT,'lab3d/src',r),'utf8'),{filename:r});
const L3=globalThis.L3; const e=new L3.Engine(L3.Genome.PRESETS.C15B,{seed:11,n,box:12*Math.cbrt(n/200)});
for (let s=0;s<1440;s++) e.substep();
const S=Math.round(secs*240); const t=performance.now(); for (let s=0;s<S;s++) e.substep(); const ms=performance.now()-t;
let pairsSeen=0; e.forPairs(()=>{pairsSeen++;});
let deg=0; for(let i=0;i<e.n;i++) deg+=e.deg[i];
console.log(JSON.stringify({n, msPerSubstep:+(ms/S).toFixed(3), pairsPerSubstep:pairsSeen, pairsPerParticle:+(pairsSeen/n).toFixed(1), bonds:e.bondCount(), meanDeg:+(deg/n).toFixed(2), nc:e.nc, cell:e.cell, labelFrac:e.deg.filter(x=>x>0).length/n}));
