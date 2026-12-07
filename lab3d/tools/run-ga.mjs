/* GA runs in Node (same L3.Evolve the page and the worker use).
 *
 *   node lab3d/tools/run-ga.mjs --experiment floors [--k 12]
 *   node lab3d/tools/run-ga.mjs --gens 8 --pop 16 [--seed 7] [--n 120] [--t 20] [--workers K]
 *   node lab3d/tools/run-ga.mjs --heldout <run.json>
 *   node lab3d/tools/run-ga.mjs --confirm <run.json> [--workers K]
 *
 * --workers K (K >= 2) evaluates the simulations on K worker_threads (cycle 024): the written JSON is
 * byte-identical to the serial run; only the wall time changes. Default (absent / 1) = serial.
 *
 * Writes JSON into .swhouse/cycles/evidence-017/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadL3 } from '../tests/load.mjs';
import { makeNodePool, defaultWorkers } from './pool.mjs';

const L3 = loadL3();
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const EVID = String(arg('evid', 'evidence-018'));
const OUT = path.join(ROOT, '.swhouse', 'cycles', EVID);
fs.mkdirSync(OUT, { recursive: true });

function arg(name, def) { const i = process.argv.indexOf('--' + name); if (i < 0) { return def; } const v = process.argv[i + 1]; return (v === undefined || v.startsWith('--')) ? true : v; }
const L1 = { n: 120, t: 20, seeds: [11], minCycle: 1 };
const L2 = { n: 200, t: 40, seeds: [11, 22], minCycle: 2 };
const HELD_OUT = { n: 200, t: 60, seeds: [909, 1111, 1313], minCycle: 2 };

if (arg('experiment', null) === 'floors') {
  /* Critic C3: is the level-1 screening able to discriminate at all? */
  const k = Number(arg('k', 12));
  const rows = [];
  const cands = [{ name: 'C15B', genes: L3.Genome.PRESETS.C15B }];
  for (let i = 0; i < k; i++) { cands.push({ name: 'random-' + i, genes: L3.Genome.random(4242 + i, i, 1) }); }
  for (const c of cands) {
    const r1 = L3.Fitness.evaluate(c.genes, L1);
    const row = { name: c.name, L1: { score: r1.score, floors: r1.floorsPassed, cyc: r1.vector.cycles, minPhase: r1.vector.minPhase },
      L2: null };
    if (c.name === 'C15B') {
      const r2 = L3.Fitness.evaluate(c.genes, L2);
      row.L2 = { score: r2.score, floors: r2.floorsPassed, cyc: r2.vector.cycles, minPhase: r2.vector.minPhase };
    }
    rows.push(row);
    console.log(`${c.name.padEnd(12)} L1 score=${r1.score.toFixed(3)} floors=${r1.floorsPassed ? 'SI' : 'no'} cyc=${r1.vector.cycles.toFixed(1)} minPhase=${r1.vector.minPhase.toFixed(2)}` +
      (row.L2 ? ` | L2 score=${row.L2.score.toFixed(3)} floors=${row.L2.floors ? 'SI' : 'no'} cyc=${row.L2.cyc.toFixed(1)}` : ''));
  }
  const passL1 = rows.filter((r) => r.L1.floors).length;
  console.log(`\npavimenti L1 passati: ${passL1}/${rows.length} (C15B incluso)`);
  fs.writeFileSync(path.join(OUT, 'floors-experiment.json'), JSON.stringify({ L1, L2, rows }, null, 1), 'utf8');
} else if (arg('gens', null)) {
  const sList = String(arg('seeds', '11')).split(',').map(Number);
  const cfg = { seed: Number(arg('seed', 7)), popSize: Number(arg('pop', 16)),
    fidelity: { n: Number(arg('n', 120)), t: Number(arg('t', 20)), seeds: sList, minCycle: 1 },
    validation: { n: L2.n, t: L2.t, seeds: sList.length > 1 ? sList.concat([22]).filter((v, i, a) => a.indexOf(v) === i) : L2.seeds, minCycle: 1 },
    init: String(arg('init', 'seeded')), budget: Number(arg('budget', 20000)) };
  const W = arg('workers', null) === true ? defaultWorkers() : Number(arg('workers', 1));
  const t0 = Date.now();
  const run = L3.Evolve.create(cfg);
  /* Serial = the same code with pool = null (byte-identical result, tested in tests/pool.test.mjs). */
  const made = W >= 2 ? await makeNodePool(L3, W) : null;
  try {
    await L3.Evolve.runForAsync(run, Number(arg('gens', 4)), made ? made.pool : null, function (s) {
      const h = s.history[s.history.length - 1];
      console.log(`gen ${h.gen} best=${h.best.toFixed(3)} mean=${h.mean.toFixed(3)} L${h.level} floors=${h.floorsPassed}/${cfg.popSize}` +
        (h.promotedTo ? ' PROMOSSO-L2' : '') + ` eval=${h.evaluations} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
    });
    const cmp = await L3.Evolve.compareAsync(run, HELD_OUT, made ? made.pool : null);
    if (made) { console.log(`pool: ${W} worker_threads, generazione+confronto in ${((Date.now() - t0) / 1000).toFixed(1)} s (stesso JSON del seriale)`); }
    console.log(`\nseed tenuti da parte ${HELD_OUT.seeds.join(',')}: GA ${cmp.candidate.score.toFixed(3)} contro C15B ${cmp.baseline.score.toFixed(3)} → ${cmp.improves ? 'MIGLIORA' : 'NON migliora'}`);
    console.log(`cicli (GA/base): ${cmp.candidate.vector.cycles.toFixed(1)}/${cmp.baseline.vector.cycles.toFixed(1)} · pavimenti: ${cmp.candidate.floorsPassed ? 'SI' : 'no'}/${cmp.baseline.floorsPassed ? 'SI' : 'no'}`);
    cfg.seedsTag = sList.join('-');
    const file = path.join(OUT, 'run-g' + run.gen + '-s' + cfg.seed + '-p' + cfg.popSize + '-sel' + sList.join('-') + '.json');
    fs.writeFileSync(file, JSON.stringify({ run: JSON.parse(L3.Evolve.exportRun(run)), comparison: cmp, config: cfg, heldOut: HELD_OUT }, null, 1), 'utf8');
    console.log('scritto ' + file);
  } finally { if (made) { await made.close(); } }
} else if (arg('heldout', null)) {
  const o = JSON.parse(fs.readFileSync(String(arg('heldout')), 'utf8'));
  const run = L3.Evolve.importRun(o.run);
  const cmp = L3.Evolve.compare(run, HELD_OUT);
  console.log(JSON.stringify(cmp, null, 1));
} else if (arg('confirm', null)) {
  /* Paired confirmation of a frozen candidate on seeds that were never used for selection (cycle 018, C-1702).
   * Same configuration for the candidate and for the hand-tuned baseline. */
  const source = String(arg('confirm'));
  const o = JSON.parse(fs.readFileSync(source, 'utf8'));
  const cand = (o.run && o.run.bestEver && o.run.bestEver.genes) || (o.comparison && o.comparison.candidate.genes) || o.genes;
  if (!cand) { throw new Error('no candidate genome in ' + source); }
  const seeds = String(arg('seeds', '10001,10002,10003,10004,10005,10006,10007,10008,10009,10010')).split(',').map(Number);
  const CFG = { n: Number(arg('n', 200)), t: Number(arg('t', 60)), seeds: seeds, minCycle: Number(arg('minCycle', 2)) };
  const crypto = await import('node:crypto');
  const fp = (g) => crypto.createHash('sha256').update(JSON.stringify(g)).digest('hex').slice(0, 12);
  const W = arg('workers', null) === true ? defaultWorkers() : Number(arg('workers', 1));
  const made = W >= 2 ? await makeNodePool(L3, W) : null;
  const t0 = Date.now();
  let ga, base;
  try {
    if (made) { /* the two confirmations are independent: they run together on the pool */
      [ga, base] = await Promise.all([L3.Evolve.evaluateAsync(cand, CFG, made.pool), L3.Evolve.evaluateAsync(L3.Genome.PRESETS.C15B, CFG, made.pool)]);
    } else {
      ga = L3.Fitness.evaluate(cand, CFG);
      base = L3.Fitness.evaluate(L3.Genome.PRESETS.C15B, CFG);
    }
  } finally { if (made) { await made.close(); } }
  const ms = Date.now() - t0;
  if (made) { console.log(`pool: ${W} worker_threads`); }

  const rows = ga.perSeed.map((a, i) => {
    const b = base.perSeed[i];
    return { seed: a.seed, ga: { score: a.score, cycles: a.cycles, minPhase: a.minPhase, passes: a.passes },
      base: { score: b.score, cycles: b.cycles, minPhase: b.minPhase, passes: b.passes },
      dScore: a.score - b.score, dCycles: a.cycles - b.cycles };
  });
  const eps = 1e-9;
  const wins = rows.filter((r) => r.dScore > eps).length;
  const losses = rows.filter((r) => r.dScore < -eps).length;
  const ties = rows.length - wins - losses;
  const nDec = wins + losses;
  function binomUpper(k, n, p) { /* P(X >= k) */
    let s = 0, c = 1;
    for (let i = 0; i <= n; i++) { if (i >= k) { s += c; } c = c * (n - i) / (i + 1); }
    return s / Math.pow(2, n);
  }
  const p = nDec ? binomUpper(wins, nDec, 0.5) : 1;
  const mean = (f) => rows.reduce((s, r) => s + f(r), 0) / rows.length;
  const meanGA = mean((r) => r.ga.score), meanBase = mean((r) => r.base.score);
  const cycGA = mean((r) => r.ga.cycles), cycBase = mean((r) => r.base.cycles);
  const P1 = meanGA > meanBase, P2 = cycGA > cycBase;
  const P3 = wins >= 6 && losses <= 2;
  const P4 = rows.every((r) => r.ga.passes);
  const P5 = p <= 0.05;
  const sanity = rows.every((r) => r.base.cycles > 0);
  const saturated = rows.every((r) => r.ga.cycles >= CFG.minCycle) && rows.every((r) => r.base.cycles >= CFG.minCycle);
  const verdict = (P1 && P2 && P4 && (P3 || P5)) ? 'CONFERMATO'
    : (P2 && P4) ? 'CONFERMATO PARZIALMENTE (solo il ciclo piu rapido)'
      : 'NON CONFERMATO';

  console.log(`Conferma appaiata (${source})`);
  console.log(`candidato sha256:${fp(cand)}  ·  baseline C15B sha256:${fp(L3.Genome.PRESETS.C15B)}`);
  console.log(`configurazione: n=${CFG.n} t=${CFG.t} minCycle=${CFG.minCycle} seed=${seeds.join(',')}`);
  console.log('seed   | GA punteggio cicli faseMin pav | C15B punteggio cicli faseMin pav | dPunt  dCicli');
  for (const r of rows) {
    console.log(`${r.seed} |  ${r.ga.score.toFixed(3)}  ${String(r.ga.cycles).padStart(2)}  ${r.ga.minPhase.toFixed(2)}  ${r.ga.passes ? 'si' : 'NO'}   |   ${r.base.score.toFixed(3)}  ${String(r.base.cycles).padStart(2)}  ${r.base.minPhase.toFixed(2)}  ${r.base.passes ? 'si' : 'NO'}    | ${(r.dScore >= 0 ? '+' : '') + r.dScore.toFixed(4)}  ${(r.dCycles >= 0 ? '+' : '') + r.dCycles}`);
  }
  console.log(`\nmedia punteggio: GA ${meanGA.toFixed(4)} vs C15B ${meanBase.toFixed(4)} (delta ${(meanGA - meanBase).toFixed(4)})`);
  console.log(`media cicli/60s: GA ${cycGA.toFixed(2)} vs C15B ${cycBase.toFixed(2)} (delta ${(cycGA - cycBase).toFixed(2)})`);
  console.log(`appaiato: vincite ${wins} · pareggi ${ties} · sconfitte ${losses}  (su ${rows.length}) · test del segno p=${p.toFixed(4)}`);
  console.log(`P1 punteggio=${P1}  P2 cicli=${P2}  P3 dominio=${P3}  P4 pavimenti=${P4}  P5 segno=${P5}`);
  console.log(`sanita': C15B chiude almeno un ciclo su tutti i seed = ${sanity}`);
  console.log(`saturazione dei cicli (entrambi >= minCycle su tutti i seed) = ${saturated}`);
  console.log(`costo: ${(ms / 1000).toFixed(1)} s per ${rows.length * 2} simulazioni (${(ms / rows.length / 2).toFixed(0)} ms per simulazione)`);
  console.log(`\nVERDETTO: ${verdict}`);
  const out = { source: source, candidate: { sha256: fp(cand), genes: cand }, baseline: { sha256: fp(L3.Genome.PRESETS.C15B), genes: L3.Genome.PRESETS.C15B },
    config: CFG, rows: rows, aggregates: { meanScoreGA: meanGA, meanScoreBase: meanBase, deltaScore: meanGA - meanBase,
      meanCyclesGA: cycGA, meanCyclesBase: cycBase, deltaCycles: cycGA - cycBase, wins: wins, ties: ties, losses: losses, signTestP: p },
    criteria: { P1: P1, P2: P2, P3: P3, P4: P4, P5: P5 }, sanity: sanity, cyclesSaturated: saturated,
    verdict: verdict, costMs: ms, engine: L3.ENGINE_VERSION, observer: L3.Observer.configHash(), fitness: L3.Fitness.configHash() };
  fs.writeFileSync(path.join(OUT, 'confirm.json'), JSON.stringify(out, null, 1), 'utf8');
  console.log('scritto ' + path.join(OUT, 'confirm.json'));
} else { console.log('uso: --experiment floors | --gens N --pop M [--workers K] | --heldout run.json | --confirm run.json [--seeds a,b,c] [--workers K]'); }
