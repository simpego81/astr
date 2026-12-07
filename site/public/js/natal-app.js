/* ============================================================================
 * natal-app.js (cycle 004) — site client boot (L6). Talks to the server APIs
 * only (AC-211: no engine in the browser). DOM APIs only, no innerHTML with
 * variables (Destroyer P5). Writes a hidden #astr-selftest block with runtime
 * measurements (used by the Step 9 browser harness; harmless in production).
 * ========================================================================== */
(function (Astr) {
  'use strict';
  var D = Astr.data;

  var state = { user: null, chart: null, colors: null };

  function $(id) { return document.getElementById(id); }
  function txt(node, s) { node.textContent = s; return node; }
  function el(tag, cls) { var e = document.createElement(tag); if (cls) { e.className = cls; } return e; }

  function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ 'x-requested-with': 'astr' }, opts.headers || {});
    if (opts.body !== undefined) {
      opts.headers['content-type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    }
    return fetch(path, opts).then(function (r) {
      return r.json().then(function (j) { j.__status = r.status; return j; });
    });
  }

  function banner(kind, msg) {
    var b = $('banner');
    if (!b) { return; }
    b.textContent = '';
    b.className = 'banner ' + kind;
    txt(b, msg);
    b.hidden = false;
  }

  /* ---- the form ----------------------------------------------------------- */
  function fillPlaces() {
    var sel = $('f-place');
    if (!sel || sel.options.length) { return; }
    var groups = {};
    D.PLACES.forEach(function (p) {
      var region = p[1] === 'Italia' ? 'Italia' :
        (['Francia', 'Regno Unito', 'Germania', 'Spagna', 'Portogallo', 'Paesi Bassi', 'Belgio', 'Austria', 'Svizzera', 'Repubblica Ceca', 'Polonia', 'Ungheria', 'Grecia', 'Romania', 'Bulgaria', 'Serbia', 'Croazia', 'Slovenia', 'Bosnia ed Erzegovina', 'Macedonia del Nord', 'Albania', 'Danimarca', 'Svezia', 'Norvegia', 'Finlandia', 'Islanda', 'Irlanda', 'Russia', 'Ucraina', 'Turchia'].indexOf(p[1]) >= 0 ? 'Europa' :
        (['Stati Uniti', 'Canada', 'Messico', 'Brasile', 'Argentina', 'Cile', 'Perù'].indexOf(p[1]) >= 0 ? 'Americhe' :
        (['Egitto', 'Marocco', 'Nigeria', 'Kenya', 'Sudafrica'].indexOf(p[1]) >= 0 ? 'Africa' : 'Asia e Oceania')));
      if (!groups[region]) { groups[region] = []; }
      groups[region].push(p);
    });
    Object.keys(groups).forEach(function (region) {
      var og = document.createElement('optgroup');
      og.label = region;
      groups[region].forEach(function (p) {
        var o = document.createElement('option');
        o.value = p[0] + '|' + p[1];
        txt(o, p[0] + ' (' + p[1] + ')');
        og.appendChild(o);
      });
      sel.appendChild(og);
    });
  }
  function fillZones() {
    var sel = $('f-tz');
    if (!sel || sel.options.length) { return; }
    var seen = {};
    D.PLACES.forEach(function (p) { seen[p[4]] = 1; });
    Object.keys(seen).sort().forEach(function (z) {
      var o = document.createElement('option');
      o.value = z; txt(o, z);
      sel.appendChild(o);
    });
  }

  function currentRecord() {
    var manual = $('f-mode-manual').checked;
    var unknown = $('f-unknown').checked;
    var rec = {
      y: parseInt($('f-y').value, 10), m: parseInt($('f-m').value, 10), d: parseInt($('f-d').value, 10),
      h: unknown ? null : parseInt($('f-h').value, 10),
      mi: unknown ? 0 : parseInt($('f-mi').value, 10),
      lat: manual ? parseFloat($('f-lat').value) : 0, lon: manual ? parseFloat($('f-lon').value) : 0,
      tz: manual ? $('f-tz').value : 'Europe/Rome',
      place: undefined
    };
    if (!manual) {
      var v = $('f-place').value.split('|');
      for (var i = 0; i < D.PLACES.length; i++) {
        var p = D.PLACES[i];
        if (p[0] === v[0] && p[1] === v[1]) {
          rec.lat = p[2]; rec.lon = p[3]; rec.tz = p[4]; rec.place = p[0];
          break;
        }
      }
    }
    return rec;
  }

  function precheck(rec) {
    /* same classifier as the server (Astr.timeres is pure Intl, no vendor) */
    var errs = [], warns = [];
    var unknown = rec.h === null || rec.h === undefined;
    var hh = unknown ? 12 : rec.h, mm = unknown ? 0 : rec.mi;
    var res = Astr.timeres.resolve(rec.tz, rec.y, rec.m, rec.d, hh, mm);
    if (res.kind === 'error') { errs.push(res.reason); }
    if (res.kind === 'gap') {
      errs.push('Ora locale inesistente (passaggio all\u2019ora legale): scegli un\u2019ora diversa.');
    }
    if (res.kind === 'ambiguous') {
      warns.push('Ora ambigua (fine ora legale): verr\u00e0 usata la prima occorrenza (' +
        Astr.timeres.offsetString(res.candidates[0].offsetSec) + ').');
    }
    if (Math.abs(rec.lat) >= 66.5) {
      warns.push('Latitudine polare: case non calcolabili (Placidus non definito).');
    }
    if (unknown) { warns.push('Ora sconosciuta: Luna esclusa, case non calcolate.'); }
    return { errs: errs, warns: warns };
  }

  function openForm(prefill) {
    fillPlaces(); fillZones();
    if (prefill) {
      $('f-y').value = prefill.y; $('f-m').value = prefill.m; $('f-d').value = prefill.d;
      if (prefill.h === null || prefill.h === undefined) { $('f-unknown').checked = true; $('f-h').value = '12'; $('f-mi').value = '0'; }
      else { $('f-unknown').checked = false; $('f-h').value = prefill.h; $('f-mi').value = prefill.mi; }
      if (prefill.place) {
        $('f-mode-place').checked = true;
        $('f-place').value = prefill.place + '|' + 'Italia';
        if (!$('f-place').value) { $('f-mode-manual').checked = true; }
      } else {
        $('f-mode-manual').checked = true;
      }
      $('f-lat').value = prefill.lat; $('f-lon').value = prefill.lon;
      if (prefill.tz) { $('f-tz').value = prefill.tz; }
    }
    $('formNotice').hidden = true; $('formNotice').textContent = '';
    $('formOverlay').hidden = false;
    $('f-y').focus();
  }

  function submitForm() {
    var rec = currentRecord();
    var pc = precheck(rec);
    var notice = $('formNotice');
    if (pc.errs.length) {
      notice.className = 'notice err';
      txt(notice, pc.errs.join(' '));
      notice.hidden = false;
      return;
    }
    api('/api/chart', { method: 'PUT', body: { chart: rec } }).then(function (j) {
      if (j.__status === 200) {
        state.chart = rec;
        $('formOverlay').hidden = true;
        var w = (j.warnings || []).join(' ');
        if (w) { banner('warn', w); } else { banner('ok', 'Carta salvata.'); }
        loadSnapshot();
      } else {
        notice.className = 'notice err';
        txt(notice, j.error || 'Salvataggio non riuscito');
        notice.hidden = false;
      }
    }).catch(function () {
      notice.className = 'notice err';
      txt(notice, 'Errore di rete');
      notice.hidden = false;
    });
  }

  /* ---- snapshot + render --------------------------------------------------- */
  function loadSnapshot() {
    api('/api/snapshot').then(function (j) {
      if (j.__status !== 200) {
        banner('err', j.error || 'Carta non calcolabile');
        return;
      }
      var snap = j.snapshot;
      state.chart = j.chart;
      var bodies = snap.points.filter(function (p) { return !!D.BODY_BY_KEY[p.key]; });
      state.colors = Astr.aspectColors.compute(bodies, snap.aspects, snap.houses ? snap.houses.asc : 0);
      var r = Astr.natalView.renderNatal($('stage'), snap, state.colors);
      if (r.error) { return; }
      $('fxcanvas').hidden = false;
      Astr.particles.start($('fxcanvas'));
      Astr.particles.setRot(snap.houses ? snap.houses.asc : 0);
      var sum = 'Nato il ' + snap.localString + ' \u00b7 ' + (j.chart.place || (snap.lat.toFixed(2) + '\u00b0, ' + snap.lon.toFixed(2) + '\u00b0')) +
        ' \u00b7 ' + snap.tz;
      txt($('summary'), sum);
      if (snap.note) { banner('warn', snap.note); }
      buildLegend(snap, state.colors);
      writeSelfTest(r);
    }).catch(function () { banner('err', 'Errore di rete'); });
  }

  /* ---- legend -------------------------------------------------------------- */
  function buildLegend(snap, colors) {
    var host = $('legendBody');
    host.textContent = '';
    var h1 = el('h3'); txt(h1, 'Gruppi cromatici \u2014 pianeti concordi'); host.appendChild(h1);
    colors.clusters.forEach(function (c) {
      var li = el('div', 'legend-cluster');
      var line = el('div', 'cluster-line');
      c.members.forEach(function (m) {
        var sw = el('span', 'swatch');
        sw.style.background = colors.byBody[m].css;
        sw.title = m + ' (contrasto ' + colors.byBody[m].contrast + ':1)';
        line.appendChild(sw);
        line.appendChild(txt(el('span', 'sw-name'), ' ' + m + '  '));
      });
      li.appendChild(line);
      li.appendChild(txt(el('div', 'cluster-note'),
        c.members.length > 1 ? 'stessa tinta: sfumature di un colore per pianeti in armonia' : 'nessun legame concorde: tinta propria'));
      host.appendChild(li);
    });
    var h2 = el('h3'); txt(h2, 'Aspetti natali'); host.appendChild(h2);
    var list = el('div', 'legend-aspects');
    snap.aspects.forEach(function (a) {
      var row = el('div', 'legend-asp');
      var st = colors.arcStyles[a.id] || { cssA: '#ccc', cssB: '#ccc', mode: 'blend' };
      var s1 = el('span', 'swatch'); s1.style.background = st.cssA;
      var s2 = el('span', 'swatch'); s2.style.background = st.cssB;
      row.appendChild(s1); row.appendChild(s2);
      var asp = D.ASPECT_BY_KEY[a.aspect];
      row.appendChild(txt(el('span'), ' ' + a.a + ' ' + asp.glyph + '\uFE0E ' + a.aspect + ' ' + a.b +
        ' \u2014 orbe ' + Astr.format.formatOrb(a.orb) + ' \u00b7 ' + a.nature));
      row.title = a.desc;
      list.appendChild(row);
    });
    host.appendChild(list);
    var h3 = el('h3'); txt(h3, 'Le case e il loro significato'); host.appendChild(h3);
    var hl = el('div', 'legend-houses');
    Astr.houseIcons.ICONS.forEach(function (icon) {
      var row = el('div', 'legend-house');
      var sv = Astr.natalView.svg('svg', { viewBox: '0 0 24 24', class: 'legend-icon', 'aria-hidden': 'true' });
      var inner = Astr.houseIcons.buildIcon(icon, 0, 0, 24, Astr.natalView.svg);
      inner.removeAttribute('transform');
      sv.appendChild(inner);
      row.appendChild(sv);
      row.appendChild(txt(el('span'), ' ' + icon.name + ' \u2014 ' + icon.meaning));
      hl.appendChild(row);
    });
    host.appendChild(hl);
  }

  /* ---- self-test block (Step 9 harness) ------------------------------------ */
  function writeSelfTest(renderInfo) {
    var out = {
      wheel: !!document.querySelector('.natal-wheel'),
      icons: document.querySelectorAll('.house-icon').length,
      arcs: document.querySelectorAll('.arc').length,
      planets: document.querySelectorAll('.planet').length,
      reducedMotion: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
      particlesRunning: Astr.particles.isRunning(),
      animName: 'none', minFontPx: null, scrollOk: null
    };
    var arc = document.querySelector('.arc');
    if (arc) { out.animName = getComputedStyle(arc).animationName; }
    var glyph = document.querySelector('.disc-glyph');
    if (glyph) {
      var wheel = document.querySelector('.natal-wheel');
      var scale = wheel.getBoundingClientRect().width / 1000;
      var fs = parseFloat(getComputedStyle(glyph).fontSize) || 28;
      out.minFontPx = Math.round(fs * scale * 10) / 10;
    }
    out.scrollOk = document.documentElement.scrollWidth <= document.documentElement.clientWidth;
    var st = $('astr-selftest');
    if (st) { txt(st, JSON.stringify(out)); }
  }

  /* ---- boot ---------------------------------------------------------------- */
  function boot() {
    api('/api/me').then(function (me) {
      if (me.__status !== 200) { window.location.href = '/'; return; }
      state.user = me.user;
      txt($('useremail'), me.user.email);
      api('/api/chart').then(function (c) {
        if (c.__status === 200 && c.chart) { loadSnapshot(); }
        else { openForm(null); }
      });
    });

    $('btn-new').addEventListener('click', function () { openForm(state.chart || null); });
    $('btn-legend').addEventListener('click', function () {
      var p = $('legendPanel');
      p.hidden = !p.hidden;
    });
    $('btn-logout').addEventListener('click', function () {
      api('/api/logout', { method: 'POST' }).then(function () { window.location.href = '/'; });
    });
    $('btn-delete').addEventListener('click', function () { $('deleteOverlay').hidden = false; });
    $('btn-delete-cancel').addEventListener('click', function () { $('deleteOverlay').hidden = true; });
    $('btn-delete-confirm').addEventListener('click', function () {
      if ($('delete-confirm').value !== 'ELIMINA') { return; }
      api('/api/account/delete', { method: 'POST', body: { confirm: 'ELIMINA' } })
        .then(function (j) {
          if (j.__status === 200) { window.location.href = '/'; }
          else { banner('err', j.error || 'Eliminazione non riuscita'); $('deleteOverlay').hidden = true; }
        });
    });
    $('btn-form-cancel').addEventListener('click', function () {
      $('formOverlay').hidden = true;
      if (state.chart) { $('formOverlay').hidden = true; }
    });
    $('btn-form-save').addEventListener('click', submitForm);
    ['f-mode-place', 'f-mode-manual'].forEach(function (id) {
      $(id).addEventListener('change', function () {
        $('place-fields').hidden = !$('f-mode-place').checked;
        $('manual-fields').hidden = !$('f-mode-manual').checked;
      });
    });
    $('f-unknown').addEventListener('change', function () {
      var dis = $('f-unknown').checked;
      $('f-h').disabled = dis; $('f-mi').disabled = dis;
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { $('formOverlay').hidden = true; $('deleteOverlay').hidden = true; $('legendPanel').hidden = true; }
    });
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); }
  else { boot(); }
})(globalThis.Astr || (globalThis.Astr = {}));
