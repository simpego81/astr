/* Particle Elements — M3 genome (Node-only; NOT bundled into the page).
 *
 * A genome is a COMPLETE model parameter set (spec §6.1), but we optimise a
 * PROGRESSIVE SUBSET (§6.5): block 1 (force balance / damping / interaction) and
 * the most influential bond parameters. Rendering and video direction are NOT in
 * the genome (§6.2) — they cannot mask a bad dynamic.
 *
 * Bounds come from the approved schema (params.js); dependencies are enforced in
 * decode() so a physically impossible candidate is REPAIRED, not silently kept:
 *   - kAtt <= 0.55 * kRep        (anti-collapse, M0-09)
 *   - rForm in [r0, rc]          (formation must reach the neighbour scan)
 * The returned config is validated; decode() returns null for an unrecoverable
 * candidate so the caller can count it as invalid.
 */
import { loadSim } from '../tests/loadcore.mjs';
const PE = loadSim();

const NAMES = ['fire', 'earth', 'air', 'water'];
const GLOBAL_GENES = [
  { id: 'r0', min: 0.8, max: 2.0 },
  { id: 'rForm', min: 0.8, max: 5.0 },
  { id: 'wallK', min: 20, max: 200 }
];
const PHASE_GENES = [
  { id: 'kRep', min: 12, max: 40 },
  { id: 'kAtt', min: 0, max: 33 },
  { id: 'damping', min: 0.1, max: 8 },
  { id: 'noise', min: 0, max: 10 },
  { id: 'bondForm', min: 0, max: 30 },
  { id: 'bondK', min: 0, max: 300 },
  { id: 'bondBreak', min: 0.05, max: 1.5 }
];

/* Flat gene descriptors: id, scope, bounds. The order is the genome order. */
export const GENES = (() => {
  const g = GLOBAL_GENES.map((x) => ({ id: x.id, scope: 'global', min: x.min, max: x.max }));
  NAMES.forEach((name) => PHASE_GENES.forEach((x) => g.push({ id: x.id, scope: 'phase', phase: name, min: x.min, max: x.max })));
  return g;
})();

/* Small, explicit, seeded PRNG (independent of the simulation RNG). */
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return function () { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const gauss = (r) => { let u = 0, v = 0; while (u === 0) { u = r(); } while (v === 0) { v = r(); } return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

export function encode(cfg) {
  return GENES.map((g) => (g.scope === 'global' ? cfg[g.id] : cfg.phases[g.phase][g.id]));
}

export function randomGenome(r) {
  return GENES.map((g) => g.min + (g.max - g.min) * r());
}

/* Repair + materialise a candidate config. Returns a validated config or null. */
export function decode(genome, base) {
  const cfg = base ? JSON.parse(JSON.stringify(base)) : PE.Params.defaults();
  GENES.forEach((g, i) => {
    if (!Number.isFinite(genome[i])) { return; }
    const v = Math.min(g.max, Math.max(g.min, genome[i]));
    if (g.scope === 'global') { cfg[g.id] = v; } else { cfg.phases[g.phase][g.id] = v; }
  });
  /* dependencies */
  NAMES.forEach((n) => { const ph = cfg.phases[n]; ph.kAtt = Math.min(ph.kAtt, 0.55 * ph.kRep); });
  cfg.rForm = Math.min(Math.max(cfg.rForm, cfg.r0), cfg.rc);
  const v = PE.Params.validate(cfg);
  return v.ok ? v.config : null;
}

export function mutate(genome, r, rate, sigma) {
  return genome.map((x, i) => {
    if (r() > rate) { return x; }
    const g = GENES[i];
    return Math.min(g.max, Math.max(g.min, x + gauss(r) * sigma * (g.max - g.min)));
  });
}

export function crossover(a, b, r) {
  const cut = Math.floor(r() * a.length);
  return a.slice(0, cut).concat(b.slice(cut));
}

/* Mean normalised gene-space distance (population diversity indicator). */
export function diversity(pop) {
  if (pop.length < 2) { return 0; }
  let sum = 0, cnt = 0;
  for (let i = 0; i < pop.length; i++) {
    for (let j = i + 1; j < pop.length; j++) {
      let d = 0;
      for (let k = 0; k < GENES.length; k++) { const g = GENES[k]; d += Math.abs(pop[i][k] - pop[j][k]) / (g.max - g.min); }
      sum += d / GENES.length; cnt++;
    }
  }
  return cnt ? sum / cnt : 0;
}

export function describe(genome) {
  const out = {};
  GENES.forEach((g, i) => { const key = g.scope === 'global' ? g.id : g.phase + '.' + g.id; out[key] = +genome[i].toFixed(3); });
  return out;
}

export { NAMES };