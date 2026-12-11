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
    /* Protocol v3 (cycle 036): one request that delivers, releases and asks.
     * The tab id survives reloads (sessionStorage) but NOT tab duplication. */
    var tabId = (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('l3tab')) || null;
    if (!tabId) {
      tabId = '';
      var chars = '0123456789abcdef';
      for (var i = 0; i < 16; i++) { tabId += chars[Math.floor(Math.random() * 16)]; }
      if (typeof sessionStorage !== 'undefined') { try { sessionStorage.setItem('l3tab', tabId); } catch (e) { /* ignore */ } }
    }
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
    /** Protocol v3 (cycle 036): post results, get the next batch or parking. */
    function workReq(results, release, want) {
      return fetch(api + '?op=work', { method: 'POST', credentials: 'same-origin',
        cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ v: 3, tab: tabId, workers: ports.length || 1, results: results, release: release, want: want }) })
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

    /* Protocol v3 (cycle 036): one chain that delivers, releases and asks for a whole-phase batch.
     * Parking is handled by retryAfter from the server. */
    var pendingResults = [];   /* results computed but not yet delivered */
    var pendingRelease = [];   /* job ids to release (not computing) */
    function loopWork(myEpoch) {
      if (!running || myEpoch !== epoch) { return Promise.resolve(); }
      if (inflight) { return Promise.resolve(); }
      lastAttempt = Date.now();
      inflight = true;
      var sendResults = pendingResults.slice();
      var sendRelease = pendingRelease.slice();
      pendingResults = []; pendingRelease = [];
      return workReq(sendResults, sendRelease, true).then(function (r) {
        inflight = false;
        if (myEpoch !== epoch) { return; }
        if (!r || !r.ok) {
          lastError = (r && r.error) || 'errore';
          lastMsg = 'Server non raggiungibile (' + lastError + ') — nessun contributo in corso. Ultimo tentativo ' + hhmm() + '.';
          render();
          running = false; btn.textContent = 'Riprova';
          return;
        }
        lastError = null;
        if (r.state) { lastState = r.state; }
        /* count outcomes */
        if (r.outcomes) {
          r.outcomes.forEach(function (o) {
            if (o.outcome === 'accepted') { done++; }
            else if (o.outcome === 'already-done') { reconciled++; }
            else { rejected++; lastError = o.error || 'errore'; }
          });
        }
        if (r.stopped) {
          running = false; btn.textContent = 'Riprova';
          lastMsg = 'La corsa condivisa è conclusa (' + r.stopped + '): il campione va riconfermato su semi mai visti.';
          render();
          return;
        }
        var batch = r.batch;
        if (!batch || !batch.jobs || !batch.jobs.length) {
          if (r.retryAfter) {
            lastMsg = 'Parcheggiata fino a ' + hhmmPlus(r.retryAfter) + ' (' + (r.reason || 'attesa') + ')';
            render();
            return delay(Math.min(r.retryAfter * 1000, 300000)).then(function () { return loopWork(epoch); });
          }
          lastMsg = 'In attesa di lavoro dal server…' + (r.reason === 'busy' ? ' (altre simulazioni sono già state affidate)' : '');
          render();
          return delay(60000).then(function () { return loopWork(epoch); });
        }
        /* compute the whole batch and deliver in the next request */
        lastMsg = 'Simulo ' + batch.jobs.length + ' prove (' + batch.jobs[0].phase + ') — scadenza ' + hhmmPlus(batch.exp - Math.floor(Date.now() / 1000)) + '…';
        render();
        var promises = batch.jobs.map(function (job) {
          return compute(job).then(function (payload) {
            pendingResults.push(payload);
          });
        });
        return Promise.all(promises).then(function () {
          if (ports.length < want) { addWorker(); }
          render();
          return loopWork(epoch);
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
    function hhmmPlus(sec) {
      var d = new Date(Date.now() + sec * 1000);
      return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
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
      loopWork(epoch);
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
