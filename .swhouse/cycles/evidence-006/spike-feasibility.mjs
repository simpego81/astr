/* Cycle 006 â€” feasibility spike (NOT product code). Run: node spike-feasibility.mjs
 * Questions answered with numbers:
 *  Q1 can ONE system + global parameter schedule (Model A) already produce 4 distinguishable regimes?
 *  Q2 does a pure-elastic network (Solution 2) accumulate enough strain to break by itself in Water?
 *  Q3 does an internal-stress variable (Solution 1) give a motivated, propagating Water->Fire rupture?
 *  Q4 is the run deterministic for a seed?
 *  Q5 cost per step: naive O(N^2) vs cell grid at N = 500/1000/2000
 *  Q6 extreme parameters (x50 / x1000): with and without clamps
 */
import crypto from 'node:crypto';

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const smooth = (x) => x * x * (3 - 2 * x);

const W = 48, H = 27, R0 = 1.0, RC = 2.5, RFORM = 1.25, L0 = 1.05, DT = 1 / 120;
const VMAX = 30, AMAX = 2000;

const PH = {
  fire:  { kRep: 8, kAtt: 0,   noise: 3.0,  damping: 0.3, flow: 0,    bondK: 30, formRate: 0, breakThr: 0.08, stressRate: 0,   stressDecay: 1.0,  heat: 0,   gain: 0, release: 2.0 },
  earth: { kRep: 4, kAtt: 2.5, noise: 0.5,  damping: 1.5, flow: 0,    bondK: 30, formRate: 5, breakThr: 0.5,  stressRate: 0,   stressDecay: 0.5,  heat: 0,   gain: 0, release: 2.0 },
  air:   { kRep: 4, kAtt: 1.2, noise: 0.6,  damping: 0.8, flow: 3.0,  bondK: 10, formRate: 3, breakThr: 0.7,  stressRate: 0,   stressDecay: 0.3,  heat: 0,   gain: 0, release: 2.0 },
  water: { kRep: 4, kAtt: 2.5, noise: 0.15, damping: 2.5, flow: 0.15, bondK: 40, formRate: 8, breakThr: 0.5,  stressRate: 0.5, stressDecay: 0.02, heat: 1.5, gain: 6, release: 2.0 }
};
const SCHED = [['fire', 8], ['earth', 12], ['air', 12], ['water', 14]];
const TRANS = 4, CYC = 46;

function paramsAt(t, ph) {
  const tc = t % CYC; let acc = 0, k = 0;
  for (; k < 4; k++) { if (tc < acc + SCHED[k][1] || k === 3) { break; } acc += SCHED[k][1]; }
  const cur = ph[SCHED[k][0]], prev = ph[SCHED[(k + 3) % 4][0]];
  let b = smooth(Math.min(1, (tc - acc) / TRANS)); if (t < SCHED[0][1]) { b = 1; }
  const p = {}; for (const key of Object.keys(cur)) { p[key] = prev[key] + (cur[key] - prev[key]) * b; }
  return { name: SCHED[k][0], p };
}

class Sim {
  constructor(n, seed, opts = {}) {
    this.n = n; this.t = 0; this.maxDeg = (opts && opts.maxDeg) || 6; this.rand = rng(seed); this.opts = Object.assign({ grid: true, clamp: true, ph: PH }, opts);
    this.x = new Float64Array(n); this.y = new Float64Array(n); this.vx = new Float64Array(n); this.vy = new Float64Array(n);
    this.ax = new Float64Array(n); this.ay = new Float64Array(n); this.s = new Float64Array(n);
    this.adj = Array.from({ length: n }, () => []); this.bonds = new Map();
    this.cx = Math.ceil(W / RC); this.cy = Math.ceil(H / RC); this.head = new Int32Array(this.cx * this.cy); this.next = new Int32Array(n);
    this.formed = 0; this.broken = 0; this.nan = false;
    for (let i = 0; i < n; i++) { this.x[i] = this.rand() * W; this.y[i] = this.rand() * H; this.vx[i] = (this.rand() - 0.5) * 6; this.vy[i] = (this.rand() - 0.5) * 6; }
  }
  gauss() { const u = Math.max(1e-12, this.rand()), v = this.rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  pair(i, j, P, dt) {
    const dx = this.x[i] - this.x[j], dy = this.y[i] - this.y[j], r2 = dx * dx + dy * dy;
    if (r2 >= RC * RC || r2 === 0) { return; }
    const r = Math.sqrt(r2); let f;
    if (r < R0) { f = P.kRep * (R0 - r) / R0; }
    else { const u = (r - R0) / (RC - R0); f = -P.kAtt * 4 * u * (1 - u); }
    const fx = f * dx / r, fy = f * dy / r;
    this.ax[i] += fx; this.ay[i] += fy; this.ax[j] -= fx; this.ay[j] -= fy;
    if (r < RFORM && P.formRate > 0 && this.adj[i].length < this.maxDeg && this.adj[j].length < this.maxDeg) {
      const a = i < j ? i : j, b = i < j ? j : i, key = a * this.n + b;
      if (!this.bonds.has(key)) {
        const rv = Math.hypot(this.vx[i] - this.vx[j], this.vy[i] - this.vy[j]);
        if (rv < 1.5 && this.rand() < P.formRate * dt) { this.bonds.set(key, { a, b }); this.adj[a].push(b); this.adj[b].push(a); this.formed++; }
      }
    }
  }
  forces(P, dt) {
    const n = this.n; this.ax.fill(0); this.ay.fill(0);
    if (!this.opts.grid) { for (let i = 0; i < n; i++) { for (let j = i + 1; j < n; j++) { this.pair(i, j, P, dt); } } return; }
    this.head.fill(-1);
    for (let i = 0; i < n; i++) { const c = Math.min(this.cx - 1, Math.max(0, Math.floor(this.x[i] / RC))) + this.cx * Math.min(this.cy - 1, Math.max(0, Math.floor(this.y[i] / RC))); this.next[i] = this.head[c]; this.head[c] = i; }
    const st = [[1, -1], [1, 0], [1, 1], [0, 1]];
    for (let gy = 0; gy < this.cy; gy++) for (let gx = 0; gx < this.cx; gx++) {
      for (let i = this.head[gx + this.cx * gy]; i !== -1; i = this.next[i]) {
        for (let j = this.next[i]; j !== -1; j = this.next[j]) { this.pair(i, j, P, dt); }
        for (const [ox, oy] of st) { const nx = gx + ox, ny = gy + oy; if (nx < 0 || ny < 0 || nx >= this.cx || ny >= this.cy) { continue; } for (let j = this.head[nx + this.cx * ny]; j !== -1; j = this.next[j]) { this.pair(i, j, P, dt); } }
      }
    }
  }
  bondForces(P, dt) {
    const dead = [];
    for (const [key, b] of this.bonds) {
      const i = b.a, j = b.b, dx = this.x[i] - this.x[j], dy = this.y[i] - this.y[j], r = Math.hypot(dx, dy) || 1e-9;
      const strain = (r - L0) / L0, ux = dx / r, uy = dy / r;
      const rvn = (this.vx[i] - this.vx[j]) * ux + (this.vy[i] - this.vy[j]) * uy;
      const f = -P.bondK * (r - L0) - 0.6 * rvn;
      this.ax[i] += f * ux; this.ay[i] += f * uy; this.ax[j] -= f * ux; this.ay[j] -= f * uy;
      const sbar = 0.5 * (this.s[i] + this.s[j]);
      if (Math.abs(strain) > P.breakThr / (1 + P.gain * sbar)) { dead.push([key, i, j, ux, uy, sbar]); }
    }
    for (const [key, i, j, ux, uy, sbar] of dead) {
      if (!this.bonds.delete(key)) { continue; }
      this.adj[i].splice(this.adj[i].indexOf(j), 1); this.adj[j].splice(this.adj[j].indexOf(i), 1); this.broken++;
      const kick = P.release * (1 + sbar); this.vx[i] += kick * ux; this.vy[i] += kick * uy; this.vx[j] -= kick * ux; this.vy[j] -= kick * uy;
      for (const p of [i, j]) { const share = this.s[p] * 0.5; this.s[p] -= share; const nb = this.adj[p]; if (nb.length) { for (const q of nb) { this.s[q] += share / nb.length; } } }
    }
  }
  step() {
    const { name, p: P } = paramsAt(this.t, this.opts.ph); this.phase = name; const dt = DT, n = this.n;
    this.forces(P, dt); this.bondForces(P, dt);
    const ph = this.t * 0.5, kx = 2 * Math.PI * 2 / W, ky = 2 * Math.PI * 1.5 / H;
    for (let i = 0; i < n; i++) {
      let ax = this.ax[i], ay = this.ay[i];
      if (P.flow) { const fu = 2 * Math.sin(kx * this.x[i] + ph) * Math.cos(ky * this.y[i]); const fv = -2 * (kx / ky) * Math.cos(kx * this.x[i] + ph) * Math.sin(ky * this.y[i]); ax += P.flow * (fu - this.vx[i]); ay += P.flow * (fv - this.vy[i]); }
      if (this.opts.clamp) { const am = Math.hypot(ax, ay); if (am > AMAX) { ax *= AMAX / am; ay *= AMAX / am; } }
      this.vx[i] += (ax - P.damping * this.vx[i]) * dt; this.vy[i] += (ay - P.damping * this.vy[i]) * dt;
      const amp = P.noise * (1 + P.heat * this.s[i]) * Math.sqrt(dt); this.vx[i] += amp * this.gauss(); this.vy[i] += amp * this.gauss();
      if (this.opts.clamp) { const v = Math.hypot(this.vx[i], this.vy[i]); if (v > VMAX) { this.vx[i] *= VMAX / v; this.vy[i] *= VMAX / v; } }
      this.x[i] += this.vx[i] * dt; this.y[i] += this.vy[i] * dt;
      if (this.opts.clamp) {
        if (this.x[i] < 0) { this.x[i] = 0; this.vx[i] = Math.abs(this.vx[i]) * 0.5; } else if (this.x[i] > W) { this.x[i] = W; this.vx[i] = -Math.abs(this.vx[i]) * 0.5; }
        if (this.y[i] < 0) { this.y[i] = 0; this.vy[i] = Math.abs(this.vy[i]) * 0.5; } else if (this.y[i] > H) { this.y[i] = H; this.vy[i] = -Math.abs(this.vy[i]) * 0.5; }
      }
      this.s[i] += (P.stressRate - P.stressDecay * this.s[i]) * dt; if (this.s[i] < 0) { this.s[i] = 0; }
      if (!Number.isFinite(this.x[i] + this.y[i] + this.vx[i] + this.vy[i])) { this.nan = true; }
    }
    this.t += dt;
  }
  metrics() {
    const n = this.n; let ke = 0, sp = 0, slow = 0;
    for (let i = 0; i < n; i++) { const v2 = this.vx[i] ** 2 + this.vy[i] ** 2; ke += 0.5 * v2; sp += Math.sqrt(v2); if (v2 < 0.05 * 0.05) { slow++; } }
    const par = Int32Array.from({ length: n }, (_, i) => i); const find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
    let sSum = 0, lens = [];
    for (const b of this.bonds.values()) { par[find(b.a)] = find(b.b); const r = Math.hypot(this.x[b.a] - this.x[b.b], this.y[b.a] - this.y[b.b]); lens.push(r); sSum += Math.abs(r - L0) / L0; }
    const size = new Map(); for (let i = 0; i < n; i++) { const r = find(i); size.set(r, (size.get(r) || 0) + 1); }
    let clusters3 = 0, largest = 0; for (const v of size.values()) { if (v >= 3) { clusters3++; } if (v > largest) { largest = v; } }
    const mean = lens.reduce((a, b) => a + b, 0) / (lens.length || 1); const sd = Math.sqrt(lens.reduce((a, b) => a + (b - mean) ** 2, 0) / (lens.length || 1));
    let nn = 0, cnt = 0, align = 0, ap = 0;
    for (let i = 0; i < n; i++) {
      let best = 1e9; for (let j = 0; j < n; j++) { if (i === j) { continue; } const d = Math.hypot(this.x[i] - this.x[j], this.y[i] - this.y[j]); if (d < best) { best = d; } if (d < RC) { const a = Math.hypot(this.vx[i], this.vy[i]), b = Math.hypot(this.vx[j], this.vy[j]); if (a > 0.01 && b > 0.01) { align += (this.vx[i] * this.vx[j] + this.vy[i] * this.vy[j]) / (a * b); ap++; } } }
      nn += best; cnt++;
    }
    const sMean = this.s.reduce((a, b) => a + b, 0) / n;
    return { ke: ke / n, speed: sp / n, nn: nn / cnt, bonds: this.bonds.size, degree: 2 * this.bonds.size / n, clusters3, largest: largest / n, strain: sSum / (this.bonds.size || 1), bondCV: mean ? sd / mean : 0, slow: slow / n, align: ap ? align / ap : 0, stress: sMean };
  }
  hash() { const h = crypto.createHash('sha256'); h.update(Buffer.from(this.x.buffer)); h.update(Buffer.from(this.y.buffer)); h.update(Buffer.from(String(this.bonds.size))); return h.digest('hex').slice(0, 16); }
}

const f = (v, d = 2) => (typeof v === 'number' ? v.toFixed(d) : String(v));
function runCycles(label, ph, cycles = 2, n = 500, seed = 1) {
  const sim = new Sim(n, seed, { ph }); const rows = []; let lastF = 0, lastB = 0;
  const total = cycles * CYC; const stepsPerSample = Math.round(0.5 / DT); const acc = {};
  const timeline = [];
  for (let k = 0; k < total / DT; k++) {
    sim.step();
    if (k % stepsPerSample === 0 && k > 0) {
      const m = sim.metrics(); m.formedPerS = (sim.formed - lastF) * 2; m.brokenPerS = (sim.broken - lastB) * 2; lastF = sim.formed; lastB = sim.broken;
      const tc = sim.t % CYC; m.t = sim.t; m.tc = tc; m.phase = sim.phase; timeline.push(m);
    }
  }
  console.log('\n=== ' + label + ' (N=' + n + ', seed ' + seed + ', ' + cycles + ' cycles; table = cycle 2, mean of the last 3 s of each phase; NaN=' + sim.nan + ') ===');
  console.log('phase   KE     speed  NN    bonds  deg   clus3 largest strain bondCV slow%  align stress  form/s brk/s');
  let acc0 = 0;
  for (const [name, d] of SCHED) {
    const lo = CYC + acc0 + d - 3, hi = CYC + acc0 + d; acc0 += d;
    const rs = timeline.filter((m) => m.t > lo && m.t <= hi); const mean = (k) => rs.reduce((a, m) => a + m[k], 0) / rs.length;
    console.log(name.padEnd(7) + [mean('ke'), mean('speed'), mean('nn'), mean('bonds'), mean('degree'), mean('clusters3'), mean('largest'), mean('strain'), mean('bondCV'), mean('slow') * 100, mean('align'), mean('stress'), mean('formedPerS'), mean('brokenPerS')].map((v, i) => f(v, [2, 2, 2, 0, 2, 0, 2, 3, 3, 0, 2, 2, 0, 0][i]).padEnd(i === 3 ? 7 : 7)).join(' '));
  }
  return { sim, timeline };
}

export { Sim, PH, CYC, SCHED, DT, W, H, R0, RC, L0 };
if (process.argv[2] === 'main') {
/* Q1 + Q3: Model A + internal stress (Solution 1) */
const r1 = runCycles('Q1/Q3  Model A + internal stress (Solution 1)', PH);
console.log('\nWater->Fire rupture timeline, cycle 2 (bonds broken per s, mean KE, bonds, stress):');
{ const tl = r1.timeline.filter((m) => m.t > CYC + 34 && m.t <= CYC + 46); console.log(tl.filter((_, i) => i % 2 === 0).map((m) => 't=' + f(m.tc, 1) + ' ' + m.phase + ' brk/s=' + m.brokenPerS + ' bonds=' + m.bonds + ' KE=' + f(m.ke) + ' s=' + f(m.stress)).join('\n')); }
{ const tl = r1.timeline.filter((m) => m.t > CYC + 32 && m.t <= CYC + 46); const first = tl.find((m) => m.brokenPerS > 20); console.log('first sample with >20 breaks/s: ' + (first ? 't=' + f(first.tc, 1) + ' phase=' + first.phase + '  (Water ends at t=46)' : 'none')); }

/* Q2: pure elastic (Solution 2) control: no stress variable, no heat */
const PH2 = JSON.parse(JSON.stringify(PH)); for (const k of Object.keys(PH2)) { PH2[k].stressRate = 0; PH2[k].heat = 0; PH2[k].gain = 0; }
const r2 = runCycles('Q2     Model A, pure elastic bonds (Solution 2), no internal stress', PH2);
{ const tl = r2.timeline.filter((m) => m.t > CYC + 30 && m.t <= CYC + 38); console.log('Water, last 8 s of the phase: broken/s mean = ' + f(tl.reduce((a, m) => a + m.brokenPerS, 0) / tl.length) + ', mean strain = ' + f(tl.reduce((a, m) => a + m.strain, 0) / tl.length, 4) + '  (breakThr = 0.5)'); }

/* Q4: determinism */
{ const run = (seed) => { const s = new Sim(500, seed); for (let k = 0; k < 5000; k++) { s.step(); } return s.hash(); };
  const a = run(7), b = run(7), c = run(8); console.log('\n=== Q4 determinism (5000 steps, N=500) ===\nseed 7 run1 ' + a + '\nseed 7 run2 ' + b + '   identical=' + (a === b) + '\nseed 8      ' + c + '   differs=' + (a !== c)); }

/* Q5: performance */
console.log('\n=== Q5 cost of one physics step (ms, Node ' + process.version + ', Earth-like state after 6 s warm-up) ===');
for (const n of [500, 1000, 2000]) {
  for (const grid of [false, true]) {
    const s = new Sim(n, 3, { grid }); for (let k = 0; k < 720; k++) { s.step(); }
    const t0 = process.hrtime.bigint(); const N = 200; for (let k = 0; k < N; k++) { s.step(); } const ms = Number(process.hrtime.bigint() - t0) / 1e6 / N;
    console.log('N=' + String(n).padEnd(5) + (grid ? 'grid ' : 'naive') + ' ' + f(ms, 3) + ' ms/step   -> 2 steps/frame = ' + f(ms * 2, 2) + ' ms of a 16.7 ms frame   (bonds ' + s.bonds.size + ')');
  }
}

/* Q6: extreme parameters */
console.log('\n=== Q6 extreme parameters (all strengths x factor, 20 s, N=500) ===');
for (const [factor, clamp] of [[50, true], [1000, true], [50, false], [1000, false]]) {
  const ph = JSON.parse(JSON.stringify(PH)); for (const k of Object.keys(ph)) { for (const key of ['kRep', 'kAtt', 'bondK', 'noise', 'flow']) { ph[k][key] *= factor; } }
  const s = new Sim(500, 5, { ph, clamp }); let maxV = 0; for (let k = 0; k < 20 / DT; k++) { s.step(); } let out = 0; for (let i = 0; i < 500; i++) { maxV = Math.max(maxV, Math.hypot(s.vx[i], s.vy[i])); if (!(s.x[i] >= 0 && s.x[i] <= W && s.y[i] >= 0 && s.y[i] <= H)) { out++; } }
  console.log('x' + String(factor).padEnd(5) + (clamp ? 'with clamps   ' : 'WITHOUT clamps') + ' NaN=' + s.nan + ' outsideDomain=' + out + ' maxSpeed=' + f(maxV, 1) + ' bonds=' + s.bonds.size);
}
}


