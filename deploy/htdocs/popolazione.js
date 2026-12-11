/* astr — population of the shared run (cycle 032). Same-origin fetch, no dependency, no personal data.
 *
 * What this page does NOT do, on purpose:
 *   - it never invents an individual: before the first delivered result the grid is empty and the page says so;
 *   - it never presents a stale reading as current: on error the grid is cleared and the last SUCCESSFUL update
 *     time is shown instead (the server sends `changed` = when the DATA changed, not when the request was served);
 *   - it never claims the server measured anything: the score is the measurement delivered by a browser and the
 *     server only recomputed the aggregate (docs/lab3d/architettura-server.md §6).
 */
(function () {
  'use strict';
  var API = 'api/api.php';
  var REFRESH_MS = 60000;   /* protocol v3 (cycle 036): down from 15 s */
  var lastOk = 0;

  function el(id) { return document.getElementById(id); }
  function num(x, d) { return (x === null || x === undefined) ? '—' : Number(x).toFixed(d === undefined ? 0 : d); }
  function clear(node) { while (node.firstChild) { node.removeChild(node.firstChild); } }
  function div(cls, text) { var e = document.createElement('div'); if (cls) { e.className = cls; } if (text !== undefined) { e.textContent = text; } return e; }

  /* cycles is not a 0..1 quantity (the other components are): it gets its own scale, taken from the data,
   * and every bar carries the number next to it so the width is never the only information. */
  var VEC = [
    { key: 'cycles', label: 'giri completi', dec: 2 },
    { key: 'minPhase', label: 'regolarità di fase', dec: 3 },
    { key: 'robustness', label: 'robustezza', dec: 2 },
    { key: 'cascade', label: 'cascata F-T-A-W', dec: 3 }
  ];

  function bar(frac) {
    var v = div('v'), i = document.createElement('i');
    i.style.width = Math.max(0, Math.min(100, frac * 100)).toFixed(1) + '%';
    v.appendChild(i);
    return v;
  }

  function individual(it, spec, cycleMax) {
    var card = div('ind ' + (it.status === 'scored' ? '' : it.status));
    var h = document.createElement('h2');
    var name = document.createElement('span');
    name.textContent = 'Individuo ' + (it.i + 1);
    var right = document.createElement('span');
    var sc = document.createElement('span');
    sc.className = 'score';
    sc.textContent = it.score === null || it.score === undefined ? '—' : Number(it.score).toFixed(4);
    var tag = document.createElement('span');
    tag.className = 'tag ' + it.status;
    tag.textContent = it.status === 'scored' ? 'valutata' : (it.status === 'leased' ? 'in calcolo' : 'in attesa');
    right.appendChild(sc); right.appendChild(document.createTextNode(' ')); right.appendChild(tag);
    h.appendChild(name); h.appendChild(right);
    card.appendChild(h);

    if (it.vector) {
      VEC.forEach(function (c) {
        var raw = it.vector[c.key];
        var scale = c.key === 'cycles' ? cycleMax : 1;
        var row = div('vec');
        row.appendChild(div('', c.label));
        row.appendChild(bar(scale ? raw / scale : 0));
        row.appendChild(div('n', num(raw, c.dec)));
        card.appendChild(row);
      });
    } else {
      card.appendChild(div('muted', 'Nessun punteggio di screening ancora consegnato.'));
    }
    if (it.val) {
      card.appendChild(div('muted', 'Validazione (semi tenuti da parte): ' + num(it.val.score, 4)
        + (it.val.floorsPassed ? ' · soglie superate' : ' · soglie non superate')));
    }

    var det = document.createElement('details');
    det.className = 'genes';
    var sum = document.createElement('summary');
    sum.textContent = 'Geni (' + (spec ? spec.length : 0) + ')';
    det.appendChild(sum);
    (spec || []).forEach(function (g) {
      var val = it.genes ? it.genes[g.key] : undefined;
      var row = div('g');
      row.appendChild(div('', g.key));
      var frac = (typeof val === 'number' && g.max > g.min) ? (val - g.min) / (g.max - g.min) : 0;
      row.appendChild(bar(frac));
      var n = div('n', num(val, g.integer ? 0 : 2));
      n.title = g.min + ' … ' + g.max;
      row.appendChild(n);
      det.appendChild(row);
    });
    card.appendChild(det);
    return card;
  }

  function render(p) {
    lastOk = Date.now();
    el('err').textContent = '';
    el('gen').textContent = num(p.gen);
    el('ev').textContent = num(p.evaluations) + ' / ' + num(p.budget);
    el('lvl').textContent = num(p.level);
    el('tot').textContent = num(p.popSize);
    el('when').textContent = 'dati cambiati alle ' + new Date((p.changed || p.servedAt || 0) * 1000).toLocaleTimeString();

    var grid = el('grid');
    clear(grid);
    var rows = (p.individuals || []).slice();
    if (!rows.length) { grid.appendChild(div('muted', 'Nessuna popolazione disponibile: la corsa non è ancora iniziata.')); return; }
    var scored = rows.filter(function (r) { return r.status === 'scored'; });
    rows.sort(function (a, b) {
      var sa = a.score === null || a.score === undefined ? -1 : a.score;
      var sb = b.score === null || b.score === undefined ? -1 : b.score;
      if (sa === sb) { return a.i - b.i; }
      return sb - sa;
    });
    if (!scored.length) {
      el('err').className = 'muted';
      el('err').textContent = 'Nessun individuo ancora valutato in questa generazione: la griglia mostra gli individui in attesa, senza punteggi.';
    }
    var cycleMax = 1;
    rows.forEach(function (r) { if (r.vector && r.vector.cycles > cycleMax) { cycleMax = r.vector.cycles; } });
    rows.forEach(function (r) { grid.appendChild(individual(r, p.geneSpec, cycleMax)); });
  }

  function load() {
    /* No cached reading and no unbounded wait (cycle 032): a browser may reuse a persistent connection
     * whose peer died silently, and without a timeout the promise never settles — the page would keep
     * showing the PREVIOUS numbers as if they were current, which is exactly what AC-06 forbids. */
    fetch(API + '?op=population', { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(8000) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok && j.data) { render(j.data); return; }
        fail(j && j.error ? j.error : 'risposta non valida');
      })
      .catch(function (e) { fail(e && e.message ? e.message : 'errore di rete'); });
  }

  function fail(why) {
    /* An old reading must never look current: the grid is emptied and the reason is stated. */
    clear(el('grid'));
    el('err').className = '';
    el('err').style.color = '#ff8f8f';
    el('err').textContent = 'Server non raggiungibile (' + why + ')'
      + (lastOk ? ' — ultimo aggiornamento riuscito alle ' + new Date(lastOk).toLocaleTimeString() + '.' : '.');
  }

  function loop() { if (document.visibilityState !== 'hidden') { load(); } setTimeout(loop, REFRESH_MS); }
  el('refresh').addEventListener('click', load);
  load();
  setTimeout(loop, REFRESH_MS);
})();
