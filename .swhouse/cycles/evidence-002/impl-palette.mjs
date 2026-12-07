const lin=c=>{c/=255;return c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4)};
const L=c=>0.2126*lin(c[0])+0.7152*lin(c[1])+0.0722*lin(c[2]);
const cr=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};
const mix=(f,b,a)=>f.map((v,i)=>v*a+b[i]*(1-a));
const panel=[11,14,23], bg=[5,6,12], fg=[230,233,242];
const el={fuoco:[255,75,30],terra:[165,80,45],terra2:[190,100,60],aria:[205,205,70],acqua:[89,132,255]};
for(const [k,c] of Object.entries(el)){ const fill=mix(c,panel,0.18); console.log(k,'su panel',cr(c,panel).toFixed(2),'| testo fg su riempimento',cr(fg,fill).toFixed(2),'| c su riempimento',cr(c,fill).toFixed(2)); }
// aspetti candidati (colore pieno su panel, 3:1 desiderato)
const asp={cong:[255,140,60],sest:[70,200,120],quad:[255,95,95],trig:[90,170,255],opp:[190,140,255]};
for(const [k,c] of Object.entries(asp)){ console.log(k,[0.55,0.75,1].map(a=>cr(mix(c,panel,a),panel).toFixed(2)).join(' ')); }
console.log('muted a4abc0',cr([164,171,192],panel).toFixed(2),'muted 9aa3bd',cr([154,163,189],panel).toFixed(2),'fg/panel',cr(fg,panel).toFixed(2));
console.log('accent 6aa8ff',cr([106,168,255],panel).toFixed(2),'err bg b3261e / white',cr([255,255,255],[179,38,30]).toFixed(2));
console.log('line #5a6280 su panel',cr([90,98,128],panel).toFixed(2),'#4a5270',cr([74,82,112],panel).toFixed(2));
