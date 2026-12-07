function spread(lons, gap){ // 1D, circular cut at largest empty gap; clusters centred on mean desired position; returns max |displacement|
  const n=lons.length; if(!n) return {disp:0,ok:true};
  const s=lons.slice().sort((a,b)=>a-b); let bi=0,bg=-1; for(let i=0;i<n;i++){const g=((s[(i+1)%n]-s[i])+360)%360||360; if(g>bg){bg=g;bi=i;}}
  const u=[]; for(let k=1;k<=n;k++){ u.push(s[(bi+k)%n]); } let base=u[0]; const x=u.map(v=>((v-base)%360+360)%360); // monotone non-decreasing from 0
  let cl=x.map((v,i)=>({first:i,last:i,sum:v,cnt:1,pos:v}));
  function place(c){ c.pos=c.sum/c.cnt-(c.cnt-1)*gap/2; }
  let changed=true; while(changed){ changed=false; for(let i=0;i+1<cl.length;i++){ const a=cl[i],b=cl[i+1]; const aEnd=a.pos+(a.cnt-1)*gap; if(b.pos-aEnd<gap-1e-9){ const m={first:a.first,last:b.last,sum:a.sum+b.sum+0,cnt:a.cnt+b.cnt,pos:0}; // desired sum must be of centred positions
        m.sum=a.sum+b.sum; place(m); cl.splice(i,2,m); changed=true; break; } } }
  let disp=0, ok=true; let end=-1e9; for(const c of cl){ for(let j=0;j<c.cnt;j++){ const p=c.pos+j*gap; const idx=c.first+j; disp=Math.max(disp,Math.abs(p-x[idx])); if(p-end<gap-1e-6) ok=false; end=p; } }
  const tot=(cl[cl.length-1].pos+(cl[cl.length-1].cnt-1)*gap)-cl[0].pos; if(tot>360-gap) ok=false;
  return {disp,ok};
}
function gapDeg(r,d){return 2*Math.asin(Math.min(1,d/(2*r)))*180/Math.PI;}
function layout(lons, r0, step, d, L){ // clusters by plain proximity at lane-0 gap; round-robin inside cluster
  const n=lons.length, idx=lons.map((v,i)=>i).sort((a,b)=>lons[a]-lons[b]); const g0=gapDeg(r0,d);
  const lane=new Array(n).fill(0); let run=[]; const flush=()=>{ if(run.length>1) run.forEach((id,k)=>lane[id]=k%L); run=[]; };
  for(let k=0;k<n;k++){ const id=idx[k]; if(run.length && ((lons[id]-lons[run[run.length-1]]+360)%360)>=g0) flush(); run.push(id); } flush();
  let worst=0, allok=true; for(let l=0;l<L;l++){ const sub=lons.filter((v,i)=>lane[i]===l); const r=spread(sub, gapDeg(r0-l*step,d)); worst=Math.max(worst,r.disp); if(!r.ok) allok=false; } return {worst,allok}; }
const geos={wide:{d:26,step:26,tT:239,nT:137}, compact:{d:34,step:30,tT:236,nT:134}};
for(const [gn,g] of Object.entries(geos)) for(const L of [1,2,3]) for(const [ring,r0] of [['transit',g.tT],['natal',g.nT]]){
  const out=[]; for(const [span,n] of [[6,12],[9,12],[12,12]]){ let w=[],bad=0,T=0; for(let a=0;a<360;a+=3)for(let j=0;j<5;j++){ const lons=[]; for(let i=0;i<n;i++) lons.push((a+((i*7919+j*131)%1000)/1000*span)%360); const r=layout(lons,r0,g.step,g.d,L); w.push(r.worst); if(!r.allok)bad++; T++; } w.sort((a,b)=>a-b); out.push(`span${span}/n${n}: p95 disp ${w[Math.floor(w.length*.95)].toFixed(0)}° max ${w[w.length-1].toFixed(0)}° fail ${bad}`); }
  console.log(gn.padEnd(8),'L='+L,ring.padEnd(8),out.join(' | ')); }


