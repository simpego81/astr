import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import crypto from 'node:crypto';
const ROOT='C:/projects/astr';
for (const r of ['sim/rng.js','sim/genome.js','sim/engine.js','sim/observer.js']) vm.runInThisContext(fs.readFileSync(path.join(ROOT,'lab3d/src',r),'utf8'),{filename:r});
const L3=globalThis.L3, G=L3.Genome.PRESETS.C15B, O=L3.Observer;
const orig=L3.Engine.prototype.forPairs;
const hash=(e)=>{const h=crypto.createHash('sha1'); for(const a of [e.x,e.y,e.z,e.vx,e.vy,e.vz,e.q]) h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)); h.update(String(e.bondCount())); return h.digest('hex').slice(0,12);};
const mk=(n,seed,o={})=>new L3.Engine(G,{seed,n,box:12*Math.cbrt(n/200),...o});
const bench=(n,steps)=>{const e=mk(n,11); for(let s=0;s<1440;s++)e.substep(); const t=performance.now(); for(let s=0;s<steps;s++)e.substep(); return (performance.now()-t)/steps;};

// --- (1) bit-exact variant: reject pairs that cannot act, BEFORE the closure call ---
function fast(fn){
  const nc=this.nc, head=this.head, next=this.next, X=this.x, Y=this.y, Z=this.z;
  const g=this.g; const R2=Math.max(1, g.rForm*g.rForm, g.kAtt>0 ? g.rAtt*g.rAtt : 0);
  for (let cz=0;cz<nc;cz++) for (let cy=0;cy<nc;cy++) for (let cx=0;cx<nc;cx++){
    const c=cx+nc*(cy+nc*cz);
    for (let i=head[c]; i!==-1; i=next[i]){
      const xi=X[i], yi=Y[i], zi=Z[i];
      for (let oz=-1;oz<=1;oz++){ const zz=cz+oz; if(zz<0||zz>=nc)continue;
        for (let oy=-1;oy<=1;oy++){ const yy=cy+oy; if(yy<0||yy>=nc)continue;
          for (let ox=-1;ox<=1;ox++){ const xx=cx+ox; if(xx<0||xx>=nc)continue;
            for (let j=head[xx+nc*(yy+nc*zz)]; j!==-1; j=next[j]){
              if(j<=i)continue;
              const dx=X[j]-xi, dy=Y[j]-yi, dz=Z[j]-zi, d2=dx*dx+dy*dy+dz*dz;
              if (d2>=R2) continue;
              fn.call(this,i,j,dx,dy,dz,d2);
            }}}}}}
}
// exactness: same state hash after N steps, original vs fast
const out={};
for (const n of [200,1000]) {
  L3.Engine.prototype.forPairs=orig; const a=mk(n,11); for(let s=0;s<480;s++)a.substep();
  L3.Engine.prototype.forPairs=fast;  const b=mk(n,11); for(let s=0;s<480;s++)b.substep();
  out['hash n='+n]={orig:hash(a),fast:hash(b),equal:hash(a)===hash(b)};
}
for (const n of [200,500,1000,2000]) {
  L3.Engine.prototype.forPairs=orig; const t0=bench(n,300);
  L3.Engine.prototype.forPairs=fast; const t1=bench(n,300);
  out['ms/substep n='+n]={orig:+t0.toFixed(3),earlyReject:+t1.toFixed(3),speedup:+(t0/t1).toFixed(2)};
}
// --- candidate statistics at n=1000 ---
L3.Engine.prototype.forPairs=orig; const e=mk(1000,11); for(let s=0;s<1440;s++)e.substep();
let cand=0,r9=0,r1=0; orig.call(e,(a,b,dx,dy,dz,d2)=>{cand++; if(d2<9)r9++; if(d2<1)r1++;});
out['pairs n=1000']={candidates:cand,within_rAtt:r9,within_contact:r1,usefulFraction:+(r9/cand).toFixed(3),cell:e.cs.toFixed(2),nc:e.nc,rAtt:G.rAtt,rForm:G.rForm,kAtt:G.kAtt};
console.log(JSON.stringify(out,null,1));
