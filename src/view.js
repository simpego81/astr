/* ============================================================================
 * C7 — View (L5). DOM only. Pure function of ONE immutable Snapshot.
 *   renderWheel(snapshot, selectionId) -> DocumentFragment (#wheel)
 *   renderTable(snapshot, selectionId) -> DocumentFragment (#table)
 *   renderLegend()                     -> DocumentFragment
 * The app swaps wheel + table into the live DOM in ONE synchronous step, so no
 * frame can show one updated and the other stale (AC-55).
 *
 * REGION RULE (Critic A6): this file, like every file except src/ephemeris.js,
 * MUST NOT reference `Astronomy`. It reads only from the Snapshot.
 *
 * INJECTION RULE (Destroyer P5): no dynamic value ever reaches an HTML parser.
 * Text -> textContent. Attributes -> setAttribute with validated values.
 * Elements -> createElement / createElementNS. innerHTML / insertAdjacentHTML
 * are never used with a variable. This file also never uses them at all.
 *
 * CYCLE 002 (D9/D10/D18): three DRAWN concentric bands — from the inside,
 * natal ring, transit ring, sign band. Every body (natal and transiting) is a
 * disc WITH its planetary glyph (no 1-10 numbers). Asc/MC are labelled ticks,
 * not discs. Sign sectors carry their element colour + a tangent label, and an
 * element/mode legend (AC-105a/b/c, AC-103, AC-104, AC-136, AC-137, AC-139).
 * ========================================================================== */
(function (Astr) {
  'use strict';

  var D = Astr.data;
  var F = Astr.format;
  var SVGNS = 'http://www.w3.org/2000/svg';

  var CX = 320, CY = 320;
  var R_SIGN_OUT = 300, R_SIGN_IN = 246;
  var R_REF_TRANSIT = 246;   /* stem inner end / reference circle (AC-104) */
  var R_REF_NATAL = 152;     /* separator circle (AC-103) */
  var R_LABEL_SIGN = 273;    /* sign-label radius (band centre) */
  var DISC_R = 14;           /* disc diameter 28 */
  var LANE_STEP = 30;
  var TRANSIT_LANES = [229, 199, 169];   /* lane 0 nearest R_REF_TRANSIT */
  var NATAL_LANES = [135, 105, 75];
  var LANE_DMIN = 29;        /* min centre distance in one lane (< LANE_STEP) */
  var R_TICK_ACMC = 152;     /* AC/MC tick centre (on the separator) */

  /* aspect visual style: each aspect is distinguishable WITHOUT colour
   * (dash pattern + width + a text label). Opacity encodes strength (AC-139). */
  var ASPECT_STYLE = {
    'congiunzione': { dash: '', w: 3.5, label: 'cong' },
    'sestile': { dash: '7 5', w: 2, label: 'sest' },
    'quadrato': { dash: '2 5', w: 2, label: 'quad' },
    'trigono': { dash: '11 4 2 4', w: 2, label: 'trig' },
    'opposizione': { dash: '', w: 2, label: 'opp', double: true }
  };
  var ASPECT_RGB = {
    'congiunzione': 'rgb(255,150,70)', 'sestile': 'rgb(80,210,130)',
    'quadrato': 'rgb(255,130,130)', 'trigono': 'rgb(95,175,255)',
    'opposizione': 'rgb(200,150,255)'
  };
  function tierOf(orb) { return orb <= 0.5 ? 'strong' : (orb <= 1.5 ? 'medium' : 'weak'); }
  function tierOpacity(t) { return t === 'strong' ? 1 : (t === 'medium' ? 0.75 : 0.55); }

  function svg(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    if (attrs) { for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) { e.setAttribute(k, attrs[k]); } } }
    return e;
  }
  function html(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) { for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) { e.setAttribute(k, attrs[k]); } } }
    return e;
  }
  function txt(node, s) { node.textContent = s; return node; }
  function cssRgb(rgb) { return 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')'; }

  function norm360(x) { var y = x % 360; return y < 0 ? y + 360 : y; }

  function polar(r, thetaDeg) {
    var t = thetaDeg * Math.PI / 180;
    return { x: CX + r * Math.cos(t), y: CY - r * Math.sin(t) };
  }

  /* screen angle for a longitude, given the rotation offset (Asc on the left) */
  function thetaFor(lon, rot) { return 180 + (norm360(lon) - rot); }
  /* inverse of thetaFor: the longitude at a screen angle (single definition) */
  function lonAtTheta(theta, rot) { return norm360(rot + theta - 180); }
  /* rotation offset from a Snapshot (single definition of `rot`) */
  function rotOf(snap) { return snap && snap.houses ? snap.houses.asc : 0; }

  /* deterministic radial-lane de-overlap with angular distribution
   * (cycle 002, Geometry AC-137): clusters are detected by proximity at the
   * lane-0 gap, members are spread round-robin across lanes, then each lane is
   * spread circularly (clusters centred on their barycentre, minimum angle).
   * Items keep a STEM at their true longitude; only the disc moves. Same input
   * -> same layout (AC-59/AC-61). */
  function gapDeg(r, d) { return 2 * Math.asin(Math.min(1, d / (2 * r))) * 180 / Math.PI; }

  function spreadPos(lons, gap) {
    var n = lons.length; if (!n) { return { pos: [], ok: true }; }
    var idx = [], i;
    for (i = 0; i < n; i++) { idx.push(i); }
    idx.sort(function (a, b) { return lons[a] - lons[b]; });
    var s = idx.map(function (k) { return lons[k]; });
    var bi = 0, bg = -1;
    for (i = 0; i < n; i++) { var g = ((s[(i + 1) % n] - s[i]) + 360) % 360; if (g === 0) { g = 360; } if (g > bg) { bg = g; bi = i; } }
    var order = [];
    for (var k2 = 1; k2 <= n; k2++) { order.push((bi + k2) % n); }
    var base = s[order[0]];
    var x = order.map(function (o) { return ((s[o] - base) % 360 + 360) % 360; });
    var cl = x.map(function (v, ii) { return { first: ii, cnt: 1, sum: v, pos: v }; });
    function place(c) { c.pos = c.sum / c.cnt - (c.cnt - 1) * gap / 2; }
    var changed = true;
    while (changed) {
      changed = false;
      for (var m = 0; m + 1 < cl.length; m++) {
        var a = cl[m], b = cl[m + 1];
        if (b.pos - (a.pos + (a.cnt - 1) * gap) < gap - 1e-9) {
          var mg = { first: a.first, cnt: a.cnt + b.cnt, sum: a.sum + b.sum, pos: 0 };
          place(mg); cl.splice(m, 2, mg); changed = true; break;
        }
      }
    }
    var out = new Array(n), ok = true, end = -1e9;
    for (var c2 = 0; c2 < cl.length; c2++) {
      var cc = cl[c2];
      for (var j = 0; j < cc.cnt; j++) {
        var p = cc.pos + j * gap; var kk = cc.first + j;
        out[idx[order[kk]]] = norm360(base + p);
        if (p - end < gap - 1e-6) { ok = false; }
        end = p;
      }
    }
    var last = cl[cl.length - 1];
    if ((last.pos + (last.cnt - 1) * gap) - cl[0].pos > 360 - gap) { ok = false; }
    return { pos: out, ok: ok };
  }

  /* items: [{id, lon}]. lanes: array of radii (lane 0 nearest the reference). */
  function assignLanes(items, lanes) {
    var L = lanes.length, n = items.length, byId = {};
    if (!n) { return byId; }
    var idx = [], i;
    for (i = 0; i < n; i++) { idx.push(i); }
    idx.sort(function (a, b) { return items[a].lon - items[b].lon; });
    var g0 = gapDeg(lanes[0], LANE_DMIN);
    var lane = new Array(n); for (i = 0; i < n; i++) { lane[i] = 0; }
    var run = [];
    function flush() { if (run.length > 1) { for (var q = 0; q < run.length; q++) { lane[run[q]] = q % L; } } run = []; }
    for (var k = 0; k < n; k++) {
      var id = idx[k];
      if (run.length && ((items[id].lon - items[run[run.length - 1]].lon) + 360) % 360 >= g0) { flush(); }
      run.push(id);
    }
    flush();
    var ang = new Array(n);
    for (var l = 0; l < L; l++) {
      var members = [];
      for (i = 0; i < n; i++) { if (lane[i] === l) { members.push(i); } }
      var r = spreadPos(members.map(function (ii) { return items[ii].lon; }), gapDeg(lanes[l], LANE_DMIN));
      for (var mm = 0; mm < members.length; mm++) { ang[members[mm]] = r.pos[mm]; }
    }
    for (i = 0; i < n; i++) { byId[items[i].id] = { lane: lane[i], r: lanes[lane[i]], ang: ang[i] }; }
    return byId;
  }

  /* tangent rotation for a circumferential label (readable, flipped in the
   * lower half). Derived and validated in Step 3 bis (AC-105c). */
  function tangentDeg(thetaDeg) {
    var t = ((-(thetaDeg) + 90) % 360 + 360) % 360;
    if (t > 90 && t < 270) { t -= 180; }
    return t;
  }

  function wheelEmpty(message) {
    var frag = document.createDocumentFragment();
    var box = html('div', { 'class': 'empty-state', 'data-empty': 'true' });
    txt(box, message);
    frag.appendChild(box);
    return frag;
  }

  function bodyGlyph(key) {
    var b = D.BODY_BY_KEY[key];
    if (b) { return b.glyph + '\uFE0E'; }
    if (key === 'Ascendente') { return 'AC'; }
    if (key === 'Medio Cielo') { return 'MC'; }
    return '?';
  }
  function elementColorOf(lon, rot) {
    var idx = Math.floor(norm360(lonAtTheta(thetaFor(lon, rot), rot)) / 30) % 12;
    return D.ELEMENTS[D.SIGNS[(idx + 12) % 12].element];
  }

  /* ---- Wheel ------------------------------------------------------------- */
  function renderWheel(snap, selectionId) {
    if (!snap || snap.status !== 'ok') {
      return wheelEmpty('Diagramma non disponibile: ' + ((snap && snap.reason) || 'errore di calcolo'));
    }
    var rot = rotOf(snap);

    var s = svg('svg', {
      'class': 'wheel', viewBox: '0 0 640 640', role: 'img',
      'aria-label': 'Ruota astrologica con segni, punti natali e corpi in transito'
    });
    s.appendChild(txt(svg('title'), 'Ruota dei transiti'));

    /* sign band sectors: element fill + tangent name+glyph label */
    for (var i = 0; i < 12; i++) {
      var sg = D.SIGNS[i];
      var el = D.ELEMENTS[sg.element], md = D.MODES[sg.mode];
      var a0 = thetaFor(sg.start, rot), a1 = thetaFor(sg.start + 30, rot);
      var p0 = polar(R_SIGN_OUT, a0), p1 = polar(R_SIGN_OUT, a1);
      var p2 = polar(R_SIGN_IN, a1), p3 = polar(R_SIGN_IN, a0);
      var dpath = 'M ' + p0.x + ' ' + p0.y +
                  ' A ' + R_SIGN_OUT + ' ' + R_SIGN_OUT + ' 0 0 0 ' + p1.x + ' ' + p1.y +
                  ' L ' + p2.x + ' ' + p2.y +
                  ' A ' + R_SIGN_IN + ' ' + R_SIGN_IN + ' 0 0 1 ' + p3.x + ' ' + p3.y + ' Z';
      var sector = svg('path', {
        'class': 'sign-sector el-' + sg.element,
        d: dpath,
        'data-sign': sg.key,
        'data-element': el.key,
        'data-mode': md.key
      });
      sector.style.fill = 'rgba(' + el.rgb[0] + ',' + el.rgb[1] + ',' + el.rgb[2] + ',0.18)';
      sector.style.stroke = cssRgb(el.rgb);
      sector.appendChild(txt(svg('title'), sg.key + ' \u2014 ' + el.key + ' \u00b7 ' + md.key));
      s.appendChild(sector);

      var thetaM = thetaFor(sg.start + 15, rot);
      var mid = polar(R_LABEL_SIGN, thetaM);
      var lab = svg('text', {
        'class': 'sign-label',
        x: mid.x, y: mid.y,
        transform: 'rotate(' + tangentDeg(thetaM).toFixed(2) + ' ' + mid.x.toFixed(2) + ' ' + mid.y.toFixed(2) + ')',
        'aria-label': sg.key + ' \u2014 ' + el.key + ' \u00b7 ' + md.key
      });
      lab.style.fill = cssRgb(el.ink);
      lab.appendChild(txt(svg('tspan', { 'class': 'sign-name' }), sg.key));
      lab.appendChild(txt(svg('tspan', { 'class': 'glyph sign-glyph', dx: '4' }), sg.glyph + '\uFE0E'));
      s.appendChild(lab);
    }

    /* drawn reference circles (AC-103): band inner edge, separator, band outer */
    s.appendChild(svg('circle', { 'class': 'ring ring-sign-in', cx: CX, cy: CY, r: R_SIGN_IN }));
    s.appendChild(svg('circle', { 'class': 'ring ring-sep', cx: CX, cy: CY, r: R_REF_NATAL }));
    s.appendChild(svg('circle', { 'class': 'ring ring-sign-out', cx: CX, cy: CY, r: R_SIGN_OUT }));

    /* house cusps (when known) */
    if (snap.houses) {
      for (var h = 1; h <= 12; h++) {
        var lon = snap.houses.cusps[h];
        var th = thetaFor(lon, rot);
        var pa = polar(R_NATAL_LANE_LAST(), th), pb = polar(R_SIGN_IN, th);
        s.appendChild(svg('line', { 'class': 'house-cusp' + (h === 1 || h === 10 ? ' angle' : ''),
                                    x1: pa.x, y1: pa.y, x2: pb.x, y2: pb.y }));
        var pl = polar(44, th);
        var hl = svg('text', { 'class': 'house-num', x: pl.x, y: pl.y });
        txt(hl, String(h));
        s.appendChild(hl);
      }
    }

    /* lanes for transit and natal markers */
    var transItems = snap.transiting.map(function (b) { return { id: b.key, lon: b.lon, body: b }; });
    var natalItems = [];
    for (var nq = 0; nq < snap.natalPoints.length; nq++) {
      var np = snap.natalPoints[nq];
      if (np.key === 'Ascendente' || np.key === 'Medio Cielo') { continue; } /* ticks, not discs (D18) */
      natalItems.push({ id: np.key, lon: np.lon, pt: np });
    }
    var tLane = assignLanes(transItems, TRANSIT_LANES);
    var nLane = assignLanes(natalItems, NATAL_LANES);

    var posOf = {}; /* id -> {x,y,lon,r} for line drawing */

    /* natal markers (inner ring) */
    for (var ni = 0; ni < natalItems.length; ni++) {
      var nit = natalItems[ni], nl = nLane[nit.id];
      var nth = thetaFor(nit.lon, rot);
      s.appendChild(svg('line', { 'class': 'stem natal-stem', 'data-point-id': nit.id,
        'data-true-lon': String(nit.lon),
        x1: polar(R_REF_NATAL, nth).x, y1: polar(R_REF_NATAL, nth).y,
        x2: polar(nl.r, thetaFor(nl.ang, rot)).x, y2: polar(nl.r, thetaFor(nl.ang, rot)).y }));
      s.appendChild(refDot(R_REF_NATAL, nth, 'natal'));
      var npp = polar(nl.r, thetaFor(nl.ang, rot));
      posOf['N:' + nit.id] = { x: npp.x, y: npp.y, lon: nit.lon, r: nl.r };
      s.appendChild(disc(npp, nit.id, 'natal', nit.lon, false));
    }

    /* transit markers (outer ring) */
    for (var ti = 0; ti < transItems.length; ti++) {
      var tit = transItems[ti], tl = tLane[tit.id], b = tit.body;
      var tth = thetaFor(tit.lon, rot);
      s.appendChild(svg('line', { 'class': 'stem trans-stem', 'data-body-id': tit.id,
        'data-true-lon': String(tit.lon),
        x1: polar(R_REF_TRANSIT, tth).x, y1: polar(R_REF_TRANSIT, tth).y,
        x2: polar(tl.r, thetaFor(tl.ang, rot)).x, y2: polar(tl.r, thetaFor(tl.ang, rot)).y }));
      s.appendChild(refDot(R_REF_TRANSIT, tth, 'trans'));
      var tpp = polar(tl.r, thetaFor(tl.ang, rot));
      posOf['B:' + tit.id] = { x: tpp.x, y: tpp.y, lon: tit.lon, r: tl.r };
      s.appendChild(disc(tpp, tit.id, 'trans', tit.lon, b.retro));
    }

    /* Asc / MC : labelled ticks on the separator, no disc (D18/AC-136) */
    if (snap.houses) {
      var angPoints = [['Ascendente', snap.houses.asc], ['Medio Cielo', snap.houses.mc]];
      for (var ap = 0; ap < angPoints.length; ap++) {
        var key = angPoints[ap][0], alon = angPoints[ap][1];
        var ath = thetaFor(alon, rot);
        var t0 = polar(R_TICK_ACMC - 2.5, ath), t1 = polar(R_TICK_ACMC + 2.5, ath);
        var g = svg('g', { 'class': 'angle-tick', 'data-point-id': key });
        g.appendChild(svg('line', { 'class': 'tick', x1: t0.x, y1: t0.y, x2: t1.x, y2: t1.y }));
        /* label outside the sign band (AC-136) */
        var label = key === 'Ascendente' ? 'AC' : 'MC';
        var hw = label.length * 7.5, hh = 6.5;
        var rc = R_SIGN_OUT + 1 + hw * Math.abs(Math.cos(ath * Math.PI / 180)) + hh * Math.abs(Math.sin(ath * Math.PI / 180));
        var lp = polar(rc, ath);
        var lt = svg('text', { 'class': 'angle-label', x: lp.x, y: lp.y });
        txt(lt, label);
        g.appendChild(lt);
        g.appendChild(txt(svg('title'), key + ' ' + F.signDegree(alon).text));
        s.appendChild(g);
        posOf['N:' + key] = { x: polar(R_TICK_ACMC, ath).x, y: polar(R_TICK_ACMC, ath).y, lon: alon, r: R_TICK_ACMC };
      }
    }

    /* aspect lines */
    var lines = svg('g', { 'class': 'aspect-lines' });
    if (snap.transits.length === 0) {
      s.setAttribute('data-empty', 'true');
      var em = svg('text', { 'class': 'wheel-empty-note', x: CX, y: CY });
      txt(em, 'Nessun transito attivo');
      s.appendChild(em);
    }
    for (var k = 0; k < snap.transits.length; k++) {
      var tr = snap.transits[k];
      var pB = posOf['B:' + tr.body], pN = posOf['N:' + tr.natal];
      if (!pB || !pN) { continue; }
      var st = ASPECT_STYLE[tr.aspect], tier = tierOf(tr.orb);
      var g2 = svg('g', {
        'class': 'aspect-line asp-' + tr.aspect + ' tier-' + tier + (tr.orb <= 0.5 ? ' tight' : '') +
                 (selectionId === tr.id ? ' selected' : ''),
        'data-transit-id': tr.id,
        'data-orb': tr.orb.toFixed(4),
        'data-desc-id': tr.natal + '|' + tr.body,
        'data-line-body': tr.body,
        'data-line-natal': tr.natal,
        'data-tier': tier
      });
      g2.style.opacity = String(tierOpacity(tier));
      var col = ASPECT_RGB[tr.aspect];
      var main = svg('line', { 'class': 'asp-main', x1: pB.x, y1: pB.y, x2: pN.x, y2: pN.y,
                               'stroke-width': st.w, 'stroke-dasharray': st.dash });
      main.style.stroke = col;
      g2.appendChild(main);
      if (st.double) {
        var dx = pN.y - pB.y, dy = -(pN.x - pB.x);
        var len = Math.sqrt(dx * dx + dy * dy) || 1; dx = dx / len * 3; dy = dy / len * 3;
        var par = svg('line', { 'class': 'asp-main', x1: pB.x + dx, y1: pB.y + dy, x2: pN.x + dx, y2: pN.y + dy,
                                'stroke-width': st.w, 'stroke-dasharray': st.dash });
        par.style.stroke = col;
        g2.appendChild(par);
      }
      var mx = (pB.x + pN.x) / 2, my = (pB.y + pN.y) / 2;
      g2.appendChild(txt(svg('text', { 'class': 'asp-label', x: mx, y: my }), st.label));
      g2.appendChild(txt(svg('title'), tr.body + ' ' + tr.aspect + ' ' + tr.natal + ' (orbe ' + F.formatOrb(tr.orb) + ')'));
      lines.appendChild(g2);
    }
    s.appendChild(lines);

    var frag = document.createDocumentFragment();
    frag.appendChild(s);
    return frag;
  }

  function R_NATAL_LANE_LAST() { return NATAL_LANES[NATAL_LANES.length - 1]; }

  function refDot(r, theta, kind) {
    var p = polar(r, theta);
    return svg('circle', { 'class': 'ref-dot ' + kind + '-ref', cx: p.x, cy: p.y, r: 1.6 });
  }

  function disc(p, key, kind, lon, retro) {
    var cls = 'marker ' + (kind === 'natal' ? 'natal-marker' : 'trans-marker') + (retro ? ' retro' : '');
    var g = svg('g', { 'class': cls, tabindex: '0', role: 'img' });
    if (kind === 'natal') { g.setAttribute('data-point-id', key); } else { g.setAttribute('data-body-id', key); }
    g.appendChild(svg('circle', { 'class': 'disc', cx: p.x, cy: p.y, r: DISC_R }));
    var t = svg('text', { 'class': 'disc-glyph glyph', x: p.x, y: p.y });
    txt(t, bodyGlyph(key));
    g.appendChild(t);
    var label = key + (retro ? ' (retrogrado)' : '') + ' \u2014 ' + F.signDegree(lon).text;
    g.setAttribute('aria-label', label);
    g.appendChild(txt(svg('title'), label));
    return g;
  }

  /* ---- Table ------------------------------------------------------------- */
  function renderTable(snap, selectionId) {
    var frag = document.createDocumentFragment();
    if (!snap || snap.status !== 'ok') {
      var box = html('div', { 'class': 'empty-state', 'data-empty': 'true' });
      txt(box, 'Tabella non disponibile: ' + ((snap && snap.reason) || 'errore di calcolo'));
      frag.appendChild(box);
      return frag;
    }
    if (snap.transits.length === 0) {
      var e = html('div', { 'class': 'empty-state', 'data-empty': 'true' });
      txt(e, 'Nessun transito attivo');
      frag.appendChild(e);
      return frag;
    }
    var table = html('table', { 'class': 'transits' });
    var thead = html('thead');
    var hr = html('tr');
    ['Corpo', 'Aspetto', 'Punto natale', 'Orbe', 'Posizione', 'Descrizione'].forEach(function (h) {
      hr.appendChild(txt(html('th'), h));
    });
    thead.appendChild(hr); table.appendChild(thead);

    var tbody = html('tbody');
    for (var i = 0; i < snap.transits.length; i++) {
      var tr = snap.transits[i];
      var aspect = D.ASPECT_BY_KEY[tr.aspect];
      var row = html('tr', {
        'class': 'transit-row' + (tr.orb <= 0.5 ? ' tight' : '') + (selectionId === tr.id ? ' selected' : ''),
        'data-transit-id': tr.id, 'data-orb': tr.orb.toFixed(4),
        'data-desc-id': tr.natal + '|' + tr.body, 'data-source': tr.source,
        tabindex: '0'
      });
      /* Corpo: glyph (same as the wheel marker) + Italian name (AC-101/102) */
      var c0 = html('td', { 'class': 'cell-body' });
      c0.appendChild(txt(html('span', { 'class': 'glyph' }), bodyGlyph(tr.body)));
      c0.appendChild(txt(html('span', { 'class': 'cell-name' }), tr.body + (transRetro(snap, tr.body) ? ' \u211e' : '')));
      row.appendChild(c0);
      /* Aspetto */
      var c1 = html('td', { 'class': 'cell-aspect' });
      c1.appendChild(txt(html('span', { 'class': 'glyph' }), aspect.glyph + '\uFE0E'));
      c1.appendChild(txt(html('span', { 'class': 'cell-name' }), tr.aspect));
      row.appendChild(c1);
      /* Punto natale: same symbol as the wheel marker (AC-102) */
      var c2 = html('td', { 'class': 'cell-natal' });
      c2.appendChild(txt(html('span', { 'class': 'glyph' }), bodyGlyph(tr.natal)));
      c2.appendChild(txt(html('span', { 'class': 'cell-name' }), tr.natal));
      if (snap.houses && D.BODY_BY_KEY[tr.body]) {
        var hh = houseOfBody(snap, tr.body);
        if (hh) { c2.appendChild(txt(html('span', { 'class': 'cell-house' }), ' (casa ' + hh + ')')); }
      }
      row.appendChild(c2);
      /* Orbe */
      row.appendChild(txt(html('td', { 'class': 'cell-orb' }), F.formatOrb(tr.orb)));
      /* Posizione transito */
      var tb = bodyLon(snap, tr.body);
      row.appendChild(txt(html('td', { 'class': 'cell-pos' }),
        tb !== null ? F.signDegree(tb).text : ''));
      /* Descrizione */
      row.appendChild(txt(html('td', { 'class': 'cell-desc' }), tr.desc));
      tbody.appendChild(row);
    }
    table.appendChild(tbody);
    var wrap = html('div', { 'class': 'table-scroll' });
    wrap.appendChild(table);
    frag.appendChild(wrap);
    return frag;
  }

  function transRetro(snap, key) {
    for (var i = 0; i < snap.transiting.length; i++) { if (snap.transiting[i].key === key) { return snap.transiting[i].retro; } }
    return false;
  }
  function bodyLon(snap, key) {
    for (var i = 0; i < snap.transiting.length; i++) { if (snap.transiting[i].key === key) { return snap.transiting[i].lon; } }
    return null;
  }
  function houseOfBody(snap, key) {
    for (var i = 0; i < snap.transiting.length; i++) { if (snap.transiting[i].key === key) { return snap.transiting[i].house; } }
    return null;
  }

  /* ---- Legend (AC-148, single legend in the wheel panel) ---------------- */
  function renderLegend() {
    var frag = document.createDocumentFragment();
    var h = html('h3'); txt(h, 'Legenda'); frag.appendChild(h);

    var rings = html('ul', { 'class': 'legend-list' });
    var li1 = html('li'); li1.appendChild(txt(html('span', { 'class': 'legend-key' }), 'Anelli')); li1.appendChild(txt(html('span', {}), ' \u2014 anello interno = punti natali; anello esterno = corpi in transito; AC/MC = tacche sul cerchio interno'));
    rings.appendChild(li1);
    frag.appendChild(rings);

    var ah = html('h4'); txt(ah, 'Aspetti (distinguibili senza il colore)'); frag.appendChild(ah);
    var al = html('ul', { 'class': 'legend-aspects' });
    for (var i = 0; i < D.ASPECTS.length; i++) {
      var a = D.ASPECTS[i], st = ASPECT_STYLE[a.key];
      var li = html('li');
      var sv = svg('svg', { 'class': 'legend-sample', viewBox: '0 0 60 12', width: '60', height: '12' });
      var ln = svg('line', { x1: 2, y1: 6, x2: 58, y2: 6, 'class': 'asp-main', 'stroke-width': st.w, 'stroke-dasharray': st.dash });
      ln.style.stroke = ASPECT_RGB[a.key];
      sv.appendChild(ln);
      li.appendChild(sv);
      li.appendChild(txt(html('span', { 'class': 'cell-name' }), ' ' + a.key + ' (' + a.angle + '\u00b0) \u2014 ' + a.natura + ' \u201c' + st.label + '\u201d'));
      al.appendChild(li);
    }
    frag.appendChild(al);

    var fh = html('h4'); txt(fh, 'Forza dell\u2019aspetto (orbe)'); frag.appendChild(fh);
    var fl = html('ul', { 'class': 'legend-strength' });
    [['forte', '\u2264 0,5\u00b0', 1], ['medio', '0,5\u00b0 \u2013 1,5\u00b0', 0.75], ['debole', '> 1,5\u00b0', 0.55]].forEach(function (row) {
      var li2 = html('li');
      li2.appendChild(txt(html('span', { 'class': 'legend-op' }), row[0] + ' (' + row[1] + ')'));
      fl.appendChild(li2);
    });
    frag.appendChild(fl);

    var bh = html('h4'); txt(bh, 'Corpi e simboli'); frag.appendChild(bh);
    var bl = html('ul', { 'class': 'legend-bodies' });
    for (var b = 0; b < D.BODIES.length; b++) {
      var bd = D.BODIES[b];
      var lb = html('li');
      lb.appendChild(txt(html('span', { 'class': 'glyph' }), bd.glyph + '\uFE0E'));
      lb.appendChild(txt(html('span', {}), ' ' + bd.key));
      bl.appendChild(lb);
    }
    for (var p = 0; p < D.POINTS.length; p++) {
      var pt = D.POINTS[p];
      var lp = html('li');
      lp.appendChild(txt(html('span', { 'class': 'glyph' }), pt.glyph));
      lp.appendChild(txt(html('span', {}), ' ' + pt.key));
      bl.appendChild(lp);
    }
    frag.appendChild(bl);

    var sh = html('h4'); txt(sh, 'Zodiaco: elemento e modalit\u00e0'); frag.appendChild(sh);
    var sl = html('ul', { 'class': 'legend-zodiac' });
    for (var e = 0; e < D.ELEMENTS.length; e++) {
      var elx = D.ELEMENTS[e];
      var le = html('li');
      var sw = html('span', { 'class': 'el-swatch' });
      sw.style.background = cssRgb(elx.rgb);
      le.appendChild(sw);
      var txtEl = elx.label + ': ';
      for (var z = 0; z < D.SIGNS.length; z++) {
        var sz = D.SIGNS[z];
        if (sz.element !== e) { continue; }
        txtEl += sz.key + ' (' + D.MODES[sz.mode].label.toLowerCase() + ') ';
      }
      le.appendChild(txt(html('span', {}), ' ' + txtEl.trim()));
      sl.appendChild(le);
    }
    frag.appendChild(sl);
    return frag;
  }

  Astr.view = {
    renderWheel: renderWheel, renderTable: renderTable, renderLegend: renderLegend,
    thetaFor: thetaFor, lonAtTheta: lonAtTheta, rotOf: rotOf, polar: polar,
    convertColor: cssRgb,
    ASPECT_STYLE: ASPECT_STYLE, ASPECT_RGB: ASPECT_RGB, tierOf: tierOf, tierOpacity: tierOpacity,
    assignLanes: assignLanes, spreadPos: spreadPos,
    GEOM: {
      CX: CX, CY: CY, R_SIGN_OUT: R_SIGN_OUT, R_SIGN_IN: R_SIGN_IN,
      R_REF_TRANSIT: R_REF_TRANSIT, R_REF_NATAL: R_REF_NATAL, DISC_R: DISC_R,
      LANE_STEP: LANE_STEP, TRANSIT_LANES: TRANSIT_LANES, NATAL_LANES: NATAL_LANES,
      LANE_DMIN: LANE_DMIN, R_TICK_ACMC: R_TICK_ACMC
    }
  };
})(globalThis.Astr || (globalThis.Astr = {}));