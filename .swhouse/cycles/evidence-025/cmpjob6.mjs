import { execFileSync } from 'node:child_process';
const d = process.argv[2], root = process.argv[3], gam = 3.7663053651340306;
const { loadL3 } = await import('file:///' + root.replace(/\\\\/g,'/') + '/lab3d/tests/load.mjs');
const L3 = loadL3(); const g = Object.assign({}, L3.Genome.PRESETS.C15B, { gamma: gam });
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const out = execFileSync(edge, ['--headless=new','--disable-gpu','--allow-file-access-from-files','--virtual-time-budget=600000','--dump-dom','file:///' + d.replace(/\\\\/g,'/') + '/job2.html'],
  { encoding: 'utf8', stdio: ['ignore','pipe','ignore'], timeout: 600000, maxBuffer: 64*1024*1024 });
const m = /<pre id="o">([\s\S]*?)<\/pre>/.exec(out);
const edgeL = m[1].split('\n').map(s => s.trim());
console.log('Math.exp(-gamma/240): node', Math.exp(-gam*(1/240)));
[[120,20,11],[120,20,22],[200,40,11]].forEach((j,i) => {
  const A = L3.Fitness.runSeed(g, { n: j[0], t: j[1], minCycle: 1 }, j[2]);
  const r = JSON.stringify(A), e = edgeL[i], B = JSON.parse(e);
  if(r!==e){ const KA=Object.keys(A); const diffs=[]; (function walk(a,b,p){ if(typeof a==='number'&&typeof b==='number'){ if(a!==b) diffs.push(p+': '+a+' vs '+b+' (d='+Math.abs(a-b).toExponential(2)+')'); } else if(a&&b&&typeof a==='object'){ for(const k of Object.keys(a)) walk(a[k],b[k],p+'.'+k); } else if(a!==b) diffs.push(p+': '+JSON.stringify(a)+' vs '+JSON.stringify(b)); })(A,B,''); console.log('   diffs:', diffs.length ? diffs.join(' ; ') : 'none by walk; lengths '+r.length+' '+e.length+' tail '+JSON.stringify(e.slice(-6))); } console.log('N'+j[0]+' t'+j[1]+' seed'+j[2], r === e ? 'BYTE-IDENTICAL' : 'DIFFERENT', '| node score', A.score.toFixed(9), A.cycles, A.seq, A.bonds, '| edge score', B.score.toFixed(9), B.cycles, B.seq, B.bonds);
});

