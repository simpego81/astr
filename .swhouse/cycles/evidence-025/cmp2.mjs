import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const d = process.argv[2];
(0,eval)(fs.readFileSync(d + '/exact.js','utf8'));
const edge = 'C:\\\\Program Files (x86)\\\\Microsoft\\\\Edge\\\\Application\\\\msedge.exe';
const out = execFileSync(edge, ['--headless=new','--disable-gpu','--allow-file-access-from-files','--virtual-time-budget=30000','--dump-dom','file:///' + d.replace(/\\\\/g,'/') + '/probe2.html'], { encoding:'utf8', stdio:['ignore','pipe','ignore'], timeout:120000, maxBuffer:64*1024*1024 });
const m = /<pre id="o">([\s\S]*?)<\/pre>/.exec(out); const edgeL = m[1].split('\n').map(s=>s.trim());
const f64 = new Float64Array(1), u32 = new Uint32Array(f64.buffer);
const hex = x => { f64[0]=x; return ('00000000'+u32[1].toString(16)).slice(-8)+('00000000'+u32[0].toString(16)).slice(-8); };
const ulp = (a,b) => { f64[0]=a; const A=BigInt(u32[1])*4294967296n+BigInt(u32[0]); f64[0]=b; const B=BigInt(u32[1])*4294967296n+BigInt(u32[0]); return Number(A>B?A-B:B-A); };
let s=12345; const rnd=()=>{ s=(Math.imul(s,1664525)+1013904223)>>>0; return s/4294967296; };
let dE=0,dC=0,maxUe=0,maxUc=0,difNative_e=0,difNative_c=0; const L=[];
for(let i=0;i<20000;i++){ const g=rnd()*10, x=-g*(1/240); const v=expExact(x); L.push('e '+hex(v)); maxUe=Math.max(maxUe,ulp(v,Math.exp(x))); if(v!==Math.exp(x)) difNative_e++; }
for(let n=1;n<=6000;n++){ const v=cbrtExact(n/200); L.push('c '+hex(v)); maxUc=Math.max(maxUc,ulp(v,Math.cbrt(n/200))); if(v!==Math.cbrt(n/200)) difNative_c++; }
for(let i=0;i<L.length;i++){ if(L[i]!==edgeL[i]){ if(L[i][0]==='e') dE++; else dC++; } }
console.log('exact-v1 NODE vs EDGE: exp differences', dE,'/20000 ; cbrt differences', dC,'/6000');
console.log('exact-v1 vs NATIVE Math (Node): exp differs on', difNative_e,'/20000, max', maxUe,'ulp ; cbrt differs on', difNative_c,'/6000, max', maxUc,'ulp');
