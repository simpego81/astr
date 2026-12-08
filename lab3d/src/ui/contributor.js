/* Lab3D — shared-run contributor (DOM + fetch, cycle 031; single chain, slim payload: cycle 032).
 *
 * The page's DEFAULT mode when it is served over http/https (no hash needed): the browser asks the shared
 * server for the next needed simulation, runs it on the SAME worker pool the GA uses (the physics is
 * `L3.Fitness.runSeed`, exact-v1) and delivers ONLY the per-seed projection the server actually consumes —
 * the aggregate is recomputed there. `file://` (double click) never reaches this file: the local
 * laboratory keeps working exactly as before.
 *
 * Deliberate constraints (kept honest from the cycle-001 rules): no HTML-string injection (textContent
 * only), no timer functions (waiting uses requestAnimationFrame), no personal data (the server issues a
 * random cookie id; a result belongs to the run, not to a person).
 *
 * Cycle 032 — ONE chain only. Before, each click of the button started a new `loop()` while `running` was
 * a shared flag, so the old chain never died: measured, three stop/start clicks produced 42 duplicated
 * jobs out of 58 requests (each duplicate = a full simulation burned for nothing) and the duplicate chains
 * kept asking for jobs forever. Now every chain is tagged with an increasing `epoch`: a stale chain stops
 * at its next check, and the job already in flight is delivered once (it is valid, already-leased work).
 */
(function () {
  'use strict';
  var L3 = (globalThis.L3 = globalThis.L3 || {});

  function el(doc, tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== undefined) { e.textContent = text; }
    return e;
  }
  function delay(ms) {
    return new Promise(function (resolve) {
      var t0 = null;
      function tick(now) { if (t0 === null) { t0 = now; } if (now - t0 >= ms) { resolve(); } else { requestAnimationFrame(tick); } }
      requestAnimationFrame(tick);
    });
  }
  function hhmm() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function secs(n) { return n < 1000 ? n + ' ms' : (n / 1000).toFixed(1) + ' s'; }

  function build(doc, host, opts) {
    opts = opts || {};
    var api = opts.apiBase || 'api/api.php';
    var want = Math.max(1, Math.min(8, opts.workers || 1));

    var box = el(doc, 'details', 'contrib');
    box.appendChild(el(doc, 'summary', '', 'Corsa condivisa: questo browser contribuisce'));
    var mode = el(doc, 'div', 'contrib-mode', 'Modalità: corsa condivisa');
    var status = el(doc, 'div', 'contrib-status', 'Pronto.');
    var stats = el(doc, 'div', 'contrib-stats', '');
    var btn = el(doc, 'button', '', 'Avvia');
    var note = el(doc, 'div', 'contrib-note', 'Il calcolo usa la CPU di questo dispositivo. Nessun dato personale: i risultati appartengono alla corsa, non a te. Puoi fermarti quando vuoi.');
    var links = el(doc, 'div', 'contrib-links', '');
    box.appendChild(mode); box.appendChild(status); box.appendChild(stats); box.appendChild(btn); box.appendChild(note); box.appendChild(links);
    host.appendChild(box);

    /* the same compute worker the GA uses (embedded by build.mjs), one endpoint per worker */
    /* The compute workers are created ONE AT A TIME: the first before the first job request (so the work
     * starts immediately and the server sees the request at once), the others as the deliveries complete.
     * Building all of them up front blocked the main thread for seconds while the scene was drawing —
     * measured on an 8-worker pool: first op=job after 7,9 s instead of under 1 s (cycle 032, AC-01). */
    var srcEl = doc.getElementById('ga-src'), pool = null, poolError = null;
    var blobUrl = null, ports = [];
    function canWorker() {
      return !!(srcEl && globalThis.Worker && globalThis.Blob && globalThis.URL && globalThis.MessageChannel);
    }
    function addWorker() {
      if (!canWorker() || ports.length >= want) { return false; }
      try {
        blobUrl = blobUrl || URL.createObjectURL(new Blob([srcEl.textContent], { type: 'application/javascript' }));
        var ch = new MessageChannel(), cw = new Worker(blobUrl);
        cw.postMessage({ cmd: 'serve', port: ch.port1 }, [ch.port1]);
        ports.push(ch.port2);
        pool = L3.Pool.create(ports);
        return true;
      } catch (e) { poolError = String(e && e.message); return false; }
    }
    if (canWorker()) { addWorker(); } else { poolError = 'worker non disponibili in questa pagina'; }

    var running = false, epoch = 0, inflight = false;
    var done = 0, reconciled = 0, rejected = 0, lastState = null, lastMsg = 'Pronto.', lastError = null;
    var lastJobMs = 0, lastAttempt = 0;

    function render() {
      var s = lastState || {};
      stats.textContent = 'Consegnate ' + done
        + (reconciled ? ' · già fatte ' + reconciled : '')
        + ' · rifiutate ' + rejected
        + ' · generazione ' + (s.gen != null ? s.gen : '—')
        + ' · valutazioni ' + (s.evaluations != null ? s.evaluations : '—') + '/' + (s.budget != null ? s.budget : '—')
        + (s.best != null ? ' · migliore ' + Number(s.best).toFixed(3) : '')
        + (s.contributors != null ? ' · contributori ' + s.contributors : '')
        + (lastJobMs ? ' · ultima prova ' + secs(lastJobMs) : '')
        + (poolError ? ' (nessun worker: ' + poolError + ')' : '');
      status.textContent = lastMsg;
      status.className = 'contrib-status' + (lastError ? ' bad' : '');
    }
    /* Cycle 032: every call is bounded in time and never cached. Without a timeout a silently dead
     * connection leaves the promise unsettled for ever: the panel would say "running" while asking
     * nothing. The abort turns it into a normal error, which the loop already reports and survives. */
    var TIMEOUT_MS = 15000;
    function get(op) {
      return fetch(api + '?op=' + op, { credentials: 'same-origin', cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MS) }).then(function (r) { return r.json(); });
    }
    function submit(payload) {
      return fetch(api + '?op=submit', { method: 'POST', credentials: 'same-origin',
        cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        .then(function (r) { return r.json(); });
    }
    /* The payload the server consumes: the per-seed results, in seed order. The aggregate is NOT sent:
     * the server recomputes it (cycle 031 trust boundary) — so sending it was pure noise on the wire. */
    function compute(job) {
      var seeds = job.cfg.seeds;
      var t0 = (globalThis.performance && performance.now) ? performance.now() : 0;
      var p;
      if (pool) {
        p = pool.run(seeds.map(function (s) { return { genes: job.genes, cfg: job.cfg, seed: s }; }))
          .then(function (per) { return L3.Fitness.combine(per, job.cfg).perSeed; });
      } else {
        p = Promise.resolve(L3.Fitness.evaluate(job.genes, job.cfg).perSeed); /* serial fallback */
      }
      return p.then(function (perSeed) {
        if (t0 && globalThis.performance && performance.now) { lastJobMs = Math.round(performance.now() - t0); }
        return { jobId: job.jobId, perSeed: perSeed };
      });
    }

    /* One chain, cancellable: `myEpoch` is compared after every await, so a stopped chain dies. */
    function loop(myEpoch) {
      if (!running || myEpoch !== epoch) { return Promise.resolve(); }
      if (inflight) { return Promise.resolve(); }   /* never two jobs at once in the same tab */
      lastAttempt = Date.now();
      return get('job').then(function (r) {
        if (myEpoch !== epoch) { return; }
        if (!r || !r.ok) {
          lastError = (r && r.error) || 'errore';
          lastMsg = 'Server non raggiungibile (' + lastError + ') — nessun contributo in corso. Ultimo tentativo ' + hhmm() + '.';
          render();
          running = false; btn.textContent = 'Riprova';
          return;   /* NO silent fallback to the local laboratory: that would look like contributing */
        }
        lastError = null;
        if (r.state) { lastState = r.state; }
        var job = r.job;
        if (!job) {
          if (r.stopped) {
            running = false; btn.textContent = 'Riprova';
            lastMsg = 'La corsa condivisa è conclusa (' + r.stopped + '): il campione va riconfermato su semi mai visti.';
            render();
            return;
          }
          lastMsg = 'In attesa di lavoro dal server…' + (r.reason === 'busy' ? ' (altre simulazioni sono già state affidate)' : '');
          render();
          return delay(2500).then(function () { return loop(myEpoch); });
        }
        lastMsg = 'Simulo ' + job.phase + ' — N=' + job.cfg.n + ', t=' + job.cfg.t + ' s, seed ' + job.cfg.seeds.join('/') + '…';
        render();
        inflight = true;
        return compute(job).then(function (payload) {
          /* The job is already leased to us: delivering it is valid work even if the user just pressed
           * stop (dropping it would hide the job from other contributors for the whole lease TTL). */
          return submit(payload);
        }).then(function (sr) {
          inflight = false;
          if (sr && sr.ok && sr.accepted) {
            done++;
          } else if (sr && sr.ok) {
            reconciled++;   /* already-done: the same job was delivered elsewhere. Not a rejection. */
            lastMsg = 'Una prova era già stata consegnata da un\'altra scheda: continuo.';
          } else {
            rejected++;
            lastError = (sr && sr.error) || 'errore';
            lastMsg = 'Il server ha rifiutato una consegna (' + lastError + '): continuo con la prossima.';
          }
          if (sr && sr.state) { lastState = sr.state; }
          if (ports.length < want) { addWorker(); }   /* grow the pool between two jobs, never during one */
          render();
          /* Continue on the CURRENT chain, not on the one that started this job: if the user pressed stop
           * and start again while the delivery was in flight, the new intent must not be lost (the new
           * chain could not start because this one held `inflight`). Measured by the Optimizer, cycle 032:
           * with `loop(myEpoch)` the page kept saying "running" while asking the server for nothing more. */
          return loop(epoch);
        });
      }).catch(function (e) {
        inflight = false;
        if (myEpoch !== epoch) { return; }
        lastError = (e && e.message) || String(e);
        lastMsg = 'Errore di rete (' + lastError + ') — ultimo tentativo ' + hhmm() + '.';
        running = false; btn.textContent = 'Riprova';
        render();
      });
    }

    btn.addEventListener('click', function () {
      if (running) {
        /* Stop acts at once on the CHAIN; the job already in flight finishes (it is valid work) and is
         * delivered, but nothing new is asked. No chain survives. */
        running = false; epoch++; btn.textContent = 'Riprova';
        lastMsg = inflight ? 'Fermo: consegno l\'ultima prova già calcolata, poi mi fermo.' : 'Fermato.';
        render();
        return;
      }
      running = true; epoch++; btn.textContent = 'Ferma';
      lastMsg = 'In avvio…'; lastError = null;
      render();
      loop(epoch);
    });

    /* Links to the other pages: only when the page is really served (they are meaningless on file://). */
    if (opts.served) {
      [['popolazione.html', 'Popolazione'], ['corsa.html', 'Stato della corsa'], ['come-funziona.html', 'Come funziona'],
        ['lab3d.html#locale', 'Laboratorio locale (non contribuisce)']]
        .forEach(function (p) {
          var a = doc.createElement('a');
          a.href = p[0]; a.textContent = p[1];
          links.appendChild(a);
        });
    }

    return {
      start: function () { if (!running) { btn.click(); } },
      stop: function () { if (running) { btn.click(); } },
      setMode: function (t) { mode.textContent = t; },
      note: function (t) { note.textContent = t; },
      info: function () {
        return { done: done, reconciled: reconciled, rejected: rejected, state: lastState, workers: ports.length, wanted: want,
          running: running, inflight: inflight, message: lastMsg, error: lastError, lastJobMs: lastJobMs, attempts: lastAttempt };
      }
    };
  }

  L3.Contributor = { build: build };
})();
