/* Lab3D server — conformance vector generator.
 *
 *   node lab3d/server/tools/gen-vectors.mjs [out.json]
 *
 * Runs the FROZEN JavaScript reference (lab3d/src, the same files the page loads) and writes golden
 * vectors that the PHP port (lab3d/server/src) must reproduce byte for byte:
 *
 *   rng           unit()/gauss() on varied seeds, indices and channels (integer-hash equivalence)
 *   genomeRandom  Genome.random() for levels 1 and 2
 *   combine       Fitness.combine() over synthetic per-seed results (aggregation equivalence)
 *   replays       full GA runs: config + fitness oracle (the cache) + the expected GA state.
 *                 A replay also proves operator equivalence: if any genetic decision in PHP differed,
 *                 the genome it asks for would differ from the reference cache key -> a cache MISS.
 *
 * Reproduces exactly what the PHP test consumes; no randomness beyond the frozen reference itself.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadL3 } from '../../tests/load.mjs';

const L3 = loadL3();
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');            // lab3d/server/tools -> repo root
const OUT = process.argv[2] || path.join(HERE, '..', 'tests', 'golden.json');
const EVID = path.join(ROOT, '.swhouse', 'cycles', 'evidence-024-parallel', 'run-g4-s7-p16-sel11.json');

/* Canonical JSON (keys sorted, -0 normalised) used as the equality string on both sides. */
function canon(v) {
  if (Array.isArray(v)) { return v.map(canon); }
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v).sort()) { o[k] = canon(v[k]); } return o; }
  if (typeof v === 'number' && Object.is(v, -0)) { return 0; }
  return v;
}
const canonStr = (v) => JSON.stringify(canon(v));

/* --- rng --- */
const RNG_N = 20000, GENOME_N = 12000, COMBINE_N = 1500;
const rng = [];
const rngCases = [];
for (let i = 0; i < RNG_N; i++) { rngCases.push([(i * 2654435761) >>> 0, i * 13 - 7, i * 29 + 11]); }
rngCases.push([0, 0, 0], [4294967295, 4294967295, 4294967295], [1, -1, -1], [2147483647, -2147483648, 2147483647], [-7, 123456789, -987654321]);
for (const [seed, a, b] of rngCases) {
  rng.push({ seed, a, b, unit: L3.Rng.unit(seed, a, b), gauss: L3.Rng.gauss(seed, a, b) });
}

/* --- genome.random --- */
const genomeRandom = [];
for (let i = 0; i < GENOME_N; i++) {
  const seed = i * 7 + 1;
  const idx = [i, 500 + i, 900000 + i * 32, 7919 + i][i % 4];
  const level = i % 3 === 0 ? 2 : 1;
  genomeRandom.push({ seed, idx, level, genes: L3.Genome.random(seed, idx, level) });
}

/* --- fitness.combine over synthetic per-seed results --- */
function lcg(s) { return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const combine = [];
for (let i = 0; i < COMBINE_N; i++) {
  const rnd = lcg(1000 + i);
  const nseeds = 1 + (i % 3);
  const seeds = [];
  for (let s = 0; s < nseeds; s++) { seeds.push(11 + s * 11 + i); }
  const perSeed = seeds.map((sd, j) => ({
    seed: sd, raw: rnd(), score: rnd(), factor: rnd(), violations: (i + j) % 4,
    phase: { F: rnd(), T: rnd(), A: rnd(), W: rnd() }, minPhase: rnd(), cycles: Math.floor(rnd() * 5),
    chain: Math.floor(rnd() * 5), seq: 'FTAWFTA', transitions: 3, correct: 2, regularity: rnd(),
    cascade: rnd(), flags: { invalid: false, frozen: false, rigid: false, monopoly: false, nan: 0, outside: 0, clamps: 0 },
    bonds: 7, meanSpeed: rnd(), tailSpeed: rnd(), floorsPassed: (i + j) % 2 === 0,
  }));
  const cfg = { n: 120, t: 20, seeds, minCycle: 1 };
  combine.push({ perSeed, cfg, expected: L3.Fitness.combine(perSeed, cfg) });
}

/* --- replays --- */
function gaFields(exp) {
  /* `cache` is deliberately EXCLUDED: the PHP side only ever inserts oracle values into its cache, so
   * comparing it back would be tautological. Divergence is caught by the cache-MISS check instead
   * (a different genome -> a different key -> no oracle entry -> the replay throws). */
  return { version: exp.version, config: exp.config, gen: exp.gen, evaluations: exp.evaluations, level: exp.level,
    reinjected: exp.reinjected, stall: exp.stall, pop: exp.pop, history: exp.history, archive: exp.archive,
    bestEver: exp.bestEver, stopped: exp.stopped };
}
function makeReplay(name, cfg, gens) {
  const run = L3.Evolve.create(cfg);
  for (let i = 0; i < gens; i++) {
    if (run.stopped) { break; }
    if (run.evaluations >= run.config.budget) { run.stopped = 'budget'; break; }
    L3.Evolve.step(run);
  }
  const exp = JSON.parse(L3.Evolve.exportRun(run));
  return { name, config: exp.config, gens: exp.gen, oracle: exp.cache, expected: canonStr(gaFields(exp)),
    summary: { gen: exp.gen, level: exp.level, stall: exp.stall, reinjected: exp.reinjected, evaluations: exp.evaluations, archive: exp.archive.length } };
}

const replays = [];

/* A: the recorded cycle-024 golden run (real fitness, level 1, 4 generations). */
{
  const rec = JSON.parse(fs.readFileSync(EVID, 'utf8'));
  const run = rec.run;
  replays.push({ name: 'evidence-024 run-g4-s7-p16-sel11', config: run.config, gens: run.gen, oracle: run.cache,
    expected: canonStr(gaFields(run)),
    summary: { gen: run.gen, level: run.level, stall: run.stall, reinjected: run.reinjected, evaluations: run.evaluations, archive: run.archive.length } });
}

/* B: immediate level promotion (levelUpGens 1) + archive pruning -> exercises promote() and the
 *    archive/genes aliasing that PHP must reproduce with objects. */
replays.push(makeReplay('promote+prune', {
  seed: 4242, popSize: 8, elite: 2, tournament: 3, mutRate: 0.45, mutSigma: 0.12, bigJump: 0.05,
  crossoverBias: 0.5, stallGens: 99, reinject: 2, levelUpGens: 1, level: 1, budget: 20000, archiveMax: 6,
  init: 'random', initJitter: 0.08, initRandom: 2,
  fidelity: { n: 48, t: 8, seeds: [11], minCycle: 1 },
  validation: { n: 60, t: 12, seeds: [11, 22], minCycle: 1 }, topK: 2,
}, 10));

/* C: aggressive re-injection (stallGens 1), level 1 -> exercises re-injection and the diversity path. */
replays.push(makeReplay('reinject', {
  seed: 909, popSize: 8, elite: 2, tournament: 3, mutRate: 0.3, mutSigma: 0.08, bigJump: 0.04,
  crossoverBias: 0.5, stallGens: 1, reinject: 3, levelUpGens: 99, level: 1, budget: 20000, archiveMax: 24,
  init: 'seeded', initJitter: 0.08, initRandom: 2,
  fidelity: { n: 48, t: 8, seeds: [11], minCycle: 1 },
  validation: { n: 60, t: 12, seeds: [11, 22], minCycle: 1 }, topK: 2,
}, 10));

/* D: mixed - promotion and re-injection together, seeded + jittered initial population. */
replays.push(makeReplay('mixed', {
  seed: 31, popSize: 10, elite: 3, tournament: 2, mutRate: 0.35, mutSigma: 0.1, bigJump: 0.06,
  crossoverBias: 0.6, stallGens: 2, reinject: 2, levelUpGens: 2, level: 1, budget: 20000, archiveMax: 8,
  init: 'seeded', initJitter: 0.12, initRandom: 3,
  fidelity: { n: 48, t: 8, seeds: [11, 22], minCycle: 1 },
  validation: { n: 60, t: 12, seeds: [11, 22], minCycle: 2 }, topK: 2,
}, 14));

/* E: a SINGLE generation that promotes at the end. The Pareto archive is filled BEFORE promote(), and
 *    the archive holds the SAME gene object as the population individual: promote() mutating those
 *    genes in place must be visible in the exported archive. This is the vector that pins down the
 *    object/reference fidelity of the PHP port (an associative-array port, or a deep copy, fails here). */
replays.push(makeReplay('promote aliasing (1 generation)', {
  seed: 2024, popSize: 6, elite: 2, tournament: 3, mutRate: 0.3, mutSigma: 0.08, bigJump: 0.04,
  crossoverBias: 0.5, stallGens: 99, reinject: 3, levelUpGens: 1, level: 1, budget: 20000, archiveMax: 24,
  init: 'seeded', initJitter: 0.08, initRandom: 2,
  fidelity: { n: 48, t: 8, seeds: [11], minCycle: 1 },
  validation: { n: 60, t: 12, seeds: [11, 22], minCycle: 1 }, topK: 2,
}, 1));

/* Synthetic replays: the fitness oracle is generated from a hash of the cache key instead of the
 * physics. The GA logic (selection, archive, promotion, re-injection, pruning) runs identically and
 * far cheaper, and because the vectors are diverse these replays specifically exercise the Pareto
 * archive and its pruning. The oracle is materialised so the PHP side consumes exactly the same map. */
function h32(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; } return h >>> 0; }
function synthResult(key) {
  /* Only the fields the GA reads and re-exports: score, vector, perSeed, floorsPassed, evaluations.
   * Both sides consume the same shape, so it stays a valid oracle while keeping the fixture small. */
  const rnd = (n) => (h32(key + '~' + n) / 4294967296);
  const seeds = (key.split('#')[1] || '').split('|')[2].split(',').length;
  const cycles = Math.floor(rnd(1) * 4), minPhase = rnd(2), robustness = rnd(3), cascade = rnd(4);
  const score = rnd(5);
  const perSeed = [];
  for (let s = 0; s < seeds; s++) {
    perSeed.push({ seed: 11 + s * 11, score: rnd(20 + s), cycles, minPhase, passes: rnd(40 + s) < 0.5 });
  }
  return { score, vector: { cycles, minPhase, robustness, cascade }, perSeed, floorsPassed: perSeed.every((p) => p.passes), evaluations: seeds };
}
function makeSyntheticReplay(name, cfg, gens) {
  const run = L3.Evolve.create(cfg);
  const oracle = {};
  run.pre = new Proxy(oracle, { get(t, k) { if (typeof k === 'string' && !(k in t)) { t[k] = synthResult(k); } return t[k]; } });
  for (let i = 0; i < gens; i++) {
    if (run.stopped) { break; }
    if (run.evaluations >= run.config.budget) { run.stopped = 'budget'; break; }
    L3.Evolve.step(run);
  }
  delete run.pre;
  const exp = JSON.parse(L3.Evolve.exportRun(run));
  return { name, config: exp.config, gens: exp.gen, oracle, expected: canonStr(gaFields(exp)),
    summary: { gen: exp.gen, level: exp.level, stall: exp.stall, reinjected: exp.reinjected, evaluations: exp.evaluations, archive: exp.archive.length } };
}
replays.push(makeSyntheticReplay('synthetic archive pruning', {
  seed: 7, popSize: 8, elite: 2, tournament: 3, mutRate: 0.4, mutSigma: 0.1, bigJump: 0.05,
  crossoverBias: 0.5, stallGens: 99, reinject: 2, levelUpGens: 99, level: 1, budget: 20000, archiveMax: 2,
  init: 'random', initJitter: 0.08, initRandom: 2,
  fidelity: { n: 48, t: 8, seeds: [11], minCycle: 1 },
  validation: { n: 60, t: 12, seeds: [11, 22], minCycle: 1 }, topK: 2,
}, 12));
replays.push(makeSyntheticReplay('synthetic promotion + re-injection', {
  seed: 55, popSize: 10, elite: 3, tournament: 2, mutRate: 0.5, mutSigma: 0.12, bigJump: 0.08,
  crossoverBias: 0.6, stallGens: 2, reinject: 3, levelUpGens: 2, level: 1, budget: 20000, archiveMax: 4,
  init: 'seeded', initJitter: 0.1, initRandom: 3,
  fidelity: { n: 48, t: 8, seeds: [11, 22], minCycle: 1 },
  validation: { n: 60, t: 12, seeds: [11, 22], minCycle: 2 }, topK: 3,
}, 16));

/* Long synthetic run: ~700 generations x 16 individuals. This invokes crossover/mutate/tournament
 * tens of thousands of times and promotes to L2 immediately, so it is the operator-level fuzz for the
 * heavy GA path (each divergence would surface as a cache miss long before the final state). */
replays.push(makeSyntheticReplay('synthetic long (700 gens, L2)', {
  seed: 1234, popSize: 16, elite: 2, tournament: 3, mutRate: 0.4, mutSigma: 0.1, bigJump: 0.05,
  crossoverBias: 0.5, stallGens: 3, reinject: 3, levelUpGens: 1, level: 1, budget: 100000000, archiveMax: 12,
  init: 'random', initJitter: 0.08, initRandom: 2,
  fidelity: { n: 48, t: 8, seeds: [11], minCycle: 1 },
  validation: { n: 60, t: 12, seeds: [11, 22], minCycle: 1 }, topK: 2,
}, 700));

const golden = {
  schema: 'lab3d-server-conformance/1',
  meta: { engine: L3.ENGINE_VERSION, observer: L3.Observer.configHash(), fitness: L3.Fitness.configHash(), ga: L3.Evolve.VERSION },
  rng, genomeRandom, combine, replays,
};
fs.writeFileSync(OUT, JSON.stringify(golden), 'utf8');   // compact: the fixture is large and generated
const kb = (fs.statSync(OUT).size / 1024).toFixed(0);
console.log(`wrote ${OUT} (${kb} KB) · engine ${golden.meta.engine} · fitness ${golden.meta.fitness}`);
for (const r of replays) { console.log(`  replay "${r.name}": gens=${r.summary.gen} level=${r.summary.level} stall=${r.summary.stall} reinj=${r.summary.reinjected} eval=${r.summary.evaluations} archive=${r.summary.archive} cache=${Object.keys(r.oracle).length}`); }
