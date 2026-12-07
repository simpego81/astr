/* Lab3D — GA panel (DOM). Drives L3.Evolve either in a Web Worker (default, the scene stays fluid)
 * or synchronously as a fallback, and shows progress, a sparkline and the archive. It never touches
 * the simulation: applying an individual goes through the onApplyGenes hook.
 *
 * Live view contract (cycle 019, D-019-LIVE):
 *   panel -> app : hooks.onGeneration(summary, fresh) — once per completed generation ('progress')
 *                  and once at run start ('started', fresh=true: create AND import; the app resets
 *                  its dedup and applies the imported best if present, DEC-1). 'done' is NOT
 *                  emitted: it is a duplicate of the last 'progress' unless the run stopped, and
 *                  the terminal label is handled here locally (DEC-6).
 *                  hooks.onLiveToggle(on) — the "Diretta" checkbox. It governs the VIEW, not the
 *                  search: arming it changes nothing until a generation completes (Q1/P2).
 *   app -> panel : ga.setLive(payload) renders the .galive label. Payload = {mode:'armato'|'sospeso',
 *                  gen, score, level, belowBestEver, bestEver, viewN, viewSeed, note, terminal,
 *                  terminalReason}. The app owns what it applied; this panel owns the run fidelity
 *                  (from the config it sent) — one source of truth per field. */
(function () {
  'use strict';
  var L3 = (globalThis.L3 = globalThis.L3 || {});

  function el(doc, tag, cls, text) { var n = doc.createElement(tag); if (cls) { n.className = cls; } if (text !== undefined) { n.textContent = text; } return n; }

  var HELD_OUT = { n: 200, t: 60, seeds: [909, 1111, 1313], minCycle: 2 };

  function build(doc, host, hooks) {
    var box = el(doc, 'details', 'ga');
    box.appendChild(el(doc, 'summary', '', 'Algoritmo genetico (P3)'));
    var refs = {};

    /* the worker source is embedded by build.mjs in a data script */
    var srcEl = doc.getElementById('ga-src');
    var worker = null, workerError = null;
    var poolSize = 0, poolError = null;
    try {
      if (srcEl && globalThis.Worker && globalThis.Blob && globalThis.URL) {
        var blobUrl = URL.createObjectURL(new Blob([srcEl.textContent], { type: 'application/javascript' }));
        worker = new Worker(blobUrl);
        /* Cycle 024: parallel evaluation. The page creates K compute workers from the SAME bundle and hands one end of
         * a MessageChannel to each, the other ends to the GA worker (no nested Workers). hooks.workers = K (>= 2) is
         * decided by the app; absent -> no pool, nothing changes. Any failure -> the GA worker stays serial. */
        var want = hooks.workers | 0;
        if (want >= 2 && globalThis.MessageChannel) {
          try {
            var ports = [];
            for (var wi = 0; wi < want; wi++) {
              var ch = new MessageChannel(), cw = new Worker(blobUrl);
              cw.postMessage({ cmd: 'serve', port: ch.port1 }, [ch.port1]);
              ports.push(ch.port2);
            }
            worker.postMessage({ cmd: 'pool', ports: ports }, ports);
            poolSize = want;
          } catch (pe) { poolError = String(pe && pe.message); poolSize = 0; }
        }
      }
    } catch (e) { workerError = String(e && e.message); }
    if (!worker) { workerError = workerError || 'Worker non disponibile'; }

    var run = null; /* mirror of the run for the fallback / comparison display */
    var liveLast = null; /* last live-view payload rendered in .galive (set by the app / terminal) */
    var cfg = null; /* config of the last run started from THIS panel (for the label fidelity line) */
    /* Cycle 021 — the run advances by itself (one generation per request) so the view can show every
     * simulation. `epoch` tags every command: replies of an abandoned run (the worker is single-threaded,
     * a stop/start waits for the generation in flight) are discarded, and Interrompi acts at once. */
    var epoch = 0, autoRun = false, busy = false;

    /* --- controls --- */
    var cfgRow = el(doc, 'div', 'row');
    cfgRow.appendChild(el(doc, 'label', '', 'Pop'));
    refs.pop = numInput(doc, 16, 4, 64, 4);
    cfgRow.appendChild(refs.pop);
    cfgRow.appendChild(el(doc, 'label', '', 'Passi'));
    refs.gens = numInput(doc, 4, 1, 200, 1);
    cfgRow.appendChild(refs.gens);
    cfgRow.appendChild(el(doc, 'label', '', 'N'));
    refs.n = numInput(doc, 120, 60, 400, 20);
    cfgRow.appendChild(refs.n);
    cfgRow.appendChild(el(doc, 'label', '', 't'));
    refs.t = numInput(doc, 20, 8, 120, 4);
    cfgRow.appendChild(refs.t);
    cfgRow.appendChild(el(doc, 'label', '', 'Seed'));
    refs.seed = numInput(doc, 7, 1, 99999, 1);
    cfgRow.appendChild(refs.seed);
    box.appendChild(cfgRow);

    var btnRow = el(doc, 'div', 'row');
    refs.start = el(doc, 'button', '', 'Avvia');
    refs.step = el(doc, 'button', '', 'Passi');
    refs.stop = el(doc, 'button', '', 'Interrompi');
    refs.cmp = el(doc, 'button', '', 'Confronta con C15B');
    refs.show = el(doc, 'button', '', 'Vedi il migliore');
    [refs.start, refs.step, refs.stop, refs.cmp, refs.show].forEach(function (b) { btnRow.appendChild(b); });
    box.appendChild(btnRow);

    /* --- live view (D-019-LIVE): ONE new control, default OFF. "Avvia" governs the search, this
     * governs the view: arming it does nothing until a generation completes. --- */
    var liveRow = el(doc, 'div', 'row');
    var liveLab = el(doc, 'label', '');
    liveLab.title = 'Mostra automaticamente il migliore di ogni generazione nella scena (la vista, non la ricerca). La scena è una riproduzione indicativa con i suoi N/seed: non è la simulazione che ha prodotto il punteggio.';
    refs.live = el(doc, 'input'); refs.live.type = 'checkbox'; refs.live.checked = false;
    refs.live.addEventListener('change', function () { if (hooks.onLiveToggle) { hooks.onLiveToggle(refs.live.checked); } });
    liveLab.appendChild(refs.live);
    liveLab.appendChild(el(doc, 'span', '', 'Diretta'));
    liveRow.appendChild(liveLab);
    box.appendChild(liveRow);

    refs.status = el(doc, 'div', 'gastatus', 'Nessuna ricerca avviata · 0 valutazioni');
    box.appendChild(refs.status);
    refs.livelabel = el(doc, 'div', 'galive', ''); /* the honest live label: its own channel, never panel.message (B-3/E5-1) */
    box.appendChild(refs.livelabel);
    refs.chart = el(doc, 'canvas', 'spark'); refs.chart.width = 320; refs.chart.height = 60;
    box.appendChild(refs.chart);
    refs.arch = el(doc, 'div', 'archive');
    box.appendChild(refs.arch);
    function poolNote(live) {
      if (workerError) { return 'Worker non disponibile (' + workerError + '): uso il percorso sincrono, la scena si blocca durante i passi.'; }
      if (poolError) { return 'Calcolo parallelo non disponibile (' + poolError + '): la ricerca resta seriale.'; }
      var k = live === undefined ? poolSize : live;
      return k >= 2 ? ('Calcolo parallelo: ' + k + ' worker (stesso risultato del seriale, bit a bit).') : (poolSize >= 2 ? 'Calcolo parallelo caduto: la ricerca prosegue in modo seriale (stesso risultato).' : '');
    }
    refs.note = el(doc, 'div', 'hint', poolNote());
    box.appendChild(refs.note);
    host.appendChild(box);

    function numInput(d, v, min, max, step) {
      var i = el(d, 'input'); i.type = 'number'; i.value = String(v); i.min = String(min); i.max = String(max); i.step = String(step); return i;
    }
    function config() {
      var n = Math.max(60, Math.min(400, Number(refs.n.value) || 120));
      var t = Math.max(8, Math.min(120, Number(refs.t.value) || 20));
      return { seed: Number(refs.seed.value) || 1, popSize: Math.max(4, Math.min(64, Number(refs.pop.value) || 16)),
        fidelity: { n: n, t: t, seeds: [11], minCycle: 1 },
        validation: { n: Math.min(400, n + 80), t: Math.min(120, t * 2), seeds: [11, 22], minCycle: 2 } };
    }

    function drawChart(history) {
      var c = refs.chart, g = c.getContext('2d');
      g.clearRect(0, 0, c.width, c.height);
      g.fillStyle = '#0b0d16'; g.fillRect(0, 0, c.width, c.height);
      if (!history.length) { g.fillStyle = '#767e97'; g.fillText('nessun dato', 8, 32); return; }
      var maxV = Math.max.apply(null, history.map(function (h) { return Math.max(h.best, h.mean); })) || 1;
      function line(key, color) {
        g.strokeStyle = color; g.beginPath();
        history.forEach(function (h, i) {
          var x = 6 + (c.width - 12) * (history.length === 1 ? 1 : i / (history.length - 1));
          var y = c.height - 6 - (c.height - 12) * (h[key] / maxV);
          if (i === 0) { g.moveTo(x, y); } else { g.lineTo(x, y); }
        });
        g.stroke();
      }
      line('mean', '#5a6b9c'); line('best', '#ffb45c');
      g.fillStyle = '#9aa3c0'; g.font = '10px ui-monospace, monospace';
      g.fillText('migliore ' + history[history.length - 1].best.toFixed(3), 6, 10);
    }

    function showSummary(s) {
      if (!s) { return; }
      var b = s.best ? s.best.score.toFixed(3) : '—';
      var passed = s.history.length ? s.history[s.history.length - 1].floorsPassed : 0;
      refs.status.textContent = 'generazione ' + s.gen + ' · valutazioni ' + s.evaluations + ' · livello L' + s.level +
        ' · migliore ' + b + ' · pavimenti passati ' + passed + '/' + (s.popSize || '?') +
        (s.reinjected ? ' · re-iniezioni ' + s.reinjected : '') +
        (s.stopped ? ' · ferma (' + s.stopped + ')' : '');
      drawChart(s.history || []);
      /* archive list */
      while (refs.arch.firstChild) { refs.arch.removeChild(refs.arch.firstChild); }
      (s.archive || []).slice(-6).forEach(function (a) {
        var row = el(doc, 'div', 'arow');
        row.appendChild(el(doc, 'span', '', 'gen ' + a.gen + ' · ciclo ' + a.vector.cycles.toFixed(1) +
          ' · fase min ' + a.vector.minPhase.toFixed(2) + ' · rob ' + a.vector.robustness.toFixed(2)));
        var v = el(doc, 'button', '', 'Mostra');
        v.addEventListener('click', function () { hooks.onApplyGenes(a.genes); });
        row.appendChild(v);
        refs.arch.appendChild(row);
      });
      if (s.bestEver) {
        var be = el(doc, 'div', 'hint', 'migliore assoluto: generazione ' + s.bestEver.gen + ', punteggio ' + s.bestEver.score.toFixed(3) +
          ' (cicli ' + s.bestEver.vector.cycles.toFixed(1) + ', fase min ' + s.bestEver.vector.minPhase.toFixed(2) + ')');
        refs.arch.appendChild(be);
      }
    }

    function setRunning(on) {
      refs.start.disabled = on; refs.stop.disabled = !on;
      refs.status.className = 'gastatus' + (on ? ' run' : '');
    }
    setRunning(false);

    /* --- live view: transport, honest label, terminal state (D-019-LIVE) --- */
    function emit(s, fresh) { if (hooks.onGeneration) { hooks.onGeneration(s, !!fresh); } }
    function scoreFidelity() {
      if (!cfg || !cfg.fidelity) { return 'fedeltà della corsa (sconosciuta)'; }
      var f = cfg.fidelity;
      return 'a N=' + f.n + ', t=' + f.t + ' s, seed ' + f.seeds.join(',');
    }
    function renderLive() {
      var p = liveLast;
      if (!p || p.mode === 'off') { refs.livelabel.textContent = ''; refs.livelabel.className = 'galive'; refs.livelabel.title = ''; return; }
      refs.livelabel.className = 'galive' + (p.mode === 'armato' ? ' on' : '') + (p.mode === 'sospeso' ? ' sosp' : '');
      if (p.terminal) { /* the run stopped: no more generations will arrive (DEC-6) */
        refs.livelabel.textContent = 'Diretta: corsa ferma (' + (p.terminalReason || '?') + ') · ultima vista generazione ' +
          (p.gen === null || p.gen === undefined ? '—' : p.gen);
        return;
      }
      if (p.mode === 'sospeso') {
        refs.livelabel.textContent = 'Diretta sospesa: ' + (p.note || 'vista presa in mano') + ' — riarma la casella per riprendere.';
        return;
      }
      if (p.stream) { /* cycle 021: the view replays the very simulation the GA evaluated */
        var s = p.seg;
        if (!s) {
          refs.livelabel.textContent = 'Diretta armata: ' + (p.note || 'in attesa della prima simulazione…') + '\nOgni simulazione valutata dal GA comparirà qui, una alla volta.';
          return;
        }
        var kind = s.kind === 'screen' ? 'screening' : 'validazione (rango ' + (s.index + 1) + ')';
        var l1 = 'Generazione ' + s.gen + ' · ' + (s.kind === 'screen' ? 'individuo ' + (s.index + 1) + '/' + s.popSize + ' · ' : '') + kind +
          ' · seed ' + s.seed + (s.segCount > 1 ? ' (' + s.segIndex + '/' + s.segCount + ')' : '') + ' · livello L' + s.level;
        var l2 = 'N=' + s.n + ', t=' + s.t + ' s · velocità ×' + p.speed + ' · in coda: ' + p.backlog;
        if (p.phase === 'fine' || p.phase === 'idle') {
          l2 += ' · punteggio ' + (typeof s.score === 'number' ? s.score.toFixed(3) : '—') + (s.segCount > 1 ? ' (media dei seed)' : '') +
            ' · cicli ' + (typeof s.cycles === 'number' ? s.cycles.toFixed(1) : '—') + ' · pavimenti ' + (s.floorsPassed ? 'passati' : 'non passati');
        } else { l2 += ' · in corso…'; }
        var l3 = p.phase === 'idle'
          ? (p.stopped ? 'Corsa ferma: ultima simulazione mostrata.' : 'In attesa della prossima simulazione (la ricerca sta calcolando).')
          : 'È la simulazione valutata dal GA: stessi geni, N, t e seed (la traiettoria fisica è la stessa).';
        refs.livelabel.textContent = l1 + '\n' + l2 + '\n' + l3;
        refs.livelabel.title = 'Attenzione: le modifiche ai cursori del genoma non applicate vengono sovrascritte alla prossima simulazione.';
        return;
      }
      var fid = 'vista N=' + (p.viewN === null || p.viewN === undefined ? '—' : p.viewN) + ', seed ' +
        (p.viewSeed === null || p.viewSeed === undefined ? '—' : p.viewSeed) +
        ' (riproduzione indicativa, non la simulazione punteggiata) · punteggio ' + scoreFidelity();
      if (p.gen === null || p.gen === undefined) { /* armed, nothing shown yet (fresh run) */
        refs.livelabel.textContent = 'Diretta armata: ' + (p.note || 'in attesa della prima generazione…') + '\n' + fid;
        return;
      }
      var t = 'Diretta: generazione ' + p.gen + ' · punteggio ' + (typeof p.score === 'number' ? p.score.toFixed(3) : '—') +
        ' · livello L' + (p.level === null || p.level === undefined ? '—' : p.level);
      if (p.belowBestEver && p.bestEver) { /* honest dip (e.g. right after the L1->L2 promotion) */
        t += ' · sotto il massimo storico (generazione ' + p.bestEver.gen + ', ' + p.bestEver.score.toFixed(3) + ')';
      }
      refs.livelabel.textContent = t + '\n' + fid;
      refs.livelabel.title = 'Attenzione: le modifiche ai cursori del genoma non applicate vengono sovrascritte quando arriva la generazione successiva (DEC-8).';
    }
    function setLive(p) { liveLast = p; renderLive(); }
    function terminalLive(reason) { /* on a STOPPED run only: 'done' after a plain step is not terminal */
      if (liveLast) { setLive(Object.assign({}, liveLast, { terminal: true, terminalReason: reason || 'ferma' })); }
    }

    /* Ask the worker for ONE more generation, streaming every simulation. Back-pressure: only while the
     * view backlog is at most one population (bounded queue; backlog is 0 when the view is off, so the
     * search is never blocked by a view nobody is watching — C-2). */
    function pump() {
      if (!worker || !autoRun || busy) { return; }
      var backlog = hooks.getBacklog ? hooks.getBacklog() : 0;
      if (!L3.LiveView.shouldPump(backlog, cfg && cfg.popSize)) { return; }
      busy = true;
      worker.postMessage({ cmd: 'step', gens: 1, stream: true, tag: epoch });
    }

    /* --- worker path --- */
    if (worker) {
      worker.onmessage = function (e) {
        var m = e.data || {};
        if (m.tag !== undefined && m.tag !== epoch) { return; } /* reply of an abandoned run */
        if (m.type === 'error') { hooks.onMessage('GA: ' + m.message, true); autoRun = false; busy = false; setRunning(false); return; }
        if (typeof m.pool === 'number' && poolSize >= 2) { refs.note.textContent = poolNote(m.pool); }
        if (m.type === 'started') { setLive(null); showSummary(m.summary); setRunning(true); emit(m.summary, true); pump(); return; }
        if (m.type === 'individual') { if (hooks.onItem) { hooks.onItem(m.item); } return; }
        if (m.type === 'progress') { showSummary(m.summary); emit(m.summary, false); return; }
        if (m.type === 'done') {
          busy = false; showSummary(m.summary);
          if (m.summary && m.summary.stopped) { /* e.g. budget: the view freezes on the simulation on screen (queue dropped) */
            autoRun = false; setRunning(false);
            if (hooks.onRunStop) { hooks.onRunStop(m.summary.stopped); } else { terminalLive(m.summary.stopped); }
            return;
          }
          if (autoRun) { pump(); } else { setRunning(false); }
          return;
        }
        if (m.type === 'comparison') { hooks.onComparison(m.result); return; }
        if (m.type === 'exported') { hooks.onRunText(m.text); return; }
      };
      worker.onerror = function (ev) { hooks.onMessage('GA worker: ' + (ev.message || 'errore'), true); autoRun = false; busy = false; setRunning(false); };
    }

    /* --- commands --- */
    function startRun() {
      var c = config();
      cfg = c; epoch++; busy = false; autoRun = !!worker;
      if (worker) { worker.postMessage({ cmd: 'start', config: c, tag: epoch }); setRunning(true); }
      else {
        run = L3.Evolve.create(c); setLive(null); showSummary(L3.Evolve.summary(run)); setRunning(true); emit(L3.Evolve.summary(run), true);
      }
    }
    refs.start.addEventListener('click', startRun);
    refs.step.addEventListener('click', function () {
      var g = Math.max(1, Number(refs.gens.value) || 1);
      if (worker && autoRun) { hooks.onMessage('La ricerca avanza già da sola: premi Interrompi per i passi manuali.', false); return; }
      if (worker) { worker.postMessage({ cmd: 'step', gens: g, tag: epoch }); }
      else {
        if (!run) { run = L3.Evolve.create(config()); cfg = config(); setLive(null); emit(L3.Evolve.summary(run), true); }
        L3.Evolve.runFor(run, g, function (s) { showSummary(s); emit(s, false); });
        showSummary(L3.Evolve.summary(run));
        hooks.onRunText(L3.Evolve.exportRun(run));
        if (run.stopped) { terminalLive(run.stopped); }
      }
    });
    refs.stop.addEventListener('click', function () {
      if (worker) {
        /* act NOW: the worker may be inside a generation for a minute; its late replies carry the old tag */
        autoRun = false; busy = false; epoch++;
        if (hooks.onRunStop) { hooks.onRunStop('richiesta'); }
        worker.postMessage({ cmd: 'stop', tag: epoch });
      }
      else if (run) { run.stopped = 'richiesta'; showSummary(L3.Evolve.summary(run)); terminalLive('richiesta'); }
      setRunning(false);
    });
    refs.cmp.addEventListener('click', function () {
      if (worker) { worker.postMessage({ cmd: 'compare', heldOut: HELD_OUT }); }
      else if (run) { hooks.onComparison(L3.Evolve.compare(run, HELD_OUT)); }
    });
    refs.show.addEventListener('click', function () {
      if (worker) { worker.postMessage({ cmd: 'best' }); }
      else { var b = run && L3.Evolve.best(run); if (b) { hooks.onApplyGenes(b.genes); } }
    });
    if (worker) { worker.addEventListener('message', function (e) { if (e.data && e.data.type === 'best' && e.data.genes) { hooks.onApplyGenes(e.data.genes); } }); }

    /* Open-the-page behaviour (cycle 021): arm the view and start the search by itself. Only with a Worker:
     * the synchronous fallback would freeze the scene, so there it stays manual. */
    function autostart() {
      if (!worker) { return false; }
      refs.live.checked = true;
      if (hooks.onLiveToggle) { hooks.onLiveToggle(true); }
      startRun();
      return true;
    }

    return { showSummary: showSummary, setRunning: setRunning, setLive: setLive, pump: pump, autostart: autostart, callback: worker, poolSize: poolSize };
  }

  L3.GaPanel = { build: build, HELD_OUT: HELD_OUT };
})();
