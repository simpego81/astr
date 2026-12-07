/* Manual existence probe: node lab3d/tools/probe.mjs [--seeds 1,2,3] [--t 60] [--n 200] [--box 12] [gene=value ...]
 * Prints, per seed: compressed dwell sequence, full cycles, best chain, cascade, counters, timing. */
import { loadL3 } from '../tests/load.mjs';
const L3 = loadL3();

const args = process.argv.slice(2);
const opt = { seeds: '1,2,3', t: 60, n: 200, box: 12, trace: 0 };
const genes = L3.Genome.defaults();
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a.startsWith('--')) { opt[a.slice(2)] = args[++i]; continue; }
  const [k, v] = a.split('=');
  genes[k] = Number(v);
}
const seeds = String(opt.seeds).split(',').map(Number);
const out = [];
for (const seed of seeds) {
  const t0 = performance.now();
  const e = new L3.Engine(genes, { seed, n: Number(opt.n), box: Number(opt.box) });
  const r = L3.Observer.observe(e, Number(opt.t));
  const ms = performance.now() - t0;
  const frac = (q) => Math.max(...r.frames.map((f) => f[q])).toFixed(2);
  console.log(`seed ${seed}: cycles=${r.cycles.full} chain=${r.cycles.bestChain} seq=${r.cycles.seq.slice(0, 80)} ` +
    `maxF/T/A/W=${frac('F')}/${frac('T')}/${frac('A')}/${frac('W')} casc=${r.cascade.frac.toFixed(2)}(${r.cascade.n}) ` +
    `clamps=${r.counters.clamps} nan=${r.counters.nan} ms/s=${(ms / Number(opt.t)).toFixed(1)}`);
  if (Number(opt.trace)) {
    const tr = Number(opt.trace);
    for (let k = 0; k < r.frames.length; k += tr) {
      const f = r.frames[k];
      console.log(`  t=${(k * 0.1 + 0.1).toFixed(1)} ${f.label} F${f.F.toFixed(2)} T${f.T.toFixed(2)} A${f.A.toFixed(2)} W${f.W.toFixed(2)} ke=${f.ke.toFixed(2)} bonds=${f.bonds}`);
    }
  }
  out.push({ seed, cycles: r.cycles, cascade: r.cascade, counters: r.counters, msPerSimSecond: ms / Number(opt.t) });
}
console.log('genes=' + JSON.stringify(genes));
console.log('observer=' + L3.Observer.configHash());
