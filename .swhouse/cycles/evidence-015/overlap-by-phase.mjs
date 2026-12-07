import { loadL3 } from './lab3d/tests/load.mjs';
const L3 = loadL3();
const g = { sigma:1,vS:0.8,drain:0,qTh:4,qBond:0.4,kRep:50,eta:3,kBond:30,rForm:1.5,vCap:5,kAtt:1,rAtt:3,gamma:0.5,mu:0.8,cBond:1,valence:12,sBreak:10,sunFree:1 };
for (const kRep of [50, 200]) for (const seed of [1,101]) {
  const e = new L3.Engine({ ...g, kRep }, { seed });
  const by = {}; let lab='';
  e.run(60, 0.1, (en) => {
    const s = L3.Observer.sample(en); lab += s.label;
    let o=0; for(let i=0;i<en.n;i++) for(let j=i+1;j<en.n;j++){ const dx=en.x[j]-en.x[i],dy=en.y[j]-en.y[i],dz=en.z[j]-en.z[i]; if(dx*dx+dy*dy+dz*dz<0.25) o++; }
    (by[s.label] ||= []).push(o/en.n);
  });
  const r = L3.Observer.cycles(L3.Observer.dwells(lab.split('')));
  console.log(`kRep=${kRep} seed ${seed}: cycles=${r.full} ` + Object.entries(by).map(([k,v])=>`${k}: mean ${(v.reduce((a,b)=>a+b,0)/v.length).toFixed(3)} max ${Math.max(...v).toFixed(3)}`).join(' | '));
}
