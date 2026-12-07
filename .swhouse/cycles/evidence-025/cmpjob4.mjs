import { execFileSync } from 'node:child_process';
const d = process.argv[2], root = process.argv[3];
const { loadL3 } = await import('file:///' + root.replace(/\\\\/g,'/') + '/lab3d/tests/load.mjs');
const L3 = loadL3(); const g = L3.Genome.PRESETS.C15B;
const jobs = [{"n":120,"t":20,"seed":11},{"n":120,"t":20,"seed":22},{"n":200,"t":40,"seed":11},{"n":200,"t":40,"seed":22}];
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const t0 = Date.now();
const out = execFileSync(edge, ['--headless=new','--disable-gpu','--allow-file-access-from-files','--virtual-time-budget=600000','--dump-dom','file:///' + d.replace(/\\\\/g,'/') + '/job.html'],
  { encoding: 'utf8', stdio: ['ignore','pipe','ignore'], timeout: 600000, maxBuffer: 64*1024*1024 });
const m = /<pre id="o">([\s\S]*?)<\/pre>/.exec(out);
if (!m) { console.log('NO PRE', out.slice(0,300)); process.exit(1); }
const edgeL = m[1].replace(/&quot;/g,'""').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').split('\n');
console.log('edge time s', (Date.now()-t0)/1000);
jobs.forEach((j,i) => {
  const r = JSON.stringify(L3.Fitness.runSeed(g, { n: j.n, t: j.t, minCycle: 1 }, j.seed));
  const e = edgeL[i].trim();
  const same = r === e;
  const a = JSON.parse(r), b = JSON.parse(e);
  console.log('N'+j.n+' t'+j.t+' seed'+j.seed, same ? 'BYTE-IDENTICAL' : 'DIFFERENT', '| node score', a.score.toFixed(6), 'cyc', a.cycles, a.seq, '| edge score', b.score.toFixed(6), 'cyc', b.cycles, b.seq);
});

