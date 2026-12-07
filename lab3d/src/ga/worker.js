/* Lab3D — GA worker. Hosts L3.Evolve off the scene thread so the render stays fluid
 * (requirements v2: "rendering live dell'algoritmo genetico"). Pure message protocol:
 *   in : {cmd:'start', config} {cmd:'step', gens, stream?} {cmd:'stop'} {cmd:'compare', heldOut}
 *        {cmd:'export'} {cmd:'import', text} {cmd:'best'}
 *        {cmd:'pool', ports:[MessagePort..]}  {cmd:'serve', port}                       (cycle 024)
 *   out: {type:'started'|'progress'|'done'|'individual'|'comparison'|'exported'|'best'|'error', ...}
 * Cycle 021 (additive): a command may carry `tag`; every reply to it echoes the same tag, so the page can
 * discard late replies of a run it already abandoned. `step` with `stream:true` also posts one
 * {type:'individual', item} per simulation really executed (see Evolve.step onEval).
 * Cycle 024 (additive): the same bundle is also a COMPUTE worker. {cmd:'serve', port} turns this worker into a pool
 * endpoint on that port (it answers {cmd:'job'}, see pool.js). {cmd:'pool', ports} gives the GA worker its endpoints:
 * from then on the simulations of a generation are computed by the pool and the result of the run is byte-identical to
 * the serial one. Without a pool nothing changes. While a step is in flight the other commands wait their turn
 * (as they did when the worker was synchronous); `stop` acts at once and the run ends at the generation boundary.
 */
(function () {
  'use strict';
  var L3 = globalThis.L3;
  var run = null, pool = null, busy = false, waiting = [];
  function post(m, tag) { if (tag !== undefined) { m.tag = tag; } self.postMessage(m); }
  /* Critic F2: every reported pool size is failed()-aware, so the panel note never claims a parallel pool
   * that has died (started/import would otherwise re-announce a dead pool until the next done). */
  function poolSize() { return pool && !pool.failed() ? pool.size : 0; }

  function finish() { busy = false; var n = waiting.shift(); if (n) { handle(n); } }

  function handle(m) {
    var tag = m.tag;
    try {
      if (m.cmd === 'serve') { L3.Pool.serve(m.port); return; }
      if (m.cmd === 'pool') { pool = m.ports && m.ports.length ? L3.Pool.create(m.ports) : null; return; }
      if (m.cmd === 'start') { run = L3.Evolve.create(m.config); post({ type: 'started', summary: L3.Evolve.summary(run), pool: poolSize() }, tag); return; }
      if (!run) { post({ type: 'error', message: 'nesuna corsa attiva' }, tag); return; }
      if (m.cmd === 'step') {
        var gens = m.gens || 1, i;
        var onEval = m.stream ? function (item) { post({ type: 'individual', item: item }, tag); } : undefined;
        if (pool && !pool.failed()) {
          busy = true;
          L3.Evolve.runForAsync(run, gens, pool, function (s) { post({ type: 'progress', summary: s }, tag); }, onEval).then(function () {
            post({ type: 'done', summary: L3.Evolve.summary(run), pool: poolSize() }, tag); finish();
          }, function (err) {
            post({ type: 'error', message: String((err && err.message) || err) }, tag); finish();
          });
          return;
        }
        for (i = 0; i < gens; i++) {
          if (run.stopped) { break; }
          L3.Evolve.step(run, onEval);
          post({ type: 'progress', summary: L3.Evolve.summary(run) }, tag);
        }
        post({ type: 'done', summary: L3.Evolve.summary(run) }, tag);
      } else if (m.cmd === 'stop') { run.stopped = 'richiesta'; post({ type: 'done', summary: L3.Evolve.summary(run) }, tag); }
      else if (m.cmd === 'compare') {
        if (pool && !pool.failed()) {
          busy = true;
          L3.Evolve.compareAsync(run, m.heldOut, pool).then(function (r) { post({ type: 'comparison', result: r }, tag); finish(); },
            function (err) { post({ type: 'error', message: String((err && err.message) || err) }, tag); finish(); });
          return;
        }
        post({ type: 'comparison', result: L3.Evolve.compare(run, m.heldOut) }, tag);
      }
      else if (m.cmd === 'export') { post({ type: 'exported', text: L3.Evolve.exportRun(run) }, tag); }
      else if (m.cmd === 'import') { run = L3.Evolve.importRun(m.text); post({ type: 'started', summary: L3.Evolve.summary(run), pool: poolSize() }, tag); }
      else if (m.cmd === 'best') { var b = L3.Evolve.best(run); post({ type: 'best', genes: b ? b.genes : null }, tag); }
      else { post({ type: 'error', message: 'comando sconosciuto: ' + m.cmd }, tag); }
    } catch (err) { post({ type: 'error', message: String((err && err.message) || err) }, tag); }
  }

  self.onmessage = function (e) {
    var m = e.data || {};
    if (m.cmd === 'stop' && run) { run.stopped = 'richiesta'; post({ type: 'done', summary: L3.Evolve.summary(run) }, m.tag); return; }
    if (busy) { waiting.push(m); return; }
    handle(m);
  };
})();
