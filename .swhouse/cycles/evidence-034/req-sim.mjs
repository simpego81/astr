#!/usr/bin/env node
/* Cycle 034 — request-count simulator for the shared-run protocol (counting model, NO physics, NO HTTP).
 *
 * Question it answers: how many requests ("hits" on the host) does the protocol generate per generation,
 * per hour and per day, and what does a protocol change cost in coordination latency and consistency?
 *
 *   node .swhouse/cycles/evidence-034/req-sim.mjs --suite            full matrix + controls -> stdout
 *   node .swhouse/cycles/evidence-034/req-sim.mjs --version v2 --tabs 3 --hours 1 [--rtt 0.2] [--churn 900] [--loss 0.01] [--mutant no-idempotency|no-lease-expiry]
 *
 * Versions:  v0 = protocol of cycles 031-032 (GET job, POST submit, 1 job at a time, 2.5 s poll when idle)
 *            v1 = v0 + the submit answer carries the next job (one round trip per job)
 *            v2 = batch lease (many jobs per request, fair-share cap) + batch submit that carries the next batch
 *            v3 = v2 + server-directed retryAfter when there is nothing to lease (instead of a fixed 2.5 s)
 *            v4 = v3 + GLOBAL REQUEST BUDGET: the server paces every client (gap = active clients * 86400 / dailyBudget) and sizes each batch to cover the gap
 *
 * Parameters and where they come from (R-001):
 *   popSize 16, topK 2, screening seeds [11] (1 job/genome), validation seeds [11,22]   lab3d/server/src/ga.php:31,47-49
 *   lease TTL 120 s                                                                     lab3d/server/src/coordinator.php:32
 *   idle poll 2.5 s                                                                     lab3d/src/ui/contributor.js:154
 *   job cost 0.73 s (screening) / 4.0 s (validation), one core                          docs/lab3d/architettura-server.md §1 [misurato]
 *   production round trip ~0.2 s (median 204 ms)                                        .swhouse/cycles/evidence-032/live-probe-before.out.txt:2
 *   calibration target: 55.0 accepted jobs/minute for one tab                           .swhouse/cycles/evidence-032/browser-attrib-after.out.txt (baseline row)
 */
const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const flag = (n) => argv.includes('--' + n);

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
class Heap {
  constructor() { this.a = []; }
  less(x, y) { return x.t < y.t || (x.t === y.t && x.s < y.s); }
  push(x) { const a = this.a; a.push(x); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (!this.less(a[i], a[p])) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && this.less(a[l], a[m])) m = l; if (r < a.length && this.less(a[r], a[m])) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; }
  get size() { return this.a.length; }
}

export function simulate(opt) {
  const O = Object.assign({ version: 'v0', tabs: 1, workers: 4, hours: 1, rtt: 0.2, srv: 0.03, pollIdle: 2.5, ttl: 120,
    batchBudget: 60, dailyBudget: 20000, churn: 0, loss: 0, mutant: '', seed: 1, pop: 16, topK: 2, screenDur: 0.73, valDur: 4.0, timeout: 15 }, opt);
  const rnd = mulberry32(O.seed);
  const H = new Heap(); let seq = 0, now = 0;
  const end = O.hours * 3600;
  const at = (t, fn) => H.push({ t, s: seq++, fn });
  const C = { req: 0, lease: 0, submit: 0, accepted: 0, already: 0, gens: 0, retries: 0, idle: 0, empty: 0 };

  let gen = 0, phase = 'screen', jobs = [];
  const oracle = new Map(), seen = new Map(), genTimes = [0];
  function newPhase() {
    const n = phase === 'screen' ? O.pop : O.topK, dur = phase === 'screen' ? O.screenDur : O.valDur;
    jobs = []; for (let i = 0; i < n; i++) jobs.push({ id: 'g' + gen + '.' + phase + '.' + i, dur, st: 'open', by: null, exp: 0, eta: 0 });
  }
  newPhase();
  const active = (t) => { let n = 0; for (const v of seen.values()) if (v > t - O.ttl) n++; return Math.max(1, n); };

  const gapFor = (t) => active(t) * 86400 / O.dailyBudget;
  function lease(by, t, mode) {
    seen.set(by, t);
    if (O.mutant !== 'no-lease-expiry') for (const j of jobs) if (j.st === 'leased' && j.exp <= t) j.st = 'open';
    const cand = jobs.filter((j) => j.st === 'leased' && j.by === by && j.exp > t).concat(jobs.filter((j) => j.st === 'open'));
    const limit = mode === 'one' ? 1 : Math.max(1, Math.ceil(cand.length / active(t)));
    const out = []; let sum = 0;
    for (const j of cand) {
      if (out.length >= limit) break;
      if (mode !== 'one' && out.length > 0 && sum + j.dur > O.batchBudget * O.workers) break;
      out.push(j); sum += j.dur;
    }
    if (O.version === 'v4') {   /* extend the batch until it covers the pacing gap, if jobs remain */
      const gap = gapFor(t);
      for (const j of cand) { if (out.includes(j)) continue; if (makespan(out, O.workers) >= gap) break; out.push(j); }
    }
    const wall = mode === 'one' ? out.reduce((a, j) => a + j.dur, 0) : makespan(out, O.workers);
    const ttl = mode === 'one' ? O.ttl : Math.max(O.ttl, 2 * wall + 30);
    for (const j of out) { j.st = 'leased'; j.by = by; j.exp = t + ttl; j.eta = t + wall; }
    let retryAfter = null;
    if (out.length === 0) {
      const leased = jobs.filter((j) => j.st === 'leased');
      retryAfter = leased.length ? Math.min(60, Math.max(2, Math.min(...leased.map((j) => j.eta)) - t + 0.5)) : 5;
      if (O.version === 'v4') retryAfter = Math.max(retryAfter, gapFor(t));
    }
    return { jobs: out, retryAfter };
  }
  function submit(by, t, ids, nextMode) {
    seen.set(by, t);
    for (const id of ids) {
      const j = jobs.find((x) => x.id === id);
      const known = oracle.get(id) || 0;
      if (j && j.st !== 'done') { j.st = 'done'; oracle.set(id, 1); C.accepted++; }
      else if (O.mutant === 'no-idempotency') { oracle.set(id, known + 1); C.accepted++; }
      else { C.already++; }
    }
    if (jobs.every((j) => j.st === 'done')) {
      if (phase === 'screen') { phase = 'validate'; } else { phase = 'screen'; gen++; C.gens++; genTimes.push(t); }
      newPhase();
    }
    return { next: nextMode ? lease(by, t, nextMode) : null };
  }
  function makespan(js, w) { const m = new Array(Math.max(1, w)).fill(0); for (const j of js.slice().sort((a, b) => b.dur - a.dur)) { m.sort((a, b) => a - b); m[0] += j.dur; } return Math.max(...m, 0); }

  function call(tab, t, kind, serverFn, onResp) {
    C.req++; C[kind]++;
    const lost = rnd() < O.loss;
    at(t + O.rtt / 2, () => {
      const r = serverFn(now + O.srv);
      if (lost) at(t + O.timeout, () => { if (tab.alive) { C.retries++; call(tab, now, kind, serverFn, onResp); } });
      else at(t + O.rtt, () => { if (tab.alive) onResp(r); });
    });
  }
  const V0 = O.version === 'v0', V1 = O.version === 'v1', batch = O.version === 'v2' || O.version === 'v3' || O.version === 'v4';
  const mode = batch ? 'batch' : 'one';
  function tabLoop(tab) { if (!tab.alive || now >= end) return; call(tab, now, 'lease', (tt) => lease(tab.id, tt, mode), (r) => handle(tab, r)); }
  function handle(tab, r) {
    if (!tab.alive || now >= end) return;
    if (r.jobs.length === 0) {
      C.empty++;
      const w = (O.version === 'v3' || O.version === 'v4') ? r.retryAfter * (0.9 + 0.2 * rnd()) : O.pollIdle;
      at(now + w, () => tabLoop(tab)); return;
    }
    const wall = batch ? makespan(r.jobs, O.workers) : r.jobs.reduce((a, j) => a + j.dur, 0);
    const ids = r.jobs.map((j) => j.id);
    at(now + wall, () => {
      if (!tab.alive) return;
      call(tab, now, 'submit', (tt) => submit(tab.id, tt, ids, V0 ? null : mode), (r2) => { if (V0) tabLoop(tab); else handle(tab, r2.next); });
    });
  }
  let tabSeq = 0;
  function startTab() {
    const tab = { id: 't' + (tabSeq++), alive: true };
    if (O.churn > 0) at(now - Math.log(1 - rnd()) * O.churn, () => { tab.alive = false; if (now < end) at(now + 30, startTab); });
    tabLoop(tab);
  }
  for (let i = 0; i < O.tabs; i++) at(i * 1.7, startTab);

  while (H.size) { const e = H.pop(); if (e.t > end) break; now = e.t; e.fn(); }

  let maxStall = 0; for (let i = 1; i < genTimes.length; i++) maxStall = Math.max(maxStall, genTimes[i] - genTimes[i - 1]);
  maxStall = Math.max(maxStall, end - genTimes[genTimes.length - 1]);
  const dup = [...oracle.values()].filter((v) => v !== 1).length;
  const hrs = O.hours;
  return {
    version: O.version, tabs: O.tabs, req: C.req, lease: C.lease, submit: C.submit, retries: C.retries, idlePolls: C.empty,
    accepted: C.accepted, alreadyDone: C.already, gens: C.gens,
    reqPerHour: Math.round(C.req / hrs), reqPerGen: C.gens ? +(C.req / C.gens).toFixed(1) : null,
    reqPerJob: C.accepted ? +(C.req / C.accepted).toFixed(3) : null, gensPerHour: +(C.gens / hrs).toFixed(1),
    jobsPerMin: +(C.accepted / (hrs * 60)).toFixed(1), maxStallSec: Math.round(maxStall),
    hitsPerDay: Math.round(C.req / hrs * 24),
    I1_everyJobAcceptedExactlyOnce: dup === 0, I3_progress: C.gens > 0 && maxStall <= 600,
  };
}

function row(r) {
  return [r.version, 'tabs=' + r.tabs, 'req/h=' + r.reqPerHour, 'req/gen=' + r.reqPerGen, 'req/job=' + r.reqPerJob, 'gens/h=' + r.gensPerHour,
    'jobs/min=' + r.jobsPerMin, 'idlePolls=' + r.idlePolls, 'dup=' + r.alreadyDone, 'maxStall=' + r.maxStallSec + 's', 'hits/day=' + r.hitsPerDay,
    'I1=' + (r.I1_everyJobAcceptedExactlyOnce ? 'ok' : 'FAIL'), 'I3=' + (r.I3_progress ? 'ok' : 'FAIL')].join('  ');
}

if (import.meta.url === 'file:///' + process.argv[1].replace(/\\/g, '/')) {
  if (flag('suite')) {
    const out = { calibration: null, controls: {}, matrix: [], churn: [] };
    const cal = simulate({ version: 'v0', tabs: 1, rtt: 0.005, srv: 0.01, hours: 1 });
    out.calibration = { simulatedJobsPerMin: cal.jobsPerMin, measuredJobsPerMin: 55.0, relativeError: +(Math.abs(cal.jobsPerMin - 55.0) / 55.0).toFixed(3),
      note: 'v0, 1 tab, local round trip (5 ms) = the conditions of browser-attrib-after (baseline row)' };
    console.log('# calibration (v0, 1 tab, local rtt): simulated ' + cal.jobsPerMin + ' jobs/min vs measured 55.0 -> error ' + (out.calibration.relativeError * 100).toFixed(1) + '%');
    const c1 = simulate({ version: 'v2', tabs: 3, hours: 1, loss: 0.02, mutant: 'no-idempotency', seed: 7 });
    const c2 = simulate({ version: 'v2', tabs: 3, hours: 1, churn: 600, mutant: 'no-lease-expiry', seed: 7 });
    const ok1 = simulate({ version: 'v2', tabs: 3, hours: 1, loss: 0.02, seed: 7 });
    const ok2 = simulate({ version: 'v2', tabs: 3, hours: 1, churn: 600, seed: 7 });
    out.controls = {
      'mutant no-idempotency (must FAIL I1)': c1.I1_everyJobAcceptedExactlyOnce ? 'DID NOT FAIL (channel is blind)' : 'fails as it should',
      'correct server under the same loss (must PASS I1)': ok1.I1_everyJobAcceptedExactlyOnce ? 'passes' : 'FAILS',
      'mutant no-lease-expiry (must FAIL I3)': c2.I3_progress ? 'DID NOT FAIL (channel is blind)' : 'fails as it should (maxStall ' + c2.maxStallSec + ' s)',
      'correct server under the same churn (must PASS I3)': ok2.I3_progress ? 'passes (maxStall ' + ok2.maxStallSec + ' s)' : 'FAILS',
    };
    console.log('# controls'); for (const [k, v] of Object.entries(out.controls)) console.log('  ' + k + ': ' + v);
    console.log('# matrix: rtt 0.2 s, workers 4, 1 h simulated, no churn');
    for (const tabs of [1, 3, 10, 30]) for (const v of ['v0', 'v1', 'v2', 'v3', 'v4']) { const r = simulate({ version: v, tabs, hours: 1 }); out.matrix.push(r); console.log(row(r)); }
    console.log('# churn: a tab dies every 600 s on average (no submit, lease must expire), 2% lost responses, 3 tabs');
    for (const v of ['v0', 'v1', 'v2', 'v3', 'v4']) { const r = simulate({ version: v, tabs: 3, hours: 2, churn: 600, loss: 0.02, seed: 3 }); out.churn.push(r); console.log(row(r)); }
    console.log('# dashboards (analytic, per open tab per day): corsa.js 5 s = ' + 86400 / 5 + ' hits (deploy/htdocs/corsa.js:37), popolazione.js 15 s = ' + 86400 / 15 + ' hits (deploy/htdocs/popolazione.js:13)');
    console.log('JSON ' + JSON.stringify(out));
  } else {
    const r = simulate({ version: arg('version', 'v0'), tabs: +arg('tabs', 1), hours: +arg('hours', 1), rtt: +arg('rtt', 0.2), workers: +arg('workers', 4),
      churn: +arg('churn', 0), loss: +arg('loss', 0), mutant: arg('mutant', ''), seed: +arg('seed', 1) });
    console.log(row(r)); console.log(JSON.stringify(r));
  }
}

