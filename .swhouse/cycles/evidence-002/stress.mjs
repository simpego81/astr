function lanes(lons, r0, step, d, cap){ const s=lons.slice().sort((a,b)=>a-b); const L=[]; let over=0, used=0;
  for(const lon of s){ let placed=-1; for(let k=0;k<cap;k++){ L[k]=L[k]||[]; const r=r0-k*step; if(r-d/2<10) break; const gap=2*Math.asin(Math.min(1,d/(2*r)))*180/Math.PI; let c=false; for(const x of L[k]){ const dd=Math.abs(((lon-x)%360+540)%360-180); if(dd<gap){c=true;break;} } if(!c){L[k].push(lon);placed=k;break;} }
    if(placed<0) over++; else used=Math.max(used,placed+1);} return {over,used}; }
const geos={ 'wide d24 T cap4 (239) / N cap5 (137)':{d:24,step:24,tc:4,nc:5,t0:239,n0:137}, 'compact d30 T cap4 (236) / N cap4 (134)':{d:30,step:30,tc:4,nc:4,t0:236,n0:134}, 'compact d30 T cap4 / N cap5 (134)':{d:30,step:30,tc:4,nc:5,t0:236,n0:134}};
for(const [name,g] of Object.entries(geos)){
  for(const span of [12,20,30]){ for(const n of [6,8,10]){ let tf=0,nf=0,T=0;
    for(let a=0;a<360;a+=3){ for(let j=0;j<5;j++){ const lons=[]; for(let i=0;i<n;i++) lons.push((a+((i*7919+j*131)%1000)/1000*span)%360); const nat=[...lons]; nat.push((a+180)%360); nat.push((a+200)%360); T++;
      if(lanes(lons,g.t0,g.step,g.d,g.tc).over) tf++; if(lanes(nat.slice(0,Math.min(12,n+2)),g.n0,g.step,g.d,g.nc).over) nf++; } }
    console.log(name.padEnd(42),'span',span+'°','n='+n,' transit-ring overflow '+(tf/T*100).toFixed(0)+'%  natal-ring overflow '+(nf/T*100).toFixed(0)+'%'); } }
}
