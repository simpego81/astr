/* Particle Elements — M3 evolutionary search (Node-only; NOT bundled).
 *
 * A compact, CONFIGURABLE GA over the genome (genome.mjs), scored by the
 * hierarchical fitness (fitness.mjs) on a SEED SET SEPARATE from the reserved
 * validation seeds (spec §6.4). Everything is logged for traceability (§12).
 *
 * Level-1 screening (§11): fewer particles, shortened phase durations, few seeds.
 * The screening fitness must NOT be compared directly with the level-3 result
 * without normalisation (§11) — the runner marks the level in every record.
 */
import { loadSim } from '../tests/loadcore.mjs';
import { instrument } from './instrument.mjs';
import { evaluate } from './fitness.mjs';
import { GENES, rng, randomGenome, decode, mutate, crossover, diversity, describe } from './genome.mjs';
const PE = loadSim();

/* Level-1 screening configuration: same physics, cheaper run. */
export function screeningConfig(base, opts) {
  const cfg = JSON.parse(JSON.stringify(base));
  cfg.count = opts.count || 120;
  const scale = opts.durationScale || 0.4;
  ['fire', 'earth', 'air', 'water'].forEach((n) => { cfg.schedule.duration[n] = Math.max(2, Math.round(cfg.schedule.duration[n] * scale)); });
  cfg.schedule.transition = Math.min(Math.max(1, Math.round(cfg.schedule.transition * scale)),
    Math.min(cfg.schedule.duration.fire, cfg.schedule.duration.earth, cfg.schedule.duration.air, cfg.schedule.duration.water));
  const v = PE.Params.validate(cfg);
  return v.ok ? v.config : null;
}

export function evolve(opts) {
  opts = opts || {};
  const population = opts.population || 10;
  const generations = opts.generations || 6;
  const elite = Math.min(opts.elite || 2, population - 1);
  const mutRate = opts.mutRate || 0.25;
  const mutSigma = opts.mutSigma || 0.22;
  const tournament = opts.tournament || 3;
  const screeningSeeds = opts.screeningSeeds || [7, 42];
  const seed = opts.seed || 1234;
  const weights = opts.weights;
  const level = opts.level || 1;
  const r = rng(seed);
  const base = PE.Params.defaults();
  const cache = new Map();
  const log = [];
  const history = [];
  let id = 0;

  function evaluateGenome(genome) {
    const key = genome.map((x) => x.toFixed(6)).join(',');
    if (cache.has(key)) { return cache.get(key); }
    const cfg = decode(genome, base);
    let res;
    if (!cfg) { res = { valid: false, total: -Infinity, phaseScores: {}, floorsOk: false, V: 0, E: 0, T: 0, R: 0, D: 0, P: 0 }; }
    else {
      const sc = screeningConfig(cfg, opts);
      if (!sc) { res = { valid: false, total: -Infinity, phaseScores: {}, floorsOk: false }; }
      else {
        const inst = instrument(sc, screeningSeeds, { dtSample: opts.dtSample || 0.75, cycles: 2 });
        const ev = evaluate(inst, weights);
        res = { valid: true, total: ev.total, phaseScores: ev.phaseScores, floorsOk: ev.floorsOk, V: ev.V, E: ev.E, T: ev.T, R: ev.R, D: ev.D, P: ev.P, minPhase: ev.minPhase, nanFree: inst.perSeed.every((p) => !p.nan) };
      }
    }
    cache.set(key, res);
    return res;
  }

  let pop = [];
  for (let i = 0; i < population; i++) { pop.push(randomGenome(r)); }

  for (let gen = 0; gen < generations; gen++) {
    const scored = pop.map((g) => { const res = evaluateGenome(g); return { id: id++, genome: g, res }; });
    scored.sort((a, b) => b.res.total - a.res.total);
    const stats = {
      gen, best: scored[0].res.total, mean: scored.reduce((a, s) => a + (isFinite(s.res.total) ? s.res.total : 0), 0) / population,
      diversity: diversity(scored.map((s) => s.genome)), valid: scored.filter((s) => s.res.valid).length
    };
    history.push(stats);
    scored.forEach((s, rank) => log.push({
      level, gen, id: s.id, rank, valid: s.res.valid, total: isFinite(s.res.total) ? +s.res.total.toFixed(5) : null,
      phaseScores: s.res.phaseScores, floorsOk: s.res.floorsOk, minPhase: s.res.minPhase === undefined ? null : +s.res.minPhase.toFixed(4),
      genome: describe(s.genome)
    }));
    /* elitism */
    const next = scored.slice(0, elite).map((s) => s.genome.slice());
    while (next.length < population) {
      const pick = () => { let best = null; for (let t = 0; t < tournament; t++) { const c = scored[Math.floor(r() * scored.length)]; if (!best || c.res.total > best.res.total) { best = c; } } return best; };
      const pa = pick(), pb = pick();
      let child = crossover(pa.genome, pb.genome, r);
      child = mutate(child, r, mutRate, mutSigma);
      next.push(child);
    }
    pop = next;
  }
  /* final evaluation pass of the last population */
  const finalScored = pop.map((g) => ({ id: id++, genome: g, res: evaluateGenome(g) })).sort((a, b) => b.res.total - a.res.total);
  const best = finalScored[0];
  return {
    level, population, generations, screeningSeeds, genomeLength: GENES.length,
    best: { total: best.res.total, phaseScores: best.res.phaseScores, floorsOk: best.res.floorsOk, V: best.res.V, E: best.res.E, T: best.res.T, R: best.res.R, D: best.res.D, P: best.res.P, valid: best.res.valid, genome: describe(best.genome), rawGenome: best.genome },
    history, log, evaluated: cache.size
  };
}