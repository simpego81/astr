// Step 3 bis: il testo dei segni (nome >= 11u + glifo >= 16u) sta nella fascia per ogni rotazione? (AC-105c)
// Larghezze misurate in Edge 157 (step3bis-text-widths.html), non stimate.
const NAMES = {Ariete:28.8,Toro:21.4,Gemelli:36.5,Cancro:34.0,Leone:29.4,Vergine:36.8,Bilancia:36.8,Scorpione:48.7,Sagittario:46.6,Capricorno:53.4,Acquario:43.4,Pesci:23.9};
const GLW = [15.5,15.5,13.7,15.6,12.8,15.5,14.5,15.3,13.4,17.6,17.5,11.4];   // glifi a 16u
const GLH = [13,16,14,14,15,16,13,17,14,15,12,14];                             // inchiostro a 16u
const keys = Object.keys(NAMES);
const CX=320, CY=320;
const MARGIN = 1;
function rect(cx,cy,w,h,ang){ const c=Math.cos(ang),s=Math.sin(ang); return [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([x,y])=>[cx+x*c-y*s, cy+x*s+y*c]); }
function distOriginToBox(cx,cy,w,h,ang){ // distanza minima dal centro ruota al rettangolo ruotato
  const c=Math.cos(ang),s=Math.sin(ang); const ox=CX-cx, oy=CY-cy; // origine nel sistema locale
  const lx= ox*c+oy*s, ly=-ox*s+oy*c; const dx=Math.max(Math.abs(lx)-w/2,0), dy=Math.max(Math.abs(ly)-h/2,0); return Math.hypot(dx,dy); }
function test(name, Rin, Rout, rm, mode, rotStep=1){
  let fail=0, worst={slack:1e9}, total=0;
  for(let rot=0; rot<360; rot+=rotStep){
    for(let i=0;i<12;i++){
      const nameW=NAMES[keys[i]], glW=GLW[i], glH=GLH[i];
      const thetaM=(180+(15+30*i-rot))*Math.PI/180;                         // angolo schermo (antiorario, y capovolta)
      const px=CX+rm*Math.cos(thetaM), py=CY-rm*Math.sin(thetaM);
      let w,h,ang;
      const lineH=13;
      if(mode==='H-line'){ w=nameW+4+glW; h=Math.max(17,lineH); ang=0; }
      else if(mode==='H-stack'){ w=Math.max(nameW,glW); h=17+2+lineH; ang=0; }
      else { // tangenziale leggibile: rotazione = tangente, ribaltata nel semipiano inferiore
        let tdeg=(-(thetaM*180/Math.PI)+90); tdeg=((tdeg%360)+360)%360; // direzione tangente (schermo, y giu')
        let a=tdeg; if(a>90&&a<270) a-=180; ang=a*Math.PI/180;
        if(mode==='T-line'){ w=nameW+4+glW; h=17; } else { w=Math.max(nameW,glW); h=17+2+lineH; }
      }
      const corners=rect(px,py,w,h,ang);
      const rMax=Math.max(...corners.map(([x,y])=>Math.hypot(x-CX,y-CY)));
      const rMin=distOriginToBox(px,py,w,h,ang);
      const angs=corners.map(([x,y])=>{ let a=Math.atan2(-(y-CY),x-CX)*180/Math.PI; let d=((a-thetaM*180/Math.PI+540)%360)-180; return d; });
      const aMax=Math.max(...angs.map(Math.abs));
      const slack=Math.min(rMin-(Rin+MARGIN), (Rout-MARGIN)-rMax, 15-aMax);
      total++; if(slack<0) fail++; if(slack<worst.slack) worst={slack,sign:keys[i],rot,rMin:+rMin.toFixed(1),rMax:+rMax.toFixed(1),aMax:+aMax.toFixed(1)};
    }
  }
  console.log(name.padEnd(46),'fail',String(fail).padStart(4),'/',total,'| worst slack',worst.slack.toFixed(2),JSON.stringify(worst));
}
for(const [Rin,Rout] of [[246,300],[244,300],[240,300],[236,300]]){
  const rm=(Rin+Rout)/2;
  for(const mode of ['H-line','H-stack','T-line','T-stack']) test(`band ${Rin}-${Rout} rm=${rm} ${mode}`,Rin,Rout,rm,mode);
}
// ottimizza rm per H-stack e T-stack sulla fascia 244-300
for(const mode of ['H-stack','T-stack','T-line']){ let best=null; for(let rm=250;rm<=296;rm+=0.5){ let minSlack=1e9; // rieseguo con piccola funzione
  const res=[]; const old=console.log; console.log=(...a)=>res.push(a); test('x',244,300,rm,mode); console.log=old; const m=/worst slack (-?[\d.]+)/.exec(res[0].join(' ')); const s=+m[1]; if(!best||s>best.s) best={rm,s}; }
  console.log('best rm for',mode,'on 244-300:',JSON.stringify(best)); }
