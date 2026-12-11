#!/usr/bin/env node
/* Cycle 034, Step 7 — request-count simulator, second instrument (v5). COUNTING MODEL: no physics, no HTTP, no PHP.
 * Written after the Critic's audit of req-sim.mjs (Step 5, "Audit del canale"): what it adds over the first instrument is
 *   - a SERVER QUEUE (one request at a time = flock LOCK_EX, store.php:94) whose service time grows with the generation
 *     (replay O(gen), coordinator.php:233-239), so response time, timeouts and queueing are modelled (the first instrument
 *     returned the same 1.738 req/h for srv=2.9 s: it ignored server time);
 *   - v5 = B amended by the Critic: ONE `work` operation, whole-phase lease to a SINGLE holder (no rotation), parking with
 *     server-directed retryAfter, a global token bucket on every work operation, lease renewal on partial submit;
 *   - per-BROWSER cookie vs per-TAB id (the cookie is shared by the tabs of a browser: api.php:59-65), optional leader tab;
 *   - reload of the SAME tab (I4), explicit duplicate deliveries without any message loss (the first mutant needed loss),
 *     slow devices, lease-hoarding attackers, dashboards, run completion (the run ENDS: budget 20000 evaluations);
 *   - a run is simulated UNTIL IT FINISHES, and totals are given per complete run, not extrapolated per day.
 *
 *   node .swhouse/cycles/evidence-034/req-sim-v5.mjs --suite
 *
 * Parameters and pointers (R-001): popSize 16, topK 2, seeds [11] / [11,22] -> 16 + 2x2 = 20 evaluations per generation, budget 20000 -> 1000 generations
 *   lab3d/server/src/ga.php:31,42,47-49; lease TTL 120 s coordinator.php:32; idle poll 2.5 s contributor.js:154; request timeout 15 s contributor.js:99;
 *   job cost 0.73 s / 4.0 s docs/lab3d/architettura-server.md:18; round trip 0.2 s evidence-032/live-probe-before.out.txt:2;
 *   replay 2.9 ms per generation docs/lab3d/architettura-server.md:183 (sensitivity: 16.3 ms/gen = server-growth-after.out.txt rows gen0 vs gen20, with antivirus noise);
 *   calibration target 55.0 accepted jobs/min for one tab: evidence-032/browser-attrib-after.out.txt (baseline row).
 */
const argv = process.argv.slice(2);
const flag = (n) => argv.includes('--' + n);

function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
class Heap {
  constructor() { this.a = []; }
  lt(x, y) { return x.t < y.t || (x.t === y.t && x.s < y.s); }
  push(x) { const a = this.a; a.push(x); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (!this.lt(a[i], a[p])) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && this.lt(a[l], a[m])) m = l; if (r < a.length && this.lt(a[r], a[m])) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; }
  get size() { return this.a.length; }
}
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
function makespan(ds, w) { const m = new Array(Math.max(1, w)).fill(0); for (const d of ds.slice().sort((a, b) => b - a)) { m.sort((a, b) => a - b); m[0] += d; } return Math.max(0, ...m); }

export function sim(opt) {
  const O = Object.assign({ version: 'v5', browsers: 1, tabsPer: 1, leader: false, workers: 4, speed: 1, hours: 24, maxGens: 1000, rtt: 0.2,
    base: 0.04, perGen: 0.0029, timeout: 15, pollIdle: 2.5, ttl: 120, Bday: 20000, Bidle: 4000, bucketCap: 2000, parkCap: 300,
    churn: 0, reload: 0, sameTab: true, loss: 0, dupP: 0, mutant: '', dash: [], hoarders: 0, sybils: 0, seed: 1, pop: 16, topK: 2, cS: 0.73, cV: 4.0,
    renew: true, heartbeat: false, renewOnReask: false, cooldown: 0, rotate: false, window: 600, svcGenCap: 1e9 }, opt);
  const rnd = rng(O.seed), H = new Heap(); let seq = 0, now = 0, tabSeq = 0;
  const end = O.hours * 3600, at = (t, fn) => H.push({ t, s: seq++, fn });
  const C = { req: 0, work: 0, job: 0, submit: 0, dash: 0, accepted: 0, already: 0, wasted: 0, timeouts: 0, parked: 0, bucketEmpty: 0, retries: 0, midSubmits: 0, stalePoll: 0 };
  /* ---- the run ---- */
  let gen = 0, phase = 'screen', jobs = [], finished = null, holder = null;
  const acc = new Map(), genAt = [0];
  const newPhase = () => { const n = phase === 'screen' ? O.pop : O.topK; jobs = []; for (let i = 0; i < n; i++) jobs.push({ id: 'g' + gen + '.' + phase + '.' + i, d: phase === 'screen' ? O.cS : O.cV, done: false, lease: null }); holder = null; };
  newPhase();
  /* ---- server: ONE request at a time, service time grows with gen (replay), exactly the flock + replay of the real code ---- */
  let serverFree = 0; const seen = new Map();
  let tokens = O.bucketCap, lastRef = 0; const bar = new Map();
  const ratePerSec = O.Bday / 86400;
  const activeN = (t) => { let n = 0; for (const v of seen.values()) if (v > t - O.window) n++; return Math.max(1, n); };
  function complete(t) {
    if (jobs.every((j) => j.done)) {
      if (phase === 'screen') phase = 'validate'; else { phase = 'screen'; gen++; genAt.push(t); }
      if (gen >= O.maxGens && finished === null) finished = t;
      newPhase();
    }
  }
  function accept(ids, t) {
    for (const id of ids) {
      const j = jobs.find((x) => x.id === id);
      if (j && !j.done) { j.done = true; j.lease = null; acc.set(id, 1); C.accepted++; }
      else if (O.mutant === 'no-idempotency' && acc.has(id)) { acc.set(id, acc.get(id) + 1); C.accepted++; }
      else { C.already++; }
    }
    complete(t);
  }
  /* version v0: today's protocol (per-job lease by cookie, "mine" first) */
  function job0(key, t) {
    seen.set(key.cid, t);
    if (finished !== null) return { stopped: true };
    if (O.mutant !== 'no-lease-expiry') for (const j of jobs) if (j.lease && j.lease.exp <= t) j.lease = null;
    const mine = jobs.find((j) => !j.done && j.lease && j.lease.by === key.cid && j.lease.exp > t);
    const j = mine || jobs.find((x) => !x.done && !x.lease);
    if (!j) return { job: null };
    j.lease = { by: key.cid, exp: t + O.ttl };
    return { job: j };
  }
  function submit0(key, t, id) { seen.set(key.cid, t); accept([id], t); return {}; }
  /* version v5: one `work` operation */
  function work5(key, t, ids, want) {
    seen.set(key.k, t);
    tokens = Math.min(O.bucketCap, tokens + (t - lastRef) * ratePerSec); lastRef = t;
    const empty = tokens < 1; if (empty) C.bucketEmpty++; else tokens -= 1;
    if (ids.length) {
      if (O.mutant !== 'no-lease-expiry' && holder && holder.exp <= t) { if (O.cooldown) { const b = bar.get(holder.k) || { n: 0 }; b.n++; b.until = holder.exp + O.cooldown * Math.pow(2, b.n - 1); bar.set(holder.k, b); } holder = null; }
      accept(ids, t);
      if (holder && holder.k === key.k) holder.exp = t + holder.ttl;    /* partial submit renews the lease (N3) */
    }
    if (finished !== null) return { stopped: true };
    if (want === 'renew') return { renewed: true };
    if (!want) { if (holder && holder.k === key.k) { holder = null; } return { batch: null, retryAfter: 0 }; }
    if (O.mutant !== 'no-lease-expiry' && holder && holder.exp <= t) { if (O.cooldown) { const b = bar.get(holder.k) || { n: 0 }; b.n++; b.until = holder.exp + O.cooldown * Math.pow(2, b.n - 1); bar.set(holder.k, b); } holder = null; }
    const open = jobs.filter((j) => !j.done);
    { const b = bar.get(key.k); if (b && b.until > t) { C.parked++; return { batch: null, retryAfter: Math.min(O.parkCap, b.until - t), reason: 'barred' }; } }
    if (!open.length) return { batch: null, retryAfter: 1 };
    if (holder && holder.k === key.k && !O.renewOnReask && holder.exp > t) return { batch: open.map((j) => j.id), ttl: holder.exp - t, same: true };
    if (holder && holder.k !== key.k) {
      const ra = clamp(activeN(t) * 86400 / O.Bidle, 5, O.parkCap) * (0.9 + 0.2 * rnd());
      C.parked++; return { batch: null, retryAfter: ra, reason: 'busy' };
    }
    if (empty) { const ra = clamp(activeN(t) / ratePerSec, 5, O.parkCap); return { batch: null, retryAfter: ra, reason: 'paced' }; }
    const est = Math.ceil(open.length / Math.min(Math.max(O.workers, 1), 8)) * (phase === 'screen' ? 2 : 10);
    const ttl = Math.max(O.ttl, 2 * est + 30);
    holder = { k: key.k, exp: t + ttl, ttl };
    return { batch: open.map((j) => j.id), ttl };
  }
  /* ---- transport: the queue, the loss, the timeout ---- */
  function call(s, kind, fn, onResp, retryOf) {
    C.req++; C[kind]++;
    const t = now, lost = rnd() < O.loss;
    at(t + O.rtt / 2, () => {
      const start = Math.max(now, serverFree), svc = O.base + O.perGen * Math.min(gen, O.svcGenCap); serverFree = start + svc;
      at(start, () => {
        const r = fn(now);
        const respAt = start + svc + O.rtt / 2;
        if (lost || respAt - t > O.timeout) {
          at(t + O.timeout, () => { if (!s.alive || s.epoch !== retryOf.epoch) return; C.timeouts++; s.alive = false; at(now + 60, () => restart(s)); });
        } else at(respAt, () => { if (s.alive && s.epoch === retryOf.epoch) onResp(r); });
        if (O.dupP > 0 && rnd() < O.dupP && kind !== 'dash') { C.req++; C[kind]++; at(start + svc, () => fn(now)); }   /* explicit duplicate delivery, no loss involved */
      });
    });
  }
  /* ---- clients ---- */
  const spd = (s) => (O.speeds && O.speeds[s.bi] !== undefined ? O.speeds[s.bi] : O.speed);
  function loop0(s) {
    if (!s.alive || finished !== null || now >= end) return;
    const tok = { epoch: s.epoch };
    call(s, 'job', (t) => job0(s.key, t), (r) => {
      if (r.stopped) { s.alive = false; return; }
      if (!r.job) { at(now + O.pollIdle, () => loop0(s)); return; }
      const j = r.job, ep = s.epoch;
      at(now + j.d / spd(s), () => { if (!s.alive || s.epoch !== ep) { C.wasted++; return; } call(s, 'submit', (t) => submit0(s.key, t, j.id), () => loop0(s), { epoch: s.epoch }); });
    }, tok);
  }
  function loop5(s, ids) {
    if (!s.alive || finished !== null || now >= end) return;
    const tok = { epoch: s.epoch };
    call(s, 'work', (t) => work5(s.key, t, ids || [], true), (r) => {
      if (r.stopped) { s.alive = false; return; }
      if (!r.batch) { at(now + r.retryAfter, () => loop5(s)); return; }
      const batch = r.batch.map((id) => jobs.find((j) => j.id === id)).filter(Boolean);
      const wall = makespan(batch.map((j) => j.d / spd(s)), O.workers), ep = s.epoch, ttl = r.ttl;
      const mids = O.renew ? Math.floor(wall / (0.5 * ttl)) : 0; let delivered = 0;
      for (let m = 1; m <= mids; m++) {
        at(now + m * 0.5 * ttl, () => { if (!s.alive || s.epoch !== ep) return; const upto = Math.floor(batch.length * (m * 0.5 * ttl) / wall); const part = batch.slice(delivered, upto).map((j) => j.id); delivered = upto; C.midSubmits++;
          if (part.length || O.heartbeat) call(s, 'work', (t) => work5(s.key, t, part, 'renew'), () => {}, { epoch: ep }); });
      }
      at(now + wall, () => { if (!s.alive || s.epoch !== ep) { C.wasted += batch.length; return; } loop5(s, batch.slice(delivered).map((j) => j.id)); });
    }, tok);
  }
  function start(s) { if (!s.alive) return; (O.version === 'v0' ? loop0 : loop5)(s); }
  function restart(s) { s.alive = true; s.epoch++; if (!O.sameTab) s.key = { ...s.key, k: s.key.cid + ':' + (tabSeq++) }; start(s); }
  function newStream(cid, tabIdx, bi) {
    const s = { alive: true, epoch: 0, bi, key: { cid, k: cid + ':' + (tabSeq++) } };
    if (O.churn > 0) at(now - Math.log(1 - rnd()) * O.churn, () => { s.alive = false; s.epoch++; if (now < end && finished === null) at(now + 30, () => newStream(cid, tabIdx, bi)); });
    if (O.reload > 0) { const sched = () => at(now - Math.log(1 - rnd()) * O.reload, () => { if (finished !== null || now >= end) return; if (s.alive && s.epoch >= 0) { s.epoch++; if (!O.sameTab) s.key = { ...s.key, k: s.key.cid + ':' + (tabSeq++) }; start(s); } sched(); }); sched(); }
    start(s); return s;
  }
  let cidSeq = 0;
  for (let b = 0; b < O.browsers; b++) {
    const cid = 'c' + (cidSeq++); const streams = O.leader ? 1 : O.tabsPer;
    for (let i = 0; i < streams; i++) at(b * 1.3 + i * 0.4 + (O.hoarders ? 30 : 0), () => newStream(cid, i, b));
  }
  /* hoarders / sybils: forged identities (the cookie is trivially forgeable). A hoarder asks for work whenever its lease has expired and never delivers.
     A sybil only keeps itself in the "active" window (inflates N_active). */
  for (let h = 0; h < O.hoarders + O.sybils; h++) {
    let key = { cid: 'x' + h, k: 'x' + h + ':0' }; const hoard = h < O.hoarders; let rot = 0;
    const tick = () => { if (finished !== null || now >= end) return; if (O.rotate) key = { cid: 'x' + h + 'r' + (rot++), k: 'x' + h + 'r' + rot + ':0' }; C.req++; C.work++; let again = 540;
      at(now + O.rtt / 2, () => { const start = Math.max(now, serverFree), svc = O.base + O.perGen * Math.min(gen, O.svcGenCap); serverFree = start + svc; at(start, () => {
        if (O.version === 'v0') { const r = job0(key, now); if (hoard && r.job) { again = 0.9 * O.ttl; } } else { const r = work5(key, now, [], true); if (hoard && r.batch) again = 0.9 * r.ttl; else if (hoard) again = 1 + (r.retryAfter || 1) * 0.3; }
        at(now + again, tick); }); }); };
    at(1 + h * 0.1, tick);
  }
  /* dashboards: each opens op=state every `interval` seconds (visible, no 304 saving: a hit is a hit) */
  for (const iv of O.dash) { const d = () => { if (now >= end) return; C.req++; C.dash++; at(now + iv, d); }; at(0.5, d); }

  while (H.size) { const e = H.pop(); if (e.t > end) break; now = e.t; e.fn(); }

  const last = finished !== null ? finished : end;
  let stall = 0; for (let i = 1; i < genAt.length; i++) stall = Math.max(stall, genAt[i] - genAt[i - 1]); stall = Math.max(stall, last - genAt[genAt.length - 1]);
  const dup = [...acc.values()].filter((v) => v !== 1).length;
  const hrs = last / 3600;
  const clientReq = C.work + C.job + C.submit;
  return { version: O.version, browsers: O.browsers, tabsPer: O.tabsPer, leader: O.leader, finishedH: finished !== null ? +(finished / 3600).toFixed(2) : null, gens: gen,
    reqTotal: C.req, reqPerHourClients: Math.round(clientReq / Math.max(hrs, 1e-9)), reqPerGen: gen ? +(C.req / gen).toFixed(1) : null,
    parked: C.parked, timeouts: C.timeouts, bucketEmpty: C.bucketEmpty, midSubmits: C.midSubmits, wasted: C.wasted, alreadyDone: C.already, maxStallSec: Math.round(stall),
    I1_exactlyOnce: dup === 0, I3_progress: gen > 0 && stall <= 600, accepted: C.accepted };
}
const f = (r) => [r.version + (r.leader ? '+leader' : ''), 'br=' + r.browsers + 'x' + r.tabsPer, 'finish=' + r.finishedH + 'h', 'gens=' + r.gens, 'reqTotal=' + r.reqTotal,
  'req/gen=' + r.reqPerGen, 'client req/h=' + r.reqPerHourClients, 'parked=' + r.parked, 'timeouts=' + r.timeouts, 'bucketEmpty=' + r.bucketEmpty, 'wasted=' + r.wasted,
  'already=' + r.alreadyDone, 'maxStall=' + r.maxStallSec + 's', 'I1=' + (r.I1_exactlyOnce ? 'ok' : 'FAIL'), 'I3=' + (r.I3_progress ? 'ok' : 'FAIL')].join('  ');

if (import.meta.url === 'file:///' + process.argv[1].replace(/\\/g, '/') && flag('suite')) {
  const out = {};
  /* 1. calibration of the NEW instrument against the measured baseline (browser-attrib-after, 55.0 jobs/min) */
  const cal = sim({ version: 'v0', rtt: 0.005, base: 0.01, perGen: 0, hours: 1, maxGens: 1e9 });
  const jm = +(cal.accepted / 60).toFixed(1);
  console.log('# 1 calibration (v0, 1 tab, local rtt): ' + jm + ' jobs/min vs 55.0 measured -> error ' + (Math.abs(jm - 55) / 55 * 100).toFixed(1) + '%'); out.calibration = { simulated: jm, measured: 55.0 };
  /* 2. controls: each MUST fail on the mutant and pass on the correct server */
  const ctl = {};
  const m1 = sim({ version: 'v5', browsers: 3, tabsPer: 1, hours: 2, dupP: 0.1, mutant: 'no-idempotency', seed: 5, maxGens: 1e9 });
  const c1 = sim({ version: 'v5', browsers: 3, tabsPer: 1, hours: 2, dupP: 0.1, seed: 5, maxGens: 1e9 });
  ctl['I1 no-idempotency mutant, explicit duplicates, NO message loss (loss=0)'] = !m1.I1_exactlyOnce && c1.I1_exactlyOnce ? 'mutant FAILS I1, correct passes' : 'BLIND (mutant ' + m1.I1_exactlyOnce + ', correct ' + c1.I1_exactlyOnce + ')';
  const m3 = sim({ version: 'v5', browsers: 3, tabsPer: 1, hours: 4, churn: 900, mutant: 'no-lease-expiry', seed: 9, maxGens: 1e9 });
  const c3 = sim({ version: 'v5', browsers: 3, tabsPer: 1, hours: 4, churn: 900, seed: 9, maxGens: 1e9 });
  ctl['I3 no-lease-expiry mutant under churn (v5: TTL + parking)'] = !m3.I3_progress && c3.I3_progress ? 'mutant FAILS I3 (maxStall ' + m3.maxStallSec + ' s), correct passes (maxStall ' + c3.maxStallSec + ' s <= 600)' : 'BLIND (' + m3.maxStallSec + ' / ' + c3.maxStallSec + ')';
  const m4 = sim({ version: 'v5', browsers: 1, tabsPer: 1, hours: 2, reload: 300, sameTab: false, seed: 4, maxGens: 1e9 });
  const c4 = sim({ version: 'v5', browsers: 1, tabsPer: 1, hours: 2, reload: 300, sameTab: true, seed: 4, maxGens: 1e9 });
  ctl['I4 reload: new tab id each time (mutant) vs same tab id (sessionStorage)'] = m4.maxStallSec > c4.maxStallSec + 60 && c4.I1_exactlyOnce ? 'mutant stalls ' + m4.maxStallSec + ' s (waits the TTL), same-tab id stalls ' + c4.maxStallSec + ' s; I1 ok' : 'BLIND (' + m4.maxStallSec + ' vs ' + c4.maxStallSec + ')';
  const m5 = sim({ version: 'v5', browsers: 2, tabsPer: 1, hours: 1, speeds: [0.01, 1], renew: false, seed: 2, maxGens: 1e9 });
  const p5 = sim({ version: 'v5', browsers: 2, tabsPer: 1, hours: 1, speeds: [0.01, 1], renew: true, seed: 2, maxGens: 1e9 });
  const c5 = sim({ version: 'v5', browsers: 2, tabsPer: 1, hours: 1, speeds: [0.01, 1], renew: true, heartbeat: true, seed: 2, maxGens: 1e9 });
  ctl['N3 a browser 100x slower than the TTL allows, plus a fast one: no renewal / renewal only on a partial delivery / explicit heartbeat'] = (m5.gens < c5.gens && p5.gens < c5.gens) ? 'gens: none=' + m5.gens + ' (already-done ' + m5.alreadyDone + '), partial-only=' + p5.gens + ' (already-done ' + p5.alreadyDone + '), heartbeat=' + c5.gens + ' (already-done ' + c5.alreadyDone + ', mid-requests ' + c5.midSubmits + ')' : 'INCONCLUSIVE: gens none=' + m5.gens + ' partial=' + p5.gens + ' heartbeat=' + c5.gens + ' already-done ' + m5.alreadyDone + '/' + p5.alreadyDone + '/' + c5.alreadyDone;
  const hb = { version: 'v5', browsers: 3, hours: 6, hoarders: 1, seed: 3, maxGens: 1e9, svcGenCap: 500 };
  const h0 = sim({ ...hb, version: 'v0' }), h1 = sim({ ...hb }), h2 = sim({ ...hb, cooldown: 120 }), h3 = sim({ ...hb, cooldown: 120, rotate: true });
  ctl['H1 hoarder (1 forged cookie re-asking before expiry): v0 today | v5 | v5+cooldown 120 s doubling | v5+cooldown vs ROTATING cookies'] = (h0.gens < 5 && h2.gens > 100 && h3.gens < h2.gens) ? 'v0 gens=' + h0.gens + ' (FROZEN); v5 gens=' + h1.gens + ' maxStall=' + h1.maxStallSec + ' s; v5+cooldown gens=' + h2.gens + ' maxStall=' + h2.maxStallSec + ' s; rotating cookies gens=' + h3.gens + ' maxStall=' + h3.maxStallSec + ' s (cooldown defeated: needs invitation tokens, C-3101)' : 'BLIND/UNEXPECTED (v0 ' + h0.gens + ', v5 ' + h1.gens + ', cooldown ' + h2.gens + ', rotating ' + h3.gens + ')';
  const m6 = sim({ version: 'v5', browsers: 1, tabsPer: 1, hours: 1, base: 0.04, perGen: 0, seed: 1, maxGens: 1e9 });
  const c6 = sim({ version: 'v5', browsers: 1, tabsPer: 1, hours: 1, base: 3.0, perGen: 0, seed: 1, maxGens: 1e9 });
  ctl['server-time channel: service 0.04 s vs 3.0 s (first instrument gave the SAME req/h)'] = m6.reqPerHourClients !== c6.reqPerHourClients ? 'req/h ' + m6.reqPerHourClients + ' -> ' + c6.reqPerHourClients + ' (the instrument now reacts to server time)' : 'BLIND';
  out.controls = ctl; console.log('# 2 controls (a control that cannot fail proves nothing: R-002)'); for (const [k, v] of Object.entries(ctl)) console.log('  ' + k + ': ' + v);
  /* 3. matrix: complete run (1000 generations), 4 workers, rtt 0.2, replay 2.9 ms/gen */
  console.log('# 3 ONE COMPLETE RUN (1000 generations), v0 = today, v5 = recommended; replay 2.9 ms/gen; reqTotal = every request that reaches the host');
  out.matrix = [];
  for (const [br, tp] of [[1, 1], [3, 1], [10, 1], [3, 3], [10, 3]]) for (const [v, ld] of [['v0', false], ['v5', false], ['v5', true]]) {
    if (v === 'v0' && ld) continue; if (ld && tp === 1) continue;
    const r = sim({ version: v, browsers: br, tabsPer: tp, leader: ld, hours: 72 }); out.matrix.push(r); console.log(f(r));
  }
  console.log('# 3b AC-3402: 24 h steady state (the run is NOT allowed to end: worst case), API requests only, no dashboards');
  for (const [br, tp, ld] of [[10, 1, false], [10, 3, false], [10, 3, true]]) for (const v of ['v0', 'v5']) { if (v === 'v0' && ld) continue; const r = sim({ version: v, browsers: br, tabsPer: tp, leader: ld, hours: 24, maxGens: 1e9, svcGenCap: 500 }); console.log('  ' + f(r)); out['ac3402_' + v + br + 'x' + tp + (ld ? 'L' : '')] = r; }
  console.log('# 4 sensitivity: replay 16.3 ms/gen (server-growth-after.out.txt gen0->gen20, with antivirus noise), 3 browsers x 1 tab');
  for (const v of ['v0', 'v5']) { const r = sim({ version: v, browsers: 3, tabsPer: 1, hours: 72, perGen: 0.0163 }); console.log(f(r)); out['sens16_' + v] = r; }
  console.log('# 5 dashboards on the same account: 24 h, 3 browsers x 1 tab; dashboard tab = op=state every N s, always visible');
  for (const [name, dash] of [['today: 1 corsa(5s)+1 popolazione(15s)', [5, 15]], ['proposed: 1 corsa(60s)+1 popolazione(60s)', [60, 60]], ['today x 5 viewers', [5, 15, 5, 15, 5, 15, 5, 15, 5, 15]]]) {
    const v0 = sim({ version: 'v0', browsers: 3, hours: 24, dash, maxGens: 1e9, svcGenCap: 500 }), v5 = sim({ version: 'v5', browsers: 3, hours: 24, dash, maxGens: 1e9, svcGenCap: 500 });
    console.log('  ' + name + ' | 24 h with NO run end (steady state): v0 ' + v0.reqTotal + ' hits  v5 ' + v5.reqTotal + ' hits (limit 50000)'); out['dash_' + name] = { v0: v0.reqTotal, v5: v5.reqTotal };
  }
  console.log('# 6 adversaries (3 honest browsers, 24 h steady state, run never ends)');
  for (const [name, o] of [['none', {}], ['1 lease hoarder', { hoarders: 1 }], ['14 sybils (keep N_active high)', { sybils: 14 }], ['14 sybils + holder churn 900 s', { sybils: 14, churn: 900 }]])
    for (const v of ['v0', 'v5']) { const r = sim({ version: v, browsers: 3, hours: 24, maxGens: 1e9, svcGenCap: 500, ...o }); console.log('  ' + name + ' | ' + f(r)); out['adv_' + name + v] = r; }
  console.log('JSON ' + JSON.stringify(out));
}





