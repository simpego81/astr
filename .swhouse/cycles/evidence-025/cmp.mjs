import { execFileSync } from 'node:child_process';
const d = process.argv[2];
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const out = execFileSync(edge, ['--headless=new','--disable-gpu','--allow-file-access-from-files','--virtual-time-budget=20000','--dump-dom','file:///' + d.replace(/\\/g,'/') + '/probe.html'],
  { encoding: 'utf8', stdio: ['ignore','pipe','ignore'], timeout: 120000, maxBuffer: 64*1024*1024 });
const m = /<pre id="o">([\s\S]*?)<\/pre>/.exec(out);
if (!m) { console.log('NO PRE; got', out.length, 'chars:', out.slice(0, 300)); process.exit(1); }
const edgeL = m[1].split('\n').map(s => s.trim());
const f64 = new Float64Array(1), u32 = new Uint32Array(f64.buffer);
const hex = x => { f64[0] = x; return ('00000000'+u32[1].toString(16)).slice(-8) + ('00000000'+u32[0].toString(16)).slice(-8); };
let s = 12345; const rnd = () => { s = (Math.imul(s,1664525)+1013904223)>>>0; return s/4294967296; };
const nodeL = [];
for (let i=0;i<20000;i++){ const g=rnd()*10; nodeL.push('e '+hex(g)+' '+hex(Math.exp(-g*(1/240)))); }
for (let n=1;n<=6000;n++){ nodeL.push('c '+n+' '+hex(Math.cbrt(n/200))); }
let de=0, dc=0, ex='', cx='';
for (let i=0;i<nodeL.length;i++) if (nodeL[i] !== edgeL[i]) { if (nodeL[i][0]==='e'){ de++; if(!ex) ex='node '+nodeL[i]+' | edge '+edgeL[i]; } else { dc++; if(!cx) cx='node '+nodeL[i]+' | edge '+edgeL[i]; } }
console.log('lines edge', edgeL.length, 'node', nodeL.length);
console.log('Math.exp differences', de, '/ 20000;  Math.cbrt differences', dc, '/ 6000');
if (ex) console.log(ex); if (cx) console.log(cx);
console.log('node', process.version, 'v8', process.versions.v8);
