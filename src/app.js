/* ============================================================================
 * C8 — App shell (L6). Impure: clock, storage, DOM events. This is the ONLY
 * layer that reads Date.now().
 *
 * RENDER STRATEGY (Critic A10): ONE strategy — full fragment swap. Each tick
 * builds a NEW wheel fragment and a NEW table fragment, then inserts both into
 * their (never-replaced) hosts in a single synchronous function, so no paint
 * can show one updated and the other stale (AC-54/55).
 *
 * INJECTION RULE (Destroyer P5): user data never reaches a parser. Text goes
 * through textContent; attributes through setAttribute with validated values;
 * elements through createElement. innerHTML/insertAdjacentHTML/outerHTML/
 * document.write are NOT used anywhere in this file.
 * ========================================================================== */
(function (Astr) {
  'use strict';

  var D = Astr.data, E = Astr.ephemeris, TR = Astr.timeres, F = Astr.format;
  var V = Astr.view;

  var KEY = 'astr.v1.natal';
  var REFRESH_MS = 30000;
  var CLOCK_MIN = Date.UTC(2000, 0, 1);
  var CLOCK_MAX = Date.UTC(2100, 11, 31, 23, 59, 59);
  var DATE_MIN = '1900-01-01', DATE_MAX = '2100-12-31';

  var state = {
    mode: 'realtime',
    natal: null,
    snapshot: null,
    selection: null,
    selectionMsg: '',
    verifyMs: null,
    persistentNotice: '',
    timer: null,
    staleSince: null,
    started: false
  };

  function $(id) { return document.getElementById(id); }
  function setText(id, s) { var e = $(id); if (e) { e.textContent = s; } }

  /* ---- Banners / field errors ------------------------------------------- */
  function setBanner(msg) {
    var b = $('banner');
    if (!b) { return; }
    b.textContent = msg;
    b.hidden = false;
  }
  function clearBanner() { var b = $('banner'); if (b) { b.hidden = true; b.textContent = ''; } }
  function setFormError(msg) { setText('formErrors', msg || ''); }

  /* ---- Assets / feature detection --------------------------------------- */
  function preflight() {
    if (!TR.hasIntl()) {
      setBanner('Browser non supportato: manca Intl.DateTimeFormat con i fusi orari. I calcoli non sono possibili.');
      return false;
    }
    if (!E.hasEngine()) {
      setBanner('Motore astronomico non disponibile: la libreria incorporata non si \u00e8 caricata. ' +
                'La pagina non pu\u00f2 calcolare alcuna posizione.');
      return false;
    }
    return true;
  }

  /* ---- Place list / zones ------------------------------------------------ */
  function populatePlaces() {
    var sel = $('f-place');
    var opt0 = document.createElement('option');
    opt0.value = ''; opt0.textContent = '\u2014 scegli una localit\u00e0 \u2014';
    sel.appendChild(opt0);
    for (var i = 0; i < D.PLACES.length; i++) {
      var p = D.PLACES[i];
      var o = document.createElement('option');
      o.value = String(i);
      o.textContent = p[0] + ' \u2014 ' + p[1] + ' (' + p[4] + ')';
      sel.appendChild(o);
    }
  }
  function populateZones() {
    var dl = $('zone-list');
    if (!dl) { return; }
    var zones = TR.supportedZones();
    for (var i = 0; i < zones.length; i++) {
      var o = document.createElement('option');
      o.value = zones[i];
      dl.appendChild(o);
    }
  }

  /* ---- Storage (schema-validated; never deep-merged) -------------------- */
  function storageGet() {
    try { return localStorage.getItem(KEY); }
    catch (e) { return { error: e }; }
  }
  function storageSet(v) {
    try { localStorage.setItem(KEY, v); return { ok: true }; }
    catch (e) { return { error: e }; }
  }
  function storageRemove() {
    try { localStorage.removeItem(KEY); return { ok: true }; }
    catch (e) { return { error: e }; }
  }

  function validDate(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) { return false; }
    if (s < DATE_MIN || s > DATE_MAX) { return false; }
    var y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
    var dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }
  function validTime(s) { return typeof s === 'string' && /^\d{2}:\d{2}$/.test(s) && +s.slice(0, 2) < 24 && +s.slice(3, 5) < 60; }
  function finNum(x, lo, hi) { return typeof x === 'number' && isFinite(x) && x >= lo && x <= hi; }

  function loadStored() {
    var raw = storageGet();
    if (raw && raw.error) { setBanner('Memoria del browser non disponibile: i dati non verranno ricordati.'); return null; }
    if (!raw) { return null; }
    var obj;
    try {
      obj = JSON.parse(raw, function (k, v) {
        /* P4: reject prototype-polluting keys, never deep-merge */
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') { return undefined; }
        return v;
      });
    } catch (e) { return { invalid: 'JSON non valido' }; }
    if (!obj || typeof obj !== 'object') { return { invalid: 'formato non valido' }; }
    if (!validDate(obj.date)) { return { invalid: 'data non valida' }; }
    var unknown = obj.unknownTime === true;
    var time = unknown ? null : obj.time;
    if (!unknown && !validTime(time)) { return { invalid: 'ora non valida' }; }
    if (obj.mode === 'list') {
      if (typeof obj.placeIndex !== 'number' || obj.placeIndex < 0 || obj.placeIndex >= D.PLACES.length ||
          Math.floor(obj.placeIndex) !== obj.placeIndex) { return { invalid: 'localit\u00e0 non valida' }; }
      return { date: obj.date, time: time, unknownTime: unknown, mode: 'list', placeIndex: obj.placeIndex };
    }
    if (obj.mode === 'manual') {
      var m = obj.manual;
      if (!m || !finNum(m.lat, -90, 90) || !finNum(m.lon, -180, 180) || !TR.validateZone(m.tz)) {
        return { invalid: 'coordinate o fuso non validi' };
      }
      return { date: obj.date, time: time, unknownTime: unknown, mode: 'manual', manual: { lat: m.lat, lon: m.lon, tz: m.tz } };
    }
    return { invalid: 'modalit\u00e0 non valida' };
  }

  function applyStored(b) {
    if (!b) { return; }
    $('f-date').value = b.date;
    $('f-unknown').checked = b.unknownTime;
    $('f-time').value = b.time || '';
    $('f-time').disabled = b.unknownTime;
    setMode(b.mode);
    if (b.mode === 'list') { $('f-place').value = String(b.placeIndex); }
    else { $('f-lat').value = String(b.manual.lat); $('f-lon').value = String(b.manual.lon); $('f-zone').value = b.manual.tz; }
  }

  function persist(b) {
    var obj = { date: b.date, time: b.time, unknownTime: b.unknownTime, mode: b.mode };
    if (b.mode === 'list') { obj.placeIndex = b.placeIndex; }
    else { obj.manual = { lat: b.manual.lat, lon: b.manual.lon, tz: b.manual.tz }; }
    var r = storageSet(JSON.stringify(obj));
    if (r.error) { setBanner('Memoria del browser non disponibile: i dati non verranno ricordati.'); }
  }

  /* ---- Mode (list vs manual) -------------------------------------------- */
  function setMode(mode) {
    var list = $('mode-list'), man = $('mode-manual');
    if (mode === 'list') { list.classList.add('active'); man.classList.remove('active'); }
    else { man.classList.add('active'); list.classList.remove('active'); }
    $('mode-list-inputs').hidden = mode !== 'list';
    $('mode-manual-inputs').hidden = mode !== 'manual';
  }
  function currentMode() { return $('mode-list').classList.contains('active') ? 'list' : 'manual'; }

  /* ---- Read + validate form --------------------------------------------- */
  function readForm() {
    var date = $('f-date').value.trim();
    var unknown = $('f-unknown').checked;
    var time = unknown ? null : $('f-time').value.trim();
    if (!date) { return { error: 'Inserire la data di nascita.' }; }
    if (!validDate(date)) { return { error: 'Data non valida o fuori dall\u2019intervallo supportato (' + DATE_MIN + ' \u2026 ' + DATE_MAX + ').' }; }
    if (!unknown && !time) { return { error: 'Inserire l\u2019ora di nascita o selezionare "ora sconosciuta".' }; }
    if (!unknown && !validTime(time)) { return { error: 'Ora non valida (formato hh:mm).' }; }

    var y = +date.slice(0, 4), mo = +date.slice(5, 7), da = +date.slice(8, 10);
    var h = null, mi = 0;
    if (!unknown) { h = +time.slice(0, 2); mi = +time.slice(3, 5); }

    var mode = currentMode(), lat, lon, tz, placeIndex = null;
    if (mode === 'list') {
      var v = $('f-place').value;
      if (v === '') { return { error: 'Scegliere una localit\u00e0.' }; }
      placeIndex = +v;
      var p = D.PLACES[placeIndex];
      lat = p[2]; lon = p[3]; tz = p[4];
    } else {
      lat = parseFloat($('f-lat').value);
      lon = parseFloat($('f-lon').value);
      tz = $('f-zone').value.trim();
      if (!finNum(lat, -90, 90)) { return { error: 'Latitudine non valida (-\u201390 \u2026 90).' }; }
      if (!finNum(lon, -180, 180)) { return { error: 'Longitudine non valida (-\u2013180 \u2026 180).' }; }
      if (!TR.validateZone(tz)) { return { error: 'Fuso orario non riconosciuto: "' + tz + '". Usare un nome IANA (es. Europe/Rome).' }; }
    }
    return { birth: { y: y, m: mo, d: da, h: h, mi: mi, lat: lat, lon: lon, tz: tz },
             mode: mode, placeIndex: placeIndex,
             manual: mode === 'manual' ? { lat: lat, lon: lon, tz: tz } : null,
             date: date, time: time, unknownTime: unknown };
  }

  /* ---- Interpreted-data block (AC-11) ----------------------------------- */
  function offsetLabel(tz, y, offsetSec) {
    /* mark DST as an offset different from the smaller of January/July. */
    var jan, jul;
    try { jan = TR.offsetAt(tz, Date.UTC(y, 0, 15, 12)); jul = TR.offsetAt(tz, Date.UTC(y, 6, 15, 12)); } catch (e) { return ''; }
    var std = Math.min(jan, jul);
    return (offsetSec > std) ? ' (ora legale)' : '';
  }

  function renderInterpreted(desc, natal) {
    var birth = desc.birth;
    var rows = [];
    var tz = natal.tz;
    var localStr = natal.unknownTime ? (desc.date + ' (ora usata: 12:00 locali)') : (desc.date + ' ' + pad2(birth.h) + ':' + pad2(birth.mi));
    rows.push(['Data e ora locale di nascita', localStr + (natal.unknownTime ? ' \u2014 ORA SCONOSCIUTA' : '')]);
    rows.push(['Fuso orario', tz]);
    rows.push(['Offset applicato', TR.offsetString(natal.offsetSec) + offsetLabel(tz, birth.y, natal.offsetSec)]);
    rows.push(['Istante UTC di nascita', natal.utcString]);
    rows.push(['Latitudine', birth.lat.toFixed(4) + '\u00b0']);
    rows.push(['Longitudine', birth.lon.toFixed(4) + '\u00b0']);

    var box = $('interpreted');
    while (box.firstChild) { box.removeChild(box.firstChild); }
    var h = document.createElement('h3'); h.textContent = 'Dati interpretati \u2014 verificare'; box.appendChild(h);
    var dl = document.createElement('dl');
    for (var i = 0; i < rows.length; i++) {
      var dt = document.createElement('dt'); dt.textContent = rows[i][0];
      var dd = document.createElement('dd'); dd.textContent = rows[i][1];
      dl.appendChild(dt); dl.appendChild(dd);
    }
    box.appendChild(dl);

    var notes = [];
    if (natal.note) { notes.push(natal.note); }
    if (natal.unknownTime) {
      notes.push('Ora sconosciuta: Ascendente, Medio Cielo e case non sono mostrati; la Luna natale ' +
                 '\u00e8 esclusa dai transiti (la sua posizione \u00e8 incerta di oltre l\u2019orbe massimo). ' +
                 'Le posizioni natali sono calcolate per le 12:00 locali.');
    }
    if (natal.housesReason) { notes.push('Case non disegnate: ' + natal.housesReason + '.'); }
    if (birth.y < 1970) { notes.push('Nascita prima del 1970: l\u2019offset storico \u00e8 dedotto dal database dei fusi ' +
                                    'orari del browser e va verificato.'); }
    if (desc.date > todayISO()) { notes.push('Data di nascita nel futuro: la regola dell\u2019ora legale \u00e8 ipotizzata, non conosciuta.'); }
    var plaus = plausibility(natal.offsetSec, desc.birth.lon);
    if (plaus.gross) { notes.push('Avviso di plausibilit\u00e0: l\u2019offset del fuso (' + TR.offsetString(natal.offsetSec) +
                                  ') differisce di oltre 3,5 ore dalla longitudine indicata (' + birth.lon.toFixed(2) + '\u00b0). Controllare localit\u00e0 e fuso.'); }
    else if (plaus.soft) { notes.push('Nota: l\u2019offset del fuso differisce dalla longitudine di circa ' +
                                       plaus.hours.toFixed(1) + ' ore (possibile errore di un\u2019ora non rilevato automaticamente).'); }
    if (notes.length) {
      var ul = document.createElement('ul'); ul.className = 'notes';
      for (var j = 0; j < notes.length; j++) { var li = document.createElement('li'); li.textContent = notes[j]; ul.appendChild(li); }
      box.appendChild(ul);
    }
    box.hidden = false;
  }

  function todayISO() { var d = new Date(); return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* AC-16 threshold 3.5 h (Architect); soft notice above 1 h (Critic Q3). */
  function plausibility(offsetSec, lon) {
    var diff = offsetSec / 3600 - lon / 15;
    diff = ((diff % 24) + 36) % 24 - 12; /* wrap to +-12 h */
    var hours = Math.abs(diff);
    return { gross: hours > 3.5, soft: hours > 2 && hours <= 3.5, hours: hours };
  }

  /* ---- Snapshot render (atomic swap) ------------------------------------ */
  function renderSnapshot(snap) {
    var wheelHost = $('wheelHost'), tableHost = $('tableHost');
    /* Build BOTH new fragments first, then swap in one synchronous step. */
    var wheelFrag = V.renderWheel(snap, state.selection);
    var tableFrag = V.renderTable(snap, state.selection);
    if (state.selectionMsg) {
      var m = document.createElement('div'); m.className = 'notice'; m.textContent = state.selectionMsg;
      tableFrag.insertBefore(m, tableFrag.firstChild);
      state.selectionMsg = '';
    }
    if (state.persistentNotice) {
      var pn = document.createElement('div'); pn.className = 'notice'; pn.textContent = state.persistentNotice;
      tableFrag.insertBefore(pn, tableFrag.firstChild);
    }
    wheelHost.replaceChildren(wheelFrag);
    tableHost.replaceChildren(tableFrag);
    try { document.body.classList.toggle('has-selection', !!state.selection); } catch (e) {}

    var stamp = (snap && snap.status === 'ok') ? snap.instantUtcString : '\u2014';
    setText('lastUpdate', 'Ultimo aggiornamento: ' + new Date().toLocaleTimeString('it-IT') + ' \u2014 istante: ' + stamp);
    setText('clockInfo', 'Ora del dispositivo: ' + new Date().toISOString() +
                         ' \u2014 se non \u00e8 corretta, l\u2019intera carta dei transiti \u00e8 errata.');

    /* restore selection: it stays only if the transit is still active */
    if (state.selection && snap.status === 'ok') {
      var found = false;
      for (var i = 0; i < snap.transits.length; i++) { if (snap.transits[i].id === state.selection) { found = true; break; } }
      if (!found) { state.selection = null; state.selectionMsg = 'Il transito selezionato non \u00e8 pi\u00f9 attivo.'; }
    }
    renderDescriptionPanel(snap);
    updateStaleOverlay(snap);
  }

  function renderDescriptionPanel(snap) {
    var panel = $('descpanel');
    while (panel.firstChild) { panel.removeChild(panel.firstChild); }
    if (snap.status !== 'ok' || !state.selection) {
      panel.hidden = true;
      return;
    }
    var tr = null;
    for (var i = 0; i < snap.transits.length; i++) { if (snap.transits[i].id === state.selection) { tr = snap.transits[i]; break; } }
    if (!tr) { panel.hidden = true; return; }
    var h = document.createElement('h3');
    h.textContent = tr.body + ' ' + tr.aspect + ' ' + tr.natal + ' (orbe ' + F.formatOrb(tr.orb) + ')';
    panel.appendChild(h);
    var p = document.createElement('p'); p.textContent = tr.desc; p.setAttribute('data-source', tr.source);
    panel.appendChild(p);
    panel.hidden = false;
  }

  function updateStaleOverlay(snap) {
    var ov = $('staleOverlay');
    if (state.staleSince) {
      ov.textContent = 'DATI NON AGGIORNATI dalle ' + state.staleSince;
      ov.hidden = false;
    } else { ov.hidden = true; ov.textContent = ''; }
  }

  /* ---- Selection --------------------------------------------------------- */
  function selectTransit(id) {
    if (state.selection === id) { state.selection = null; }
    else { state.selection = id; }
    if (state.snapshot) { renderSnapshot(state.snapshot); }
  }

  function wireDelegation(host, attr) {
    host.addEventListener('click', function (ev) {
      var n = ev.target;
      while (n && n !== host) {
        if (n.getAttribute && n.getAttribute(attr)) { selectTransit(n.getAttribute(attr)); return; }
        n = n.parentNode;
      }
    });
    host.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') { return; }
      var n = ev.target;
      while (n && n !== host) {
        if (n.getAttribute && n.getAttribute(attr)) { selectTransit(n.getAttribute(attr)); ev.preventDefault(); return; }
        n = n.parentNode;
      }
    });
  }

  /* ---- Clock sanity + ticks --------------------------------------------- */
  function clockOk(ms) { return typeof ms === 'number' && isFinite(ms) && ms >= CLOCK_MIN && ms <= CLOCK_MAX; }

  function tick() {
    scheduleClear();
    if (state.mode === 'verification') { return; } /* timer suspended */
    if (!state.natal) { schedule(); return; }
    var now;
    try { now = Date.now(); } catch (e) { now = NaN; }
    if (!clockOk(now)) {
      setBanner('Orologio del dispositivo non valido o fuori intervallo: i transiti non possono essere calcolati.');
      state.staleSince = state.staleSince || new Date().toLocaleTimeString('it-IT');
      updateStaleOverlay(state.snapshot);
      schedule();
      return;
    }
    var snap;
    try { snap = Astr.engine.computeSnapshot(state.natal, now); }
    catch (e) { snap = { status: 'error', reason: (e && e.message) || String(e) }; }
    if (!snap || snap.status !== 'ok') {
      setBanner('Errore di calcolo: ' + ((snap && snap.reason) || 'sconosciuto') + '. I dati mostrati NON sono aggiornati.');
      state.staleSince = state.staleSince || new Date().toLocaleTimeString('it-IT');
      updateStaleOverlay(snap);
      schedule();
      return;
    }
    clearBanner();
    state.snapshot = snap;
    state.staleSince = null;
    renderSnapshot(snap);
    schedule();
  }

  function schedule() {
    scheduleClear();
    try {
      state.timer = setTimeout(function () { tick(); }, REFRESH_MS);
    } catch (e) { setBanner('Impossibile programmare l\u2019aggiornamento automatico: ' + e.message); }
  }
  function scheduleClear() { if (state.timer) { clearTimeout(state.timer); state.timer = null; } }

  /* ---- Full compute from a form birth ----------------------------------- */
  function computeFromBirth(birthDesc) {
    var natal = Astr.engine.computeNatal(birthDesc.birth);
    if (natal.status === 'gap') { setFormError(natal.reason); return; }
    if (natal.status !== 'ok') { setFormError(natal.reason || 'calcolo non riuscito'); return; }
    setFormError('');
    state.natal = natal;
    renderInterpreted(birthDesc, natal);
    persist(birthDesc);
    if (state.mode === 'verification' && state.verifyMs) {
      renderAtInstant(state.verifyMs);
    } else {
      tick();
    }
  }

  function renderAtInstant(ms) {
    var snap;
    try { snap = Astr.engine.computeSnapshot(state.natal, ms); }
    catch (e) { snap = { status: 'error', reason: (e && e.message) || String(e) }; }
    if (!snap || snap.status !== 'ok') { setBanner('Errore di calcolo all\u2019istante di verifica: ' + ((snap && snap.reason) || '')); return; }
    clearBanner();
    state.snapshot = snap;
    state.staleSince = null;
    renderSnapshot(snap);
  }

  /* ---- Verification hook (AC-37) ---------------------------------------- */
  function enterVerification(ms) {
    state.mode = 'verification';
    state.verifyMs = ms;
    scheduleClear();
    var b = $('verifyBanner');
    b.textContent = 'ISTANTE DI VERIFICA \u2014 non \u00e8 l\u2019ora attuale. ' + TR.utcString(ms);
    b.hidden = false;
    var bx = $('btn-verify-exit'); if (bx) { bx.hidden = false; }
    try { document.title = '[VERIFICA] ' + TR.utcString(ms); } catch (e) {}
    if (state.natal) { renderAtInstant(ms); }
  }
  function exitVerification() {
    state.mode = 'realtime';
    state.verifyMs = null;
    $('verifyBanner').hidden = true;
    var bx = $('btn-verify-exit'); if (bx) { bx.hidden = true; }
    try { document.title = 'Transiti in tempo reale'; } catch (e) {}
    try { if (location.hash) { history.replaceState(null, '', location.pathname + location.search); } } catch (e) {}
    tick();
  }

  function parseHashInstant() {
    var hash;
    try { hash = location.hash; } catch (e) { return null; }
    var m = /(?:^#|&)asof=([^&]+)/.exec(hash || '');
    if (!m) { return null; }
    var raw;
    try { raw = decodeURIComponent(m[1]); }
    catch (e) {
      /* malformed percent-escape (e.g. #asof=%): same graceful, visible
       * "ignored" notice as an out-of-range value; never abort boot. */
      state.persistentNotice = 'Parametro #asof non valido o fuori dall\u2019intervallo 1900\u20132100: ignorato. ' +
                               'La pagina mostra l\u2019ora reale.';
      return null;
    }
    var ms = Date.parse(raw);
    if (!isFinite(ms) || ms < Date.UTC(1900, 0, 1) || ms > Date.UTC(2100, 11, 31, 23, 59, 59)) {
      state.persistentNotice = 'Parametro #asof non valido o fuori dall\u2019intervallo 1900\u20132100: ignorato. ' +
                               'La pagina mostra l\u2019ora reale.';
      return null;
    }
    state.persistentNotice = '';
    return ms;
  }

  /* Public verification API (also used by the Scientist's harness). */
  Astr.verify = function (instantMs, birthObject) {
    if (birthObject) {
      var n = Astr.engine.computeNatal(birthObject);
      if (n.status !== 'ok') { return { status: 'error', reason: n.reason || n.status }; }
      state.natal = n;
    }
    if (!isFinite(instantMs)) { return { status: 'error', reason: 'istante non valido' }; }
    enterVerification(instantMs);
    var snap = Astr.engine.computeSnapshot(state.natal, instantMs);
    return snap;
  };

  /* ---- Boot -------------------------------------------------------------- */
  function boot() {
    if (state.started) { return; }
    state.started = true;

    window.addEventListener('error', function (ev) {
      setBanner('Errore imprevisto: ' + ((ev && ev.message) || 'sconosciuto'));
    });
    window.addEventListener('unhandledrejection', function (ev) {
      setBanner('Errore imprevisto (promise): ' + ((ev && ev.reason && ev.reason.message) || 'sconosciuto'));
    });

    populatePlaces();
    populateZones();
    setMode('list');

    var legendHost = $('legend');
    legendHost.replaceChildren(V.renderLegend());

    var stored = loadStored();
    if (stored && stored.invalid) {
      setBanner('Dati salvati non pi\u00f9 validi (' + stored.invalid + '): sono stati ignorati. ' +
                'Inserire di nuovo i dati di nascita.');
      storageRemove();
    } else if (stored) {
      applyStored(stored);
    }

    if (!preflight()) { return; }

    $('mode-list').addEventListener('click', function () { setMode('list'); });
    $('mode-manual').addEventListener('click', function () { setMode('manual'); });
    $('f-unknown').addEventListener('change', function () { $('f-time').disabled = $('f-unknown').checked; });

    $('form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var r = readForm();
      if (r.error) { setFormError(r.error); return; }
      computeFromBirth(r);
    });
    $('btn-verify-exit').addEventListener('click', exitVerification);
    $('btn-erase').addEventListener('click', function () {
      storageRemove();
      while ($('interpreted').firstChild) { $('interpreted').removeChild($('interpreted').firstChild); }
      $('interpreted').hidden = true;
      state.natal = null;
      setFormError('Dati salvati cancellati.');
    });

    wireDelegation($('tableHost'), 'data-transit-id');
    wireDelegation($('wheelHost'), 'data-transit-id');

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && state.selection) { state.selection = null; if (state.snapshot) { renderSnapshot(state.snapshot); } }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') { tick(); }
    });
    window.addEventListener('focus', function () { tick(); });

    var hashMs = parseHashInstant();
    if (hashMs !== null) { state.verifyMs = hashMs; enterVerification(hashMs); }

    /* If valid stored data exists, compute immediately; else wait for the user. */
    if (stored && !stored.invalid) {
      computeFromBirth(storedToBirth(stored));
    }
  }

  function storedToBirth(st) {
    var base = {
      y: +st.date.slice(0, 4), m: +st.date.slice(5, 7), d: +st.date.slice(8, 10),
      h: st.unknownTime ? null : +st.time.slice(0, 2), mi: st.unknownTime ? 0 : +st.time.slice(3, 5)
    };
    if (st.mode === 'list') {
      var p = D.PLACES[st.placeIndex];
      return { birth: Object.assign(base, { lat: p[2], lon: p[3], tz: p[4] }),
               date: st.date, time: st.time, unknownTime: st.unknownTime, mode: 'list', placeIndex: st.placeIndex };
    }
    return { birth: Object.assign(base, { lat: st.manual.lat, lon: st.manual.lon, tz: st.manual.tz }),
             mode: 'manual', manual: { lat: st.manual.lat, lon: st.manual.lon, tz: st.manual.tz },
             date: st.date, time: st.time, unknownTime: st.unknownTime };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else { boot(); }
})(globalThis.Astr || (globalThis.Astr = {}));