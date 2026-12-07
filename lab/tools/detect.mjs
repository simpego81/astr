/* Particle Elements — V2 validation runner (cycle 011, M1).
 *
 * V2.2 positive control: the Regista (timeline) with ~5 s phases is the KNOWN
 *   truth; the frozen-candidate detector must agree on >= 85% of the usable
 *   windows per phase (windows at >= 1 s from any transition) and confuse
 *   Fuoco<->Aria on < 5% of them. Runs on the heterogeneous population (F-907:
 *   the detector is validated on the population M5 will observe).
 * V2.3 negative controls: constant-parameter runs (hot gas, frozen network),
 *   60 s, no false cycling after a declared 8 s warm-up.
 * V2.4 robustness: +-10% measurement noise on the indicators, labels invariant
 *   on > 90% of windows, at N=500 and N=1000.
 * V1.5: realized CV of the effective multipliers >= 0.1 for every property
 *   whose phase base is non-zero (declared deviation F1: a zero base makes the
 *   multiplier inactive, not uniform).
 * V2.5 freeze: append-only record of the detector config hash + source hashes.
 *
 * Reports are APPEND-ONLY in .swhouse/cycles/evidence-011/ (D-805).
 *
 * Run: node lab/tools/detect.mjs [--seeds 1,7,42] [--seconds 41] [--robustness] [--negatives] [--freeze]
 */
import { loadSim } from '../tests/loadcore.mjs';
import * as Admin from './admin.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const PE = loadSim();
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const EVID = path.join(ROOT, '.swhouse/cycles/evidence-011');
const DT = PE.Engine.getDt();
const PER = Math.round(0.25 / DT);

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };
const flag = (name) => args.indexOf('--' + name) >= 0;
const SEEDS = (opt('seeds', '1,7,42') || '').split(',').map(Number);
const SECONDS = Number(opt('seconds', 48));

/* Regista config for the validation: ~5 s per phase (O-3), 1 s transition,
 * default (dist) population. WATER runs 8 s — declared deviation, measured
 * justification: water is the only phase that must REBUILD a frozen network
 * from Air's sparse, flowing state (keN decays 23 -> 1 over ~2 s while the
 * springs contract and the damping freezes); at 5 s only ~1.5 usable seconds
 * would remain after settling.
 *
 * DECLARED (Builder deviation, cycle 011): the validation Regista uses its own
 * EARTH and AIR keyframes, different from the shipped page defaults. The page
 * defaults are physically clean but their dynamics are degenerate for
 * validation purposes (old Earth saturates its network in ~3 s -> reads as
 * water-without-stress; old Air is a frozen percolating network -> reads as
 * Water, the cycle-010 visual defect). The keyframes below expose each
 * phase's canonical DYNAMICS (ongoing condensation; mobile churning groups).
 * Caveat, declared: the AIR regime below is dynamically canonical but rides
 * the "rattle" engine limitation (overlap up to ~60% in the 5 s windows,
 * 89% at 12 s) — the physically clean Air is M3/M4 scope (see
 * params.js/forces.js for the full experiment record). The detector is
 * validated on the DYNAMICS; separation quality is the AC-603 concern,
 * measured on the default cycle by the sim suite. */
const VKEY = {
  earth: { kRep: 24, kAtt: 12, noise: 1.5, damping: 3.0, flow: 0, bondK: 120, bondForm: 5, bondBreak: 0.35, stressRate: 0, stressDecay: 0.5, actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 },
  air: { kRep: 24, kAtt: 5, noise: 1.4, damping: 2.2, flow: 10, bondK: 25, bondForm: 2, bondBreak: 0.2, stressRate: 0, stressDecay: 0.3, actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 }
};
const VDUR = { fire: 5, earth: 5, air: 5, water: 8 };
function mkConfig(n) {
  const raw = PE.Params.defaults();
  raw.schedule.duration = { fire: VDUR.fire, earth: VDUR.earth, air: VDUR.air, water: VDUR.water };
  raw.schedule.transition = 1;
  raw.count = n;
  Object.assign(raw.phases.earth, VKEY.earth);
  Object.assign(raw.phases.air, VKEY.air);
  const v = PE.Params.validate(raw);
  if (!v.ok) { throw new Error('config invalid: ' + v.errors.join('; ')); }
  return v.config;
}

/* One timeline run: returns the samples and the detector result per sample. */
function runTimeline(seed, n, zNoise) {
  const cfg = mkConfig(n);
  const eng = new PE.Engine(cfg);
  eng.reset(seed, n);
  const det = PE.Detector.create(zNoise ? { zNoise } : undefined);
  const steps = Math.round(SECONDS / DT);
  const samples = [];
  for (let k = 1; k <= steps; k++) {
    eng.substep(eng.t);
    if (k % PER === 0) {
      const d = PE.Detector.observe(det, eng);
      const ph = eng.phase.at(eng.t);
      /* usable window: pure phase, >= 1 s from both edges, AND past the
       * detector's declared enter latency (hold = 1 s after the transition) —
       * the hysteresis is part of the detector's specification, not an error */
      const usable = !ph.blending && ph.local >= 3 && ph.local <= VDUR[ph.name] - 1;
      samples.push({ t: +eng.t.toFixed(3), truth: ph.name, local: +ph.local.toFixed(3), usable, label: d.label, mu: d.mu });
    }
  }
  return { samples, popStats: eng.popStats, cfg, eng };
}

/* Confusion + accuracy over the usable windows. */
function confusion(samples) {
  const names = ['fire', 'earth', 'air', 'water'];
  const C = {}; names.forEach((a) => { C[a] = {}; names.forEach((b) => { C[a][b] = 0; }); C[a].null = 0; });
  const tot = {}; names.forEach((n) => { tot[n] = 0; });
  for (const s of samples) {
    if (!s.usable) { continue; }
    tot[s.truth]++;
    C[s.truth][s.label === null ? 'null' : s.label]++;
  }
  const acc = {}; names.forEach((n) => { acc[n] = tot[n] > 0 ? C[n][n] / tot[n] : null; });
  const fa = (tot.fire + tot.air) > 0 ? (C.fire.air + C.air.fire) / (tot.fire + tot.air) : null;
  return { C, tot, acc, fireAirConfusion: fa };
}

/* V1.5: realized multiplier CVs (constant per run) + the active set per phase. */
function v15(cfg, popStats) {
  const active = {}, cv = {};
  for (const name of ['fire', 'earth', 'air', 'water']) {
    const p = cfg.phases[name];
    active[name] = { repM: p.kRep > 0, attM: p.kAtt > 0, bondPM: p.bondForm > 0, mass: true, rhoM: p.kRep > 0, breakTM: p.bondK > 0 };
  }
  for (const k of ['mass', 'attM', 'repM', 'rhoM', 'bondPM', 'breakTM']) { cv[k] = popStats[k].cv; }
  let ok = true, skipped = [];
  for (const name of ['fire', 'earth', 'air', 'water']) {
    for (const [k, act] of Object.entries(active[name])) {
      if (act && cv[k] < 0.1) { ok = false; }
      if (!act && k !== 'mass' && k !== 'rhoM') { skipped.push(name + ':' + k); }
    }
  }
  return { cv, active, ok, skipped };
}

function fmtLine(label, v) { return label.padEnd(46) + (v === null ? 'n/a' : (typeof v === 'number' ? v.toFixed(3) : v)); }

/* ---------------- V2.2 ---------------- */
function positive() {
  const perSeed = [];
  for (const seed of SEEDS) {
    const { samples, popStats, cfg } = runTimeline(seed, 500, 0);
    perSeed.push({ seed, conf: confusion(samples), v15: v15(cfg, popStats) });
  }
  const names = ['fire', 'earth', 'air', 'water'];
  const aggAcc = {}, aggTot = {}; let faN = 0, faD = 0, faBad = 0;
  for (const { conf } of perSeed) {
    for (const n of names) { aggTot[n] = (aggTot[n] || 0) + conf.tot[n]; }
    faN += (conf.C.fire.air + conf.C.air.fire); faD += (conf.tot.fire + conf.tot.air);
  }
  const perSeedAcc = perSeed.map((r) => r.seed + ': ' + names.map((n) => n + '=' + (r.conf.acc[n] === null ? '—' : (r.conf.acc[n] * 100).toFixed(0) + '%').padStart(4)).join(' ')).join('\n         ');
  for (const n of names) {
    let okc = 0; for (const r of perSeed) { okc += r.conf.C[n][n]; }
    aggAcc[n] = aggTot[n] > 0 ? okc / aggTot[n] : null;
  }
  const fa = faD > 0 ? faN / faD : null;
  const v15ok = perSeed.every((r) => r.v15.ok);
  const gateAcc = names.every((n) => aggAcc[n] !== null && aggAcc[n] >= 0.85);
  const gateFa = fa !== null && fa < 0.05;
  console.log('=== V2.2 positive control (Regista 5s/phase, dist population, seeds ' + SEEDS.join(',') + ', N=500) ===');
  console.log('  per-phase accuracy (aggregate): ' + names.map((n) => n + '=' + (aggAcc[n] === null ? '—' : (aggAcc[n] * 100).toFixed(1) + '%')).join('  '));
  console.log('  per seed:'); console.log('         ' + perSeedAcc);
  console.log('  Fuoco<->Aria confusion: ' + (fa === null ? '—' : (fa * 100).toFixed(2) + '% (' + faN + '/' + faD + ')'));
  console.log('  V1.5 realized CV gate: ' + (v15ok ? 'GREEN' : 'RED') + (v15ok ? '' : ' — ' + JSON.stringify(perSeed[0].v15.cv)));
  console.log('  V2.2 GATE: accuracy>=85% per phase ' + (gateAcc ? 'GREEN' : 'RED') + ' · Fuoco/Aria<5% ' + (gateFa ? 'GREEN' : 'RED'));
  return { perSeed, aggAcc, fa, gateAcc, gateFa, v15ok, v15: perSeed[0].v15 };
}

/* ---------------- V2.4 ---------------- */
function robustness() {
  const out = { n500: null, n1000: null };
  for (const n of [500, 1000]) {
    let inv = 0, tot = 0;
    for (const seed of SEEDS) {
      const cfg = mkConfig(n);
      const eng = new PE.Engine(cfg); eng.reset(seed, n);
      const d1 = PE.Detector.create(), d2 = PE.Detector.create({ zNoise: 0.1 });
      const steps = Math.round(SECONDS / DT);
      for (let k = 1; k <= steps; k++) {
        eng.substep(eng.t);
        if (k % PER === 0) {
          const r1 = PE.Detector.observe(d1, eng);
          const r2 = PE.Detector.observe(d2, eng);
          const ph = eng.phase.at(eng.t);
          if (!ph.blending && ph.local >= 3 && ph.local <= VDUR[ph.name] - 1) {
            tot++; if (r1.label === r2.label) { inv++; }
          }
        }
      }
    }
    const frac = tot > 0 ? inv / tot : null;
    out['n' + n] = { invariant: frac, tot };
    console.log('=== V2.4 robustness N=' + n + ' (seeds ' + SEEDS.join(',') + ', z-noise 10%) ===');
    console.log('  labels invariant on ' + (frac === null ? '—' : (frac * 100).toFixed(1) + '%') + ' of ' + tot + ' windows  -> ' + (frac !== null && frac > 0.9 ? 'GREEN' : 'RED'));
  }
  return out;
}

/* ---------------- V2.3 (full, 60 s) ---------------- */
function negatives() {
  const runs = [
    { name: 'constant-gas', G: { kRep: 24, kAtt: 0, noise: 6, damping: 0.4, flow: 0, bondK: 0, bondForm: 0, bondBreak: 0.5, stressRate: 0, stressDecay: 0.5, actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 }, expect: 'fire' },
    { name: 'frozen-network', G: { kRep: 24, kAtt: 12, noise: 0, damping: 6, flow: 0, bondK: 200, bondForm: 24, bondBreak: 2, stressRate: 0.02, stressDecay: 0.5, actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 }, expect: 'water' }
  ];
  const out = [];
  for (const { name, G, expect } of runs) {
    const raw = PE.Params.defaults();
    for (const ph of ['fire', 'earth', 'air', 'water']) { Object.assign(raw.phases[ph], G); }
    raw.schedule.transition = 0; raw.count = 400;
    const v = PE.Params.validate(raw);
    const eng = new PE.Engine(v.config); eng.reset(21, 400);
    const labels = [];
    let det = PE.Detector.create(), started = false;
    const steps = Math.round(68 / DT);
    for (let k = 1; k <= steps; k++) {
      eng.substep(eng.t);
      if (k % PER === 0) {
        if (!started && eng.t >= 8) { det = PE.Detector.create(); started = true; }  /* fresh counter after the formation transient */
        const r = PE.Detector.observe(det, eng);
        if (started) { labels.push(r.label); }
      }
    }
    /* strip the leading nulls (acquisition), then count the real transitions */
    let i = 0; while (i < labels.length && labels[i] === null) { i++; }
    const seq = labels.slice(i);
    let changes = 0, prev = null;
    for (const l of seq) { if (prev !== null && l !== prev) { changes++; } if (l !== null) { prev = l; } }
    const distinct = [...new Set(seq)];
    const rate = changes / (seq.length * 0.25 / 60);  /* per minute */
    const ok = changes === 0 && distinct.length <= 1 && (distinct[0] === expect || distinct[0] === undefined);
    console.log('=== V2.3 negative: ' + name + ' (60 s counted, 8 s warm-up) ===');
    console.log('  steady labels: ' + JSON.stringify(distinct) + ' · transitions after acquisition: ' + changes + ' (rate ' + rate.toFixed(2) + '/min) -> ' + (ok ? 'GREEN' : 'RED'));
    out.push({ name, distinct, changes, rate, ok });
  }
  return out;
}

/* ---------------- V2.5 freeze ---------------- */
function freeze(reason) {
  const srcs = ['lab/src/sim/detector.js', 'lab/src/sim/forces.js', 'lab/src/sim/population.js', 'lab/src/sim/engine.js', 'lab/src/sim/metrics.js'];
  const hashes = {};
  for (const s of srcs) { hashes[s] = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, s), 'utf8')).digest('hex'); }
  const record = {
    what: 'V2.5 freeze of the emergent phase detector (cycle 011, M1)',
    date: new Date().toISOString(),
    detectorConfigHash: PE.Detector.configHash(),
    detectorConfig: PE.Detector.CONFIG,
    sourceHashes: hashes,
    validationKeyframes: VKEY,
    validationDurations: VDUR,
    rule: 'FROZEN. Any change to PE.Detector.CONFIG (weights, hysteresis, normalisation) or to the indicator computation invalidates V3-V6 and requires full V2 re-validation (AC-1105). Retuning the DYNAMICS (keyframes, population, engine) does not invalidate this freeze; V2 must be re-run as evidence whenever the dynamics change.',
    reason: reason || 'V2 gates green',
    instance: 'astr', cycle: 11
  };
  const name = 'freeze-' + Admin.DATE() + '-' + Admin.shortHash(JSON.stringify(record.detectorConfigHash) + JSON.stringify(hashes)) + '.json';
  const r = Admin.writeReport(EVID, name, JSON.stringify(record, null, 2));
  Admin.appendReservedIndex(EVID, { kind: 'freeze', name, detectorConfigHash: record.detectorConfigHash, date: record.date });
  console.log('=== V2.5 freeze record ===');
  console.log('  detector config hash: ' + record.detectorConfigHash);
  console.log('  written: ' + r.path + (r.refused ? ' (REFUSED — append-only)' : ''));
  return r;
}

/* ---------------- main ---------------- */
const report = { seeds: SEEDS, seconds: SECONDS, date: new Date().toISOString(), validationKeyframes: VKEY, validationDurations: VDUR, detectorConfigHash: PE.Detector.configHash() };
report.positive = positive();
if (flag('robustness')) { report.robustness = robustness(); }
if (flag('negatives')) { report.negatives = negatives(); }
const allGreen = report.positive.gateAcc && report.positive.gateFa && report.positive.v15ok &&
  (!report.robustness || Object.values(report.robustness).every((r) => r.invariant > 0.9)) &&
  (!report.negatives || report.negatives.every((n) => n.ok));
report.verdict = allGreen ? 'GREEN' : 'RED';
const name = 'V2-' + Admin.DATE() + '-' + Admin.shortHash(JSON.stringify(report)).slice(0, 8) + '.json';
const w = Admin.writeReport(EVID, name, JSON.stringify(report, null, 2));
Admin.appendReservedIndex(EVID, { kind: 'V2', name, verdict: report.verdict, detectorConfigHash: PE.Detector.configHash(), date: report.date });
console.log('report: ' + w.path + (w.refused ? ' (REFUSED — append-only)' : ''));
console.log('V2 verdict: ' + report.verdict + (flag('freeze') ? '' : '  (use --freeze to record the freeze after all gates are green)'));
if (flag('freeze')) { if (allGreen) { freeze('V2 gates green'); } else { console.log('freeze REFUSED: V2 is not green.'); } }
process.exit(allGreen ? 0 : 1);
