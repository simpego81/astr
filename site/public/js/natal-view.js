/* ============================================================================
 * natal-view.js (cycle 004) — full-screen natal wheel (L5, site client).
 * Renders ONLY from the immutable server snapshot (pattern: one snapshot ->
 * one view). No transit ring, no transit table (AC-211). Aspect arcs are
 * ANIMATED (AC-214): curved for conjunction/sextile/trine, STRAIGHT for square
 * (two radii to the centre) and opposition (one diameter) — cycle 005. Planets
 * are colored by the aspect-color algorithm (AC-213); house cusps carry
 * pictograms (AC-212); the two house hemispheres are shaded (cycle 005).
 *
 * DOM rule (Destroyer P5, inherited): textContent + setAttribute only; no
 * innerHTML with variables. Coordinates: viewBox 0 0 1000 1000.
 *
 * Font sizes are chosen for a 360 px viewport (>= 10 px real, AC-210):
 * scale = rendered/1000 -> planet glyph 28 u = 10.1 px at 360, numerals 30 u,
 * sign name 30 u / glyph 34 u.
 * ========================================================================== */
(function (Astr) {
  'use strict';

  var D = Astr.data;
  var F = Astr.format;
  var SVGNS = 'http://www.w3.org/2000/svg';

  var CX = 500, CY = 500;
  var R_SIGN_OUT = 488, R_SIGN_IN = 418;   /* sign band */
  var R_HOUSE_IN = 330;                    /* cusp lines: 330 -> 418 */
  var R_ICON = 378;                        /* cusp pictogram centre */
  var R_NUM = 344;                         /* house numeral centre */
  var LANES = [298, 268, 238];             /* planet lanes (lane 0 nearest 330) */
  var LANE_DMIN = 40;
  var DISC_R = 19;
  var ANGLE_TICK = 330;

  var ASPECT_STYLE = {
    'congiunzione': { dash: '', w: 7 },
    'sestile': { dash: '12 8', w: 4.4 },
    'quadrato': { dash: '30 18', w: 5.4 },      /* drawn straight (2 radii), cycle 005 */
    'trigono': { dash: '19 7 3.5 7', w: 4.4 },
    'opposizione': { dash: '', w: 5.4 }         /* drawn straight (1 diameter), cycle 005 */
  };

  function svg(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    if (attrs) { for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) { e.setAttribute(k, attrs[k]); } } }
    return e;
  }
  function txt(node, s) { node.textContent = s; return node; }
  function norm360(x) { var y = x % 360; return y < 0 ? y + 360 : y; }
  function polar(r, thetaDeg) {
    var t = thetaDeg * Math.PI / 180;
    return { x: CX + r * Math.cos(t), y: CY - r * Math.sin(t) };
  }
  function thetaFor(lon, rot) { return 180 + (norm360(lon) - rot); }
  function lonAtTheta(theta, rot) { return norm360(rot + theta - 180); }
  function rotOf(snap) { return snap && snap.houses ? snap.houses.asc : 0; }
  function tangentDeg(thetaDeg) {
    var t = ((-(thetaDeg) + 90) % 360 + 360) % 360;
    if (t > 90 && t < 270) { t -= 180; }
    return t;
  }
  function cssRgb(rgb) { return 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')'; }

  /* radial-lane de-overlap (same deterministic rule as the PoC, AC-137) */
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
    var out = new Array(n);
    for (var c2 = 0; c2 < cl.length; c2++) {
      var cc = cl[c2];
      for (var j2 = 0; j2 < cc.cnt; j2++) {
        out[idx[order[cc.first + j2]]] = norm360(base + cc.pos + j2 * gap);
      }
    }
    return { pos: out, ok: true };
  }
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
      if (!members.length) { continue; }
      var r = spreadPos(members.map(function (ii) { return items[ii].lon; }), gapDeg(lanes[l], LANE_DMIN));
      for (var mm = 0; mm < members.length; mm++) { ang[members[mm]] = r.pos[mm]; }
    }
    for (i = 0; i < n; i++) { byId[items[i].id] = { lane: lane[i], r: lanes[lane[i]], ang: ang[i] }; }
    return byId;
  }

  function bodyGlyph(key) {
    var b = D.BODY_BY_KEY[key];
    if (b) { return b.glyph + '\uFE0E'; }
    if (key === 'Ascendente') { return 'AC'; }
    if (key === 'Medio Cielo') { return 'MC'; }
    return '?';
  }

  /* ---- the wheel ---------------------------------------------------------- */
  function renderNatal(host, snap, colors, opts) {
    host.textContent = '';
    if (!snap || snap.status !== 'ok') {
      var box = document.createElement('div');
      box.className = 'empty-state';
      box.setAttribute('data-empty', 'true');
      txt(box, 'Carta non disponibile: ' + ((snap && snap.reason) || 'errore'));
      host.appendChild(box);
      return { error: true };
    }
    var rot = rotOf(snap);
    var HI = Astr.houseIcons;

    var s = svg('svg', {
      class: 'natal-wheel', viewBox: '0 0 1000 1000', role: 'img',
      'aria-label': 'Carta natale: pianeti, case e aspetti'
    });
    s.appendChild(txt(svg('title'), 'Carta natale del ' + snap.localString));

    /* ---- hemisphere background (cycle 005) ---------------------------------
     * Houses 1-6 (below the horizon Asc-Desc) = very dark blue; houses 7-12
     * (above) = light blue fading to green, the gradient starting AT the
     * horizon and rising. INVARIANT: the rotation is anchored to the Ascendant
     * (rot = asc, thetaFor(asc, rot) = 180), so the Asc is always on the left
     * and the horizon is the horizontal line y = CY. Clipped to the inner wheel
     * (r = R_SIGN_IN) so the zodiac band keeps its own element colours. */
    var defs = svg('defs');
    var hemiClip = svg('clipPath', { id: 'hemi-clip' });
    hemiClip.appendChild(svg('circle', { cx: CX, cy: CY, r: R_SIGN_IN }));
    defs.appendChild(hemiClip);
    var hemiGrad = svg('linearGradient', {
      id: 'hemi-grad', gradientUnits: 'userSpaceOnUse',
      x1: CX, y1: CY, x2: CX, y2: 0            /* from the horizon upward */
    });
    hemiGrad.appendChild(svg('stop', { offset: '0', 'stop-color': 'rgb(122,168,208)' }));
    hemiGrad.appendChild(svg('stop', { offset: '1', 'stop-color': 'rgb(104,178,138)' }));
    defs.appendChild(hemiGrad);
    var hemi = svg('g', { 'clip-path': 'url(#hemi-clip)', 'aria-hidden': 'true' });
    hemi.appendChild(svg('rect', { x: '0', y: String(CY), width: '1000', height: String(1000 - CY), fill: 'rgb(12,18,46)' }));
    hemi.appendChild(svg('rect', { x: '0', y: '0', width: '1000', height: String(CY), fill: 'url(#hemi-grad)' }));
    s.appendChild(hemi);
    s.appendChild(defs);

    /* sign band (element colours, tangent labels — as validated in cycle 002) */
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
        class: 'sign-sector el-' + sg.element, d: dpath,
        'data-sign': sg.key, 'data-element': el.key, 'data-mode': md.key
      });
      sector.style.fill = 'rgba(' + el.rgb[0] + ',' + el.rgb[1] + ',' + el.rgb[2] + ',0.16)';
      sector.style.stroke = cssRgb(el.rgb);
      sector.style.strokeWidth = '1.4';
      sector.appendChild(txt(svg('title'), sg.key + ' \u2014 ' + el.key + ' \u00b7 ' + md.key));
      s.appendChild(sector);
      var thetaM = thetaFor(sg.start + 15, rot);
      var mid = polar((R_SIGN_OUT + R_SIGN_IN) / 2, thetaM);
      var lab = svg('text', {
        class: 'sign-label', x: mid.x, y: mid.y,
        transform: 'rotate(' + tangentDeg(thetaM).toFixed(2) + ' ' + mid.x.toFixed(2) + ' ' + mid.y.toFixed(2) + ')'
      });
      lab.style.fill = cssRgb(el.ink);
      lab.appendChild(txt(svg('tspan', { class: 'sign-name' }), sg.key));
      lab.appendChild(txt(svg('tspan', { class: 'glyph sign-glyph', dx: '6' }), sg.glyph + '\uFE0E'));
      s.appendChild(lab);
    }
    s.appendChild(svg('circle', { class: 'ring', cx: CX, cy: CY, r: R_SIGN_OUT }));
    s.appendChild(svg('circle', { class: 'ring', cx: CX, cy: CY, r: R_SIGN_IN }));
    s.appendChild(svg('circle', { class: 'ring ring-dim', cx: CX, cy: CY, r: R_HOUSE_IN }));

    /* house cusps: line + numeral + pictogram (AC-212) */
    var iconCount = 0;
    if (snap.houses) {
      var placedThetas = [];
      for (var h = 1; h <= 12; h++) {
        var lon = snap.houses.cusps[h];
        var th = thetaFor(lon, rot);
        var pa = polar(R_HOUSE_IN, th), pb = polar(R_SIGN_IN, th);
        var angle = (h === 1 || h === 10);
        s.appendChild(svg('line', {
          class: 'house-cusp' + (angle ? ' angle' : ''),
          x1: pa.x, y1: pa.y, x2: pb.x, y2: pb.y
        }));
        var icon = HI.byNumber(h);
        if (icon) {
          var gapOk = true;
          for (var q = 0; q < placedThetas.length; q++) {
            var dth = Math.abs(((th - placedThetas[q]) % 360 + 540) % 360 - 180);
            if (dth < 7) { gapOk = false; break; }   /* accepted limit: extreme charts */
          }
          if (gapOk) {
            placedThetas.push(th);
            var iconTh = th + 3.2;
            var ip = polar(R_ICON, iconTh);
            var gIcon = HI.buildIcon(icon, ip.x - 16, ip.y - 16, 32, svg);
            gIcon.setAttribute('role', 'img');
            gIcon.setAttribute('aria-label', icon.name + ' \u2014 ' + icon.meaning);
            gIcon.appendChild(txt(svg('title'), icon.name + ' \u2014 ' + icon.meaning));
            var elIdx = Math.floor(norm360(lon) / 30) % 12;
            gIcon.style.stroke = cssRgb(D.ELEMENTS[D.SIGNS[elIdx].element].ink);
            s.appendChild(gIcon);
            var np = polar(R_NUM, iconTh);
            var num = svg('text', { class: 'house-num', x: np.x, y: np.y });
            txt(num, icon.roman);
            s.appendChild(num);
            iconCount++;
          }
        }
      }
    } else if (snap.housesReason) {
      var note = svg('text', { class: 'wheel-note', x: CX, y: CY + 250 });
      txt(note, 'Case non calcolabili: ' + snap.housesReason);
      s.appendChild(note);
    }

    /* planet lanes + discs (cluster colours, AC-213) */
    var items = [];
    for (var pi = 0; pi < snap.points.length; pi++) {
      var pt = snap.points[pi];
      if (pt.key === 'Ascendente' || pt.key === 'Medio Cielo') { continue; }
      items.push({ id: pt.key, lon: pt.lon, pt: pt });
    }
    var lane = assignLanes(items, LANES);
    var posOf = {};
    for (var ni = 0; ni < items.length; ni++) {
      var it = items[ni], ln = lane[it.id];
      var nth = thetaFor(it.lon, rot);
      s.appendChild(svg('line', {
        class: 'stem', 'data-point-id': it.id, 'data-true-lon': String(it.lon),
        x1: polar(R_HOUSE_IN, nth).x, y1: polar(R_HOUSE_IN, nth).y,
        x2: polar(ln.r, thetaFor(ln.ang, rot)).x, y2: polar(ln.r, thetaFor(ln.ang, rot)).y
      }));
      var pp = polar(ln.r, thetaFor(ln.ang, rot));
      posOf[it.id] = pp;
      var col = colors.byBody[it.id] || { css: '#c8d2e0' };
      var g = svg('g', { class: 'planet', tabindex: '0', role: 'img', 'data-body-id': it.id });
      var disc = svg('circle', { class: 'disc', cx: pp.x, cy: pp.y, r: DISC_R });
      disc.style.stroke = col.css;
      g.appendChild(disc);
      var t = svg('text', { class: 'disc-glyph glyph', x: pp.x, y: pp.y });
      t.style.fill = col.css;
      txt(t, bodyGlyph(it.id));
      g.appendChild(t);
      var houseTxt = it.pt.house ? ', casa ' + it.pt.house : '';
      var label = it.id + ' \u2014 ' + it.pt.signText + houseTxt;
      g.setAttribute('aria-label', label);
      g.appendChild(txt(svg('title'), label));
      s.appendChild(g);
    }

    /* Asc / MC labelled ticks (like cycle 002, D18) */
    if (snap.houses) {
      [['Ascendente', snap.houses.asc], ['Medio Cielo', snap.houses.mc]].forEach(function (ap) {
        var ath = thetaFor(ap[1], rot);
        var t0 = polar(ANGLE_TICK - 4, ath), t1 = polar(ANGLE_TICK + 4, ath);
        var gt = svg('g', { class: 'angle-tick', 'data-point-id': ap[0] });
        gt.appendChild(svg('line', { class: 'tick', x1: t0.x, y1: t0.y, x2: t1.x, y2: t1.y }));
        var lab2 = ap[0] === 'Ascendente' ? 'AC' : 'MC';
        var hw = lab2.length * 11, hh = 9;
        var rc = R_SIGN_OUT + 2 + hw * Math.abs(Math.cos(ath * Math.PI / 180)) + hh * Math.abs(Math.sin(ath * Math.PI / 180));
        var lp = polar(rc, ath);
        var lt = svg('text', { class: 'angle-label', x: lp.x, y: lp.y });
        txt(lt, lab2);
        gt.appendChild(lt);
        gt.appendChild(txt(svg('title'), ap[0] + ' ' + F.signDegree(ap[1]).text));
        s.appendChild(gt);
      });
    }

    /* aspect arcs: gradient, animated (AC-213/AC-214); straight for square and
     * opposition (cycle 005 — see the branches below) */
    var arcsG = svg('g', { class: 'aspect-arcs' });
    var arcCount = 0;
    for (var ai = 0; ai < snap.aspects.length; ai++) {
      var asp = snap.aspects[ai];
      var A = posOf[asp.a], B = posOf[asp.b];
      if (!A || !B) { continue; }  /* arcs only between planets (angles keep ticks) */
      var st = ASPECT_STYLE[asp.aspect];
      var style = colors.arcStyles[asp.id] || { mode: 'blend', cssA: '#c8d2e0', cssB: '#c8d2e0' };
      var gid = 'grad-' + asp.id.replace(/[^A-Za-z0-9_-]/g, '_');
      var grad = svg('linearGradient', { id: gid, gradientUnits: 'userSpaceOnUse', x1: A.x, y1: A.y, x2: B.x, y2: B.y });
      grad.appendChild(svg('stop', { offset: '0', 'stop-color': style.cssA }));
      if (style.mode === 'break') {
        grad.appendChild(svg('stop', { offset: '0.5', 'stop-color': style.cssA }));
        grad.appendChild(svg('stop', { offset: '0.5', 'stop-color': style.cssB }));
      }
      grad.appendChild(svg('stop', { offset: '1', 'stop-color': style.cssB }));
      defs.appendChild(grad);

      var dx = B.x - A.x, dy = B.y - A.y;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      var ux = dx / len, uy = dy / len;
      var x1 = A.x + ux * DISC_R, y1 = A.y + uy * DISC_R;
      var x2 = B.x - ux * DISC_R, y2 = B.y - uy * DISC_R;
      var cls = 'arc asp-' + asp.aspect + (asp.orb <= 1 ? ' pulse' : '');
      var titleTxt = asp.a + ' ' + asp.aspect + ' ' + asp.b + ' (orbe ' + F.formatOrb(asp.orb) + ') \u2014 ' + asp.desc;
      var common = {
        pathLength: '1000', fill: 'none', 'stroke-width': st.w,
        'stroke-dasharray': st.dash || 'none',
        'data-a': asp.a, 'data-b': asp.b, 'data-orb': asp.orb.toFixed(3)
      };
      function mkPath(extra) {
        var o = {}; var k;
        for (k in common) { if (Object.prototype.hasOwnProperty.call(common, k)) { o[k] = common[k]; } }
        for (k in extra) { if (Object.prototype.hasOwnProperty.call(extra, k)) { o[k] = extra[k]; } }
        var p = svg('path', o);
        p.style.animationDelay = (arcCount * 70) + 'ms';
        return p;
      }
      /* a dark under-stroke so a straight segment reads on BOTH hemispheres
         (the upper one is light) — not counted as an aspect arc */
      function mkHalo(dstr) {
        var h = svg('path', { class: 'arc-halo', d: dstr, fill: 'none', 'stroke-width': st.w + 3.2, 'stroke-dasharray': st.dash || 'none', stroke: 'rgba(3,5,12,0.85)', 'aria-hidden': 'true' });
        h.style.animationDelay = (arcCount * 70) + 'ms';
        return h;
      }
      if (asp.aspect === 'quadrato') {
        /* two straight radii from each planet to the centre, 90° at the centre */
        var dQA = 'M ' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' L ' + CX + ' ' + CY;
        var dQB = 'M ' + x2.toFixed(2) + ' ' + y2.toFixed(2) + ' L ' + CX + ' ' + CY;
        arcsG.appendChild(mkHalo(dQA));
        var pA = mkPath({ class: cls + ' straight', d: dQA, stroke: style.cssA, 'data-aspect-id': asp.id });
        arcsG.appendChild(pA);
        pA.appendChild(txt(svg('title'), titleTxt));
        arcsG.appendChild(mkHalo(dQB));
        var pB2 = mkPath({ class: cls + ' straight', d: dQB, stroke: style.cssB, 'data-aspect-id': asp.id + ':b', 'aria-hidden': 'true' });
        arcsG.appendChild(pB2);
      } else if (asp.aspect === 'opposizione') {
        /* a single straight segment THROUGH the centre: build the diameter
         * along the A-B axis so it passes (CX,CY) even when the two discs sit
         * on different lanes (different radii from the centre). */
        var aAX = A.x - CX, aAY = A.y - CY, rA = Math.sqrt(aAX * aAX + aAY * aAY) || 1;
        var aBX = B.x - CX, aBY = B.y - CY, rB = Math.sqrt(aBX * aBX + aBY * aBY) || 1;
        var dX = aAX / rA - aBX / rB, dY = aAY / rA - aBY / rB;
        var dL = Math.sqrt(dX * dX + dY * dY) || 1; dX /= dL; dY /= dL;
        var ox1 = CX + dX * (rA - DISC_R), oy1 = CY + dY * (rA - DISC_R);
        var ox2 = CX - dX * (rB - DISC_R), oy2 = CY - dY * (rB - DISC_R);
        var dOpp = 'M ' + ox1.toFixed(2) + ' ' + oy1.toFixed(2) + ' L ' + ox2.toFixed(2) + ' ' + oy2.toFixed(2);
        arcsG.appendChild(mkHalo(dOpp));
        var pO = mkPath({ class: cls + ' straight', d: dOpp, stroke: 'url(#' + gid + ')', 'data-aspect-id': asp.id });
        arcsG.appendChild(pO);
        pO.appendChild(txt(svg('title'), titleTxt));
      } else {
        /* curved (quadratic Bézier), unchanged */
        var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        var f = style.mode === 'break' ? 0.42 : 0.58;   /* tense arcs cut deeper */
        var cxp = CX + (mx - CX) * f, cyp = CY + (my - CY) * f;
        var pC = mkPath({
          class: cls, d: 'M ' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' Q ' + cxp.toFixed(2) + ' ' + cyp.toFixed(2) + ' ' + x2.toFixed(2) + ' ' + y2.toFixed(2),
          stroke: 'url(#' + gid + ')', 'data-aspect-id': asp.id
        });
        arcsG.appendChild(pC);
        pC.appendChild(txt(svg('title'), titleTxt));
      }
      arcCount++;
    }
    s.appendChild(arcsG);

    /* center emblem */
    var ctr = svg('text', { class: 'center-glyph', x: CX, y: CY + 10 });
    txt(ctr, '\u2295\uFE0E');
    s.appendChild(ctr);

    host.appendChild(s);
    return { arcCount: arcCount, iconCount: iconCount, planetCount: items.length };
  }

  /* the site particle layer (js/particles.js) expects
   * Astr.view.{lonAtTheta, rotOf, thetaFor, polar} — the site shim (view.js,
   * which normally defines them, is PoC-only and not shipped). */
  Astr.view = { lonAtTheta: lonAtTheta, thetaFor: thetaFor, rotOf: rotOf, polar: polar };

  Astr.natalView = {
    renderNatal: renderNatal, svg: svg, polar: polar, thetaFor: thetaFor,
    lonAtTheta: lonAtTheta, rotOf: rotOf, tangentDeg: tangentDeg,
    GEOM: { CX: CX, CY: CY, R_SIGN_OUT: R_SIGN_OUT, R_SIGN_IN: R_SIGN_IN, R_HOUSE_IN: R_HOUSE_IN, DISC_R: DISC_R, LANES: LANES }
  };
})(globalThis.Astr || (globalThis.Astr = {}));
