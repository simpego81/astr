import { firefox, webkit } from 'playwright';
import fs from 'node:fs';

const D = process.argv[2];            // dir holding probe.html / probe2.html
const f64 = new Float64Array(1), u32 = new Uint32Array(f64.buffer);
const hex = x => { f64[0] = x; return ('00000000' + u32[1].toString(16)).slice(-8) + ('00000000' + u32[0].toString(16)).slice(-8); };
const ulp = (a, b) => { f64[0] = a; const A = BigInt(u32[1]) * 4294967296n + BigInt(u32[0]); f64[0] = b; const B = BigInt(u32[1]) * 4294967296n + BigInt(u32[0]); return Number(A > B ? A - B : B - A); };

function makeSets(exact) {
  const C = [1, 1, 1 / 2, 1 / 6, 1 / 24, 1 / 120, 1 / 720, 1 / 5040, 1 / 40320, 1 / 362880, 1 / 3628800, 1 / 39916800, 1 / 479001600];
  const ex = x => { let r = C[12]; for (let i = 11; i >= 0; i--) { r = r * x + C[i]; } return r; };
  const cb = t => { if (t === 0) { return 0; } let y = t > 1 ? t / 3 : 1; for (let i = 0; i < 80; i++) { y = (2 * y + t / (y * y)) / 3; } return y; };
  let s = 12345; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const exp = [], cbrt = [];
  for (let i = 0; i < 20000; i++) { const g = rnd() * 10, x = -g * (1 / 240); exp.push(hex((exact ? ex : Math.exp)(x))); }
  for (let n = 1; n <= 6000; n++) { cbrt.push(hex((exact ? cb : Math.cbrt)(n / 200))); }
  return { exp, cbrt };
}

const nodeNat = makeSets(false), nodeExact = makeSets(true);

async function readPre(page, file) {
  await page.goto('file:///' + D.replace(/\\/g, '/') + '/' + file);
  const txt = await page.evaluate(() => document.getElementById('o').textContent || '');
  return txt.split('\n').map(s => s.trim()).filter(Boolean);
}

function compare(label, nodeExp, nodeCbrt, lines) {
  const val = l => l.trim().split(/\s+/).pop();
  const E = lines.filter(l => l[0] === 'e').map(val);
  const C = lines.filter(l => l[0] === 'c').map(val);
  let de = 0, dc = 0, maxE = 0, maxC = 0, ex = '', cx = '';
  for (let i = 0; i < nodeExp.length; i++) { if (nodeExp[i] !== E[i]) { de++; ex = ex || ('exp in[0x' + nodeExp[i].slice(0, 8) + '] node=' + nodeExp[i] + ' engine=' + E[i]); } }
  for (let i = 0; i < nodeCbrt.length; i++) { if (nodeCbrt[i] !== C[i]) { dc++; cx = cx || ('cbrt in[0x' + nodeCbrt[i].slice(0, 8) + '] node=' + nodeCbrt[i] + ' engine=' + C[i]); } }
  console.log('  ' + label + ': lines=' + lines.length + '  exp diffs=' + de + '/' + nodeExp.length + '  cbrt diffs=' + dc + '/' + nodeCbrt.length);
  if (ex && de) { console.log('    first exp: ' + ex); }
  if (cx && dc) { console.log('    first cbrt: ' + cx); }
  return { de, dc };
}

for (const [name, type] of [['firefox', firefox], ['webkit', webkit]]) {
  console.log('== ' + name + ' ==');
  const browser = await type.launch();
  const page = await browser.newPage();
  const ua = await page.evaluate(() => navigator.userAgent);
  console.log('  ua: ' + ua);
  const natLines = await readPre(page, 'probe.html');
  console.log('  [native Math]');
  compare('native', nodeNat.exp, nodeNat.cbrt, natLines);
  const exLines = await readPre(page, 'probe2.html');
  console.log('  [exact-v1]');
  compare('exact-v1 (vs Node exact-v1)', nodeExact.exp, nodeExact.cbrt, exLines);
  console.log('  [exact-v1 vs native Math of the same engine]');
  compare('exact-v1 vs native', natLines.filter(l => l[0] === 'e').map(l => l.trim().split(/\s+/).pop()), natLines.filter(l => l[0] === 'c').map(l => l.trim().split(/\s+/).pop()), exLines);
  await browser.close();
}
console.log('node ' + process.version + ' v8 ' + process.versions.v8);
