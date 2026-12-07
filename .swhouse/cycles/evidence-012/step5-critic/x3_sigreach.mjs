import { PE } from './common.mjs';
const S = PE.Detector.CONFIG.sig, PH = PE.Detector.PHASES, B = PE.Detector.CONFIG.bias;
// feature ranges (plausible, generous)
const R = { keN:[0,40], rgT:[-0.5,0.5], radV:[-1,2], nbT:[-0.5,0.5], degN:[0,1], per:[0,1], ar:[0,50], coh:[-0.2,1], churn:[0,2], mob:[0,5], strainT:[-1,1], stressT:[-1,1] };
function rnd(){ const z={}; for(const k in R){ z[k]=R[k][0]+Math.random()*(R[k][1]-R[k][0]); } return z; }
function win(z){ const sc=PH.map((p,i)=>PE.Detector.score(S[p],z)+B[p]); const mu=PE.Detector.softmax(sc,1); let t=0; for(let i=1;i<4;i++) if(mu[i]>mu[t]) t=i; return {t,mu}; }
for (const steady of [false,true]) {
  const cnt=[0,0,0,0], enter=[0,0,0,0]; const N=400000;
  for(let i=0;i<N;i++){ const z=rnd(); if(steady){ z.rgT=0; z.nbT=0; z.strainT=0; z.stressT=0; }
    const w=win(z); cnt[w.t]++; if(w.mu[w.t]>=0.55) enter[w.t]++; }
  console.log(steady?'STEADY (all trends=0)':'trends free','argmax share fire/earth/air/water',cnt.map(c=>(c/N).toFixed(3)).join(' '),'| mu>=enter share',enter.map(c=>(c/N).toFixed(4)).join(' '));
}
// max earth membership under steady trends via random search + hill climb
let best=0, bz=null;
for(let i=0;i<300000;i++){ const z=rnd(); z.rgT=0; z.nbT=0; z.strainT=0; z.stressT=0; const w=win(z); if(w.mu[1]>best){best=w.mu[1]; bz=z;} }
console.log('max mu_earth with trends=0 (random search 3e5):',best.toFixed(3));
let best2=0; for(let i=0;i<300000;i++){ const z=rnd(); const w=win(z); if(w.mu[1]>best2) best2=w.mu[1]; }
console.log('max mu_earth with trends free:',best2.toFixed(3));
// earth enter threshold needs mu>=0.55 -> need steady?
