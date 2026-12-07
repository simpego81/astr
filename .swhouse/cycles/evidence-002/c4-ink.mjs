const lin=c=>{c/=255;return c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4)};
const L=([r,g,b])=>0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b);
const cr=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};
const panel=[11,14,23];
const mix=(c,a)=>c.map((v,i)=>Math.round(v*a+panel[i]*(1-a)));
const base={fuoco:[255,75,30],terra:[120,155,65],aria:[255,225,70],acqua:[60,110,255]};
// ink = base lightened toward white by t until text-on-fill(a=.18) >= 4.5 AND on panel >= 4.5
for(const [n,c] of Object.entries(base)){
  for(let t=0;t<=1;t+=0.05){ const ink=c.map(v=>Math.round(v+(255-v)*t)); const f=mix(c,0.18);
    if(cr(ink,panel)>=4.5 && cr(ink,f)>=4.5){ console.log(n.padEnd(6),'ink rgb('+ink.join(',')+') lighten t='+t.toFixed(2),'| on panel',cr(ink,panel).toFixed(2),'| on sector fill(.18)',cr(ink,f).toFixed(2)); break; } }
}
// non-text 3:1: sector outline in base colour on panel
for(const [n,c] of Object.entries(base)) console.log(n.padEnd(6),'base colour as outline on panel',cr(c,panel).toFixed(2),cr(c,panel)>=3?'>=3 OK':'<3 FAIL');
