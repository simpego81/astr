/* Cycle 010 — optimisation pipeline suite. Node, no browser.
 * Covers: instrumentation windows and aggregates; the hierarchical fitness with
 * its MANDATORY per-phase floor; the genome bounds/dependencies; and the GA runner
 * (determinism + traceability). Run: node lab/tests/opt.test.mjs
 */
import { loadSim, makeSuite } from './loadcore.mjs';
import { windows, instrument, runCycle } from '../tools/instrument.mjs';
import * as Fit from '../tools/fitness.mjs';
import * as G from '../tools/genome.mjs';
import { evolve } from '../tools/evolve.mjs';
const PE = loadSim();
const s = makeSuite('opt');

/* --- windows --- */
{
  const cfg = PE.Params.validate(PE.Params.defaults()).config;
  const w = windows(cfg);
  s.eq('windows: 4 phases', w.phases.length, 4);
  s.eq('windows: 4 transitions', w.transitions.length, 4);
  s.eq('windows: cycle = sum of durations', w.cycle, 8 + 12 + 12 + 14);
  s.eq('windows: first transition is fire->earth', w.transitions[0].from + '->' + w.transitions[0].to, 'fire->earth');
  s.ok('windows: transition fires at the start of the target phase', w.transitions[0].start === w.phases[1].start);
}

/* --- instrumentation produces finite indicators --- */
{
  const cfg = PE.Params.validate(PE.Params.defaults()).config;
  cfg.count = 80;
  cfg.schedule.duration = { fire: 3, earth: 3, air: 3, water: 3 };
  cfg.schedule.transition = 1.5;
  const run = runCycle(cfg, 5, { dtSample: 1.0, cycles: 2 });
  s.ok('instrument: sampled frames', run.frames.length > 5, 'frames=' + run.frames.length);
  const finite = run.frames.every((f) => Number.isFinite(f.rgRatio) && Number.isFinite(f.clusterMobility) && Number.isFinite(f.meanBondAge));
  s.ok('instrument: all derived indicators finite', finite);
  const inst = instrument(cfg, [5], { dtSample: 1.0, cycles: 2 });
  s.ok('instrument: every phase aggregated', ['fire', 'earth', 'air', 'water'].every((n) => inst.perSeed[0].phases[n] && inst.perSeed[0].phases[n].n > 0));
}

/* --- fitness: the phase floor is a GATE --- */
function stat(v) { return { first: v, last: v, mean: v, min: v, max: v, slope: 0 }; }
function phase(over) {
  const p = {
    rgRatio: stat(0.7), meanNN: stat(0.7), meanKE: stat(1), meanSpeed: stat(0.5), bonds: stat(150),
    meanDegree: stat(1), clustersGte3: stat(4), largestFraction: stat(0.6), meanBondStrain: stat(0.1),
    bondStrainCV: stat(0.1), meanStress: stat(0), overlap: stat(0), meanBondAge: stat(1),
    formedPerSec: stat(5), brokenPerSec: stat(5), clusterMobility: stat(0.1), clusterCoherence: stat(0.5),
    velocityAlign: stat(0.4), radialVel: stat(0), speedCV: stat(0.2), fractionSlow: stat(0.1), escaped: 0, n: 10
  };
  return Object.assign(p, over || {});
}
const fireHealthy = phase({ rgRatio: { first: 0.6, last: 0.8, mean: 0.7, min: 0.6, max: 0.8, slope: 0.1 }, meanNN: { first: 0.6, last: 0.8, mean: 0.7, min: 0.6, max: 0.8, slope: 0.1 }, meanSpeed: stat(1.0), speedCV: stat(0.3) });
const earthHealthy = phase({ rgRatio: { first: 0.8, last: 0.6, mean: 0.7, min: 0.6, max: 0.8, slope: -0.1 }, largestFraction: { first: 0.4, last: 0.7, mean: 0.55, min: 0.4, max: 0.7, slope: 0.1 }, meanSpeed: { first: 1, last: 0.5, mean: 0.7, min: 0.5, max: 1, slope: -0.1 } });
const airHealthy = phase({ clusterMobility: stat(0.4), clusterCoherence: stat(0.9), velocityAlign: stat(0.8), formedPerSec: stat(20), brokenPerSec: stat(10) });
const waterHealthy = phase({ largestFraction: stat(0.9), meanBondAge: stat(4), formedPerSec: stat(1), brokenPerSec: stat(1), meanSpeed: stat(0.3), bondStrainCV: stat(0.3) });
const healthy = { phases: { fire: fireHealthy, earth: earthHealthy, air: airHealthy, water: waterHealthy }, transitions: {} };
const evOk = Fit.evaluateSeed(healthy, 200);
s.ok('fitness: healthy entry passes the floor', evOk.floorsOk, JSON.stringify(evOk.phaseScores));
s.ok('fitness: a failed phase breaks floorsOk', !Fit.evaluateSeed({ phases: { fire: fireHealthy, earth: earthHealthy, air: airHealthy, water: phase({ meanSpeed: stat(0) }) }, transitions: {} }, 200).floorsOk);
const frozen = Fit.evaluateSeed({ phases: { fire: fireHealthy, earth: earthHealthy, air: airHealthy, water: phase({ meanSpeed: stat(0) }) }, transitions: {} }, 200);
s.ok('fitness: a failed phase costs a decisive floor penalty', frozen.floorPenalty >= Fit.FLOOR_PENALTY, 'floorPenalty=' + frozen.floorPenalty);
/* monotonicity: more expansion -> higher Fire score */
const fireWeak = Fit.scoreFire(phase({ rgRatio: stat(0.7), meanNN: stat(0.7) }), 200).score;
const fireStrong = Fit.scoreFire(phase({ rgRatio: { first: 0.6, last: 0.9, mean: 0.75, min: 0.6, max: 0.9, slope: 0.15 }, meanNN: { first: 0.6, last: 0.9, mean: 0.75, min: 0.6, max: 0.9, slope: 0.02 } }), 200).score;
s.ok('fitness: Fire rewards real expansion', fireStrong > fireWeak, fireWeak.toFixed(3) + ' -> ' + fireStrong.toFixed(3));

/* --- genome --- */
{
  const cfg = PE.Params.validate(PE.Params.defaults()).config;
  const enc = G.encode(cfg);
  s.eq('genome: encode length matches the gene list', enc.length, G.GENES.length);
  const r = G.rng(1);
  const g = G.randomGenome(r);
  const inBounds = G.GENES.every((gene, i) => g[i] >= gene.min && g[i] <= gene.max);
  s.ok('genome: random genes respect the schema bounds', inBounds);
  const decoded = G.decode(g, PE.Params.defaults());
  s.ok('genome: a random genome decodes to a valid config', !!decoded);
  s.ok('genome: decode enforces kAtt < 0.6*kRep', ['fire', 'earth', 'air', 'water'].every((n) => decoded.phases[n].kAtt < 0.6 * decoded.phases[n].kRep));
  s.ok('genome: decode keeps rForm in [r0, rc]', decoded.rForm >= decoded.r0 && decoded.rForm <= decoded.rc);
  const c2 = G.crossover(g, G.randomGenome(r), r);
  s.eq('genome: crossover preserves length', c2.length, g.length);
  const m = G.mutate(g, G.rng(2), 1.0, 0.5);
  s.ok('genome: mutation stays in bounds', G.GENES.every((gene, i) => m[i] >= gene.min && m[i] <= gene.max));
}

/* --- GA runner: determinism + traceability --- */
{
  const opts = { population: 4, generations: 2, screeningSeeds: [7], count: 60, durationScale: 0.3, seed: 99 };
  const a = evolve(opts);
  const b = evolve(opts);
  s.ok('GA: best total is reproducible for a fixed seed', a.best.total === b.best.total, a.best.total + ' vs ' + b.best.total);
  s.ok('GA: every candidate is logged', a.log.length === a.population * a.generations, 'log=' + a.log.length);
  s.ok('GA: history has one row per generation', a.history.length === a.generations);
  s.ok('GA: log rows carry the mandatory per-phase scores', a.log.every((row) => !row.valid || (row.phaseScores && typeof row.phaseScores.fire === 'number')));
}

process.exit(s.report() ? 1 : 0);