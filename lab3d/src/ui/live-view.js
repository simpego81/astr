/* Lab3D — live view policy (pure, cycle 019/020, D-019-LIVE). Decides what the "Diretta" view does
 * with each generation summary: WHICH individual (the generation best, never the record — the record
 * is already in the panel), WHEN to apply, defer or ignore. No DOM, no timers, no clock: testable in
 * Node on real L3.Evolve summaries (tests/live-view.test.mjs).
 *
 * Honesty rules (D-019-LIVE):
 *  - `best == null` -> ignore, with NO condition on gen: it happens at gen 0 (unevaluated population)
 *    AND in the window after the L1->L2 promotion, where promote() resets every score (A-2);
 *  - the decision carries the LEVEL so a legitimate regime change (post-promotion dip) is not read
 *    as a regression: `belowBestEver` + level together;
 *  - `genes` in the decision is ALWAYS a deep copy: on the synchronous path the summary shares LIVE
 *    references with the population (promote() mutates in place) — verified with execution in cycle
 *    019 (probe c019). A deferred payload must survive later mutations of the run (A-3, DEC-3).
 *
 * The caller (app.js makeLive) owns the scene, the state machine (off|armato|sospeso), the dedup
 * across run boundaries (fresh resets lastGen, DEC-1) and the resume-on-unpause rule (DEC-4:
 * pause > suspension > dedup > apply). */
(function () {
  'use strict';
  var L3 = (globalThis.L3 = globalThis.L3 || {});

  function decide(summary, view) {
    var v = view || {};
    if (v.mode !== 'armato') { return { action: 'ignore', reason: 'diretta non armata' }; }
    var b = summary && summary.best;
    if (!b || !b.genes || b.score === null || b.score === undefined) {
      return { action: 'ignore', reason: 'nessun individuo valutato (best assente, gen 0 o promozione)' };
    }
    if (typeof v.lastGen === 'number' && summary.gen <= v.lastGen) {
      return { action: 'ignore', reason: 'generazione già mostrata (dedup)' };
    }
    return {
      action: v.paused ? 'defer' : 'apply',
      genes: JSON.parse(JSON.stringify(b.genes)),
      gen: summary.gen, score: b.score, level: summary.level,
      belowBestEver: !!(summary.bestEver && b.score < summary.bestEver.score - 1e-9),
      bestEver: summary.bestEver ? { gen: summary.bestEver.gen, score: summary.bestEver.score } : null,
      reason: v.paused ? 'in pausa: applicato al ripristino' : 'migliore di generazione'
    };
  }

  /* ---- Per-simulation stream (cycle 021, "one simulation at a time") ----
   * An `individual` item announces ONE evaluation the GA really executed (Evolve.step onEval). The view
   * replays it: one segment per seed, with the SAME genes/N/t/seed as the fitness, so the trajectory on
   * screen is the evaluated one (verified by hash in verify-page --stream). The score is the item's
   * aggregate (mean over its seeds): per-seed scores are not carried. */
  function segments(item) {
    var f = item.fid, out = [];
    for (var i = 0; i < f.seeds.length; i++) {
      out.push({ kind: item.kind, gen: item.gen, level: item.level, index: item.index, popSize: item.popSize,
        genes: JSON.parse(JSON.stringify(item.genes)), seed: f.seeds[i], n: f.n, t: f.t,
        segIndex: i + 1, segCount: f.seeds.length, score: item.score, cycles: item.cycles, floorsPassed: item.floorsPassed });
    }
    return out;
  }
  /* Back-pressure: the search runs ahead of the view (about 15x real time vs 8x), so the page asks the
   * worker for another generation only while the backlog is at most one population: the queue stays
   * bounded and the search is never blocked when the view is off (backlog 0). */
  function shouldPump(backlog, popSize) { return backlog <= Math.max(1, popSize || 16); }

  L3.LiveView = { decide: decide, segments: segments, shouldPump: shouldPump };
})();
