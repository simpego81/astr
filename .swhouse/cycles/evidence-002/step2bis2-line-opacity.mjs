const lin=c=>{c/=255;return c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4)};
const L=([r,g,b])=>0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b);
const bg=[11,14,23], bgL=L(bg);
const cr=(a,b)=>(Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
// per ogni alpha: luminanza minima del colore pieno (grigio neutro) perche' il colore composto abbia >=3:1 su bg
for(const a of [1,0.7,0.55,0.45,0.30,0.18]){
  let lo=null; for(let v=0;v<=255;v++){ const eff=bg.map((x,i)=>a*v+(1-a)*x); if(cr(L(eff),bgL)>=3){lo=v;break;} }
  console.log('alpha',a,'-> grigio neutro minimo per 3:1:', lo===null?'IMPOSSIBILE (anche bianco < 3:1)':lo+' (L='+(lo===null?'-':L([lo,lo,lo]).toFixed(3))+')');
}
