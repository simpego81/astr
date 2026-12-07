import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
const ROOT='C:/projects/astr';
for (const r of ['sim/rng.js','sim/genome.js','sim/engine.js','sim/observer.js','ga/fitness.js']) vm.runInThisContext(fs.readFileSync(path.join(ROOT,'lab3d/src',r),'utf8'),{filename:r});
const L3=globalThis.L3, G=L3.Genome.PRESETS.C15B;
const runs=[[200,11],[200,22],[200,33],[500,11],[500,22],[1000,11],[1000,22]];
for (const [n,seed] of runs) {
  const t=performance.now(); const r=L3.Fitness.runSeed(G,{n,t:60,minCycle:2},seed); const ms=performance.now()-t;
  console.log(JSON.stringify({n,seed,wallS:+(ms/1000).toFixed(1),msPerSimSec:+(ms/60).toFixed(0),cycles:r.cycles,score:+r.score.toFixed(3),
    phase:Object.fromEntries(Object.entries(r.phase).map(([k,v])=>[k,+v.toFixed(2)])),seq:r.seq.slice(0,24),flags:r.floorsPassed,viol:r.violations,meanSpeed:+r.meanSpeed.toFixed(2),bonds:r.bonds}));
}
