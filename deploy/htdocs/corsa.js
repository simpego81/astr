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

  function load(since) {
    fetch(API + '?op=state' + (since ? '&since=' + since : ''), { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(8000) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok && j.data) {
          if (j.data.same) { return; }  /* protocol v3 conditional read: nothing changed */
          lastRev = j.data.rev || 0;
          render(j.data);
          consecutiveErrors = 0;
          if (j.data.stopped) { nextInterval = 600000; }  /* run ended: slow down */
        } else { el('status').textContent = 'Server non raggiungibile.'; consecutiveErrors++; }
      })
      .catch(function () { el('status').textContent = 'Server non raggiungibile.'; consecutiveErrors++; });
  }

  var lastRev = 0;
  var consecutiveErrors = 0;
  var nextInterval = 60000;   /* protocol v3: 60 s, adaptive */

  function schedule() {
    var wait = nextInterval;
    if (consecutiveErrors > 0) { wait = Math.min(600000, nextInterval * Math.pow(2, consecutiveErrors - 1)); }
    setTimeout(function () {
      if (document.hidden) { schedule(); return; }  /* visibility gating (cycle 036) */
      load(consecutiveErrors === 0 ? lastRev : 0);
      schedule();
    }, wait);
  }

  el('refresh').addEventListener('click', function () { load(0); });
  schedule();
})();
