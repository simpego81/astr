import { loadCore } from 'file:///C:/projects/astr/tests/harness.mjs';
const A = loadCore(); const E = A.ephemeris; const keys = A.data.BODIES.map(b=>b.key);
const ms = Date.UTC(1962,1,5,12,0,0);
const lons = keys.map(k=>E.eclipticLongitude(k,ms));
console.log(keys.map((k,i)=>k+' '+lons[i].toFixed(1)).join(' | '));
const s=lons.slice().sort((a,b)=>a-b); 
let best=0,bi=0; for(let i=0;i<10;i++){ const w=((s[(i+7)%10]-s[i])+360)%360; if(i===0||w<best){best=w;bi=i;} }
console.log('smallest arc holding 8 of 10 bodies: '+best.toFixed(1)+'°');
function lanes(lons, r0, step, d, cap){ const s=lons.slice().sort((a,b)=>a-b); const L=[]; let over=0, used=0;
  for(const lon of s){ let placed=-1; for(let k=0;k<cap;k++){ L[k]=L[k]||[]; const r=r0-k*step; const gap=2*Math.asin(Math.min(1,d/(2*r)))*180/Math.PI; let c=false; for(const x of L[k]){ const dd=Math.abs(((lon-x)%360+540)%360-180); if(dd<gap){c=true;break;} } if(!c){L[k].push(lon);placed=k;break;} }
    if(placed<0) over++; else used=Math.max(used,placed+1);} return {over,used}; }
for(const [n,r0,cap] of [['transit ring r=243 (3 lanes, step26, d26)',243,3],['transit ring r=243 (4 lanes)',243,4],['natal ring r=117 (3 lanes)',117,3],['natal ring r=117 (4 lanes, floor r=39)',117,4]]){
  const r=lanes(lons,r0,26,26,cap); console.log(n.padEnd(46),'markers that do NOT fit =',r.over,'of 10 (lanes used '+r.used+')'); }
