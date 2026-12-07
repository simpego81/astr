import { loadL3 } from './lab3d/tests/load.mjs';
const L3 = loadL3();
const g = { sigma:1,vS:0.8,drain:0,qTh:4,qBond:0.4,kRep:50,eta:3,kBond:30,rForm:1.5,vCap:5,kAtt:1,rAtt:3,gamma:0.5,mu:0.8,cBond:1,valence:12,sBreak:10,sunFree:1 };
function clusters(e){ const n=e.n, id=new Int32Array(n).fill(-1); let c=0; for(let i=0;i<n;i++){ if(id[i]>=0) continue; const st=[i]; id[i]=c; while(st.length){const a=st.pop(); for(const b of e.adj[a]) if(id[b]<0){id[b]=c; st.push(b);} } c++; } return {id,c}; }
for (const seed of [1,101]) {
  const e = new L3.Engine(g, { seed });
  const acc = {A:[],W:[]}; let minD = Infinity, ovl = [];
  e.run(60, 0.1, (en) => {
    const s = L3.Observer.sample(en);
    if (s.label==='A'||s.label==='W') {
      const {id,c} = clusters(en); const P=new Float64Array(c*4);
      for(let i=0;i<en.n;i++){const k=id[i]*4; P[k]+=en.vx[i];P[k+1]+=en.vy[i];P[k+2]+=en.vz[i];P[k+3]++;}
      let kc=0, kt=0, big=0; for(let k=0;k<c;k++){ const m=P[k*4+3]; if(m>big) big=m; kc+=0.5*(P[k*4]**2+P[k*4+1]**2+P[k*4+2]**2)/m; }
      for(let i=0;i<en.n;i++) kt+=0.5*(en.vx[i]**2+en.vy[i]**2+en.vz[i]**2);
      acc[s.label].push([kc/kt, big/en.n, 2*en.bondCount()/en.n]);
    }
    let o=0; for(let i=0;i<en.n;i++) for(let j=i+1;j<en.n;j++){ const d=Math.hypot(en.x[j]-en.x[i],en.y[j]-en.y[i],en.z[j]-en.z[i]); if(d<minD) minD=d; if(d<0.5) o++; } ovl.push(o/en.n);
  });
  const avg=(a,k)=>(a.reduce((s,x)=>s+x[k],0)/a.length).toFixed(2);
  console.log(`seed ${seed}: AIR n=${acc.A.length} comKE/KE=${avg(acc.A,0)} largestCluster=${avg(acc.A,1)} meanDeg=${avg(acc.A,2)} | WATER n=${acc.W.length} comKE/KE=${avg(acc.W,0)} largest=${avg(acc.W,1)} meanDeg=${avg(acc.W,2)} | minDist=${minD.toFixed(3)} maxPairs(d<0.5)/N=${Math.max(...ovl).toFixed(3)}`);
}
