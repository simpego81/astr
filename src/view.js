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
 * ========================================================================== */
(function (Astr) {
  'use strict';

  var D = Astr.data;
  var F = Astr.format;
  var SVGNS = 'http://www.w3.org/2000/svg';

  var CX = 320, CY = 320;
  var R_SIGN_OUT = 300, R_SIGN_IN = 252;
  var R_TRANSIT = 176, R_NATAL = 96, LANE_STEP = 19, LANE_CAP = 4;
  var DISC_R = 8;

  /* aspect visual style: each aspect is distinguishable WITHOUT colour.
   * (dash pattern + width + a text label). */
  var ASPECT_STYLE = {
    'congiunzione': { dash: '', w: 3.5, label: 'cong' },
    'sestile': { dash: '7 5', w: 2, label: 'sest' },
    'quadrato': { dash: '2 5', w: 2, label: 'quad' },
    'trigono': { dash: '11 4 2 4', w: 2, label: 'trig' },
    'opposizione': { dash: '', w: 2, label: 'opp', double: true }
  };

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

  function norm360(x) { var y = x % 360; return y < 0 ? y + 360 : y; }

  function polar(r, thetaDeg) {
    var t = thetaDeg * Math.PI / 180;
    return { x: CX + r * Math.cos(t), y: CY - r * Math.sin(t) };
  }

  /* screen angle for a longitude, given the rotation offset (Asc on the left) */
  function thetaFor(lon, rot) { return 180 + (norm360(lon) - rot); }

  /* deterministic radial-lane de-overlap (Explorer Alt 2, capped X2.2):
   * items keep their true longitude (only radius changes). Same input -> same
   * layout, so no flicker across refreshes (AC-59/AC-61). */
  function assignLanes(items, minGapDeg) {
    var sorted = items.slice().sort(function (a, b) { return a.lon - b.lon; });
    var lanes = []; /* lanes[i] = sorted list of longitudes in that lane */
    var byId = {};
    for (var i = 0; i < sorted.length; i++) {
      var it = sorted[i];
      var placed = -1;
      for (var L = 0; L < LANE_CAP; L++) {
        if (!lanes[L]) { lanes[L] = []; }
        var conflict = false;
        for (var j = 0; j < lanes[L].length; j++) {
          var d = Math.abs(((it.lon - lanes[L][j]) % 360 + 540) % 360 - 180);
          if (d < minGapDeg) { conflict = true; break; }
        }
        if (!conflict) { lanes[L].push(it.lon); placed = L; break; }
      }
      if (placed < 0) { placed = LANE_CAP - 1; if (!lanes[placed]) { lanes[placed] = []; } lanes[placed].push(it.lon); }
      byId[it.id] = placed;
    }
    return byId;
  }

  function wheelEmpty(message) {
    var frag = document.createDocumentFragment();
    var box = html('div', { 'class': 'empty-state', 'data-empty': 'true' });
    txt(box, message);
    frag.appendChild(box);
    return frag;
  }

  /* ---- Wheel ------------------------------------------------------------- */
  function renderWheel(snap, selectionId) {
    if (!snap || snap.status !== 'ok') {
      return wheelEmpty('Diagramma non disponibile: ' + ((snap && snap.reason) || 'errore di calcolo'));
    }
    var rot = snap.houses ? snap.houses.asc : 0;

    var s = svg('svg', {
      'class': 'wheel', viewBox: '0 0 640 640', role: 'img',
      'aria-label': 'Ruota astrologica con segni, punti natali e corpi in transito'
    });
    s.appendChild(txt(svg('title'), 'Ruota dei transiti'));

    /* sign band */
    for (var i = 0; i < 12; i++) {
      var sg = D.SIGNS[i];
      var a0 = thetaFor(sg.start, rot), a1 = thetaFor(sg.start + 30, rot);
      var p0 = polar(R_SIGN_OUT, a0), p1 = polar(R_SIGN_OUT, a1);
      var p2 = polar(R_SIGN_IN, a1), p3 = polar(R_SIGN_IN, a0);
      var large = 0; /* 30 deg < 180 */
      var dpath = 'M ' + p0.x + ' ' + p0.y +
                  ' A ' + R_SIGN_OUT + ' ' + R_SIGN_OUT + ' 0 ' + large + ' 0 ' + p1.x + ' ' + p1.y +
                  ' L ' + p2.x + ' ' + p2.y +
                  ' A ' + R_SIGN_IN + ' ' + R_SIGN_IN + ' 0 ' + large + ' 1 ' + p3.x + ' ' + p3.y + ' Z';
      s.appendChild(svg('path', { 'class': 'sign-sector' + (i % 2 ? ' alt' : ''), d: dpath }));
      var mid = polar((R_SIGN_OUT + R_SIGN_IN) / 2, thetaFor(sg.start + 15, rot));
      var lab = svg('text', { 'class': 'sign-label', x: mid.x, y: mid.y });
      /* Sign NAME (Latin text) is the reliable label (AC-58); glyph secondary. */
      lab.appendChild(txt(svg('tspan', { 'class': 'sign-name' }), sg.key));
      var gl = svg('tspan', { 'class': 'glyph sign-glyph', dx: '4' });
      txt(gl, sg.glyph + '\uFE0E');
      lab.appendChild(gl);
      s.appendChild(lab);
    }

    /* house cusps (when known) */
    if (snap.houses) {
      for (var h = 1; h <= 12; h++) {
        var lon = snap.houses.cusps[h];
        var th = thetaFor(lon, rot);
        var pa = polar(R_NATAL - 36, th), pb = polar(R_SIGN_IN, th);
        s.appendChild(svg('line', { 'class': 'house-cusp' + (h === 1 || h === 10 ? ' angle' : ''),
                                    x1: pa.x, y1: pa.y, x2: pb.x, y2: pb.y }));
        var pl = polar(46, th);
        var hl = svg('text', { 'class': 'house-num', x: pl.x, y: pl.y });
        txt(hl, String(h));
        s.appendChild(hl);
      }
    }

    /* lanes for transit and natal markers */
    var transItems = snap.transiting.map(function (b) { return { id: b.key, lon: b.lon, body: b }; });
    var natalItems = snap.natalPoints.map(function (n) { return { id: n.key, lon: n.lon, pt: n }; });
    var tLane = assignLanes(transItems, 11);
    var nLane = assignLanes(natalItems, 11);

    var posOf = {}; /* id -> {x,y,lon,r} for line drawing */

    /* natal markers (inner ring) */
    for (var ni = 0; ni < natalItems.length; ni++) {
      var nit = natalItems[ni];
      var nnum = D.BODY_BY_KEY[nit.id] ? D.BODY_BY_KEY[nit.id].num : (nit.id === 'Ascendente' ? 11 : 12);
      var nrad = R_NATAL + nLane[nit.id] * LANE_STEP;
      var nth = thetaFor(nit.lon, rot);
      s.appendChild(svg('line', { 'class': 'stem natal-stem', x1: polar(R_NATAL, nth).x, y1: polar(R_NATAL, nth).y, x2: polar(nrad, nth).x, y2: polar(nrad, nth).y }));
      var np = polar(nrad, nth);
      posOf['N:' + nit.id] = { x: np.x, y: np.y, lon: nit.lon, r: nrad };
      s.appendChild(natalDisc(np, nnum, nit.id));
    }

    /* transit markers (outer ring) */
    for (var ti = 0; ti < transItems.length; ti++) {
      var tit = transItems[ti];
      var b = tit.body;
      var bnum = D.BODY_BY_KEY[tit.id].num;
      var trad = R_TRANSIT + tLane[tit.id] * LANE_STEP;
      var tth = thetaFor(tit.lon, rot);
      s.appendChild(svg('line', { 'class': 'stem trans-stem', x1: polar(R_TRANSIT, tth).x, y1: polar(R_TRANSIT, tth).y, x2: polar(trad, tth).x, y2: polar(trad, tth).y }));
      var tp = polar(trad, tth);
      posOf['B:' + tit.id] = { x: tp.x, y: tp.y, lon: tit.lon, r: trad };
      var disc = transDisc(tp, bnum, tit.id, b.retro, b.lon);
      s.appendChild(disc);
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
      var st = ASPECT_STYLE[tr.aspect];
      var g = svg('g', {
        'class': 'aspect-line asp-' + tr.aspect + (tr.orb <= 0.5 ? ' tight' : '') +
                 (selectionId === tr.id ? ' selected' : ''),
        'data-transit-id': tr.id,
        'data-orb': tr.orb.toFixed(4),
        'data-desc-id': tr.natal + '|' + tr.body
      });
      g.appendChild(svg('line', { 'class': 'asp-main', x1: pB.x, y1: pB.y, x2: pN.x, y2: pN.y,
                                  'stroke-width': st.w, 'stroke-dasharray': st.dash }));
      if (st.double) {
        /* opposition: a parallel offset line so it is distinct even in greyscale */
        var dx = pN.y - pB.y, dy = -(pN.x - pB.x);
        var len = Math.sqrt(dx * dx + dy * dy) || 1; dx = dx / len * 3; dy = dy / len * 3;
        g.appendChild(svg('line', { 'class': 'asp-main', x1: pB.x + dx, y1: pB.y + dy, x2: pN.x + dx, y2: pN.y + dy,
                                    'stroke-width': st.w, 'stroke-dasharray': st.dash }));
      }
      var mx = (pB.x + pN.x) / 2, my = (pB.y + pN.y) / 2;
      var mt = svg('text', { 'class': 'asp-label', x: mx, y: my });
      txt(mt, st.label);
      g.appendChild(mt);
      g.appendChild(txt(svg('title'), tr.body + ' ' + tr.aspect + ' ' + tr.natal + ' (orbe ' + F.formatOrb(tr.orb) + ')'));
      lines.appendChild(g);
    }
    s.appendChild(lines);

    var frag = document.createDocumentFragment();
    frag.appendChild(s);
    return frag;
  }

  function natalDisc(p, num, key) {
    var g = svg('g', { 'class': 'marker natal-marker', 'data-point-id': key });
    g.appendChild(svg('circle', { 'class': 'disc', cx: p.x, cy: p.y, r: DISC_R }));
    var t = svg('text', { 'class': 'disc-num', x: p.x, y: p.y });
    txt(t, num >= 11 ? (key === 'Ascendente' ? 'AC' : 'MC') : String(num));
    g.appendChild(t);
    g.appendChild(txt(svg('title'), key));
    return g;
  }

  function transDisc(p, num, key, retro, lon) {
    var g = svg('g', { 'class': 'marker trans-marker' + (retro ? ' retro' : ''), 'data-body-id': key });
    g.appendChild(svg('circle', { 'class': 'disc', cx: p.x, cy: p.y, r: DISC_R }));
    var t = svg('text', { 'class': 'disc-num', x: p.x, y: p.y });
    txt(t, String(num));
    g.appendChild(t);
    var ttl = key + (retro ? ' (retrogrado)' : '') + ' \u2014 ' + F.signDegree(lon).text;
    g.appendChild(txt(svg('title'), ttl));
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
      /* Corpo: number disc + glyph + Italian name */
      var body = D.BODY_BY_KEY[tr.body];
      var c0 = html('td', { 'class': 'cell-body' });
      c0.appendChild(txt(html('span', { 'class': 'cell-num' }), String(body.num)));
      c0.appendChild(txt(html('span', { 'class': 'glyph' }), body.glyph + '\uFE0E'));
      c0.appendChild(txt(html('span', { 'class': 'cell-name' }), tr.body + (transRetro(snap, tr.body) ? ' \u211e' : '')));
      row.appendChild(c0);
      /* Aspetto */
      var c1 = html('td', { 'class': 'cell-aspect' });
      c1.appendChild(txt(html('span', { 'class': 'glyph' }), aspect.glyph + '\uFE0E'));
      c1.appendChild(txt(html('span', { 'class': 'cell-name' }), tr.aspect));
      row.appendChild(c1);
      /* Punto natale */
      var c2 = html('td', { 'class': 'cell-natal' });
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
        tb ? F.signDegree(tb).text : ''));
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

  /* ---- Legend ------------------------------------------------------------ */
  function renderLegend() {
    var frag = document.createDocumentFragment();
    var h = html('h3'); txt(h, 'Legenda'); frag.appendChild(h);

    var rings = html('ul', { 'class': 'legend-list' });
    var li1 = html('li'); li1.appendChild(txt(html('span', { 'class': 'legend-key trans-key' }), '1\u201310')); li1.appendChild(txt(html('span', {}), ' \u2014 corpi in transito (anello esterno, disco numerato)'));
    rings.appendChild(li1);
    var li2 = html('li'); li2.appendChild(txt(html('span', { 'class': 'legend-key natal-key' }), '\u25cf')); li2.appendChild(txt(html('span', {}), ' \u2014 punti natali (anello interno; AC/MC se l\u2019ora \u00e8 nota)'));
    rings.appendChild(li2);
    frag.appendChild(rings);

    var ah = html('h4'); txt(ah, 'Aspetti (distinguibili senza il colore)'); frag.appendChild(ah);
    var al = html('ul', { 'class': 'legend-aspects' });
    for (var i = 0; i < D.ASPECTS.length; i++) {
      var a = D.ASPECTS[i], st = ASPECT_STYLE[a.key];
      var li = html('li');
      var sv = svg('svg', { 'class': 'legend-sample', viewBox: '0 0 60 12', width: '60', height: '12' });
      sv.appendChild(svg('line', { x1: 2, y1: 6, x2: 58, y2: 6, 'class': 'asp-main', 'stroke-width': st.w, 'stroke-dasharray': st.dash }));
      li.appendChild(sv);
      li.appendChild(txt(html('span', { 'class': 'cell-name' }), ' ' + a.key + ' (' + a.angle + '\u00b0) \u2014 ' + a.natura + ' \u201c' + st.label + '\u201d'));
      al.appendChild(li);
    }
    frag.appendChild(al);

    var bh = html('h4'); txt(bh, 'Corpi e simboli'); frag.appendChild(bh);
    var bl = html('ul', { 'class': 'legend-bodies' });
    for (var b = 0; b < D.BODIES.length; b++) {
      var bd = D.BODIES[b];
      var lb = html('li');
      lb.appendChild(txt(html('span', { 'class': 'cell-num' }), String(bd.num)));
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

    var sl = html('ul', { 'class': 'legend-signs' });
    for (var sg = 0; sg < D.SIGNS.length; sg++) {
      var s2 = D.SIGNS[sg];
      var ls = html('li');
      ls.appendChild(txt(html('span', { 'class': 'glyph' }), s2.glyph + '\uFE0E'));
      ls.appendChild(txt(html('span', {}), ' ' + s2.key));
      sl.appendChild(ls);
    }
    frag.appendChild(sl);
    return frag;
  }

  Astr.view = { renderWheel: renderWheel, renderTable: renderTable, renderLegend: renderLegend, thetaFor: thetaFor, polar: polar, ASPECT_STYLE: ASPECT_STYLE };
})(globalThis.Astr || (globalThis.Astr = {}));