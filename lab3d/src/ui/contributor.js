/* Lab3D — shared-run contributor (DOM + fetch, cycle 031).
 *
 * OPT-IN: it only runs when the page is opened with `#contribuisci`. It asks the shared server (same
 * origin) for the next needed simulation, runs it on the SAME worker pool the GA uses (the physics is
 * `L3.Fitness.runSeed`, exact-v1), combines the per-seed results and delivers them. The page stays
 * offline otherwise; `connect-src 'self'` allows only this one call.
 *
 * Deliberate constraints (kept honest from the cycle-001 rules): no HTML-string injection (textContent
 * only), no timer functions (the waiting uses requestAnimationFrame), no personal data (the server
 * issues a random cookie id; a result belongs to the run, not to a person).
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

  function build(doc, host, opts) {
    opts = opts || {};
    var api = opts.apiBase || 'api/api.php';
    var want = Math.max(1, Math.min(8, opts.workers || 1));

    var box = el(doc, 'details', 'contrib');
    box.appendChild(el(doc, 'summary', '', 'Contribuisci alla corsa condivisa'));
    var status = el(doc, 'div', 'contrib-status', 'Pronto: premi Avvia.');
    var stats = el(doc, 'div', 'contrib-stats', '');
    var btn = el(doc, 'button', '', 'Avvia');
    var note = el(doc, 'div', 'contrib-note', 'Usa la CPU di questo dispositivo. Nessun dato personale: i risultati appartengono alla corsa, non a te.');
    box.appendChild(status); box.appendChild(stats); box.appendChild(btn); box.appendChild(note);
    host.appendChild(box);

    /* the same compute worker the GA uses (embedded by build.mjs), one endpoint per worker */
    var srcEl = doc.getElementById('ga-src'), pool = null, poolError = null;
    if (srcEl && globalThis.Worker && globalThis.Blob && globalThis.URL && globalThis.MessageChannel) {
      try {
        var blobUrl = URL.createObjectURL(new Blob([srcEl.textContent], { type: 'application/javascript' }));
        var ports = [];
        for (var i = 0; i < want; i++) {
          var ch = new MessageChannel(), cw = new Worker(blobUrl);
          cw.postMessage({ cmd: 'serve', port: ch.port1 }, [ch.port1]);
          ports.push(ch.port2);
        }
        pool = L3.Pool.create(ports);
      } catch (e) { poolError = String(e && e.message); }
    }

    var running = false, done = 0, rejected = 0, lastState = null;

    function render(msg) {
      var s = lastState || {};
      stats.textContent = 'Consegnate ' + done + ' · rifiutate ' + rejected
        + ' · generazione ' + (s.gen != null ? s.gen : '—')
        + ' · valutazioni ' + (s.evaluations != null ? s.evaluations : '—') + '/' + (s.budget != null ? s.budget : '—')
        + (s.best && s.best.score != null ? ' · migliore ' + Number(s.best.score).toFixed(3) : '')
        + (s.contributors != null ? ' · contributori ' + s.contributors : '')
        + (poolError ? ' (nessun worker: ' + poolError + ')' : '');
      if (msg) { status.textContent = msg; }
    }
    function get(op) {
      return fetch(api + '?op=' + op, { credentials: 'same-origin' }).then(function (r) { return r.json(); });
    }
    function submit(payload) {
      return fetch(api + '?op=submit', { method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        .then(function (r) { return r.json(); });
    }
    function compute(job) {
      var seeds = job.cfg.seeds;
      if (pool) {
        return pool.run(seeds.map(function (s) { return { genes: job.genes, cfg: job.cfg, seed: s }; }))
          .then(function (per) { return L3.Fitness.combine(per, job.cfg); });
      }
      return Promise.resolve(L3.Fitness.evaluate(job.genes, job.cfg)); /* serial fallback */
    }

    function loop() {
      if (!running) { return Promise.resolve(); }
      return get('job').then(function (r) {
        if (!r || !r.ok) { running = false; btn.textContent = 'Avvia'; render('Server non raggiungibile (' + ((r && r.error) || 'errore') + ').'); return; }
        if (r.state) { lastState = r.state; }
        var job = r.job;
        if (!job) {
          if (r.stopped) { running = false; btn.textContent = 'Avvia'; render('La corsa condivisa è conclusa (' + r.stopped + ').'); return; }
          render('In attesa di lavoro dal server…');
          return delay(2500).then(loop);
        }
        status.textContent = 'Simulo ' + job.phase + ' — N=' + job.cfg.n + ', t=' + job.cfg.t + ' s, seed ' + job.cfg.seeds.join('/') + '…';
        return compute(job).then(function (result) {
          return submit({ jobId: job.jobId, result: result });
        }).then(function (sr) {
          if (sr && sr.ok && sr.accepted) { done++; if (sr.state) { lastState = sr.state; } }
          else if (sr && sr.ok) { if (sr.state) { lastState = sr.state; } } /* already-done: not a rejection */
          else { rejected++; }
          render();
          return loop();
        });
      }).catch(function (e) {
        running = false; btn.textContent = 'Avvia';
        render('Errore: ' + ((e && e.message) || e));
      });
    }

    btn.addEventListener('click', function () {
      running = !running;
      btn.textContent = running ? 'Ferma' : 'Avvia';
      if (running) { render('In avvio…'); loop(); } else { render('Fermato.'); }
    });

    return {
      start: function () { if (!running) { btn.click(); } },
      stop: function () { if (running) { btn.click(); } },
      info: function () { return { done: done, rejected: rejected, state: lastState, workers: want }; }
    };
  }

  L3.Contributor = { build: build };
})();
