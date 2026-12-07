import { loadCore } from 'file:///C:/projects/astr/tests/harness.mjs';
const A = loadCore(); const E = A.ephemeris; const keys = A.data.BODIES.map(b=>b.key);
const N=3000, t0=Date.UTC(1950,0,1), t1=Date.UTC(2075,0,1);
const rnd=(i)=> t0 + ((i*2654435761)%1000003)/1000003*(t1-t0);
const sets=[]; for(let i=0;i<N;i++){ const ms=rnd(i); const l=keys.map(k=>E.eclipticLongitude(k,ms)); const ac=(i*137.508)%360, mc=(ac+ (i*53.3)%120+60)%360; sets.push({tr:l, nat:[...l,ac,mc]}); }
// radius-aware lane allocation; lane k centre radius = r0 + dir*k*step ; item needs angular gap 2*asin(dEff/(2*r))
function lanes(lons, r0, step, dir, dEff, cap){ const s=lons.slice().sort((a,b)=>a-b); const L=[]; let used=0, over=0;
  for(const lon of s){ let placed=-1; for(let k=0;k<cap;k++){ L[k]=L[k]||[]; const r=r0+dir*k*step; const gap=2*Math.asin(Math.min(1,dEff/(2*r)))*180/Math.PI; let c=false; for(const x of L[k]){ const d=Math.abs(((lon-x)%360+540)%360-180); if(d<gap){c=true;break;} } if(!c){L[k].push(lon);placed=k;break;} }
    if(placed<0){over++;} else used=Math.max(used,placed+1); }
  return {used,over}; }
function evalGeo(name, g){ let tOver=0,nOver=0,tU=[0,0,0,0,0,0],nU=[0,0,0,0,0,0], tAny=0,nAny=0;
  for(const s of sets){ const a=lanes(s.tr,g.tr0,g.step,-1,g.d,g.cap), b=lanes(s.nat,g.na0,g.step,-1,g.d,g.cap); if(a.over)tAny++; if(b.over)nAny++; tU[a.used]++; nU[b.used]++; }
  console.log(name.padEnd(46),'transit overflow '+(tAny/N*100).toFixed(2)+'%  natal overflow '+(nAny/N*100).toFixed(2)+'%  | lanes used T',tU.slice(1,5).join('/'),' N',nU.slice(1,5).join('/'),' | innermost natal disc inner edge r='+(g.na0-(g.cap-1)*g.step-g.d/2+2).toFixed(0)); }
// viewBox 640, sign band inner edge 258. disc d (diameter incl 2 pad).
evalGeo('A d=24 step=24 cap4 T0=239 N0=137', {d:24,step:24,cap:4,tr0:239,na0:137});
evalGeo('B d=24 step=24 cap5 T0=239 N0=137', {d:24,step:24,cap:5,tr0:239,na0:137});
evalGeo('C d=28 step=28 cap4 T0=237 N0=135 (r13 sym17)', {d:28,step:28,cap:4,tr0:237,na0:135});
evalGeo('D d=30 step=30 cap4 T0=236 N0=134 (360px sym10)', {d:30,step:30,cap:4,tr0:236,na0:134});
evalGeo('E d=22 step=22 cap4 T0=240 N0=140 (r10)', {d:22,step:22,cap:4,tr0:240,na0:140});
evalGeo('F d=24 step=24 cap3 T0=239 N0=137', {d:24,step:24,cap:3,tr0:239,na0:137});
