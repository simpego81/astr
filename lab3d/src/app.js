/* Lab3D — page glue. One individual, accelerated time (D-015-VIEW).
 * The physics clock is the engine's fixed-step accumulator; performance.now() is used ONLY to size
 * the real frame and to compute the FPS shown in the panel — never inside the forces.
 * #selftest&t=<s>: advance without rAF, draw one frame, read the pixels, publish the numbers in
 * <pre id="selftest"> (read with --dump-dom). */
(function () {
  'use strict';
  var L3 = (globalThis.L3 = globalThis.L3 || {});
  var O = L3.Observer, CFG = O.CONFIG;

  function main() {
    var doc = document;
    var canvas = doc.getElementById('view');
    var host = doc.getElementById('panel');
    var err = doc.getElementById('err');

    var renderer;
    try { renderer = new L3.Renderer(canvas); } catch (e) { err.textContent = 'WebGL non disponibile: ' + e.message; return; }

    var state = { genes: L3.Genome.PRESETS.C15B, seed: 1, n: 1000, speed: 1, paused: false, maxSub: 0, limit: 0 };
    var eng = null, obs = null, acc = 0, last = 0, fps = 0, frames = 0, lastLit = 0, litAt = 0, statsAt = 0;

    function reset(genes, seed, n, keepCamera) {
      /* keepCamera (D-019-LIVE, DEC-5): the live view applies a generation best without fighting the
       * user's camera gestures — but the camera is RE-CENTRED when the box changes (different n).
       * The new n must be compared with the OLD state.n BEFORE the assignment below. */
      var recenter = !keepCamera || n !== state.n;
      state.genes = L3.Genome.validate(genes); state.seed = seed; state.n = n;
      eng = new L3.Engine(state.genes, { seed: seed, n: n, box: L3.boxFor(n) });
      obs = { labels: [], next: 0 };
      acc = 0; lastLit = 0; litAt = 0;
      if (recenter) {
        renderer.cam.target = [eng.opts.box / 2, eng.opts.box / 2, eng.opts.box / 2];
        renderer.cam.dist = eng.opts.box * 2.2;
      }
      renderer._box(eng.opts.box);
      sample();
    }

    function sample() { var t = eng.step * eng.opts.dt; if (t + 1e-9 >= obs.next) { obs.labels.push(O.sample(eng).label); obs.next += CFG.sampleEvery; } }

    function advance(seconds) {
      var dt = eng.opts.dt, steps = Math.round(seconds / dt);
      for (var s = 0; s < steps; s++) { eng.substep(); sample(); }
    }

    function stats() {
      var n = eng.n, sv = 0, sq = 0;
      for (var i = 0; i < n; i++) {
        sv += Math.sqrt(eng.vx[i] * eng.vx[i] + eng.vy[i] * eng.vy[i] + eng.vz[i] * eng.vz[i]);
        sq += eng.q[i];
      }
      var runs = O.dwells(obs.labels), cyc = O.cycles(runs);
      return { t: eng.step * eng.opts.dt, bonds: eng.bondCount(), meanSpeed: sv / n, meanCharge: sq / n,
        label: obs.labels.length ? obs.labels[obs.labels.length - 1] : '-', seq: cyc.seq, cycles: cyc.full,
        fps: fps, paused: state.paused, lit: lastLit };
    }

    /* One pacing step. `state.limit` (cycle 021) is an EXACT substep count: the stream player replays a
     * GA evaluation of t seconds, so the state shown at the end is the evaluated one (no overshoot, C-6). */
    function pace(real) {
      if (state.paused) { return; }
      acc += real * state.speed;
      var dt = eng.opts.dt, steps = 0, cap = 64;
      while (acc >= dt && steps < cap && !(state.limit && eng.step >= state.limit)) { eng.substep(); sample(); acc -= dt; steps++; }
      if (steps === cap) { acc = 0; if (steps > state.maxSub) { state.maxSub = steps; } }
      if (state.limit && eng.step >= state.limit) { acc = 0; }
    }

    /* Cycle 032 — the per-frame extras are throttled by REAL TIME, not by frame count. With the frame count
     * ("every 3 frames") a slow machine walked the label history MORE often the slower it rendered, and the
     * pixel readback (22,6 ms per call measured) ran every 2 s at any frame rate. Neither of them is the
     * dominant cost (the scene physics is, see Step 9), but both were pure waste on top of it. */
    function frame(now) {
      var real = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
      if (real > 0) { fps = fps ? 0.9 * fps + 0.1 / real : 1 / real; }
      pace(real);
      if (liveCtl) { liveCtl.tick(real); }
      renderer.draw(eng);
      frames++;
      if (now - litAt > 10000) { lastLit = renderer.countLit().lit; litAt = now; }
      if (now - statsAt > 240) { statsAt = now; panel.status(stats()); }
      requestAnimationFrame(frame);
    }

    /* ---- panel ---- */
    var liveCtl = null; /* the "Diretta" controller — created after the GA panel is built (below) */
    var panel = L3.Panel.build(doc, host, {
      onPauseToggle: function () {
        state.paused = !state.paused; panel.setPaused(state.paused);
        /* DEC-4: the user's pause wins; on resume, the deferred generation (if the view is still armed) is applied */
        if (!state.paused && liveCtl) { liveCtl.resume(); }
        panel.status(stats());
      },
      onStep: function () { state.paused = true; panel.setPaused(true); advance(0.25); renderer.draw(eng); panel.status(stats()); },
      onReset: function (fromForm) {
        try {
          if (liveCtl) { liveCtl.suspend(fromForm ? 'applicazione manuale (seed/N/genoma)' : 'riavvio manuale'); }
          var g = fromForm ? panel.readGenes() : state.genes;
          reset(g, fromForm ? panel.seed() : state.seed, fromForm ? panel.n() : state.n);
          panel.message('Riavviato (seed ' + state.seed + ', ' + state.n + ' particelle). Genoma valido.', false);
        } catch (e) { panel.message('Genoma non valido: ' + e.message, true); }
      },
      onSpeed: function (f) { state.speed = f; panel.setSpeedLabel(f); },
      onViewToggle: function () { renderer.showBonds = !renderer.showBonds; renderer.showBox = renderer.showBonds; panel.setView(renderer.showBonds, renderer.showBox); },
      onViewReset: function () { renderer.cam.yaw = 0.7; renderer.cam.pitch = 0.45; renderer.cam.dist = eng.opts.box * 2.2; },
      onPreset: function () { panel.setGenes(L3.Genome.PRESETS.C15B); panel.message('Preset C15B caricato: premi Applica.', false); },
      onImport: function (text) {
        try {
          if (liveCtl) { liveCtl.suspend('importazione manuale del genoma'); }
          var g = L3.Genome.importJSON(text); panel.setGenes(g.genes); reset(g.genes, state.seed, state.n); panel.message('Genoma importato e applicato.', false);
        }
        catch (e) { panel.message('Importazione rifiutata: ' + e.message, true); }
      },
      onDownload: function (text) {
        var blob = new Blob([text], { type: 'application/json' });
        var a = doc.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'lab3d-genome.json';
        a.click(); URL.revokeObjectURL(a.href);
      }
    });

    /* ---- camera gestures: mouse, touch and pen (cycle 032). One pointer rotates, two pinch-zoom.
     * Pointer Events cover mouse and touch in ONE path (the old code listened only for the mouse, so the
     * contributor page could not be rotated or zoomed at all on a phone). No timers: events only. ---- */
    (function camera() {
      var pointers = new Map(), pinchDist = 0;
      function spread() {
        var it = pointers.values(), a = it.next().value, b = it.next().value;
        if (!a || !b) { return 0; }
        var dx = a.x - b.x, dy = a.y - b.y;
        return Math.sqrt(dx * dx + dy * dy);
      }
      canvas.style.touchAction = 'none';   /* the scene handles its own gestures; the page still scrolls elsewhere (AC-15) */
      canvas.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button > 0) { return; }
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* not fatal */ } }
        pinchDist = pointers.size >= 2 ? spread() : 0;
      });
      canvas.addEventListener('pointermove', function (e) {
        var p = pointers.get(e.pointerId);
        if (!p) { return; }
        var dx = e.clientX - p.x, dy = e.clientY - p.y;
        p.x = e.clientX; p.y = e.clientY;
        if (pointers.size >= 2) {
          var d = spread();
          if (pinchDist > 1 && d > 1) {   /* finite and non-degenerate: never divide by zero */
            renderer.cam.dist = Math.max(eng.opts.box * 0.6, Math.min(eng.opts.box * 6, renderer.cam.dist * (pinchDist / d)));
          }
          pinchDist = d;
          return;
        }
        renderer.cam.yaw += dx * 0.01;
        renderer.cam.pitch = Math.max(-1.45, Math.min(1.45, renderer.cam.pitch + dy * 0.01));
      });
      function release(e) {
        pointers.delete(e.pointerId);
        pinchDist = pointers.size >= 2 ? spread() : 0;   /* re-baseline: two fingers -> one must not jump */
      }
      canvas.addEventListener('pointerup', release);
      canvas.addEventListener('pointercancel', release);
      canvas.addEventListener('lostpointercapture', release);
      canvas.addEventListener('wheel', function (e) { e.preventDefault(); renderer.cam.dist = Math.max(eng.opts.box * 0.6, Math.min(eng.opts.box * 6, renderer.cam.dist * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });
    })();

    /* ---- genetic algorithm panel (P3). Not built in the verification modes (no rAF, no worker). ---- */
    var hash = location.hash || '';
    var headless = hash.indexOf('selftest') >= 0 || hash.indexOf('gatest') >= 0 || hash.indexOf('gaworker') >= 0 || hash.indexOf('galive') >= 0 ||
      hash.indexOf('gastream') >= 0;

    /* ---- which page is this? (cycle 032) ----
     * The HOME of the site IS this page, and it contributes to the shared run by itself: no hash, no click.
     * The rules, in order: the diagnostic modes win (they are how the page is tested and they must keep
     * working if someone links them); then an explicit hash (#locale / #manuale = laboratory, #contribuisci
     * = the historical alias); then the protocol — a page opened from the file system has no server, so it
     * is the local laboratory; a page served over http(s) contributes. There is never a silent switch: the
     * mode is written in the panel and the stop button is always there. */
    var wantsLocal = hash.indexOf('locale') >= 0 || hash.indexOf('manuale') >= 0;
    var served = location.protocol === 'http:' || location.protocol === 'https:';
    var mode = headless ? 'local' : (hash.indexOf('contribuisci') >= 0 ? 'contrib' : (wantsLocal ? 'local' : (served ? 'contrib' : 'local')));


    /* ---- live view controller (D-019-LIVE): the policy lives in L3.LiveView (pure); this owns the
     * scene side — the state machine (off|armato|sospeso), the dedup across run boundaries, the
     * deferred payload, the honest label data. The view is READ-ONLY with respect to the run: it
     * never posts anything back to the worker (AC-4). The genes applied are the DECISION's deep
     * copy, never a live reference into the run (DEC-3). ---- */
    function makeLive(api, opts) {
      var mode = 'off', lastGen = null, deferred = null, applied = null;
      /* Stream player (cycle 021): when a Worker streams every simulation, the view replays them one at a
       * time, in order, from a bounded queue. Generation summaries then only mark run boundaries. */
      var HOLD = 1.2; /* real seconds the finished state stays on screen before the next one */
      var stream = false, queue = [], cur = null, hold = 0, idleShown = false, speedInit = false, shown = 0, stoppedFlag = false;
      function pumpBack() { if (api.pump) { api.pump(); } }
      function clearStream() { queue = []; cur = null; hold = 0; state.limit = 0; idleShown = false; stoppedFlag = false; }
      function streamLabel(phase) {
        api.setLive({ mode: mode, stream: true, phase: phase, seg: cur, speed: state.speed, backlog: queue.length,
          gen: cur ? cur.gen : null, shown: shown, stopped: stoppedFlag });
      }
      function startSeg(seg) {
        try {
          panel.setGenes(seg.genes);
          reset(seg.genes, seg.seed, seg.n, true); /* same genes/seed/N as the fitness; camera kept unless the box changes */
          state.limit = Math.round(seg.t / eng.opts.dt);
          if (!speedInit) { speedInit = true; state.speed = 8; panel.setSpeedLabel(8); panel.setSpeed(8); }
          cur = seg; seg.done = false; hold = 0; idleShown = false; shown++;
          streamLabel('run');
        } catch (e) { panel.message('Diretta: simulazione non applicabile: ' + e.message, true); cur = null; state.limit = 0; }
        pumpBack(); /* the backlog just shrank: the search may continue */
      }
      function view() { return { mode: mode, paused: state.paused, lastGen: lastGen }; }
      function label(d, note) {
        api.setLive({ mode: mode, gen: d ? d.gen : null, score: d ? d.score : null, level: d ? d.level : null,
          belowBestEver: d ? d.belowBestEver : false, bestEver: d ? d.bestEver : null,
          viewN: panel.n(), viewSeed: state.seed, note: note || null, stream: stream });
      }
      function apply(d) {
        try {
          panel.setGenes(d.genes);
          reset(d.genes, state.seed, panel.n(), true); /* keepCamera (DEC-5) */
          lastGen = d.gen; applied = { gen: d.gen, json: JSON.stringify(d.genes) }; deferred = null;
          label(d, null);
        } catch (e) { panel.message('Diretta: individuo non applicabile: ' + e.message, true); }
      }
      return {
        setStream: function (on) { stream = !!on; },
        /* one simulation the GA really executed (Evolve.step onEval) */
        item: function (item) {
          if (!stream || mode !== 'armato') { return; } /* view off: nothing queues, so the search is never held back (C-2) */
          L3.LiveView.segments(item).forEach(function (s) { queue.push(s); });
          if (!cur || (cur.done && hold <= 0)) { startSeg(queue.shift()); } else { streamLabel(cur.done ? 'fine' : 'run'); }
        },
        tick: function (real) {
          if (!stream || mode !== 'armato' || !cur) { return; }
          if (!(state.limit && eng.step >= state.limit)) { return; }
          if (!cur.done) { cur.done = true; hold = HOLD; if (opts && opts.onSegEnd) { opts.onSegEnd(cur); } streamLabel('fine'); }
          if (state.paused) { return; } /* a pause freezes the hold too */
          hold -= real;
          if (hold > 0) { return; }
          if (queue.length) { startSeg(queue.shift()); }
          else if (!idleShown) { idleShown = true; streamLabel('idle'); }
        },
        backlog: function () { return queue.length; },
        /* the run was stopped: the simulation on screen finishes and freezes, nothing new follows */
        stopped: function () { queue = []; stoppedFlag = true; if (stream && mode === 'armato') { streamLabel(cur && !cur.done ? 'run' : 'idle'); } },
        toggle: function (on) {
          mode = on ? 'armato' : 'off'; deferred = null;
          if (stream) { clearStream(); pumpBack(); }
          if (!on) { api.setLive(null); } else { label(null, stream ? 'in attesa della prima simulazione…' : 'in attesa della prima generazione…'); }
        },
        handle: function (summary, fresh) {
          if (stream) { /* run boundary only: individuals drive the view */
            if (fresh) { lastGen = null; applied = null; clearStream(); if (mode === 'armato') { label(null, 'in attesa della prima simulazione…'); } }
            return;
          }
          if (fresh) { lastGen = null; deferred = null; applied = null; } /* run boundary: create AND import (DEC-1) */
          var d = L3.LiveView.decide(summary, view());
          if (d.action === 'apply') { apply(d); return; }
          if (d.action === 'defer') { deferred = d; label(d, 'in pausa: applicato al ripristino'); return; }
          if (mode === 'armato' && fresh) { label(null, 'in attesa della prima generazione…'); }
        },
        suspend: function (reason) {
          if (mode !== 'armato') { return; }
          mode = 'sospeso'; deferred = null; /* DEC-4: suspending CLEARS the deferred payload */
          if (stream) { clearStream(); pumpBack(); }
          api.setLive({ mode: 'sospeso', note: reason, viewN: panel.n(), viewSeed: state.seed });
        },
        resume: function () { if (deferred && mode === 'armato') { apply(deferred); } }, /* only if still armed (DEC-4) */
        info: function () {
          return { mode: mode, lastGen: lastGen, appliedGen: applied ? applied.gen : null,
            appliedJson: applied ? applied.json : null, deferredGen: deferred ? deferred.gen : null,
            queued: queue.length, shown: shown, holding: !!(cur && cur.done && hold > 0), busy: !!cur && (!cur.done || hold > 0 || queue.length > 0) };
        }
      };
    }

    /* Cycle 024: compute workers for the GA. Default = cores - 2 (the render thread and the GA worker keep theirs), at most 8
     * (measured: beyond that the generation is bound by the longest validation, D-022-SCALE); #workers=N overrides, 0/1 = serial. */
    function poolWorkers() {
      var mw = /[#&]workers=([0-9]+)/.exec(hash);
      if (mw) { return Math.min(32, Number(mw[1])); }
      var hc = Number(globalThis.navigator && navigator.hardwareConcurrency) || 0;
      return Math.max(0, Math.min(8, hc - 2));
    }

    /* ---- shared-run contributor mode (cycle 031; the DEFAULT of the served page since cycle 032) ----
     * The browser asks the shared server for the next needed simulation, runs it on its own worker pool
     * and delivers the per-seed results. The scene stays available. Opened from the file system nothing
     * changes: the local laboratory runs as before. */
    if (mode === 'contrib') {
      var mApi = /[#&]api=([^&]+)/.exec(hash);
      /* The Owner asked for a page that starts by itself. The one honest limit: if the browser itself
       * declares data saving, the work is NOT started without an explicit click (CPU, battery, traffic). */
      var saveData = !!(navigator.connection && navigator.connection.saveData);
      var contrib = L3.Contributor.build(doc, host, {
        apiBase: mApi ? decodeURIComponent(mApi[1]) : 'api/api.php',
        workers: poolWorkers(),
        served: served
      });
      reset(state.genes, state.seed, state.n);
      panel.setSpeedLabel(state.speed); panel.setView(true, true);
      panel.message('Corsa condivisa: questo browser calcola le prove della ricerca comune e le consegna. La scena resta la stessa.', false);
      contrib.setMode('Modalità: corsa condivisa (contribuisci con la CPU di questo dispositivo)');
      if (saveData) {
        contrib.setMode('Modalità: corsa condivisa — in pausa (il browser dichiara il risparmio dati)');
        contrib.note('Il browser dichiara il risparmio dati attivo: non parto da solo. Premi «Avvia» se vuoi contribuire lo stesso.');
      }
      renderer.resize();
      requestAnimationFrame(function (n2) { last = n2; frame(n2); });
      if (!saveData) { contrib.start(); }
      globalThis.__contrib = contrib;
      return;
    }
    var ga = headless ? { showSummary: function () {}, setRunning: function () {}, setLive: function () {}, pump: function () {}, autostart: function () { return false; } } : L3.GaPanel.build(doc, host, {
      onApplyGenes: function (genes) {
        try {
          if (liveCtl) { liveCtl.suspend('vista manuale'); } /* the user took the view in hand (DEC-4) */
          panel.setGenes(genes); reset(genes, state.seed, panel.n()); panel.message('Individuo del GA applicato alla vista.', false);
        }
        catch (e) { panel.message('Individuo non applicabile: ' + e.message, true); }
      },
      onComparison: function (r) {
        panel.message('Confronto sui seed tenuti da parte (' + r.fidelity.seeds.join(', ') + '): GA ' + r.candidate.score.toFixed(3) +
          ' contro C15B ' + r.baseline.score.toFixed(3) + ' → ' + (r.improves ? 'il GA migliora' : 'il GA NON migliora'), !r.improves);
        ga.showSummary(null);
      },
      onRunText: function (text) { panel.genomeText(text.length > 20000 ? text.slice(0, 20000) + '…' : text); },
      onMessage: function (t, bad) { panel.message(t, bad); },
      onLiveToggle: function (on) { if (liveCtl) { liveCtl.toggle(on); } },
      onGeneration: function (s, fresh) { if (liveCtl) { liveCtl.handle(s, fresh); } },
      onItem: function (item) { if (liveCtl) { liveCtl.item(item); } },
      getBacklog: function () { return liveCtl ? liveCtl.backlog() : 0; },
      onRunStop: function () { if (liveCtl) { liveCtl.stopped(); } },
      workers: poolWorkers()
    });
    if (!headless) { liveCtl = makeLive(ga); liveCtl.setStream(!!ga.callback); }

    /* A genome can be carried in the URL (#...&g=<encodeURIComponent(JSON)>): it makes an individual
     * shareable and reproducible, and it is how the frames of a chosen individual are captured. */
    function geneFromHash() {
      var m = /[#&]g=([^&]+)/.exec(hash);
      if (!m) { return null; }
      try { return L3.Genome.validate(JSON.parse(decodeURIComponent(m[1]))); }
      catch (e) { panel.message('Genoma nell\\u2019indirizzo rifiutato: ' + e.message, true); return null; }
    }

    /* ---- self-test (no rAF) ---- */
    if (hash.indexOf('selftest') >= 0) {
      var m = /t=([0-9.]+)/.exec(hash);
      var seconds = m ? Number(m[1]) : 40;
      var mn = /n=([0-9]+)/.exec(hash), msd = /seed=([0-9]+)/.exec(hash);
      if (mn) { state.n = Math.max(50, Math.min(1200, Number(mn[1]))); }
      if (msd) { state.seed = Number(msd[1]); }
      var g0 = geneFromHash() || L3.Genome.PRESETS.C15B;
      var e2 = new L3.Engine(g0, { seed: state.seed, n: state.n, box: L3.boxFor(state.n) });
      var labels = [], next = 0;
      var tRun0 = performance.now();
      for (var s = 0; s < Math.round(seconds / e2.opts.dt); s++) {
        e2.substep();
        var t = e2.step * e2.opts.dt;
        if (t + 1e-9 >= next) { labels.push(O.sample(e2).label); next += CFG.sampleEvery; }
      }
      var tRun1 = performance.now();
      eng = e2; obs = { labels: labels, next: next };
      renderer.cam.target = [e2.opts.box / 2, e2.opts.box / 2, e2.opts.box / 2]; renderer.cam.dist = e2.opts.box * 2.2; renderer._box(e2.opts.box);
      renderer.draw(e2);
      var tDraw1 = performance.now();
      var lit = renderer.countLit();
      var runs = O.dwells(labels), cyc = O.cycles(runs);
      var res = { seconds: seconds, seed: state.seed, n: e2.n, label: labels[labels.length - 1], seq: cyc.seq, cycles: cyc.full,
        chain: cyc.bestChain, bonds: e2.bondCount(), nan: e2.counters.nan, clamps: e2.counters.clamps,
        cascade: +O.cascade(e2.events).frac.toFixed(3), litPixels: lit.lit, warm: lit.warm, cold: lit.cold,
        yellow: lit.yellow, green: lit.green, configHash: O.configHash(), engine: L3.ENGINE_VERSION, math: L3.MathExact.PROFILE, genes: e2.g,
        runMs: +(tRun1 - tRun0).toFixed(1), drawMs: +(tDraw1 - tRun1).toFixed(1),
        msPerSimSecond: +((tRun1 - tRun0) / seconds).toFixed(1) };
      var pre = doc.createElement('pre'); pre.id = 'selftest';
      pre.textContent = 'SELFTEST ' + JSON.stringify(res);
      doc.body.appendChild(pre);
      globalThis.__l3 = res;
      return;
    }

    /* ---- GA worker check: does the blob Worker actually run the search off the scene thread? ---- */
    if (hash.indexOf('gaworker') >= 0) {
      var pre3 = doc.createElement('pre'); pre3.id = 'gaworker'; pre3.textContent = 'WORKER pending';
      doc.body.appendChild(pre3);
      var gp = L3.GaPanel.build(doc, host, { onApplyGenes: function () {}, onComparison: function () {}, onRunText: function () {}, onMessage: function () {},
        onGeneration: function () {}, onLiveToggle: function () {} }); /* live hooks stubbed: guard + stub (A-6) */
      var msgs = [];
      if (gp.callback) {
        gp.callback.addEventListener('message', function (e) {
          var d = e.data || {};
          msgs.push({ type: d.type, gen: d.summary ? d.summary.gen : null, ev: d.summary ? d.summary.evaluations : null });
          pre3.textContent = 'WORKER ' + JSON.stringify(msgs.slice(-4));
        });
        gp.callback.postMessage({ cmd: 'start', config: { seed: 3, popSize: 4,
          fidelity: { n: 60, t: 8, seeds: [11], minCycle: 1 }, validation: { n: 60, t: 8, seeds: [11], minCycle: 1 } } });
        gp.callback.postMessage({ cmd: 'step', gens: 1 });
      } else { pre3.textContent = 'WORKER none (blob worker unavailable)'; }
      reset(state.genes, state.seed, state.n);
      renderer.resize(); renderer.draw(eng);
      return;
    }

    /* ---- GA self-test (AC-1710): the SAME Evolve, run synchronously so --dump-dom can read it ---- */
    if (hash.indexOf('gatest') >= 0) {
      function num(name, def) { var m = new RegExp(name + '=([0-9]+)').exec(hash); return m ? Number(m[1]) : def; }
      var gens = num('gens', 2), popSize = num('pop', 8), nG = num('n', 100), tt = num('t', 16), sd = num('seed', 7);
      var cfg = { seed: sd, popSize: popSize, fidelity: { n: nG, t: tt, seeds: [11], minCycle: 1 },
        validation: { n: nG + 80, t: tt * 2, seeds: [11, 22], minCycle: 2 } };
      var t0 = performance.now();
      var run = L3.Evolve.create(cfg);
      L3.Evolve.runFor(run, gens);
      var t1 = performance.now();
      var cmp = L3.Evolve.compare(run, L3.GaPanel.HELD_OUT);
      var t2 = performance.now();
      var b = L3.Evolve.best(run);
      var res = { gens: run.gen, popSize: popSize, evaluations: run.evaluations, level: run.level, reinjected: run.reinjected,
        firstGenBest: run.history.length ? run.history[0].best : null,
        best: b ? { score: b.score, vector: b.vector, floorsPassed: b.floorsPassed, genes: b.genes } : null,
        history: run.history, archiveSize: run.archive.length,
        compare: { ga: cmp.candidate.score, base: cmp.baseline.score, improves: cmp.improves, delta: cmp.delta,
          gaCycles: cmp.candidate.vector.cycles, baseCycles: cmp.baseline.vector.cycles,
          gaFloors: cmp.candidate.floorsPassed, baseFloors: cmp.baseline.floorsPassed },
        ms: { evolve: +(t1 - t0).toFixed(0), compare: +(t2 - t1).toFixed(0) },
        observer: O.configHash(), fitness: L3.Fitness.configHash(), engine: L3.ENGINE_VERSION, math: L3.MathExact.PROFILE };
      reset(state.genes, sd, 100);
      renderer.resize(); renderer.draw(eng);
      res.litPixels = renderer.countLit().lit;
      var pre2 = doc.createElement('pre'); pre2.id = 'gatest';
      pre2.textContent = 'GATEST ' + JSON.stringify(res);
      doc.body.appendChild(pre2);
      globalThis.__ga = res;
      return;
    }

    /* ---- LIVE self-test (cycle 020, AC-1901): the REAL makeLive controller + the REAL GA panel,
     * driven synchronously on a small run, dump-dom-readable. The worker-path wiring (worker
     * onmessage -> onGeneration) is NOT exercised here — same honest split as cycle 017: protocol in
     * Node (worker.test.mjs), integration here, browser plumbing = human check L3-7/C-1704. ---- */
    if (hash.indexOf('galive') >= 0) {
      function numl(name, def) { var m = new RegExp(name + '=([0-9]+)').exec(hash); return m ? Number(m[1]) : def; }
      var gensL = numl('gens', 3), popL = numl('pop', 6), nL = numl('n', 80), tL = numl('t', 10), sdL = numl('seed', 7);
      var appliedL = [];
      var gpL = L3.GaPanel.build(doc, host, {
        onApplyGenes: function () {}, onComparison: function () {}, onRunText: function () {}, onMessage: function () {},
        onLiveToggle: function (on) { ctlL.toggle(on); },
        onGeneration: function (s, fresh) { ctlL.handle(s, fresh); }
      });
      var ctlL = makeLive(gpL);
      ctlL.toggle(true); /* armed BEFORE the run starts, like a user watching from generation 1 */
      var galEl = doc.querySelector('.galive');
      reset(state.genes, sdL, panel.n());
      renderer.resize(); renderer.draw(eng);
      /* a distinctive camera, like a user who rotated/zoomed: keepCamera must preserve it (DEC-5) */
      renderer.cam.yaw = 1.23; renderer.cam.pitch = 0.9; renderer.cam.dist = eng.opts.box * 5; renderer.cam.target = [1, 2, 3];
      var cam0 = { yaw: renderer.cam.yaw, pitch: renderer.cam.pitch, dist: renderer.cam.dist, target: renderer.cam.target.slice() };
      var runL = L3.Evolve.create({ seed: sdL, popSize: popL, budget: 100000,
        fidelity: { n: nL, t: tL, seeds: [11], minCycle: 1 }, validation: { n: nL, t: tL, seeds: [11], minCycle: 1 } });
      ctlL.handle(L3.Evolve.summary(runL), true); /* 'started': fresh, best null at gen 0 -> waiting label, NO apply */
      var startedLabel = galEl ? galEl.textContent : '';
      var startedAppliedGen = ctlL.info().appliedGen; /* captured HERE: at start it must be null (DEC-1a) */
      var t0 = performance.now();
      L3.Evolve.runFor(runL, gensL, function (s) {
        ctlL.handle(s, false);
        var inf = ctlL.info();
        appliedL.push({ gen: s.gen, appliedJson: inf.appliedJson, bestJson: s.best ? JSON.stringify(s.best.genes) : null,
          mode: inf.mode, lastGen: inf.lastGen });
      });
      var t1 = performance.now();
      var lastLabel = galEl ? galEl.textContent : '';
      var cam1 = { yaw: renderer.cam.yaw, pitch: renderer.cam.pitch, dist: renderer.cam.dist, target: renderer.cam.target.slice() };
      renderer.draw(eng);
      var litL = renderer.countLit().lit;
      /* terminal (DEC-6): a stopped run updates the label WITHOUT applying anything */
      var appliedBeforeTerm = ctlL.info().appliedGen;
      gpL.setLive({ mode: 'armato', gen: ctlL.info().lastGen, score: null, level: null, viewN: panel.n(), viewSeed: state.seed,
        terminal: true, terminalReason: 'test' });
      var terminalLabel = galEl ? galEl.textContent : '';
      var resL = { gens: runL.gen, popSize: popL, evaluations: runL.evaluations, level: runL.level,
        started: { label: startedLabel, appliedGen: startedAppliedGen },
        applied: appliedL, camKept: JSON.stringify(cam0) === JSON.stringify(cam1),
        lastLabel: lastLabel, terminalLabel: terminalLabel, appliedAfterTerminal: ctlL.info().appliedGen === appliedBeforeTerm,
        litPixels: litL, ms: +(t1 - t0).toFixed(0), observer: O.configHash(), engine: L3.ENGINE_VERSION, math: L3.MathExact.PROFILE };
      var preL = doc.createElement('pre'); preL.id = 'galive';
      preL.textContent = 'LIVE ' + JSON.stringify(resL);
      doc.body.appendChild(preL);
      globalThis.__live = resL;
      return;
    }

    /* ---- STREAM self-test (cycle 021, AC-2/AC-3/AC-6): the REAL makeLive stream player driven by a simulated
     * frame loop (pace + tick at 60 fps) on items produced by the real Evolve hook. For every segment the
     * physical state at the end is hashed and compared with an INDEPENDENT engine run with the same
     * genes/seed/N/t: the view shows the evaluated trajectory, not an approximation. The worker plumbing
     * stays a human check (L3-7), as in cycles 017/020. ---- */
    if (hash.indexOf('gastream') >= 0) {
      var gpS = L3.GaPanel.build(doc, host, { onApplyGenes: function () {}, onComparison: function () {}, onRunText: function () {},
        onMessage: function () {}, onLiveToggle: function () {}, onGeneration: function () {} });
      var ends = [];
      function stateHash(e) {
        var h = 2166136261 >>> 0, arrs = [e.x, e.y, e.z, e.vx, e.vy, e.vz, e.q];
        arrs.forEach(function (a) { var u = new Uint32Array(a.buffer, a.byteOffset, a.length * 2); for (var i = 0; i < u.length; i++) { h = Math.imul(h ^ u[i], 16777619) >>> 0; } });
        return h.toString(16);
      }
      var ctlS = makeLive(gpS, { onSegEnd: function (seg) { ends.push({ gen: seg.gen, kind: seg.kind, index: seg.index, seed: seg.seed, n: seg.n,
        steps: eng.step, hash: stateHash(eng), genes: seg.genes, t: seg.t, speed: state.speed, camTarget: renderer.cam.target.slice() }); } });
      ctlS.setStream(true); ctlS.toggle(true);
      reset(state.genes, 1, 120);
      renderer.resize(); renderer.draw(eng);
      renderer.cam.yaw = 1.23; renderer.cam.dist = eng.opts.box * 5;
      var camS0 = renderer.cam.dist;
      var runS = L3.Evolve.create({ seed: 5, popSize: 4, fidelity: { n: 60, t: 8, seeds: [11], minCycle: 1 },
        validation: { n: 80, t: 8, seeds: [11, 22], minCycle: 1 } });
      var emitted = [], tS0 = performance.now();
      L3.Evolve.runFor(runS, 2, null, function (it) { emitted.push(it); });   /* the worker runs AHEAD of the view */
      var expected = [];
      emitted.forEach(function (it) { L3.LiveView.segments(it).forEach(function (s) { expected.push(s); }); });
      var maxQueue = 0, frames = 0, pausedCheck = null;
      function play(maxFrames) {
        while (frames < maxFrames && ctlS.info().busy) {
          pace(1 / 60); ctlS.tick(1 / 60); frames++;
          if (ctlS.info().queued > maxQueue) { maxQueue = ctlS.info().queued; }
          if (pausedCheck === null && ends.length === 1) {   /* a pause freezes the hold: nothing advances */
            state.paused = true;
            var s0 = ctlS.info().shown;
            for (var k = 0; k < 600; k++) { pace(1 / 60); ctlS.tick(1 / 60); }
            pausedCheck = { shownBefore: s0, shownAfter: ctlS.info().shown, held: ctlS.info().holding };
            state.paused = false;
          }
        }
      }
      emitted.forEach(function (it) { ctlS.item(it); });
      var queuedAtStart = ctlS.info().queued;
      play(200000);
      var order = ends.map(function (e2) { return e2.gen + ':' + e2.kind + ':' + e2.index + ':' + e2.seed; });
      var want = expected.map(function (s) { return s.gen + ':' + s.kind + ':' + s.index + ':' + s.seed; });
      /* independent re-simulation of every segment: same genes/seed/N/t, no player involved */
      var mismatches = 0, checked = 0;
      ends.forEach(function (e2) {
        var ref = new L3.Engine(e2.genes, { seed: e2.seed, n: e2.n, box: L3.boxFor(e2.n) });
        var steps = Math.round(e2.t / ref.opts.dt);
        for (var q = 0; q < steps; q++) { ref.substep(); }
        checked++;
        if (stateHash(ref) !== e2.hash || e2.steps !== steps) { mismatches++; }
      });
      var shownAll = ctlS.info().shown;
      /* a stopped run: the simulation on screen finishes, the rest of the queue is dropped */
      emitted.slice(0, 3).forEach(function (it) { ctlS.item(it); });
      ctlS.stopped();
      var queuedAfterStop = ctlS.info().queued, endsBeforeStop = ends.length;
      play(400000);
      var tS1 = performance.now();
      renderer.draw(eng);
      var resS = { simulations: expected.length, items: emitted.length, ends: endsBeforeStop, order: order, want: want, queuedAtStart: queuedAtStart,
        maxQueue: maxQueue, mismatches: mismatches, checked: checked, speed: ends.length ? ends[0].speed : null, paused: pausedCheck,
        shownAll: shownAll, afterStop: { queued: queuedAfterStop, extraShown: ctlS.info().shown - shownAll, endsAdded: ends.length - endsBeforeStop },
        camKept: Math.abs(renderer.cam.dist - camS0) < 1e-9 || ends.some(function (e2) { return e2.n !== 120; }),
        label: (doc.querySelector('.galive') || {}).textContent || '', lit: renderer.countLit().lit, ms: +(tS1 - tS0).toFixed(0),
        observer: O.configHash(), engine: L3.ENGINE_VERSION, math: L3.MathExact.PROFILE };
      var preS = doc.createElement('pre'); preS.id = 'gastream';
      preS.textContent = 'STREAM ' + JSON.stringify(resS);
      doc.body.appendChild(preS);
      globalThis.__stream = resS;
      return;
    }

    var gh = geneFromHash();
    if (gh) { state.genes = gh; panel.setGenes(gh); panel.message('Genoma caricato dall\u2019indirizzo.', false); }
    reset(state.genes, state.seed, state.n);
    panel.setSpeedLabel(state.speed); panel.setView(true, true);
    panel.message('Pronto. Trascina (un dito) per ruotare, pizzica (o usa la rotella) per lo zoom.', false);
    renderer.resize();
    requestAnimationFrame(function (n2) { last = n2; frame(n2); });
    /* Cycle 021: on open the search starts by itself and the view follows every simulation. Only with a
     * Worker (the synchronous fallback would freeze the scene) and not in the explicit manual mode. */
    if (!headless && hash.indexOf('manuale') < 0 && ga.autostart()) {
      panel.message('La ricerca è partita da sola: la scena mostra ogni simulazione valutata, una alla volta (8×). Interrompi per fermarla.', false);
    }
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', main); } else { main(); }
})();
