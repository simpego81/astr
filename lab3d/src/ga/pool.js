/* Lab3D - evaluation pool (pure, cycle 024, D-022-SCALE stage 2).
 *
 * Runs independent per-seed simulations on K compute endpoints and returns the results IN JOB ORDER, whatever the
 * order of completion: the only thing that depends on timing is WHEN a result arrives, never WHICH value goes where.
 * An endpoint is anything with postMessage(msg) and a settable onmessage(e) receiving {data}: a MessagePort in the
 * page (the page creates the compute workers and hands their ports to the GA worker: no nested Workers), a thin
 * adapter over worker_threads in Node (tools/pool.mjs).
 *
 * Protocol:  pool -> endpoint {cmd:'job', id, genes, cfg:{n,t,minCycle}, seed}
 *            endpoint -> pool {type:'jobdone', id, result} | {type:'joberror', id, message}
 * Failure: any joberror / endpoint error rejects every pending run and the pool is dead (later runs reject at once);
 * the caller (Evolve.prefetch) then computes serially what is missing, with the identical result.
 */
(function () {
  'use strict';
  var L3 = (globalThis.L3 = globalThis.L3 || {});

  function create(endpoints) {
    var queue = [];      /* {run, index, job} waiting for a free endpoint */
    var idle = [];       /* endpoints without a job */
    var inflight = {};   /* id -> {run, index, ep} */
    var nextId = 1, dead = null, closed = false;

    function failAll(err) {
      dead = dead || err;
      var runs = [];
      queue.forEach(function (q) { if (runs.indexOf(q.run) < 0) { runs.push(q.run); } });
      Object.keys(inflight).forEach(function (id) { if (runs.indexOf(inflight[id].run) < 0) { runs.push(inflight[id].run); } });
      queue = []; inflight = {};
      runs.forEach(function (r) { r.reject(dead); });
    }
    function pump() {
      while (!dead && idle.length && queue.length) {
        var ep = idle.shift(), q = queue.shift(), id = nextId++;
        inflight[id] = { run: q.run, index: q.index, ep: ep };
        ep.postMessage({ cmd: 'job', id: id, genes: q.job.genes, cfg: q.job.cfg, seed: q.job.seed });
      }
    }
    function onMsg(ep, e) {
      var m = e && e.data;
      if (!m || (m.type !== 'jobdone' && m.type !== 'joberror')) { return; }
      var f = inflight[m.id];
      if (!f) { return; }
      delete inflight[m.id];
      if (m.type === 'joberror') { failAll(new Error('pool: ' + m.message)); return; }
      f.run.results[f.index] = m.result;
      if (--f.run.left === 0) { f.run.resolve(f.run.results); }
      idle.push(ep);
      pump();
    }
    endpoints.forEach(function (ep) {
      ep.onmessage = function (e) { onMsg(ep, e); };
      if ('onerror' in ep) { ep.onerror = function (ev) { failAll(new Error('pool: endpoint error ' + ((ev && ev.message) || ''))); }; }
      idle.push(ep);
    });

    function run(jobs) {
      if (closed) { return Promise.reject(new Error('pool: closed')); }
      if (dead) { return Promise.reject(dead); }
      if (!endpoints.length) { return Promise.reject(new Error('pool: no endpoints')); } /* Critic F1: an empty pool must reject, never hang */
      if (!jobs.length) { return Promise.resolve([]); }
      return new Promise(function (resolve, reject) {
        var r = { results: new Array(jobs.length), left: jobs.length, resolve: resolve, reject: reject };
        jobs.forEach(function (job, index) { queue.push({ run: r, index: index, job: job }); });
        pump();
      });
    }
    function close() { closed = true; failAll(new Error('pool: closed')); }
    return { size: endpoints.length, run: run, close: close, failed: function () { return dead; } };
  }

  /* The compute side: answers {cmd:'job'} on an endpoint. Shared by the page's compute workers and the Node threads. */
  function serve(endpoint) {
    endpoint.onmessage = function (e) {
      var m = e.data || {};
      if (m.cmd !== 'job') { return; }
      try { endpoint.postMessage({ type: 'jobdone', id: m.id, result: L3.Fitness.runSeed(m.genes, m.cfg, m.seed) }); }
      catch (err) { endpoint.postMessage({ type: 'joberror', id: m.id, message: String((err && err.message) || err) }); }
    };
  }

  L3.Pool = { create: create, serve: serve };
})();
