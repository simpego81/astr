/* Particle Elements — M3 fitness (Node-only; NOT bundled into the page).
 *
 * A MULTI-OBJECTIVE, HIERARCHICAL visual-behaviour fitness (spec §4 and the
 * architectural recommendation): per-phase scores are computed FIRST, each with
 * a MANDATORY MINIMUM (a phase cannot be compensated by another phase), then the
 * transitions, then the whole cycle.
 *
 *   Fitness = wV·V + wE·E + wT·T + wR·R + wD·D − Penalties
 *
 * IMPORTANT — evidence discipline:
 *  - the sub-scores below are PROXY indicators (the "support measures" of §4.2),
 *    computed from the instrumented run. They do NOT decide artistic quality.
 *  - the numbers in this file are CALIBRATION constants of the optimizer, not
 *    validation thresholds of the project's approved targets (O-1). Loosening
 *    them never turns a failing project gate green.
 *  - the final promotion needs the visual (multimodal) and human judgement
 *    recorded in the cycle evidence (§5, §10.5); a high fitness alone is never
 *    "done" (§2, §7).
 *
 * Anti-opportunism (spec §7): each phase uses SEVERAL criteria; a phase that is
 * "fast but incoherent" (Air) or "frozen but connected" (Water) is explicitly
 * penalised, so a single degenerate trick cannot score high.
 */

const clamp01 = (x) => (x < 0 ? 0 : (x > 1 ? 1 : x));
const ramp = (x, lo, hi) => (hi === lo ? 0 : clamp01((x - lo) / (hi - lo)));
const down = (x, lo, hi) => 1 - ramp(x, lo, hi);
const alive = (x, lo, hi) => (x >= lo && x <= hi ? 1 : 0);          // hard "in range" band
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

/* Mandatory per-phase minimum. No phase below this can be averaged away. */
export const PHASE_FLOOR = 0.5;
/* Weight applied to the shortfall sum when a phase is under its floor. */
export const FLOOR_PENALTY = 2.0;

export const DEFAULT_WEIGHTS = { V: 1.0, E: 0.3, T: 0.8, R: 0.6, D: 0.4 };

/* --- per-phase proxy scores in [0,1] ------------------------------------- */

export function scoreFire(p, count) {
  const expansion = ramp(p.rgRatio.slope, 0.0, 0.15);                       // radius grows
  const dispersion = ramp(p.meanNN.slope, 0.0, 0.02);                       // spacing grows
  const agitation = ramp(p.meanSpeed.mean, 0.2, 1.5);                       // real motion
  const runaway = down(p.escaped / Math.max(count, 1), 0.005, 0.05);         // no escape
  const heterogeneity = ramp(p.speedCV.mean, 0.05, 0.5);                    // not uniform
  return { score: mean([expansion, dispersion, agitation, runaway, heterogeneity]),
    parts: { expansion, dispersion, agitation, runaway, heterogeneity } };
}

export function scoreEarth(p, count) {
  const contraction = ramp(-p.rgRatio.slope, 0.0, 0.15);                    // radius shrinks
  const clustering = ramp(p.largestFraction.slope, 0.0, 0.02);              // aggregates grow
  const bonding = ramp(p.formedPerSec.mean, 1, 20);                         // bonds form
  const structure = ramp(p.bonds.mean, 0, 0.5 * count);                     // bonds exist
  const slowing = ramp(-p.meanSpeed.slope, 0.0, 0.02);                      // slows down
  return { score: mean([contraction, clustering, bonding, structure, slowing]),
    parts: { contraction, clustering, bonding, structure, slowing } };
}

export function scoreAir(p) {
  const mobility = ramp(p.clusterMobility.mean, 0.02, 0.5);                 // clusters move
  const coherence = ramp(p.clusterCoherence.mean, 0.3, 0.95);               // moving together
  const churn = ramp(p.formedPerSec.mean + p.brokenPerSec.mean, 2, 30);     // links form/break
  const align = ramp(p.velocityAlign.mean, 0.1, 0.8);                       // motion transferred
  /* Anti-opportunism (§4.2/§7): Air is NOT "fast". If the scene is fast but has
   * no coherence and no churn, the score is capped. */
  const notChaos = Math.min(coherence, churn, align) >= 0.35 ? 1 : ramp(Math.min(coherence, churn, align), 0, 0.35);
  return { score: mean([mobility, coherence, churn, align]) * notChaos,
    parts: { mobility, coherence, churn, align, notChaos } };
}

export function scoreWater(p) {
  const connectivity = ramp(p.largestFraction.mean, 0.4, 0.95);             // one big network
  const persistence = ramp(p.meanBondAge.mean, 0.5, 5);                     // bonds live long
  const lowChurn = down(p.formedPerSec.mean + p.brokenPerSec.mean, 0.5, 20); // few changes
  const microMotion = alive(p.meanSpeed.mean, 0.01, 0.8);                   // alive, not frozen
  const deformation = ramp(p.bondStrainCV.mean, 0.02, 0.4);                 // links deform
  const score = mean([connectivity, persistence, lowChurn, microMotion, deformation]);
  /* Anti-opportunism (§4.2/§7): a frozen frame or a rigid grid is NOT Water. */
  const frozen = p.meanSpeed.mean < 0.01;
  const rigid = p.bondStrainCV.mean < 0.005;
  return { score: (frozen || rigid) ? score * 0.25 : score,
    parts: { connectivity, persistence, lowChurn, microMotion, deformation, frozen: frozen ? 1 : 0, rigid: rigid ? 1 : 0 } };
}

/* --- per-transition legibility -------------------------------------------
 * Each transition has an EXPECTED direction for key indicators; we score the
 * direction AND that it is gradual (spans several samples, no single step). */
export function scoreTransition(name, q) {
  const gradual = q.n >= 3 ? 1 : ramp(q.n, 0, 3);
  let direction;
  switch (name) {
    case 'fire->earth': direction = mean([ramp(-q.rgRatio.slope, 0, 0.15), ramp(q.formedPerSec.mean, 0, 10)]); break;
    case 'earth->air': direction = mean([ramp(q.clusterMobility.mean, 0, 0.3), ramp(q.formedPerSec.mean + q.brokenPerSec.mean, 0, 15)]); break;
    case 'air->water': direction = mean([ramp(-q.clusterMobility.mean, 0, 0.3), ramp(q.meanBondAge.mean, 0, 2)]); break;
    case 'water->fire': direction = mean([ramp(q.brokenPerSec.mean, 0, 10), ramp(q.rgRatio.slope, 0, 0.15)]); break;
    default: direction = 0;
  }
  return { score: mean([direction, gradual]), parts: { direction, gradual } };
}

/* --- full evaluation of one seed ----------------------------------------- */

export function evaluateSeed(entry, count, weights) {
  const w = Object.assign({}, DEFAULT_WEIGHTS, weights || {});
  const phases = {
    fire: scoreFire(entry.phases.fire, count),
    earth: scoreEarth(entry.phases.earth, count),
    air: scoreAir(entry.phases.air),
    water: scoreWater(entry.phases.water)
  };
  const phaseScores = { fire: phases.fire.score, earth: phases.earth.score, air: phases.air.score, water: phases.water.score };
  const V = mean(Object.values(phaseScores));

  const transitions = {};
  const tScores = [];
  Object.keys(entry.transitions).forEach((k) => { const t = scoreTransition(k, entry.transitions[k]); transitions[k] = t; tScores.push(t.score); });
  const T = tScores.length ? mean(tScores) : 0;

  /* E (emergence, proxy): the phases must be BEHAVIOURALLY different, not the
   * same scene re-labelled. Measured as the spread of a few phase signatures. */
  const sig = (ph, k, stat) => ph[k][stat];
  const kes = ['fire', 'earth', 'air', 'water'].map((n) => sig(entry.phases[n], 'meanKE', 'mean'));
  const spread = (xs) => { const m = mean(xs); return m > 1e-9 ? Math.sqrt(mean(xs.map((x) => (x - m) * (x - m)))) / m : 0; };
  const E = ramp(spread(kes), 0.1, 1.0);

  /* D (richness): variety of structures/behaviours, not one uniform blob. */
  const D = mean(['fire', 'earth', 'air', 'water'].map((n) => ramp(entry.phases[n].speedCV.mean, 0.05, 0.5)));

  /* Penalties (§4.4) */
  const penalties = {};
  const escFrac = Math.max(...['fire', 'earth', 'air', 'water'].map((n) => entry.phases[n].escaped)) / Math.max(count, 1);
  penalties.escape = ramp(escFrac, 0.01, 0.2);
  const minRg = Math.min(...['fire', 'earth', 'air', 'water'].map((n) => entry.phases[n].rgRatio.min));
  penalties.collapse = ramp(0.15 - minRg, 0, 0.15);
  const stagnant = ['fire', 'earth', 'air'].some((n) => entry.phases[n].meanSpeed.mean < 0.005) ? 1 : 0;
  penalties.stagnant = stagnant;
  const grid = entry.phases.water.bondStrainCV.mean < 0.005 ? 1 : 0;
  penalties.rigidGrid = grid;
  const P = Object.values(penalties).reduce((a, b) => a + b, 0);

  const minPhase = Math.min(...Object.values(phaseScores));
  const floorsOk = minPhase >= PHASE_FLOOR;
  /* A mandatory floor is a GATE, not a slope: any phase under it costs a fixed,
   * decisive penalty, so an excellent phase can never buy a failed one (§4, arch.). */
  const floorPenalty = floorsOk ? 0 : FLOOR_PENALTY + (PHASE_FLOOR - minPhase);

  const total = w.V * V + w.E * E + w.T * T + w.D * D - P - floorPenalty;
  return { phases: phases, phaseScores: phaseScores, transitions: transitions, V, E, T, R: 0, D, penalties: penalties, P, floorPenalty, minPhase, floorsOk, total };
}

/* Average over seeds; R (robustness) = 1 − normalised spread of the per-seed totals. */
export function evaluate(instrumented, weights) {
  const count = instrumented.config.count;
  const evals = instrumented.perSeed.map((e) => evaluateSeed(e, count, weights));
  const totals = evals.map((e) => e.total);
  const m = mean(totals);
  const spread = m > 1e-9 ? Math.sqrt(mean(totals.map((x) => (x - m) * (x - m)))) / Math.abs(m) : 1;
  const R = clamp01(1 - spread);
  const w = Object.assign({}, DEFAULT_WEIGHTS, weights || {});
  const avg = (sel) => mean(evals.map(sel));
  const V = avg((e) => e.V), E = avg((e) => e.E), T = avg((e) => e.T), D = avg((e) => e.D), P = avg((e) => e.P);
  const phaseScores = {};
  ['fire', 'earth', 'air', 'water'].forEach((n) => { phaseScores[n] = avg((e) => e.phaseScores[n]); });
  const floorPenalty = avg((e) => e.floorPenalty);
  const total = w.V * V + w.E * E + w.T * T + w.R * R + w.D * D - P - floorPenalty;
  return { seeds: instrumented.seeds, V, E, T, R, D, P, floorPenalty, phaseScores,
    floorsOk: evals.every((e) => e.floorsOk), minPhase: Math.min(...Object.values(phaseScores)),
    total, perSeed: evals.map((e, i) => ({ seed: instrumented.seeds[i], total: e.total, phases: e.phaseScores, transitions: Object.keys(e.transitions).map((k) => e.transitions[k].score) })) };
}