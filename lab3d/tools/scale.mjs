/* Lab3D — scale robustness measurement (cycle 019, C-1805/C-1603).
 *
 * Measures the emergence of the cycle with the FROZEN observer (704f3459) at different particle counts
 * and at different densities. It deliberately does NOT use L3.Fitness: the fitness hard-codes
 * box = 12*cbrt(n/200) (density of the project) and its composite score confuses "the cycle exists"
 * with "how regular it is". Here the raw components are reported, and the density is a free parameter.
 *
 *   node lab3d/tools/scale.mjs --group all [--evid evidence-019] [--t 60] [--seeds 20001,20002,20003]
 *   node lab3d/tools/scale.mjs --n 500 --dens 0.8 --tag my [--genes C15B|run.json] [--fitness]
 *
 * box = 12 * cbrt(n/200) * densFactor   (densFactor 1 = the density of the project)
 * density = n / box^3 ; bonds per particle and mean degree are reported as validity controls.
 *
 * Groups (declared in the cycle Step 1/3):
 *   A  S1/S2 : C15B at n = 500, 800, 1000, density 1
 *   B  S3    : C15B at n = 500, density x0.8 and x1.25
 *   C  S5    : the GA candidate at n = 500, density 1
 *   D  control: C15B at n = 200, density 1 (the tool must see the cycle where it is already proven)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadL3 } from '../tests/load.mjs';

const L3 = loadL3();
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const O = L3.Observer;

function arg(name, def) { const i = process.argv.indexOf('--' + name); if (i < 0) { return def; } const v = process.argv[i + 1]; return (v === undefined || v.startsWith('--')) ? true : v; }

const EVID = String(arg('evid', 'evidence-019'));
const OUT = path.join(ROOT, '.swhouse', 'cycles', EVID);
fs.mkdirSync(OUT, { recursive: true });
const T = Number(arg('t', 60));
const SEEDS = String(arg('seeds', '20001,20002,20003')).split(',').map(Number);
const GA_RUN = path.join(ROOT, '.swhouse', 'cycles', 'evidence-017', 'run-g6-s7-p16-sel11-22.json');
const boxFor = (n, dens) => 12 * Math.cbrt(n / 200) * dens;

function genomeOf(spec) {
  if (!spec || spec === 'C15B') { return { name: 'C15B', genes: L3.Genome.PRESETS.C15B }; }
  const o = JSON.parse(fs.readFileSync(spec, 'utf8'));
  const g = (o.run && o.run.bestEver && o.run.bestEver.genes) || (o.comparison && o.comparison.candidate.genes) || o.genes;
  if (!g) { throw new Error('no genome in ' + spec); }
  return { name: 'GA-candidate', genes: g };
}

/* One run: raw measurement with the frozen observer. */
function runOne(genes, n, dens, seed) {
  const box = boxFor(n, dens);
  const eng = new L3.Engine(genes, { seed: seed, n: n, box: box });
  const labels = [], frames = [];
  const dt = eng.opts.dt, steps = Math.round(T / dt);
  let next = 0, degSum = 0, degSamples = 0, bondsSum = 0, keMax = 0, keFireSum = 0, keFireN = 0, outside = 0, tailFrom = Math.floor(steps * 0.66);
  const t0 = Date.now();
  for (let s = 0; s < steps; s++) {
    eng.substep();
    const t = eng.step * dt;
    if (t + 1e-9 >= next) {
      const fr = O.sample(eng);
      labels.push(fr.label); frames.push(fr); next += O.CONFIG.sampleEvery;
      let d = 0;
      for (let i = 0; i < n; i++) { d += eng.deg[i]; }
      degSum += d / n; bondsSum += eng.bondCount() / n; degSamples++;
      if (fr.ke > keMax) { keMax = fr.ke; }
      if (fr.label === 'F') { keFireSum += fr.ke; keFireN++; }
    }
    if (s >= tailFrom) {
      for (let i = 0; i < n; i++) {
        const x = eng.x[i], y = eng.y[i], z = eng.z[i];
        if (x < -1e-6 || x > box + 1e-6 || y < -1e-6 || y > box + 1e-6 || z < -1e-6 || z > box + 1e-6) { outside++; }
      }
    }
  }
  const ms = Date.now() - t0;
  const runs = O.dwells(labels), cyc = O.cycles(runs);
  const occ = { F: 0, T: 0, A: 0, W: 0, '-': 0 };
  for (const l of labels) { occ[l] = (occ[l] || 0) + 1; }
  const seen = Object.keys(occ).filter((k) => k !== '-' && occ[k] > 0);
  const fireStarts = runs.filter((r) => r.label === 'F').map((r) => r.start * O.CONFIG.sampleEvery);
  const periods = [];
  for (let k = 1; k < fireStarts.length; k++) { periods.push(fireStarts[k] - fireStarts[k - 1]); }
  const mean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  return {
    n: n, densFactor: dens, box: +box.toFixed(4), density: +(n / (box * box * box)).toFixed(5), seed: seed, t: T,
    cycles: cyc.full, bestChain: cyc.bestChain, seq: cyc.seq.slice(0, 40), seqLen: cyc.seq.length,
    labelsSeen: seen.join(''), missingLabels: 'FTAW'.split('').filter((q) => seen.indexOf(q) < 0).join(''),
    occupancy: { F: +(occ.F / labels.length).toFixed(3), T: +(occ.T / labels.length).toFixed(3), A: +(occ.A / labels.length).toFixed(3), W: +(occ.W / labels.length).toFixed(3), none: +((occ['-'] || 0) / labels.length).toFixed(3) },
    meanDegree: +(degSum / Math.max(1, degSamples)).toFixed(3), bondsPerParticle: +(bondsSum / Math.max(1, degSamples)).toFixed(3),
    keMax: +keMax.toFixed(1), keMeanFire: keFireN ? +(keFireSum / keFireN).toFixed(1) : null,
    period: periods.length ? +mean(periods).toFixed(2) : null, periodsN: periods.length,
    nan: eng.counters.nan, clamps: eng.counters.clamps, wallHits: eng.counters.wallHits, discharges: eng.counters.discharges,
    outside: outside, msPerSimSecond: +(ms / T).toFixed(0), observer: O.configHash()
  };
}

const GROUPS = {
  A: () => support([500, 800, 1000], [1], genomeOf('C15B')),
  B: () => support([500], [0.8, 1.25], genomeOf('C15B')),
  C: () => support([500], [1], genomeOf(GA_RUN)),
  D: () => support([200], [1], genomeOf('C15B'))
};
function support(ns, denss, gen) {
  const rows = [];
  for (const n of ns) { for (const d of denss) { for (const s of SEEDS) { rows.push(runOne(gen.genes, n, d, s)); } } }
  return { genome: gen.name, rows: rows };
}

function group(spec) {
  const g = support(
    String(arg('n', spec.n)).split(',').map(Number),
    String(arg('dens', spec.d)).split(',').map(Number),
    genomeOf(String(arg('genes', spec.genes)))
  );
  g.tag = spec.tag;
  return g;
}

const want = String(arg('group', 'all'));
const results = {};
const plans = {
  A: { tag: 'A', n: '500,800,1000', d: '1', genes: 'C15B' },
  B: { tag: 'B', n: '500', d: '0.8,1.25', genes: 'C15B' },
  C: { tag: 'C', n: '500', d: '1', genes: GA_RUN },
  D: { tag: 'D', n: '200', d: '1', genes: 'C15B' }
};
const todo = want === 'all' ? ['A', 'B', 'C', 'D'] : [want.toUpperCase()];
for (const k of todo) {
  const res = group(plans[k]);
  results[k] = res;
  const file = path.join(OUT, 'scale-' + k + '.json');
  fs.writeFileSync(file, JSON.stringify(res, null, 1), 'utf8');
  console.log(`\n== gruppo ${k} (${res.genome}) ==`);
  console.log('   n | dens | box   | seed  | cicli | catena | periodo | grado | leg/p | keMax | clamps | nan | fuori | etichette | ms/s');
  for (const r of res.rows) {
    console.log(`  ${String(r.n).padStart(4)} | ${r.densFactor.toFixed(2)} | ${r.box.toFixed(2).padStart(5)} | ${r.seed} | ${String(r.cycles).padStart(5)} | ${String(r.bestChain).padStart(6)} | ${String(r.period === null ? '-' : r.period).padStart(7)} | ${r.meanDegree.toFixed(1).padStart(5)} | ${r.bondsPerParticle.toFixed(2).padStart(5)} | ${String(r.keMax).padStart(5)} | ${String(r.clamps).padStart(6)} | ${String(r.nan).padStart(3)} | ${String(r.outside).padStart(5)} | ${r.labelsSeen.padEnd(4)}${r.missingLabels ? ' (manca ' + r.missingLabels + ')' : ''} | ${r.msPerSimSecond}`);
  }
  console.log('   scritto ' + file);
}
fs.writeFileSync(path.join(OUT, 'scale-all.json'), JSON.stringify({ t: T, seeds: SEEDS, groups: results }, null, 1), 'utf8');
console.log('\nscritto ' + path.join(OUT, 'scale-all.json'));
