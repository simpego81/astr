import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import crypto from 'node:crypto';
const ROOT='C:/projects/astr';
for (const r of ['sim/rng.js','sim/genome.js','sim/engine.js','sim/observer.js']) vm.runInThisContext(fs.readFileSync(path.join(ROOT,'lab3d/src',r),'utf8'),{filename:r});
const L3=globalThis.L3, G=L3.Genome.PRESETS.C15B, O=L3.Observer, P=L3.Engine.prototype, orig=P.forPairs;
const mk=(n,seed)=>new L3.Engine(G,{seed,n,box:12*Math.cbrt(n/200)});
const hash=(e)=>{const h=crypto.createHash('sha1'); for(const a of [e.x,e.y,e.z,e.vx,e.vy,e.vz,e.q]) h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)); return h.digest('hex').slice(0,10);};
// SAME physics, SAME pair set, only the cell traversal order is reversed (what a sorted/Verlet list would also change)
function reversed(fn){ const nc=this.nc, head=this.head, next=this.next;
  for (let cz=nc-1;cz>=0;cz--) for (let cy=nc-1;cy>=0;cy--) for (let cx=nc-1;cx>=0;cx--){ const c=cx+nc*(cy+nc*cz);
    for (let i=head[c]; i!==-1; i=next[i]) for (let oz=1;oz>=-1;oz--){const zz=cz+oz; if(zz<0||zz>=nc)continue;
      for (let oy=1;oy>=-1;oy--){const yy=cy+oy; if(yy<0||yy>=nc)continue;
        for (let ox=1;ox>=-1;ox--){const xx=cx+ox; if(xx<0||xx>=nc)continue;
          for (let j=head[xx+nc*(yy+nc*zz)]; j!==-1; j=next[j]){ if(j<=i)continue;
            const dx=this.x[j]-this.x[i],dy=this.y[j]-this.y[i],dz=this.z[j]-this.z[i]; fn.call(this,i,j,dx,dy,dz,dx*dx+dy*dy+dz*dz);}}}}}}
const out={};
for (const steps of [1,10,100,480]) { P.forPairs=orig; const a=mk(200,11); for(let s=0;s<steps;s++)a.substep(); P.forPairs=reversed; const b=mk(200,11); for(let s=0;s<steps;s++)b.substep();
  let m=0; for(let i=0;i<200;i++) m=Math.max(m,Math.abs(a.x[i]-b.x[i])); out['steps='+steps]={sameHash:hash(a)===hash(b), maxPosDiff:m.toExponential(1)}; }
// does the summation order matter statistically? 12 seeds x 60 s, cycles per seed orig vs reversed
const cyc=(n,seed,fp)=>{P.forPairs=fp; const e=mk(n,seed), L=[]; let nx=0; for(let s=0;s<14400;s++){e.substep(); if(e.step/240+1e-9>=nx){L.push(O.sample(e).label); nx+=0.1;}} return O.cycles(O.dwells(L)).full;};
const seeds=[1,2,3,4,5,6,7,8,9,10,11,12]; const A=seeds.map(s=>cyc(200,s,orig)), B=seeds.map(s=>cyc(200,s,reversed));
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length; const sd=a=>{const m=mean(a);return Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/(a.length-1));};
out.cyclesPerSeed={original:A.join(','),reversedOrder:B.join(','),meanA:+mean(A).toFixed(2),meanB:+mean(B).toFixed(2),sdA:+sd(A).toFixed(2),sdB:+sd(B).toFixed(2)};
console.log(JSON.stringify(out,null,1));
