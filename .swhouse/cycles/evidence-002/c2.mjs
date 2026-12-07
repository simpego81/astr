const lin=c=>{c/=255;return c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4)};
const L=([r,g,b])=>0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b);
const cr=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};
const bg=[5,6,12], txt=[230,233,242];
const cols={fuoco:[255,75,30],terra:[120,155,65],aria:[255,225,70],acqua:[60,110,255],'lampo(bianco)':[255,255,255]};
for(const [n,c] of Object.entries(cols)){ let aMax=0; for(let a=1;a<=100;a++){const m=c.map((v,i)=>v*a/100+bg[i]*(1-a/100)); if(cr(txt,m)>=4.5) aMax=a;} console.log(n.padEnd(14),'max alpha with text>=4.5:1 =',aMax+'%'); }
