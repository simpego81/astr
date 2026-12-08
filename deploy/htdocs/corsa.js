/* astr — dashboard of the shared run (cycle 031). Reads the same-origin endpoint and renders it.
 * No framework, no dependency, no personal data. */
(function () {
  'use strict';
  var API = 'api/api.php';
  function el(id) { return document.getElementById(id); }
  function num(x, d) { return (x === null || x === undefined) ? '—' : Number(x).toFixed(d === undefined ? 0 : d); }

  function render(s) {
    el('gen').textContent = num(s.gen);
    el('ev').textContent = num(s.evaluations) + ' / ' + num(s.budget);
    var pct = s.budget ? Math.max(0, Math.min(100, (s.evaluations / s.budget) * 100)) : 0;
    el('bar').style.width = pct.toFixed(1) + '%';
    el('best').textContent = s.best ? Number(s.best.score).toFixed(3) : (s.bestEver ? Number(s.bestEver.score).toFixed(3) + ' (migliore storico)' : '—');
    el('pending').textContent = num(s.pending);
    el('peers').textContent = num(s.contributors);
    el('jobs').textContent = num(s.jobs.submitted) + ' / ' + num(s.jobs.rejected);
    el('status').textContent = s.stopped
      ? 'La corsa è conclusa (' + s.stopped + '): il campione va riconfermato su semi mai visti.'
      : 'In corso · dati aggiornati alle ' + new Date((s.changed || s.servedAt || 0) * 1000).toLocaleTimeString();
    el('note').textContent = 'Screening ' + s.fidelity.n + ' particelle / ' + s.fidelity.t + ' s; validazione '
      + s.validation.n + ' / ' + s.validation.t + ' s. Le prove in attesa sono simulazioni che un browser può calcolare.';
  }

  function load() {
    /* Cycle 032: no cached reading and no unbounded wait. A browser may reuse a persistent connection
     * whose peer died silently: without a timeout the promise never settles and the page keeps showing the
     * PREVIOUS numbers as if they were current (found by the AC-06 check in a real browser). */
    fetch(API + '?op=state', { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(8000) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok && j.data) { render(j.data); } else { el('status').textContent = 'Server non raggiungibile.'; }
      })
      .catch(function () { el('status').textContent = 'Server non raggiungibile.'; });
  }

  function loop() { load(); setTimeout(loop, 5000); }
  el('refresh').addEventListener('click', load);
  loop();
})();
