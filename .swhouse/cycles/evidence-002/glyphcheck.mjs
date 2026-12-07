import fs from 'node:fs'; import zlib from 'node:zlib';
const b = fs.readFileSync(process.argv[2]); let p=8, W,H, idat=[];
while(p<b.length){const len=b.readUInt32BE(p), type=b.toString('ascii',p+4,p+8); const d=b.subarray(p+8,p+8+len);
 if(type==='IHDR'){W=d.readUInt32BE(0);H=d.readUInt32BE(4); console.log('PNG '+W+'x'+H+' depth '+d[8]+' colortype '+d[9]);} if(type==='IDAT')idat.push(d); p+=12+len;}
const bpp = 3; const raw=zlib.inflateSync(Buffer.concat(idat)); const stride=W*bpp; const px=Buffer.alloc(H*stride);
for(let y=0;y<H;y++){const f=raw[y*(stride+1)]; for(let x=0;x<stride;x++){const v=raw[y*(stride+1)+1+x]; const a=x>=bpp?px[y*stride+x-bpp]:0, u=y?px[(y-1)*stride+x]:0, c=(x>=bpp&&y)?px[(y-1)*stride+x-bpp]:0; let r;
 if(f===0)r=v; else if(f===1)r=v+a; else if(f===2)r=v+u; else if(f===3)r=v+((a+u)>>1); else {const pp=a+u-c, pa=Math.abs(pp-a), pb=Math.abs(pp-u), pc=Math.abs(pp-c); r=v+((pa<=pb&&pa<=pc)?a:(pb<=pc?u:c));} px[y*stride+x]=r&255;}}
const names=['Sole','Luna','Mercurio','Venere','Marte','Giove','Saturno','Urano','Nettuno','Plutone',...'Ariete Toro Gemelli Cancro Leone Vergine Bilancia Scorpione Sagittario Capricorno Acquario Pesci'.split(' ')];
const rows=[['A: no FE0E, sans-serif',50],['B: FE0E, sans-serif',120],['C: FE0E + .glyph stack (page.css)',190],['D: no FE0E + .glyph stack',260]];
for(const [label,y] of rows){ let colored=[], hashes={}, empty=[];
 for(let i=0;i<22;i++){ const x0=20+i*52-4, x1=x0+50, y0=y-34, y1=y+10; let ink=0,chroma=0; let h=0;
  for(let yy=y0;yy<y1;yy++)for(let xx=x0;xx<x1;xx++){const o=yy*stride+xx*bpp; const r=px[o],g=px[o+1],bl=px[o+2]; const bright=Math.max(r,g,bl); if(bright>40){ink++; if(Math.max(r,g,bl)-Math.min(r,g,bl)>40)chroma++;} h=(h*31+ (r>>4)*7+(g>>4)*3+(bl>>4))>>>0;}
  if(ink<15)empty.push(names[i]); if(chroma>ink*0.15&&ink>=15)colored.push(names[i]); (hashes[h]=hashes[h]||[]).push(names[i]); }
 const dup=Object.values(hashes).filter(a=>a.length>1).map(a=>a.join('='));
 console.log(label,'| colored(emoji-like):',colored.length?colored.join(','):'none','| empty:',empty.length?empty.join(','):'none','| identical-crops(tofu?):',dup.length?dup.join(' ; '):'none');
}


