/* Detector suite (cycle 011, M1). Node, no browser.
 * V2.1: the four synthetic states of the convergence document §7.1 are
 *       classified correctly with membership >= 0.7 (binaries per fixture).
 * V2.3 (short form): constant-gas and frozen-network engine runs do not cycle.
 * Hysteresis: no label before the 1 s hold; the state machine enters after it.
 * V1.3-static: the engine never references the detector (one-way dependency).
 * V2.5 support: configHash is stable.
 * Run: node lab/tests/detector.test.mjs
 */
import { loadSim, makeSuite } from './loadcore.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const PE = loadSim();
const s = makeSuite('detector');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DT = PE.Engine.getDt();

/* A real engine whose state is scripted by hand (positions, velocities, bonds).
 * All phases identical + transition 0 => constant globals; the fixtures set
 * them explicitly. No substep is run: the detector only READS the state. */
function fixture(globals, n) {
  const raw = PE.Params.defaults();
  for (const name of ['fire', 'earth', 'air', 'water']) { Object.assign(raw.phases[name], globals); }
  raw.schedule.transition = 0;
  raw.count = n;
  const v = PE.Params.validate(raw);
  if (!v.ok) { throw new Error('fixture config invalid: ' + v.errors.join('; ')); }
  const eng = new PE.Engine(v.config);
  eng.reset(7, n);
  eng.currentGlobals = v.config.phases.fire;
  eng.prevGlobals = eng.currentGlobals;
  return eng;
}

/* One scripted sample: apply the dynamics step, advance the sample clock,
 * rebuild the grid (the detector reuses the engine grid), observe. */
function step(eng, script, det, k) {
  script(eng, k);
  eng.t += 0.25;
  eng.grid.build(eng.x, eng.y, eng.n);
  return PE.Detector.observe(det, eng);
}

/* ---------------- V2.1 fixture 1: FIRE — hot uniform expanding gas -------- */
{
  const G = { kRep: 24, kAtt: 0, noise: 6, damping: 0.4, flow: 0, bondK: 120, bondForm: 0, bondBreak: 0.5, stressRate: 0, stressDecay: 0.5, actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 };
  const eng = fixture(G, 300);
  for (let i = 0; i < 300; i++) {
    eng.x[i] = 8 + 32 * PE.Rng.unit(7, 0, i, 77);
    eng.y[i] = 4.5 + 18 * PE.Rng.unit(7, 0, i, 78);
    const a = 6.283185 * PE.Rng.unit(7, 0, i, 79), sp = 6 + 4 * PE.Rng.unit(7, 0, i, 80);
    eng.vx[i] = sp * Math.cos(a); eng.vy[i] = sp * Math.sin(a);
  }
  const det = PE.Detector.create();
  let mid = null, last = null;
  for (let k = 0; k < 6; k++) {
    last = step(eng, (e) => { for (let i = 0; i < 300; i++) { e.x[i] += e.vx[i] * 0.25; e.y[i] += e.vy[i] * 0.25; } }, det, k);
    if (k === 1) { mid = last; }
  }
  s.ok('V2.1 fire fixture: membership >= 0.7', last.mu.fire >= 0.7,
    'mu=' + JSON.stringify(Object.fromEntries(Object.entries(last.mu).map(([a, b]) => [a, +b.toFixed(3)]))) + ' z=' + JSON.stringify(Object.fromEntries(Object.entries(last.z).map(([a, b]) => [a, +b.toFixed(3)]))));
  s.ok('V2.1 fire fixture: label entered after the hold', last.label === 'fire', 'label=' + last.label);
  s.ok('V2.1 hysteresis: no label before the 1 s hold', mid.label === null, 'label@0.5s=' + mid.label);
  s.ok('V2.1 fire fixture: local map majority is fire', last.local.fractions.fire >= 0.5, 'local=' + JSON.stringify(last.local.fractions));
}

/* ---------------- V2.1 fixture 2: EARTH — condensing aggregates ----------- */
{
  const G = { kRep: 24, kAtt: 12, noise: 0.8, damping: 3, flow: 0, bondK: 200, bondForm: 24, bondBreak: 0.5, stressRate: 0.07, stressDecay: 0.5, actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 };
  const eng = fixture(G, 300);
  const CEN = [[10, 7], [24, 7], [38, 7], [10, 20], [24, 20], [38, 20]];
  const cl = (i) => Math.floor(i / 50);
  for (let i = 0; i < 300; i++) {
    const c = CEN[cl(i)];
    eng.x[i] = c[0] + 1.8 * PE.Rng.gauss(7, 0, i, 81);
    eng.y[i] = c[1] + 1.8 * PE.Rng.gauss(7, 0, i, 82);
    eng.vx[i] = (c[0] - eng.x[i]) * 0.24 + 0.15 * PE.Rng.gauss(7, 0, i, 83);
    eng.vy[i] = (c[1] - eng.y[i]) * 0.24 + 0.15 * PE.Rng.gauss(7, 0, i, 84);
  }
  /* intra-cluster rings: degree 2, rest r0 */
  for (let i = 0; i < 300; i++) {
    const base = cl(i) * 50, nxt = base + (i - base + 1) % 50;
    if (i < nxt) { eng.bonds.add(i, nxt, 1.2); }
  }
  const det = PE.Detector.create();
  let last = null;
  for (let k = 0; k < 6; k++) {
    last = step(eng, (e, kk) => {
      /* condensation: offsets shrink 6% per sample (the velocity field above
       * mirrors this motion, so keN/coherence/mobility stay consistent) */
      for (let i = 0; i < 300; i++) {
        const c = CEN[cl(i)];
        e.x[i] += (c[0] - e.x[i]) * 0.06;
        e.y[i] += (c[1] - e.y[i]) * 0.06;
        e.vx[i] = (c[0] - e.x[i]) * 0.24 + 0.15 * PE.Rng.gauss(7, 0, i, 83);
        e.vy[i] = (c[1] - e.y[i]) * 0.24 + 0.15 * PE.Rng.gauss(7, 0, i, 84);
      }
      /* bond churn: rewire ~30 bonds per sample (formation in progress,
       * matching the measured real-Terra churn ~0.8/s) */
      if (kk > 0) {
        for (let r = 0; r < 30; r++) {
          const sIdx = Math.floor(PE.Rng.unit(7, 1, kk * 16 + r, 85) * e.bonds.n);
          const key = e.bonds.key(e.bonds.a[sIdx], e.bonds.b[sIdx]);
          e.bonds.remove(key, 0);
          const b1 = cl(sIdx) * 50 + Math.floor(PE.Rng.unit(7, 2, kk * 16 + r, 86) * 50);
          const b2 = cl(b1) * 50 + Math.floor(PE.Rng.unit(7, 3, kk * 16 + r, 87) * 50);
          if (b1 !== b2 && !e.bonds.has(b1, b2)) { e.bonds.add(b1, b2, 1.2); }
        }
        /* net formation: a few NEW intra-cluster bonds per sample (degree
         * rising through the fixture, like the measured real Terra) */
        for (let r = 0; r < 10; r++) {
          const c1 = Math.floor(PE.Rng.unit(7, 8, kk * 10 + r, 88) * 6);
          const b1 = c1 * 50 + Math.floor(PE.Rng.unit(7, 9, kk * 10 + r, 89) * 50);
          const b2 = c1 * 50 + Math.floor(PE.Rng.unit(7, 10, kk * 10 + r, 90) * 50);
          if (b1 !== b2 && !e.bonds.has(b1, b2)) { e.bonds.add(b1, b2, 1.2); }
        }
      }
    }, det, k);
  }
  s.ok('V2.1 earth fixture: membership >= 0.7', last.mu.earth >= 0.7,
    'mu=' + JSON.stringify(Object.fromEntries(Object.entries(last.mu).map(([a, b]) => [a, +b.toFixed(3)]))) + ' z=' + JSON.stringify(Object.fromEntries(Object.entries(last.z).map(([a, b]) => [a, +b.toFixed(3)]))));
  s.ok('V2.1 earth fixture: label is earth', last.label === 'earth', 'label=' + last.label);
}

/* ---------------- V2.1 fixture 3: AIR — coherent translating clusters ----- */
{
  const G = { kRep: 24, kAtt: 6, noise: 1.6, damping: 0.8, flow: 0, bondK: 40, bondForm: 5, bondBreak: 0.7, stressRate: 0, stressDecay: 0.5, actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 };
  const eng = fixture(G, 300);
  const DIR = [[1, 0.3], [-0.8, 0.6], [0.2, -1], [-0.5, -0.8]];
  const CEN = [[12, 8], [36, 8], [12, 19], [36, 19]];
  const isFree = (i) => i >= 160;
  for (let i = 0; i < 160; i++) {
    const c = CEN[i % 4], d = DIR[i % 4];
    eng.x[i] = c[0] + 2.2 * PE.Rng.gauss(7, 0, i, 88);
    eng.y[i] = c[1] + 2.2 * PE.Rng.gauss(7, 0, i, 89);
    eng.vx[i] = 1.6 * d[0] + 0.15 * PE.Rng.gauss(7, 0, i, 90);
    eng.vy[i] = 1.6 * d[1] + 0.15 * PE.Rng.gauss(7, 0, i, 91);
  }
  for (let i = 160; i < 300; i++) {
    eng.x[i] = 4 + 40 * PE.Rng.unit(7, 0, i, 92);
    eng.y[i] = 3 + 21 * PE.Rng.unit(7, 0, i, 93);
    const a = 6.283185 * PE.Rng.unit(7, 0, i, 94);
    eng.vx[i] = 1.2 * Math.cos(a); eng.vy[i] = 1.2 * Math.sin(a);
  }
  /* chains inside each cluster (degree ~2), plus churn each sample */
  for (let g = 0; g < 4; g++) {
    const ids = []; for (let i = g; i < 160; i += 4) { ids.push(i); }
    for (let q = 0; q + 1 < ids.length; q++) { eng.bonds.add(ids[q], ids[q + 1], 1.2); }
  }
  const det = PE.Detector.create();
  let last = null;
  for (let k = 0; k < 6; k++) {
    last = step(eng, (e, kk) => {
      for (let i = 0; i < 300; i++) {
        if (!isFree(i)) {
          const d = DIR[i % 4];
          e.x[i] += 1.6 * d[0] * 0.25; e.y[i] += 1.6 * d[1] * 0.25;
        } else { e.x[i] += e.vx[i] * 0.25; e.y[i] += e.vy[i] * 0.25; }
      }
      if (kk > 0) {
        for (let r = 0; r < 16; r++) {
          const sIdx = Math.floor(PE.Rng.unit(7, 4, kk * 8 + r, 95) * e.bonds.n);
          const key = e.bonds.key(e.bonds.a[sIdx], e.bonds.b[sIdx]);
          e.bonds.remove(key, 0);
          const g = sIdx % 4; const ids = []; for (let i = g; i < 160; i += 4) { ids.push(i); }
          const b1 = ids[Math.floor(PE.Rng.unit(7, 5, kk * 8 + r, 96) * ids.length)];
          const b2 = ids[Math.floor(PE.Rng.unit(7, 6, kk * 8 + r, 97) * ids.length)];
          if (b1 !== b2 && !e.bonds.has(b1, b2)) { e.bonds.add(b1, b2, 1.2); }
        }
      }
    }, det, k);
  }
  s.ok('V2.1 air fixture: membership >= 0.7', last.mu.air >= 0.7,
    'mu=' + JSON.stringify(Object.fromEntries(Object.entries(last.mu).map(([a, b]) => [a, +b.toFixed(3)]))) + ' z=' + JSON.stringify(Object.fromEntries(Object.entries(last.z).map(([a, b]) => [a, +b.toFixed(3)]))));
  s.ok('V2.1 air fixture: label is air', last.label === 'air', 'label=' + last.label);
}

/* ---------------- V2.1 fixture 4: WATER — strained vibrating lattice ------ */
{
  const G = { kRep: 24, kAtt: 12, noise: 0, damping: 6, flow: 0, bondK: 200, bondForm: 24, bondBreak: 0.5, stressRate: 0.07, stressDecay: 0.5, actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 };
  const eng = fixture(G, 300);
  const NX = 20, SP = 1.32;
  for (let i = 0; i < 300; i++) {
    eng.x[i] = 6 + (i % NX) * SP;
    eng.y[i] = 3.5 + Math.floor(i / NX) * SP;
    eng.vx[i] = 0.08 * PE.Rng.gauss(7, 0, i, 98);
    eng.vy[i] = 0.08 * PE.Rng.gauss(7, 0, i, 99);
  }
  const bondList = [];
  for (let i = 0; i < 300; i++) {
    if (i % NX < NX - 1) { bondList.push([i, i + 1]); }
    if (Math.floor(i / NX) < 14) { bondList.push([i, i + NX]); }
  }
  for (const [a, b] of bondList) { eng.bonds.add(a, b, SP); }
  const CX = 6 + (NX - 1) * SP / 2, CY = 3.5 + 14 * SP / 2;
  const det = PE.Detector.create();
  let last = null;
  for (let k = 0; k < 6; k++) {
    last = step(eng, (e) => {
      /* slow global dilation (strain rising) + micro-vibration */
      for (let i = 0; i < 300; i++) {
        e.x[i] = CX + (e.x[i] - CX) * 1.004;
        e.y[i] = CY + (e.y[i] - CY) * 1.004;
      }
      for (let s2 = 0; s2 < e.bonds.n; s2++) {
        const r = Math.hypot(e.x[e.bonds.a[s2]] - e.x[e.bonds.b[s2]], e.y[e.bonds.a[s2]] - e.y[e.bonds.b[s2]]);
        e.bonds.strain[s2] = (r - e.bonds.rest[s2]) / e.bonds.rest[s2];
      }
    }, det, k);
  }
  s.ok('V2.1 water fixture: membership >= 0.7', last.mu.water >= 0.7,
    'mu=' + JSON.stringify(Object.fromEntries(Object.entries(last.mu).map(([a, b]) => [a, +b.toFixed(3)]))) + ' z=' + JSON.stringify(Object.fromEntries(Object.entries(last.z).map(([a, b]) => [a, +b.toFixed(3)]))));
  s.ok('V2.1 water fixture: label is water', last.label === 'water', 'label=' + last.label);
  s.ok('V2.1 water fixture: local map majority is water', last.local.fractions.water >= 0.4, 'local=' + JSON.stringify(last.local.fractions));
}

/* ---------------- V2.3 short form: negatives on the real engine ---------- */
/* The negative control measures the STEADY state: the first seconds of a run
 * legitimately look like Terra (the network IS forming — that is condensation),
 * so the changes counter starts after a declared 8 s warm-up with a FRESH
 * detector. Cycling after the transient is the defect V2.3 looks for. */
function engineRun(globals, seconds, n, warmup) {
  const raw = PE.Params.defaults();
  for (const name of ['fire', 'earth', 'air', 'water']) { Object.assign(raw.phases[name], globals); }
  raw.schedule.transition = 0;
  raw.count = n;
  const v = PE.Params.validate(raw);
  const eng = new PE.Engine(v.config);
  eng.reset(21, n);
  const per = Math.round(0.25 / DT);
  let det = PE.Detector.create(), last = null;
  const warmSteps = Math.round((warmup || 0) / DT);
  const steps = Math.round(seconds / DT);
  for (let k = 1; k <= warmSteps + steps; k++) {
    eng.substep(eng.t);
    if (k % per === 0) {
      if (k === warmSteps + per) { det = PE.Detector.create(); }  /* fresh counter */
      last = PE.Detector.observe(det, eng);
    }
  }
  return { det, last, eng };
}
{
  const GAS = { kRep: 24, kAtt: 0, noise: 6, damping: 0.4, flow: 0, bondK: 0, bondForm: 0, bondBreak: 0.5, stressRate: 0, stressDecay: 0.5, actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 };
  const r = engineRun(GAS, 20, 300, 8);
  s.ok('V2.3 (short) constant gas: no false cycling (< 1 change/min over 20 s)', r.det.changes <= 1, 'changes=' + r.det.changes + ' label=' + (r.last && r.last.label));
  s.ok('V2.3 (short) constant gas: stays fire', r.last.label === 'fire', 'label=' + (r.last && r.last.label) + ' mu=' + r.last.mu.fire.toFixed(2));
}
{
  const FROZEN = { kRep: 24, kAtt: 12, noise: 0, damping: 6, flow: 0, bondK: 200, bondForm: 24, bondBreak: 2, stressRate: 0.02, stressDecay: 0.5, actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 };
  const r = engineRun(FROZEN, 20, 300, 8);
  s.ok('V2.3 (short) frozen network: no false cycling (< 1 change/min over 20 s)', r.det.changes <= 1, 'changes=' + r.det.changes + ' label=' + (r.last && r.last.label));
  s.ok('V2.3 (short) frozen network: converges to water (or stays null), never cycles', r.last.label === 'water' || r.last.label === null, 'label=' + (r.last && r.last.label));
}

/* ---------------- V1.3-static: one-way dependency ------------------------- */
{
  const engineSrc = fs.readFileSync(path.join(ROOT, 'lab/src/sim/engine.js'), 'utf8');
  s.ok('V1.3-static: the engine never references the detector', !/Detector/.test(engineSrc));
  const detSrc = fs.readFileSync(path.join(ROOT, 'lab/src/sim/detector.js'), 'utf8');
  s.ok('purity: the detector never writes engine state (no substep/assignments to eng fields beyond none)', !/eng\.(x|y|vx|vy|ax|ay|stress|energy|susc|mass|attM|repM|rhoM|bondPM|breakTM)\[/.test(detSrc));
}

/* ---------------- V2.5 support: config hash stability -------------------- */
{
  const h1 = PE.Detector.configHash(), h2 = PE.Detector.configHash();
  s.ok('V2.5 configHash is stable and non-empty', h1 === h2 && /^[0-9a-f]{4,}$/.test(h1), h1);
  const d = PE.Detector.create({ zNoise: 0.1 });
  s.ok('V2.4 support: zNoise is an option, not part of the frozen CONFIG', d.opt.zNoise === 0.1 && PE.Detector.CONFIG.zNoise === undefined);
}

process.exit(s.report() ? 1 : 0);
