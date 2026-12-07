/* Lab3D — live view policy test (cycle 020, D-019-LIVE). The policy is pure (src/ui/live-view.js,
 * DOM-free): it is exercised here on REAL L3.Evolve summaries plus synthetic ones for the rare
 * branches (null best at gen>0 after the promotion, belowBestEver, import resume).
 * Run: node lab3d/tests/live-view.test.mjs */
import { loadL3, makeSuite } from './load.mjs';

const L3 = loadL3();
const { ok, report } = makeSuite('lab3d live-view');

const CFG = { seed: 7, popSize: 4, fidelity: { n: 60, t: 8, seeds: [11], minCycle: 1 },
  validation: { n: 60, t: 8, seeds: [11], minCycle: 1 } };

/* --- 1. apply: the decision carries the generation best, byte-identical, with gen/score/level (AC-1) --- */
const run = L3.Evolve.create(CFG);
L3.Evolve.runFor(run, 2);
const s2 = L3.Evolve.summary(run);
const dA = L3.LiveView.decide(s2, { mode: 'armato', paused: false, lastGen: null });
ok('live: apply on an armed view with a scored best', dA.action === 'apply', dA.action);
ok('live: the applied genes are the generation best, byte-identical', JSON.stringify(dA.genes) === JSON.stringify(s2.best.genes));
ok('live: the decision carries gen, score and level', dA.gen === s2.gen && dA.score === s2.best.score && dA.level === s2.level,
  'gen=' + dA.gen + ' score=' + dA.score + ' level=' + dA.level);

/* --- 2. A-3: the payload is a frozen deep copy — mutating the run later does not mutate the decision --- */
const dAjson = JSON.stringify(dA.genes);
run.pop.forEach(function (p) { p.genes.kBond = 0.5; }); /* like promote() would: in-place mutation */
ok('live: the decision genes are a deep copy, immune to later in-place mutation (A-3/DEC-3)', JSON.stringify(dA.genes) === dAjson);

/* --- 3. ignore: not armed (off and sospeso) --- */
ok('live: ignore when the view is off', L3.LiveView.decide(s2, { mode: 'off', paused: false, lastGen: null }).action === 'ignore');
ok('live: ignore when the view is suspended', L3.LiveView.decide(s2, { mode: 'sospeso', paused: false, lastGen: null }).action === 'ignore');

/* --- 4. ignore: best == null at gen 0 (real 'started' summary of a fresh run) --- */
const s0 = L3.Evolve.summary(L3.Evolve.create(CFG));
ok('live: a fresh run has best == null at gen 0 (DEC-1a)', s0.best === null);
ok('live: ignore when best is null at gen 0', L3.LiveView.decide(s0, { mode: 'armato', paused: false, lastGen: null }).action === 'ignore');

/* --- 5. A-2: best == null can also happen at gen > 0 (window after the L1->L2 promotion) --- */
const sProm = { gen: 5, level: 2, best: null, bestEver: { gen: 3, score: 0.9 }, history: [] };
const dProm = L3.LiveView.decide(sProm, { mode: 'armato', paused: false, lastGen: null });
ok('live: ignore when best is null at gen > 0 (post-promotion window, A-2)', dProm.action === 'ignore', dProm.reason);

/* --- 6. dedup: a generation already shown (or an older one) is ignored --- */
ok('live: ignore the same generation twice (the duplicate message)', L3.LiveView.decide(s2, { mode: 'armato', paused: false, lastGen: s2.gen }).action === 'ignore');
ok('live: ignore an older generation (run boundary without reset)', L3.LiveView.decide(s2, { mode: 'armato', paused: false, lastGen: s2.gen + 1 }).action === 'ignore');

/* --- 7. defer on pause, with a frozen payload (DEC-4: the user's pause wins) --- */
const dP = L3.LiveView.decide(s2, { mode: 'armato', paused: true, lastGen: null });
const dPjson = JSON.stringify(dP.genes);
run.pop.forEach(function (p) { p.genes.kRep = 100; });
ok('live: defer while the scene is paused', dP.action === 'defer', dP.action);
ok('live: the deferred payload is a deep copy too (survives later mutations)', JSON.stringify(dP.genes) === dPjson);

/* --- 8. belowBestEver (honest dip) and level propagation (synthetic, post-promotion shape) --- */
const sDip = { gen: 6, level: 2, best: { genes: s2.best.genes, score: 0.4 }, bestEver: { gen: 2, score: 0.9 } };
const dDip = L3.LiveView.decide(sDip, { mode: 'armato', paused: false, lastGen: null });
ok('live: belowBestEver is flagged when the generation best is under the record', dDip.action === 'apply' && dDip.belowBestEver === true);
ok('live: the level travels with the decision (L2 not read as a regression)', dDip.level === 2);
const sEq = { gen: 6, level: 2, best: { genes: s2.best.genes, score: 0.9 }, bestEver: { gen: 2, score: 0.9 } };
ok('live: no flag when the best matches the record', L3.LiveView.decide(sEq, { mode: 'armato', paused: false, lastGen: null }).belowBestEver === false);

/* --- 9. DEC-1b: an IMPORTED run summary has a scored best -> apply on resume (verified novel claim) --- */
const run2 = L3.Evolve.create(CFG);
L3.Evolve.runFor(run2, 1);
const imp = L3.Evolve.importRun(L3.Evolve.exportRun(run2));
const sImp = L3.Evolve.summary(imp);
const dImp = L3.LiveView.decide(sImp, { mode: 'armato', paused: false, lastGen: null }); /* fresh resets lastGen (caller) */
ok('live: an imported run has a scored best (resume apply is feasible)', sImp.best !== null && sImp.best.score !== null, 'gen=' + sImp.gen);
ok('live: apply the imported best on resume (DEC-1b), byte-identical genes',
  dImp.action === 'apply' && JSON.stringify(dImp.genes) === JSON.stringify(sImp.best.genes));
/* the stale lastGen of a PREVIOUS run must not mute the new one once the caller resets it (fresh) */
ok('live: after a fresh reset the new run is not muted by the old lastGen',
  L3.LiveView.decide(sImp, { mode: 'armato', paused: false, lastGen: null }).action === 'apply' &&
  L3.LiveView.decide(sImp, { mode: 'armato', paused: false, lastGen: 99 }).action === 'ignore');

process.exit(report() ? 1 : 0);
