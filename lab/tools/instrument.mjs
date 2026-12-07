/* Particle Elements — M1 instrumentation (Node-only; NOT bundled into the page).
 *
 * Turns a simulation run into a stream of INDICATOR FRAMES and aggregates them
 * per PHASE and per TRANSITION, so a defect can be named ("Fire does not expand",
 * "Water is a frozen grid") instead of guessed. Every indicator here is a
 * SUPPORT measure for a visual judgement (spec §4.2/§4.3) — never a substitute
 * for it. The rubrics live in fitness.mjs; the human/multimodal judgement is
 * recorded separately (see the cycle record).
 *
 * The pure simulation core is loaded unmodified via tests/loadcore.mjs.
 */
import { loadSim } from '../tests/loadcore.mjs';
const PE = loadSim();

/* Phase and transition windows inside ONE cycle (seconds). */
export function windows(cfg) {
  const order = cfg.schedule.order, dur = cfg.schedule.duration, tr = cfg.schedule.transition;
  const phases = [];
  let acc = 0;
  order.forEach((n) => { phases.push({ name: n, start: acc, end: acc + dur[n] }); acc += dur[n]; });
  const transitions = [];
  order.forEach((n, i) => {
    const next = order[(i + 1) % order.length];
    const s = phases[(i + 1) % order.length].start;
    transitions.push({ from: n, to: next, start: s, end: s + tr });
  });
  return { phases, transitions, cycle: acc };
}

/* Extra indicators not already in PE.Metrics.compute (cluster kinematics, bond
 * churn, velocity coherence). All read-only. */
export function derived(eng, m, prev, dtSample) {
  const n = eng.n, x = eng.x, y = eng.y, vx = eng.vx, vy = eng.vy, bonds = eng.bonds;
  let cx = 0, cy = 0;
  for (let i = 0; i < n; i++) { cx += x[i]; cy += y[i]; }
  cx /= n; cy /= n;
  let rv = 0, rg = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - cx, dy = y[i] - cy, r = Math.hypot(dx, dy);
    if (r > 1e-9) { rv += (vx[i] * dx + vy[i] * dy) / r; }
    rg += dx * dx + dy * dy;
  }
  rv /= n; rg = Math.sqrt(rg / n);

  /* union-find over the bond set => clusters, for mobility / coherence */
  const parent = new Int32Array(n);
  for (let i = 0; i < n; i++) { parent[i] = i; }
  const find = (a) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
  for (let s = 0; s < bonds.n; s++) { const ra = find(bonds.a[s]), rb = find(bonds.b[s]); if (ra !== rb) { parent[ra] = rb; } }
  const comp = new Map();
  for (let i = 0; i < n; i++) { const r = find(i); let c = comp.get(r); if (!c) { c = { n: 0, sx: 0, sy: 0, svx: 0, svy: 0, sspd: 0 }; comp.set(r, c); } const sp = Math.hypot(vx[i], vy[i]); c.n++; c.sx += x[i]; c.sy += y[i]; c.svx += vx[i]; c.svy += vy[i]; c.sspd += sp; }
  let mobSum = 0, mobN = 0, alignSum = 0, alignN = 0, cohSum = 0;
  comp.forEach((c) => {
    if (c.n < 2 || c.sspd / c.n < 1e-9) { return; }
    const cvx = c.svx / c.n, cvy = c.svy / c.n;
    mobSum += Math.hypot(cvx, cvy); mobN++;
    cohSum += Math.hypot(cvx, cvy) / (c.sspd / c.n);
  });
  for (let s = 0; s < bonds.n; s++) {
    const a = bonds.a[s], b = bonds.b[s];
    const va = Math.hypot(vx[a], vy[a]), vb = Math.hypot(vx[b], vy[b]);
    if (va > 1e-9 && vb > 1e-9) { alignSum += (vx[a] * vx[b] + vy[a] * vy[b]) / (va * vb); alignN++; }
  }
  let ageSum = 0;
  for (let s = 0; s < bonds.n; s++) { ageSum += bonds.age[s]; }

  /* speed distribution (coefficient of variation) */
  let spdSum = 0, spdSq = 0;
  for (let i = 0; i < n; i++) { const sp = Math.hypot(vx[i], vy[i]); spdSum += sp; spdSq += sp * sp; }
  const meanSpeed = spdSum / n, speedCV = meanSpeed > 1e-9 ? Math.sqrt(Math.max(0, spdSq / n - meanSpeed * meanSpeed)) / meanSpeed : 0;

  return {
    radialVel: rv,
    rg: rg, rgRatio: m.rgUniform > 0 ? rg / m.rgUniform : 0,
    clusterMobility: mobN ? mobSum / mobN : 0,
    clusterCoherence: mobN ? cohSum / mobN : 0,
    velocityAlign: alignN ? alignSum / alignN : 0,
    meanBondAge: bonds.n ? ageSum / bonds.n : 0,
    formedPerSec: (bonds.formed - prev.formed) / dtSample,
    brokenPerSec: (bonds.broken - prev.broken) / dtSample,
    escaped: eng.safety.escaped,
    boundary: eng.safety.boundary,
    speedCV: speedCV
  };
}

/* Run the full cycle twice: discard the first (warm-up), sample the second.
 * Returns { frames, windows, meta }. Deterministic for a fixed cfg + seed. */
export function runCycle(cfg, seed, opts) {
  opts = opts || {};
  const dtSample = opts.dtSample || 0.5;
  const dt = PE.Engine.getDt();
  const w = windows(cfg);
  const total = (opts.cycles || 2) * w.cycle;
  const eng = new PE.Engine(cfg);
  eng.reset(seed, cfg.count);
  const frames = [];
  const prev = { formed: eng.bonds.formed, broken: eng.bonds.broken };
  const every = Math.max(1, Math.round(dtSample / dt));
  const steps = Math.round(total / dt);
  for (let k = 1; k <= steps; k++) {
    eng.substep(eng.t);
    if (k % every === 0) {
      const m = eng.metrics();
      const ph = eng.phase.at(eng.t);
      const d = derived(eng, m, prev, dtSample);
      prev.formed = eng.bonds.formed; prev.broken = eng.bonds.broken;
      frames.push(Object.assign({ t: eng.t, phase: ph.name, blending: ph.blending }, m, d));
    }
  }
  return { frames: frames, windows: w, seed: seed, nan: eng.nan };
}

const stat = (xs) => {
  if (!xs.length) { return { first: 0, last: 0, mean: 0, min: 0, max: 0, slope: 0 }; }
  let s = 0, mn = Infinity, mx = -Infinity;
  for (const v of xs) { s += v; if (v < mn) { mn = v; } if (v > mx) { mx = v; } }
  return { first: xs[0], last: xs[xs.length - 1], mean: s / xs.length, min: mn, max: mx, slope: (xs[xs.length - 1] - xs[0]) / xs.length };
};
const col = (frames, key) => frames.map((f) => f[key]);

/* Aggregate the sampled frames that fall in a window into named statistics. */
export function aggregate(frames, win) {
  const f = frames.filter((fr) => fr.t >= win.start && fr.t < win.end);
  const keys = ['rgRatio', 'meanNN', 'meanKE', 'meanSpeed', 'bonds', 'meanDegree', 'clustersGte3',
    'largestFraction', 'meanBondStrain', 'bondStrainCV', 'meanStress', 'overlap', 'meanBondAge',
    'formedPerSec', 'brokenPerSec', 'clusterMobility', 'clusterCoherence', 'velocityAlign',
    'radialVel', 'speedCV', 'fractionSlow'];
  const out = { n: f.length };
  keys.forEach((k) => { out[k] = stat(col(f, k)); });
  out.escaped = f.length ? f[f.length - 1].escaped : 0;
  return out;
}

/* The full instrumented baseline: per-phase and per-transition aggregates. */
export function instrument(cfg, seeds, opts) {
  const list = Array.isArray(seeds) ? seeds : [seeds];
  const perSeed = list.map((seed) => {
    const run = runCycle(cfg, seed, opts);
    const phases = {}, transitions = {};
    run.windows.phases.forEach((p) => { phases[p.name] = aggregate(run.frames, p); });
    run.windows.transitions.forEach((tr) => { transitions[tr.from + '->' + tr.to] = aggregate(run.frames, tr); });
    return { seed, nan: run.nan, phases, transitions };
  });
  const mean = (selector) => {
    const vals = perSeed.map(selector).filter((v) => v !== undefined && isFinite(v));
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  };
  return { config: cfg, seeds: list, perSeed, mean };
}

export { PE };