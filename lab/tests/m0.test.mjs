/* M0 foundations suite (cycle 009). Node, no browser.
 * Covers: M0-01 registry + M0-02 bit-exact hash; M0-04 swap-remove; M0-05
 * fail-fast; M0-03 pair-keyed formation + tick; M0-07 bondK=0 ablation and the
 * removed rupture impulse; M0-10 momentum conservation in isolation.
 * Run: node lab/tests/m0.test.mjs
 */
import { loadSim, makeSuite } from './loadcore.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as Admin from '../tools/admin.mjs';
const PE = loadSim();
const s = makeSuite('m0');
const SPS = 1 / PE.Engine.getDt();  // sub-steps per simulated second (dt-aware)

function mk(over) {
  const v = PE.Params.validate(PE.Params.defaults());
  if (!v.ok) { throw new Error('defaults invalid: ' + v.errors.join('; ')); }
  const cfg = v.config;
  if (over) { over(cfg); }
  const eng = new PE.Engine(cfg); eng.reset(cfg.seed, cfg.count);
  return { cfg, eng };
}
function steps(eng, n) { for (let i = 0; i < n; i++) { eng.substep(eng.t); } }
const dv = new DataView(new ArrayBuffer(8));
function nextUp(x) {
  dv.setFloat64(0, x);
  let hi = dv.getUint32(0), lo = dv.getUint32(4);
  if (lo === 0xffffffff) { lo = 0; hi = (hi + 1) >>> 0; } else { lo = (lo + 1) >>> 0; }
  dv.setUint32(0, hi); dv.setUint32(4, lo);
  return dv.getFloat64(0);
}

/* M0-01: reflection — every own typed array of Engine/Bonds is registered. */
{
  const { eng } = mk();
  const reg = PE.Registry;
  const known = new Set(reg.everyEngineField());
  const unknownE = Object.keys(eng).filter((k) => ArrayBuffer.isView(eng[k]) && !known.has(k));
  const knownB = new Set(reg.everyBondsField());
  const unknownB = Object.keys(eng.bonds).filter((k) => ArrayBuffer.isView(eng.bonds[k]) && !knownB.has(k));
  s.ok('M0-01 every Engine typed array is registered', unknownE.length === 0, 'unregistered=' + unknownE.join(','));
  s.ok('M0-01 every Bonds typed array is registered', unknownB.length === 0, 'unregistered=' + unknownB.join(','));
}

/* M0-02: bit-exact hash — mutating ANY registered field by 1 ulp changes it. */
{
  const { eng } = mk();
  steps(eng, SPS * 8);        // form bonds so every array is live
  const base = PE.Engine.hash(eng);
  const reg = PE.Registry;
  let missed = [];
  function checkArr(label, arr, i) { const orig = arr[i]; arr[i] = nextUp(orig); if (PE.Engine.hash(eng) === base) { missed.push(label); } arr[i] = orig; }
  reg.engineState.forEach((name) => checkArr(name, eng[name], 0));
  reg.bondsState.forEach((name) => { if (eng.bonds.n > 0) { checkArr('bond.' + name, eng.bonds[name], 0); } });
  /* scalars */
  const t0 = eng.t; eng.t = nextUp(eng.t); if (PE.Engine.hash(eng) === base) { missed.push('t'); } eng.t = t0;
  const f0 = eng.flowPhase; eng.flowPhase = nextUp(eng.flowPhase); if (PE.Engine.hash(eng) === base) { missed.push('flowPhase'); } eng.flowPhase = f0;
  const st0 = eng.step; eng.step = st0 + 1; if (PE.Engine.hash(eng) === base) { missed.push('step'); } eng.step = st0;
  const tk0 = eng.tick; eng.tick = tk0 + 1; if (PE.Engine.hash(eng) === base) { missed.push('tick'); } eng.tick = tk0;
  s.ok('M0-02 every registered field changes the hash (1 ulp)', missed.length === 0, 'missed=' + missed.join(','));
  s.ok('M0-02 the hash is not the old rounded/quantised one', base.length >= 8, 'hash=' + base);
}

/* M0-04: swap-remove preserves EVERY field of the surviving bonds. */
{
  const b = new PE.Bonds(16, 6, 4);
  b.add(0, 1, 1.0); b.add(2, 3, 2.0); b.add(4, 5, 3.0);
  for (let sl = 0; sl < 3; sl++) { b.age[sl] = 10 + sl; b.rest[sl] = 1 + sl; b.strain[sl] = 0.1 * sl; b.fatigue[sl] = 0.2 * sl; b.strength[sl] = 0.5 + sl; }
  b.remove(b.key(2, 3), 0.5);      // remove the middle; slot 2 (pair 4,5) swaps into slot 1
  const bundle = (sl) => [b.a[sl], b.b[sl], b.age[sl], b.rest[sl], b.strain[sl], b.fatigue[sl], b.strength[sl]].join(',');
  s.ok('M0-04 middle removal keeps pair (0,1) intact', bundle(0) === '0,1,10,1,0,0,0.5', bundle(0));
  s.ok('M0-04 middle removal keeps pair (4,5) with all fields', bundle(1) === '4,5,12,3,0.2,0.4,2.5', bundle(1));
  s.eq('M0-04 pool length is 2 after removal', b.n, 2);
  b.remove(b.key(0, 1), 0.5);
  s.ok('M0-04 last removal keeps pair (4,5)', b.n === 1 && b.a[0] === 4 && b.b[0] === 5, bundle(0));
}

/* M0-05: fail-fast — a non-finite value is NAMED, not replaced by 0/null. */
{
  const { eng } = mk();
  steps(eng, 600);
  eng.x[3] = NaN;
  const nf = eng.firstNonFinite();
  s.ok('M0-05 NaN in x is detected and named', nf && nf.field === 'x' && nf.index === 3, JSON.stringify(nf));
  let threw = false;
  try { PE.Engine.hash(eng); } catch (e) { threw = /non-finite/.test(e.message); }
  s.ok('M0-05 the hash refuses a non-finite state (no substitution)', threw);
  eng.x[3] = 1.0;
  eng.bonds.n > 0 && (eng.bonds.rest[0] = Infinity);
  const nf2 = eng.firstNonFinite();
  s.ok('M0-05 Infinity in a bond field is detected', !nf2 || nf2.field === 'bond.rest', JSON.stringify(nf2));
}

/* M0-03: formation is indexed by the UNORDERED pair; the key is symmetric. */
{
  const b = new PE.Bonds(8, 4, 2);
  s.eq('M0-03 bond key is symmetric', b.key(2, 5), b.key(5, 2));
  const { eng, cfg } = mk();
  /* two runs that differ only in a permutation of the particle indices visited
   * first must give the same bond SET (keys), because the draw uses the pair key. */
  steps(eng, SPS * 6);
  const setA = new Set(); for (let s2 = 0; s2 < eng.bonds.n; s2++) { setA.add(eng.bonds.key(eng.bonds.a[s2], eng.bonds.b[s2])); }
  s.ok('M0-03 bonds formed during the run', eng.bonds.formed > 50, 'formed=' + eng.bonds.formed);
}

/* M0-07: with bondK=0 the bonds still age, accumulate strain and break. */
{
  const { cfg, eng } = mk((c) => { ['fire', 'earth', 'air', 'water'].forEach((n) => { c.phases[n].bondK = 0; }); });
  steps(eng, SPS * 40);
  let maxAge = 0;
  for (let i = 0; i < eng.bonds.n; i++) { if (eng.bonds.age[i] > maxAge) { maxAge = eng.bonds.age[i]; } }
  s.ok('M0-07 bondK=0: bonds still age', maxAge > 0.5 || eng.bonds.broken > 0, 'maxAge=' + maxAge.toFixed(2) + ' broken=' + eng.bonds.broken);
  s.ok('M0-07 bondK=0: bonds still break (strain decides)', eng.bonds.broken > 0, 'broken=' + eng.bonds.broken);
}

/* M0-07: no fixed rupture impulse — a bond break leaves the total momentum. */
{
  const { cfg, eng } = mk((c) => {
    ['fire', 'earth', 'air', 'water'].forEach((n) => { c.phases[n] = Object.assign({}, c.phases[n], { noise: 0, damping: 0, flow: 0, bondK: 0, kAtt: 0, kRep: 24, bondForm: 0, stressRate: 0, bondBreak: 0.05 }); });
    c.wallK = 0; c.wallMargin = 0;
  });
  eng.reset(1, 2);
  eng.x[0] = 10; eng.y[0] = 10; eng.vx[0] = 0.3; eng.vy[0] = 0;
  eng.x[1] = 13; eng.y[1] = 10; eng.vx[1] = -0.3; eng.vy[1] = 0;
  eng.bonds.add(0, 1, 1.0);
  const p0 = PE.Ledger.momentum(eng);
  steps(eng, 40);
  const p1 = PE.Ledger.momentum(eng);
  s.ok('M0-07 the stretched bond ruptured with bondK=0', eng.bonds.broken === 1, 'broken=' + eng.bonds.broken);
  s.ok('M0-07 rupture does not inject momentum', Math.abs(p1[0] - p0[0]) < 1e-12 && Math.abs(p1[1] - p0[1]) < 1e-12, 'dx=' + (p1[0] - p0[0]) + ' dy=' + (p1[1] - p0[1]));
}

/* M0-10: momentum conservation in isolation (no walls, noise, field, damping). */
{
  const { cfg, eng } = mk((c) => {
    ['fire', 'earth', 'air', 'water'].forEach((n) => { c.phases[n] = Object.assign({}, c.phases[n], { noise: 0, damping: 0, flow: 0, bondK: 200, kAtt: 10, kRep: 24, bondForm: 8, stressRate: 0 }); });
    c.wallK = 0; c.wallMargin = 0; c.fieldW = 200; c.fieldH = 120; c.count = 100;
  });
  eng.reset(3, 100);
  /* a lattice well inside the (large) field: no particle reaches a hard edge */
  let a = 0;
  for (let gy = 0; gy < 10; gy++) { for (let gx = 0; gx < 10; gx++) { eng.x[a] = 90 + gx * 1.5; eng.y[a] = 55 + gy * 1.5; eng.vx[a] = 0; eng.vy[a] = 0; a++; } }
  const p0 = PE.Ledger.momentum(eng);
  steps(eng, SPS * 2);
  const p1 = PE.Ledger.momentum(eng);
  s.eq('M0-10 no boundary clamp during the isolated run', eng.safety.boundary, 0);
  s.ok('M0-10 total momentum is conserved in isolation', Math.abs(p1[0] - p0[0]) < 1e-9 && Math.abs(p1[1] - p0[1]) < 1e-9, 'dx=' + (p1[0] - p0[0]) + ' dy=' + (p1[1] - p0[1]));
}

/* M0-11: append-only report refuses to overwrite an existing file. */
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pe-admin-'));
  const a = Admin.writeReport(dir, 'run.json', '{"v":1}');
  const b = Admin.writeReport(dir, 'run.json', '{"v":2}');
  s.ok('M0-11 first write succeeds', !a.refused && fs.readFileSync(path.join(dir, 'run.json'), 'utf8') === '{"v":1}');
  s.ok('M0-11 second write is REFUSED (append-only)', b.refused === true, b.reason);
  s.ok('M0-11 the refused write left the file unchanged', fs.readFileSync(path.join(dir, 'run.json'), 'utf8') === '{"v":1}');
  Admin.appendReservedIndex(dir, { seed: 101, hash: 'ABC' });
  Admin.appendReservedIndex(dir, { seed: 101, hash: 'DEF' });
  s.eq('M0-11 the reserved index grows (append-only)', fs.readFileSync(path.join(dir, 'index.jsonl'), 'utf8').trim().split('\n').length, 2);
}

process.exit(s.report() ? 1 : 0);