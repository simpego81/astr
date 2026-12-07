/* Particle Elements — G-M0 cost benchmark (Node-only; NOT bundled into the page).
 *
 * Measures (GEN_ALGO_req §9 / §13 G-M0): the real cost of simulating ONE
 * individual, where the time goes, whether the run is reproducible, and how a
 * batch of independent individuals scales over worker threads.
 *
 *   node lab/tools/bench.mjs [--mode cost|profile|repro|scale|detector|all] [--n 500]
 *
 * Reports are APPEND-ONLY in .swhouse/cycles/evidence-012/ (D-805).
 * No result here is a validation threshold: these are MEASUREMENTS.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { loadSim, ROOT, SIM_ORDER } from '../tests/loadcore.mjs';
import * as Admin from './admin.mjs';

const SELF = fileURLToPath(import.meta.url);
const EVID = path.join(ROOT, '.swhouse', 'cycles', 'evidence-012');
const NOW = () => Number(process.hrtime.bigint()) / 1e6;   /* ms */

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  if (i < 0) { return def; }
  const v = process.argv[i + 1];
  return (v === undefined || v.startsWith('--')) ? true : v;
}

/* `ref` = particle count at the reference field 48x27. With keepDensity the
 * field area is scaled with n/ref (same number density, hence same local physics). */
function mkConfig(PE, n, keepDensity) {
  const raw = PE.Params.defaults();
  if (keepDensity) {
    const s = Math.sqrt(n / 500);
    raw.fieldW = Math.max(20, 48 * s); raw.fieldH = Math.max(12, 27 * s);
  }
  const v = PE.Params.validate(raw);
  v.config.count = n;
  return v.config;
}

/* One individual: `seconds` of simulated time, optionally with the detector.
 * Returns wall ms and the per-phase wall split. */
function runIndividual(PE, n, seed, seconds, withDetector, every, keepDensity) {
  const cfg = mkConfig(PE, n, keepDensity);
  const eng = new PE.Engine(cfg);
  eng.reset(seed, n);
  const DT = PE.Engine.getDt();
  const steps = Math.round(seconds / DT);
  const det = withDetector ? PE.Detector.create() : null;
  const per = Math.max(1, Math.round((every || 0.25) / DT));
  const byPhase = {};
  let tDet = 0, tMet = 0;
  const t0 = NOW();
  let tLast = t0, lastPhase = null;
  for (let k = 1; k <= steps; k++) {
    eng.substep(eng.t);
    if (k % per === 0) {
      const a = NOW();
      if (det) { PE.Detector.observe(det, eng); tDet += NOW() - a; }
      else { eng.metrics(); tMet += NOW() - a; }
    }
    if (k % 240 === 0) {
      const now = NOW();
      const ph = eng.phase.at(eng.t - 1e-6).name;
      byPhase[ph] = (byPhase[ph] || 0) + (now - tLast);
      tLast = now; lastPhase = ph;
    }
  }
  const wall = NOW() - t0;
  return { wall, steps, msPerStep: wall / steps, byPhase, tDet, tMet, nan: eng.nan, hash: PE.Engine.hash(eng), eng };
}

function median(xs) { const s = xs.slice().sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; }

/* ---------- worker entry ------------------------------------------------ */
if (!isMainThread && workerData && workerData.job) {
  const PE = loadSim();
  const out = [];
  for (const j of workerData.job) {
    const r = runIndividual(PE, j.n, j.seed, j.seconds, j.det, 0.25, j.keep);
    out.push({ seed: j.seed, wall: r.wall, hash: r.hash });
  }
  parentPort.postMessage(out);
} else if (!isMainThread && workerData && workerData.pool) {
  /* persistent pool worker: loads the core ONCE, then serves jobs */
  const PE = loadSim();
  parentPort.postMessage({ ready: true });
  parentPort.on('message', (m) => {
    if (m.stop) { process.exit(0); }
    const t0 = NOW();
    const out = m.jobs.map((j) => { const r = runIndividual(PE, j.n, j.seed, j.seconds, j.det, 0.25, j.keep); return { seed: j.seed, wall: r.wall, hash: r.hash }; });
    parentPort.postMessage({ done: true, out, compute: NOW() - t0 });
  });
} else {
  await main();
}

async function main() {
  const mode = String(arg('mode', 'all'));
  const PE = loadSim();
  const DT = PE.Engine.getDt();
  const report = { tool: 'bench.mjs', cycle: 12, date: new Date().toISOString(), node: process.version, cpus: os.cpus().length, cpuModel: os.cpus()[0].model, dt: DT, mode };

  if (mode === 'cost' || mode === 'all') {
    const out = [];
    const SEC = Number(arg('sec', 12));
    for (const n of [60, 120, 250, 500, 1000]) {
      runIndividual(PE, n, 1, 1, false);           /* warm-up (JIT) */
      const reps = [];
      for (let r = 0; r < 3; r++) { reps.push(runIndividual(PE, n, 1 + r, SEC, false)); }
      const wall = median(reps.map((x) => x.wall));
      const msStep = median(reps.map((x) => x.msPerStep));
      out.push({ n, simSeconds: SEC, wallMs: +wall.toFixed(1), msPerSubstep: +msStep.toFixed(4), msPerSimSecond: +(wall / SEC).toFixed(2), realtimeFactor: +(SEC * 1000 / wall).toFixed(2), byPhaseMs: reps[0].byPhase });
      console.log('cost n=' + n + '  ' + SEC + ' s sim -> ' + wall.toFixed(0) + ' ms  (' + msStep.toFixed(4) + ' ms/substep, x' + (SEC * 1000 / wall).toFixed(1) + ' realtime)');
    }
    report.cost = out;
  }

  if (mode === 'detector' || mode === 'all') {
    const n = Number(arg('n', 250)), SEC = 12;
    runIndividual(PE, n, 1, 1, true);
    const a = runIndividual(PE, n, 1, SEC, false, 0.25);
    const b = runIndividual(PE, n, 1, SEC, true, 0.25);
    report.detector = { n, simSeconds: SEC, wallNoObserver: +a.wall.toFixed(1), wallMetricsOnly: +a.tMet.toFixed(1), wallWithDetector: +b.wall.toFixed(1), detectorMs: +b.tDet.toFixed(1), detectorShare: +(b.tDet / b.wall).toFixed(3) };
    console.log('detector n=' + n + '  engine ' + a.wall.toFixed(0) + ' ms, +metrics ' + a.tMet.toFixed(0) + ' ms, detector observe ' + b.tDet.toFixed(0) + ' ms (' + (100 * b.tDet / b.wall).toFixed(1) + '% of wall)');
  }

  if (mode === 'repro' || mode === 'all') {
    const n = 120, SEC = 6;
    const h1 = runIndividual(PE, n, 7, SEC, false).hash;
    const h2 = runIndividual(PE, n, 7, SEC, false).hash;
    const h3 = runIndividual(PE, n, 8, SEC, false).hash;
    /* cross-thread reproducibility: the same individual in a fresh worker isolate */
    const w = await new Promise((res, rej) => {
      const wk = new Worker(SELF, { workerData: { job: [{ n, seed: 7, seconds: SEC, det: false }] } });
      wk.on('message', res); wk.on('error', rej);
    });
    report.repro = { n, simSeconds: SEC, sameProcessTwice: h1 === h2, differentSeedDiffers: h1 !== h3, crossThreadEqual: w[0].hash === h1, hash: h1, workerHash: w[0].hash };
    console.log('repro same-process=' + (h1 === h2) + ' diff-seed-differs=' + (h1 !== h3) + ' cross-thread=' + (w[0].hash === h1));
  }

  if (mode === 'density' || mode === 'all') {
    const SEC = Number(arg('sec', 12)), rows = [];
    for (const n of [125, 250, 500, 1000]) {
      runIndividual(PE, n, 1, 1, false, 0.25, true);
      const reps = [];
      for (let r = 0; r < 3; r++) { reps.push(runIndividual(PE, n, 1 + r, SEC, false, 0.25, true)); }
      const wall = median(reps.map((x) => x.wall));
      const cfg = mkConfig(PE, n, true);
      rows.push({ n, field: cfg.fieldW.toFixed(1) + 'x' + cfg.fieldH.toFixed(1), density: +(n / (cfg.fieldW * cfg.fieldH)).toFixed(3), wallMs: +wall.toFixed(1), msPerSubstep: +(wall / (SEC * 240)).toFixed(4), usPerParticleStep: +(1000 * wall / (SEC * 240) / n).toFixed(3) });
      console.log('density-const n=' + n + ' field ' + cfg.fieldW.toFixed(1) + 'x' + cfg.fieldH.toFixed(1) + '  ' + SEC + ' s -> ' + wall.toFixed(0) + ' ms  (' + (1000 * wall / (SEC * 240) / n).toFixed(3) + ' us/particle/substep)');
    }
    report.densityConstant = { simSeconds: SEC, rows };
  }

  if (mode === 'sustained') {
    /* Sustained throughput: a persistent pool is kept busy for `dur` seconds with
     * level-1 individuals; completions are bucketed per 10 s window. This is the
     * number an overnight search actually gets (thermal/power throttling included). */
    const nw = Number(arg('workers', 8)), n = Number(arg('n', 125)), SEC = Number(arg('sec', 6)), dur = Number(arg('dur', 150)) * 1000;
    const pool = await Promise.all(Array.from({ length: nw }, () => new Promise((res, rej) => {
      const wk = new Worker(SELF, { workerData: { pool: true } });
      wk.once('message', () => res(wk)); wk.on('error', rej);
    })));
    const t0 = NOW(); const done = []; let seed = 1000, stop = false;
    const loop = (wk) => new Promise((resolve) => {
      const go = () => {
        if (stop) { resolve(); return; }
        wk.once('message', (m) => { done.push({ t: NOW() - t0, wall: m.out[0].wall }); go(); });
        wk.postMessage({ jobs: [{ n, seed: seed++, seconds: SEC, det: false, keep: true }] });
      };
      go();
    });
    const loops = pool.map(loop);
    await new Promise((r) => setTimeout(r, dur)); stop = true; await Promise.all(loops);
    pool.forEach((wk) => wk.postMessage({ stop: true }));
    const win = 10000, buckets = [];
    for (let b = 0; b * win < dur; b++) {
      const inB = done.filter((d) => d.t >= b * win && d.t < (b + 1) * win);
      buckets.push({ fromS: b * 10, individuals: inB.length, perMin: +(inB.length * 6).toFixed(0), meanIndividualMs: inB.length ? +(inB.reduce((a, d) => a + d.wall, 0) / inB.length).toFixed(0) : null });
    }
    report.sustained = { workers: nw, n, simSeconds: SEC, durS: dur / 1000, total: done.length, buckets };
    buckets.forEach((b) => console.log('t=' + String(b.fromS).padStart(3) + 's  ' + String(b.individuals).padStart(3) + ' ind/10s  (' + b.perMin + '/min, mean ' + b.meanIndividualMs + ' ms each)'));
  }

  if (mode === 'scale' || mode === 'all') {
    const n = Number(arg('n', 120)), SEC = 6, total = 64, keep = !!arg('keep', false);
    const cores = os.cpus().length, rows = [];
    for (const nw of [1, 2, 4, 8, Math.min(16, cores)]) {
      const tSpawn = NOW();
      const pool = await Promise.all(Array.from({ length: nw }, () => new Promise((res, rej) => {
        const wk = new Worker(SELF, { workerData: { pool: true } });
        wk.once('message', () => res(wk)); wk.on('error', rej);
      })));
      const startupMs = NOW() - tSpawn;
      const jobs = Array.from({ length: total }, (_, i) => ({ n, seed: 100 + i, seconds: SEC, det: false, keep }));
      const chunks = Array.from({ length: nw }, () => []);
      jobs.forEach((j, i) => chunks[i % nw].push(j));
      const t0 = NOW();
      const res = await Promise.all(pool.map((wk, i) => new Promise((rs) => { wk.once('message', rs); wk.postMessage({ jobs: chunks[i] }); })));
      const wall = NOW() - t0;
      pool.forEach((wk) => wk.postMessage({ stop: true }));
      const maxCompute = Math.max(...res.map((r) => r.compute));
      rows.push({ workers: nw, individuals: total, startupMs: +startupMs.toFixed(0), batchWallMs: +wall.toFixed(0), slowestWorkerComputeMs: +maxCompute.toFixed(0), msPerIndividual: +(wall / total).toFixed(1) });
      console.log('scale workers=' + nw + ' startup=' + startupMs.toFixed(0) + ' ms  batch of ' + total + ' (n=' + n + ', ' + SEC + ' s) -> ' + wall.toFixed(0) + ' ms = ' + (wall / total).toFixed(1) + ' ms/individual');
    }
    report.scale = { n, simSeconds: SEC, keepDensity: keep, rows };
  }

  const body = JSON.stringify(report, null, 1);
  const w = Admin.writeReport(EVID, 'bench-' + mode + '-' + Admin.DATE() + '-' + Admin.shortHash(body).slice(0, 8) + '.json', body);
  console.log('report: ' + w.path + (w.refused ? ' (REFUSED)' : ''));
  process.exit(0);
}
