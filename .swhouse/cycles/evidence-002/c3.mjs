const lin=c=>{c/=255;return c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4)};
const L=([r,g,b])=>0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b);
const cr=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};
const bg=[11,14,23], txt=[230,233,242];
const cols={fuoco:[255,75,30],terra:[120,155,65],aria:[255,225,70],acqua:[60,110,255]};
console.log('--- contrasto su pannello #0b0e17');
for(const [n,c] of Object.entries(cols)){ const row=[]; for(const a of [0.12,0.18,0.25]){ const f=c.map((v,i)=>Math.round(v*a+bg[i]*(1-a))); row.push('fill a='+a+': testo neutro '+cr(txt,f).toFixed(1)+' | testo colore '+cr(c,f).toFixed(1)); }
  console.log(n.padEnd(7),'colore su pannello '+cr(c,bg).toFixed(2)+' |',row.join(' | ')); }
