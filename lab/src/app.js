/* Particle Elements — application shell. Owns the run loop, the controls and the
 * diagnostics. All DOM writes use textContent / createElement / setAttribute, so
 * no HTML-string sink is reachable from data (the project's anti-injection rule).
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  function $(id) { return document.getElementById(id); }
  function fmt(v, d) { d = d === undefined ? 2 : d; return (typeof v === 'number' && isFinite(v)) ? v.toFixed(d) : '—'; }
  function setText(el, t) { if (el) { el.textContent = t; } }

  var toastTimer = null;
  function toast(msg, isError) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    el.classList.toggle('err', !!isError);
    if (toastTimer) { clearTimeout(toastTimer); }
    toastTimer = setTimeout(function () { el.classList.add('hidden'); }, 4200);
  }

  var config, engine, renderer, running = false, lastTs = 0, loopPhase = null;
  var detector = null;
  var rowsSim = [], rowsPhase = [], rowsPhaseParams = [], editPhase = 'fire', palette = 'spec';
  var history = { t: [], ke: [], bonds: [], deg: [] };
  var frameTimes = [], fps = 0, simMs = 0, drawMs = 0;

  function boot() {
    var canvas = $('view');
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) { $('fallback').classList.add('show'); return; }
    renderer = new PE.Renderer(canvas);

    var v = PE.Params.validate(PE.Params.defaults());
    config = v.config;
    engine = new PE.Engine(config);
    engine.reset(config.seed, config.count);
    detector = PE.Detector.create();

    buildAll();
    resize();
    window.addEventListener('resize', resize);
    wireTop();
    wireCanvas(canvas);

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { running = false; updatePlay(); toast('Movimento ridotto attivo: la simulazione parte in pausa (usa Passo per avanzare).', false); }
    else { running = true; updatePlay(); }

    renderer.view.mode = $('viewmode').value;
    lastTs = 0;

    if ((location.hash || '').indexOf('selftest') >= 0) { runSelfTest(); return; }
    requestAnimationFrame(frame);
  }

  /* Headless / manual self-test: advance a fixed number of simulated seconds
   * deterministically (no rAF), render one frame, and publish the numbers so a
   * browser harness can read them from the DOM or from globalThis.__pe. */
  function runSelfTest() {
    var tm = /t=([\d.]+)/.exec(location.hash || '');
    var seconds = (function () { var stv = PE.Params.validateSelftestTime(tm ? tm[1] : undefined); if (!stv.ok) { toast('Parametro #selftest&t non valido: ' + stv.error, true); } return stv.seconds; })();
    for (var k = 0; k < Math.round(seconds / PE.Engine.getDt()); k++) { engine.substep(engine.t); }
    var m = engine.metrics();
    renderer.view.mode = 'bonds';
    renderer.draw(engine.snapshot(), engine.phase.at(engine.t).name, m);
    var mirror = null;
    var redraw = function () { renderer.draw(engine.snapshot(), engine.phase.at(engine.t).name, m); if (mirror) { mirror.src = $('view').toDataURL('image/png'); } };
    var res = {
      phase: engine.phase.at(engine.t).name, bonds: m.bonds, degree: +m.meanDegree.toFixed(3), overlap: +m.overlap.toFixed(4),
      ke: +m.meanKE.toFixed(3), nan: engine.nan, safety: engine.safety, hash: PE.Engine.hash(engine),
      canvasW: $('view').width, canvasH: $('view').height, phaseCount: PE.Params.SCHEMA.length
    };
    try {
      var c2d = $('view').getContext('2d');
      var px = c2d.getImageData(0, 0, $('view').width, $('view').height).data;
      var lit = 0, sum = 0;
      for (var q = 0; q < px.length; q += 4) { var v = px[q] + px[q + 1] + px[q + 2]; sum += v; if (v > 24) { lit++; } }
      res.litPixels = lit; res.meanBrightness = +(sum / (px.length / 4)).toFixed(2);
    } catch (e) { res.pixelError = String(e && e.message); }
    globalThis.__pe = res;
    var pre = document.createElement('pre');
    pre.id = 'selftest';
    pre.style.position = 'absolute'; pre.style.left = '-9999px';
    pre.textContent = 'SELFTEST ' + JSON.stringify(res);
    document.body.appendChild(pre);

    /* Mirror the rendered canvas into an <img data:> so a headless screenshot
     * captures the frame even when the browser does not composite the canvas.
     * CSP img-src data: allows it; no network is touched. */
    try {
      mirror = new Image();
      mirror.style.position = 'absolute'; mirror.style.inset = '0'; mirror.style.width = '100%'; mirror.style.height = '100%';
      mirror.style.zIndex = '2'; mirror.alt = 'fotogramma della simulazione';
      document.getElementById('stage').appendChild(mirror);
    } catch (e) { /* drawing to image failed: the canvas is still on screen */ }
    redraw();
    window.addEventListener('resize', redraw);
    setInterval(redraw, 200);
  }
  void 0;

  function buildAll() {
    var simBox = $('simControls'); simBox.textContent = '';
    rowsSim = PE.Panels.buildSimControls(simBox, config, function (id, val) {
      if (id === 'count' || id === 'seed' || id === 'fieldW' || id === 'fieldH') { showRestartBadge(true); }
      renderer.fit(config.fieldW, config.fieldH);
    });
    var pc = $('phaseControls'); pc.textContent = '';
    PE.Panels.buildPhaseControls(pc, config);
    rebuildPhaseParams();
    buildPopulationUI();

    $('editPhase').addEventListener('change', function () { editPhase = $('editPhase').value; rebuildPhaseParams(); });
    $('model').addEventListener('change', function () { applyModel($('model').value, $('rupture').value); });
    $('rupture').addEventListener('change', function () { applyModel($('model').value, $('rupture').value); });
    $('phaseMode').addEventListener('change', function () { config.schedule.mode = $('phaseMode').value; engine.phase.mode = config.schedule.mode; });

    /* preset textarea (offline: no download, no network) */
    var ta = document.createElement('textarea');
    ta.id = 'configJson'; ta.rows = 5; ta.style.width = '100%'; ta.style.marginTop = '6px';
    ta.style.background = '#0a0c1a'; ta.style.color = '#cfd6ff'; ta.style.border = '1px solid #2a3060';
    ta.style.borderRadius = '6px'; ta.style.fontFamily = 'monospace'; ta.style.fontSize = '11px';
    ta.placeholder = 'Qui compare/si incolla la configurazione JSON (preset).';
    $('panel').appendChild(ta);

    setText($('about'), 'Concept: ' + config.engineVersion + ' · schema ' + config.schema + '. Metafora dichiarata: non si simulano quattro sostanze reali.');
  }

  function rebuildPhaseParams() {
    var box = $('phaseParams'); box.textContent = '';
    rowsPhaseParams = PE.Panels.buildPhaseParams(box, config, editPhase, function () { });
  }

  /* Cycle 011: the population panel + the realized statistics readout. The
   * apply path ALWAYS goes through Params.validate (UX Q1): an impossible
   * distribution is refused with a toast and nothing is applied. */
  function buildPopulationUI() {
    var box = $('popControls'); if (!box) { return; }
    PE.Panels.buildPopulationPanel(box, config, function () {
      var v = PE.Params.validate(config);
      if (!v.ok) { toast('Distribuzione rifiutata (nessuna modifica applicata): ' + v.errors.join('; '), true); return; }
      config = v.config;
      engine.config.population = config.population;
      restart();
      updatePopStats();
      toast('Popolazione rigenerata (' + config.population.mode + ').', false);
    }, updatePopStats);
    updatePopStats();
  }

  function updatePopStats() {
    var el = $('popStats'); if (!el || !engine.popStats) { return; }
    var lines = ['realizzata su N=' + engine.n + ' (seed ' + (config.population.seed === undefined ? config.seed : config.population.seed) + '):'];
    PE.Params.POP_ORDER.forEach(function (name) {
      var st = engine.popStats[name];
      lines.push('  ' + name + ': media ' + st.mean.toFixed(3) + ' · sd ' + st.sd.toFixed(3) + ' · CV ' + st.cv.toFixed(3) + ' [' + st.min.toFixed(2) + ', ' + st.max.toFixed(2) + ']');
    });
    var c = engine.popStats.corr || {};
    Object.keys(c).forEach(function (k) { lines.push('  corr ' + k + ' = ' + c[k].toFixed(3)); });
    el.textContent = lines.join('\n');
  }

  function applyModel(model, rupture) {
    config.model = model; config.rupture = rupture;
    engine.config.model = model; engine.config.rupture = rupture;
    engine.flags = (function () {
      return model === 'A' ? { localNoise: false, densityAttr: false, localStress: false, ambient: false }
        : model === 'B' ? { localNoise: true, densityAttr: true, localStress: true, ambient: true }
          : { localNoise: true, densityAttr: true, localStress: true, ambient: false };
    })();
    if (model === 'B') {
      var keys = ['kRep', 'kAtt', 'noise', 'flow', 'bondK', 'bondForm', 'bondBreak'], names = config.schedule.order, avg = {};
      keys.forEach(function (k) { var s = 0; names.forEach(function (n) { s += config.phases[n][k]; }); avg[k] = s / names.length; });
      engine.ambient = avg;
    } else { engine.ambient = null; }
    restart();
  }

  function showRestartBadge(on) { $('restartbadge').hidden = !on; }
  function restart() {
    engine.config.count = config.count; engine.config.seed = config.seed;
    engine.config.fieldW = config.fieldW; engine.config.fieldH = config.fieldH;
    engine.config.r0 = config.r0; engine.config.rc = config.rc; engine.config.rForm = config.rForm;
    engine.config.maxBonds = config.maxBonds; engine.config.cooldown = config.cooldown;
    engine.config.wallK = config.wallK; engine.config.wallMargin = config.wallMargin;
    engine.config.phases = config.phases; engine.config.schedule = config.schedule;
    engine.config.population = config.population;
    engine.reset(config.seed, config.count);
    if (detector) { detector = PE.Detector.create(); }
    updatePopStats();
    showRestartBadge(false);
    history = { t: [], ke: [], bonds: [], deg: [] };
  }

  function updatePlay() { setText($('btn-play'), running ? 'Pausa' : 'Riprendi'); $('btn-play').classList.toggle('on', running); }

  function wireTop() {
    $('btn-play').addEventListener('click', function () { running = !running; if (running) { lastTs = 0; } updatePlay(); });
    $('btn-step').addEventListener('click', function () { running = false; updatePlay(); engine.advance(1 / 60); renderOnce(); });
    $('btn-restart').addEventListener('click', function () { restart(); });
    $('btn-reset').addEventListener('click', function () {
      config = PE.Params.validate(PE.Params.defaults()).config;
      engine = new PE.Engine(config); engine.reset(config.seed, config.count);
      buildAll(); restart(); toast('Valori iniziali ripristinati.', false);
    });
    $('btn-cycle').addEventListener('click', function () { running = true; updatePlay(); loopPhase = null; config.schedule.mode = 'timeline'; engine.phase.mode = 'timeline'; $('phaseMode').value = 'timeline'; });
    $('btn-loop').addEventListener('click', function () {
      loopPhase = loopPhase ? null : editPhase;
      $('btn-loop').classList.toggle('on', !!loopPhase);
      toast(loopPhase ? ('Loop della fase ' + loopPhase + ' per calibrazione.') : 'Loop disattivato: ciclo completo.', false);
    });
    $('btn-hide').addEventListener('click', function () { document.body.classList.toggle('hide-ui'); });
    $('viewmode').addEventListener('change', function () { renderer.view.mode = $('viewmode').value; });
    $('btn-save').addEventListener('click', function () { $('configJson').value = JSON.stringify(config, null, 1); toast('Configurazione scritta nel riquadro JSON (copiala o salvala con il pulsante di download del preset).', false); });
    $('btn-load').addEventListener('click', function () {
      var s = $('configJson').value.trim();
      if (!s) { toast('Il riquadro JSON e vuoto: incolla un preset.', true); return; }
      loadFromString(s);
    });
    $('btn-default').addEventListener('click', function () { $('configJson').value = JSON.stringify(PE.Params.defaults(), null, 1); toast('Riquadro JSON riempito con i valori iniziali.', false); });
    $('file').addEventListener('change', function (ev) {
      var f = ev.target.files && ev.target.files[0]; if (!f) { return; }
      if (f.size > 262144) { toast('File troppo grande (max 256 KiB).', true); return; }
      var r = new FileReader();
      r.onload = function () { loadFromString(String(r.result)); };
      r.readAsText(f);
    });
    $('btn-save').addEventListener('contextmenu', function () { $('file').click(); });
  }

  function loadFromString(s) {
    var raw;
    try { raw = JSON.parse(s); } catch (e) { toast('JSON non valido: ' + e.message, true); return; }
    var v = PE.Params.validate(raw);
    if (!v.ok) { toast('Preset rifiutato (nessuna modifica applicata): ' + v.errors.join('; '), true); return; }
    var warnVersion = raw.engineVersion && raw.engineVersion !== v.config.engineVersion;
    config = v.config;
    engine = new PE.Engine(config); engine.reset(config.seed, config.count);
    buildAll(); restart();
    $('model').value = config.model; $('rupture').value = config.rupture; $('phaseMode').value = config.schedule.mode;
    renderer.view.mode = $('viewmode').value;
    toast(warnVersion ? 'Preset caricato con avviso: versione motore diversa, possibile non riproducibilita. Hash config mostrato a lato.' : 'Preset caricato.', !!warnVersion);
  }

  function wireCanvas(canvas) {
    var dragging = false, lx = 0, ly = 0;
    canvas.addEventListener('mousedown', function (e) { dragging = true; lx = e.clientX; ly = e.clientY; });
    window.addEventListener('mouseup', function () { dragging = false; });
    window.addEventListener('mousemove', function (e) { if (!dragging) { return; } renderer.panX += e.clientX - lx; renderer.panY += e.clientY - ly; lx = e.clientX; ly = e.clientY; });
    canvas.addEventListener('wheel', function (e) { e.preventDefault(); renderer.zoom *= (e.deltaY < 0 ? 1.1 : 0.9); renderer.zoom = Math.min(6, Math.max(0.4, renderer.zoom)); }, { passive: false });
  }

  function resize() {
    var c = $('view');
    c.width = Math.max(320, window.innerWidth);
    c.height = Math.max(240, window.innerHeight);
  }

  function loopPhaseApply() {
    if (!loopPhase) { return; }
    var d = config.schedule.duration, names = config.schedule.order, start = 0, i;
    for (i = 0; i < names.length; i++) { if (names[i] === loopPhase) { break; } start += d[names[i]]; }
    if (i >= names.length) { return; }
    var local = engine.t % (d[loopPhase]);
    var target = start + ((engine.t - start) % d[loopPhase]);
    engine.t = target;
  }

  var lastMetricsAt = 0, lastMetrics = null;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!lastTs) { lastTs = ts; }
    var real = Math.min(0.1, (ts - lastTs) / 1000);
    lastTs = ts;
    frameTimes.push(ts); while (frameTimes.length > 60) { frameTimes.shift(); }
    if (frameTimes.length > 1) { fps = 1000 * (frameTimes.length - 1) / (frameTimes[frameTimes.length - 1] - frameTimes[0]); }

    if (running) {
      var t0 = performance.now();
      if (engine.nan === false) { engine.advance(real * config.simSpeed); }
      simMs = performance.now() - t0;
      loopPhaseApply();
    }
    draw();
    var now = ts;
    if (now - lastMetricsAt > 250) { lastMetricsAt = now; sampleMetrics(); }
  }

  function renderOnce() { draw(); sampleMetrics(); }

  function draw() {
    var t0 = performance.now();
    var ph = engine.phase.at(engine.t);
    var snap = engine.snapshot();
    renderer.draw(snap, engine.nan === false ? ph.name : 'fire', lastMetrics);
    drawMs = performance.now() - t0;
    var names = { fire: 'FUOCO', earth: 'TERRA', air: 'ARIA', water: 'ACQUA' };
    var badge = $('phasebadge');
    setText(badge, names[engine.nan === false ? ph.name : 'fire'] || '—');
    badge.style.background = PE.Palette.rgba(PE.Palette.phaseColor(ph.name, palette), 0.25);
    badge.style.color = PE.Palette.rgb(PE.Palette.phaseColor(ph.name, palette));
    setText($('perf'), 'FPS ' + fmt(fps, 0) + ' · fisica ' + fmt(simMs, 1) + ' ms · disegno ' + fmt(drawMs, 1) + ' ms');
    updateEffective(ph);
  }

  function updateEffective(ph) {
    for (var i = 0; i < rowsPhaseParams.length; i++) {
      var r = rowsPhaseParams[i], eff = ph.params[r.def.id];
      r.eff.textContent = PE.Panels.fmt(eff);
      r.eff.classList.toggle('diff', Math.abs(eff - config.phases[editPhase][r.def.id]) > 1e-6);
    }
  }

  function pushHistory(m) {
    history.t.push(m.time); history.ke.push(m.meanKE); history.bonds.push(m.bonds); history.deg.push(m.meanDegree);
    while (history.t.length > 480) { history.t.shift(); history.ke.shift(); history.bonds.shift(); history.deg.shift(); }
  }

  function spark(id, arr, color) {
    var c = $(id), ctx = c.getContext('2d'), w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);
    if (arr.length < 2) { return; }
    var min = Infinity, max = -Infinity;
    for (var i = 0; i < arr.length; i++) { if (arr[i] < min) { min = arr[i]; } if (arr[i] > max) { max = arr[i]; } }
    var span = (max - min) || 1;
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.beginPath();
    for (var j = 0; j < arr.length; j++) {
      var x = j / (arr.length - 1) * w, y = h - 2 - (arr[j] - min) / span * (h - 4);
      if (j === 0) { ctx.moveTo(x, y); } else { ctx.lineTo(x, y); }
    }
    ctx.stroke();
  }

  function sampleMetrics() {
    var m = engine.metrics(); lastMetrics = m; pushHistory(m);
    /* Cycle 011 (M1): the emergent-phase detector observes at its own cadence
     * (0.25 s of simulated time); its label/memberships feed the "Fasi" view. */
    if (detector) {
      var d = PE.Detector.observe(detector, engine);
      m.det = d;
      m.detLocal = d.local ? d.local.perParticle : null;
      var fr = $('fasiReadout');
      if (fr) {
        var names = { fire: 'FUOCO', earth: 'TERRA', air: 'ARIA', water: 'ACQUA' };
        var muTxt = ['fire', 'earth', 'air', 'water'].map(function (k) { return k[0].toUpperCase() + k[1] + ' ' + (d.mu[k] * 100).toFixed(0) + '%'; }).join(' · ');
        var loc = d.local ? d.local.fractions : null;
        var locTxt = loc ? (' · locale: F ' + (loc.fire * 100).toFixed(0) + '% / T ' + (loc.earth * 100).toFixed(0) + '% / A ' + (loc.air * 100).toFixed(0) + '% / W ' + (loc.water * 100).toFixed(0) + '%') : '';
        fr.textContent = 'Rilevatore: ' + (d.label === null ? 'nessuna fase' : names[d.label]) +
          (d.transition ? (' → transizione verso ' + names[d.transition]) : '') + ' · ' + muTxt + locTxt;
      }
    }
    setText($('diagPhase'), (engine.nan === false ? engine.phase.at(engine.t).name : 'ERRORE'));
    setText($('diagTime'), ' · t=' + fmt(m.time, 1) + 's · frame ' + engine.step);
    setText($('m-ke'), fmt(m.meanKE)); setText($('m-speed'), fmt(m.meanSpeed));
    setText($('m-density'), fmt(m.density, 3)); setText($('m-nn'), fmt(m.meanNN));
    setText($('m-bonds'), fmt(m.bonds, 0)); setText($('m-degree'), fmt(m.meanDegree));
    setText($('m-clusters'), fmt(m.clustersGte3, 0)); setText($('m-largest'), fmt(m.largestFraction * 100, 0) + '%');
    setText($('m-strain'), fmt(m.meanBondStrain, 3)); setText($('m-stress'), fmt(m.meanInternalEnergy));
    setText($('m-slow'), fmt(m.fractionSlow * 100, 0) + '%'); setText($('m-collapse'), fmt(m.overlap * 100, 0) + '%');
    var flags = $('diagFlags');
    var s = engine.safety;
    var hot = (s.vmax + s.amax + s.boundary) > 0;
    flags.textContent = (hot ? 'Limitatori: ' : 'Limitatori inattivi. ') + 'v ' + s.vmax + ' · a ' + s.amax + ' · bordo ' + s.boundary + ' · tempo perso ' + fmt(s.lostTime, 2) + 's' + (engine.nan !== false ? ' · NaN su particella ' + engine.nan : '');
    flags.className = hot ? 'badge-warn' : 'small';
    globalThis.__pe = { phase: engine.phase.at(engine.t).name, bonds: m.bonds, overlap: m.overlap, ke: m.meanKE, nan: engine.nan, fps: fps, safety: s };
    spark('spark-ke', history.ke, '#6cf');
    spark('spark-bonds', history.bonds, '#fc6');
    spark('spark-deg', history.deg, '#6ee7a8');
  }

  PE.App = { boot: boot };
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
})();
