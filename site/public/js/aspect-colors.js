/* ============================================================================
 * aspect-colors.js (cycle 004, AC-213) — algoritmo dei colori per aspetto.
 * Puro e deterministico (stessa carta -> stessi colori, testato in Node).
 *
 * Regole:
 *  1. CONCORDANTI = congiunzione, sestile, trigono. Pianeti uniti da aspetti
 *     concordanti (transitivamente) formano un CLUSTER e condividono la STESSA
 *     tinta (ΔHue = 0): si distinguono per luminosità (sfumature dello stesso
 *     colore, come richiesto dall'operatore).
 *  2. Separazione fra cluster (AC-213, limite documentato): cluster legati da
 *     un aspetto TESO hanno ΔHue >= 60 gradi (il contrasto che "significa");
 *     cluster non collegati hanno ΔHue >= 25 gradi. (60 gradi per TUTTE le
 *     coppie è impossibile con più di 6 cluster: 360/60 = 6 slot.)
 *  3. Ogni colore è clampato al contrasto WCAG sul fondo scuro (#05060c):
 *     >= 4.5:1 (uso testo/glifo), verificato dalla funzione stessa.
 *  4. Se un aspetto TESO lega due cluster, la regola 2 vale comunque (check
 *     globale a coppie); gli archi tesi usano una "rottura" cromatica netta,
 *     quelli armonici una sfumatura continua.
 *  5. Hue di base derivata dall'Ascendente (o 0 se assente): deterministica
 *     per carta, diversa fra carte.
 * ========================================================================== */
(function (Astr) {
  'use strict';

  var CONCORDANT = { congiunzione: 1, sestile: 1, trigono: 1 };
  var TENSE = { quadrato: 1, opposizione: 1 };  var BG_LUM = (function () { /* #05060c */
    function lin(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    return 0.2126 * lin(5) + 0.7152 * lin(6) + 0.0722 * lin(12);
  })();
  var GOLDEN = 137.508;

  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360; s = Math.min(1, Math.max(0, s)); l = Math.min(1, Math.max(0, l));
    function f(n) {
      var k = (n + h / 30) % 12;
      var a = s * Math.min(l, 1 - l);
      var v = l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
      return Math.round(Math.max(0, Math.min(1, v)) * 255);
    }
    return [f(0), f(8), f(4)];
  }
  function relLum(rgb) {
    function lin(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
  }
  function contrastOnBg(rgb) {
    var L = relLum(rgb);
    var hi = Math.max(L, BG_LUM), lo = Math.min(L, BG_LUM);
    return (hi + 0.05) / (lo + 0.05);
  }
  function circDh(a, b) { var d = Math.abs(((a - b) % 360 + 360) % 360); return Math.min(d, 360 - d); }

  /* ---- clustering (union-find, radice = indice canonico minimo) ---------- */
  function computeColors(bodies, aspects, ascLon) {
    /* bodies: [{key}] in canonical order; aspects: [{a, b, aspect}] */
    var idx = {}, keys = [];
    for (var i = 0; i < bodies.length; i++) { idx[bodies[i].key] = i; keys.push(bodies[i].key); }
    var parent = [];
    for (var j = 0; j < keys.length; j++) { parent.push(j); }
    function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
    function union(a, b) {
      var ra = find(a), rb = find(b);
      if (ra === rb) { return; }
      if (ra < rb) { parent[rb] = ra; } else { parent[ra] = rb; }
    }
    var tensePairs = [];
    for (var k = 0; k < aspects.length; k++) {
      var asp = aspects[k];
      var ia = idx[asp.a], ib = idx[asp.b];
      if (ia === undefined || ib === undefined) { continue; }
      if (CONCORDANT[asp.aspect]) { union(ia, ib); }
      else if (TENSE[asp.aspect]) { tensePairs.push([ia, ib]); }
    }
    /* clusters: root -> member indexes (NB: rootSeen[r] stores clusters.length,
     * whose FIRST value is 0 — so the "seen" test must be !== undefined, not
     * truthiness: that bug split every root-0 cluster into singletons.) */
    var clusters = [];
    var rootSeen = {};
    for (var m = 0; m < keys.length; m++) {
      var r = find(m);
      if (rootSeen[r] === undefined) { rootSeen[r] = clusters.length; clusters.push([]); }
      clusters[rootSeen[r]].push(m);
    }
    /* deterministic cluster order: size desc, then smallest member index asc */
    var order = clusters.map(function (c, ci) { return ci; });
    order.sort(function (x, y) {
      if (clusters[x].length !== clusters[y].length) { return clusters[y].length - clusters[x].length; }
      return clusters[x][0] - clusters[y][0];
    });
    var sortedClusters = order.map(function (ci) { return clusters[ci]; });

    /* hue assignment. Two thresholds (refined AC-213, documented limit):
     *  - TENSE-linked clusters: ΔHue >= 60 (the meaningful contrast).
     *  - Unrelated clusters: ΔHue >= 25 (distinct but feasible: 60° for ALL
     *    pairs is impossible with > 6 clusters — 360/60 = 6 slots — and a
     *    natal chart has up to 10). Slot width 25° -> 14 slots >= 10 clusters.
     * Deterministic: golden-angle start quantised to 25° slots, then bounded
     * greedy repair (later cluster advances by one slot). */
    var base = (typeof ascLon === 'number' && isFinite(ascLon)) ? ascLon : 0;
    var SLOT = 25, TENSE_MIN = 60, UNREL_MIN = 25;
    var hues = [];
    for (var c = 0; c < sortedClusters.length; c++) {
      var hue = Math.round((base + 205 + c * GOLDEN) / SLOT) * SLOT % 360;
      var tries = 0;
      while (tries < 14 && hues.some(function (h) { return circDh(hue, h) < UNREL_MIN; })) {
        hue = (hue + SLOT) % 360; tries++;
      }
      hues.push(hue);
    }
    function requiredSep(ci, cj) {
      var mi = sortedClusters[ci], mj = sortedClusters[cj];
      for (var t = 0; t < tensePairs.length; t++) {
        var p = tensePairs[t];
        if ((mi.indexOf(p[0]) >= 0 && mj.indexOf(p[1]) >= 0) || (mi.indexOf(p[1]) >= 0 && mj.indexOf(p[0]) >= 0)) {
          return TENSE_MIN;
        }
      }
      return UNREL_MIN;
    }
    for (var round = 0; round < 3; round++) {
      var violated = false;
      for (var x = 0; x < hues.length; x++) {
        for (var y = x + 1; y < hues.length; y++) {
          if (circDh(hues[x], hues[y]) >= requiredSep(x, y)) { continue; }
          violated = true;
          var adv = 0;
          while (adv < 14 && hues.some(function (h, hi) {
            return hi !== y && circDh(hues[y], h) < requiredSep(y, hi);
          })) {
            hues[y] = (hues[y] + SLOT) % 360; adv++;
          }
        }
      }
      if (!violated) { break; }
    }

    /* shades within a cluster: same hue, lightness ladder, contrast-clamped */
    var byBody = {};
    for (var ci = 0; ci < sortedClusters.length; ci++) {
      var members = sortedClusters[ci], hue = hues[ci];
      for (var mi = 0; mi < members.length; mi++) {
        var key = keys[members[mi]];
        var L = 0.60 + 0.065 * mi;      /* 60%, 66.5%, 73%, … */
        var S = 0.85 - 0.05 * mi;       /* 85%, 80%, … (min 65%) */
        S = Math.max(0.65, S);
        var rgb = hslToRgb(hue, S, L);
        var guard = 0;
        while (contrastOnBg(rgb) < 4.5 && L < 0.92 && guard < 16) {
          L = Math.min(0.92, L + 0.02);
          rgb = hslToRgb(hue, S, L);
          guard++;
        }
        byBody[key] = {
          cluster: ci, hue: hue, s: S, l: L, rgb: rgb,
          css: 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')',
          contrast: Math.round(contrastOnBg(rgb) * 100) / 100
        };
      }
    }

    /* arcs: harmonious -> continuous blend, tense -> hard break at midpoint */
    var arcStyles = {};
    for (var a2 = 0; a2 < aspects.length; a2++) {
      var asp2 = aspects[a2];
      var ca = byBody[asp2.a], cb = byBody[asp2.b];
      if (!ca || !cb) { continue; }
      arcStyles[asp2.id] = {
        mode: TENSE[asp2.aspect] ? 'break' : 'blend',
        cssA: ca.css, cssB: cb.css,
        contrastA: ca.contrast, contrastB: cb.contrast,
        sameHue: circDh(ca.hue, cb.hue) < 1
      };
    }

    return {
      byBody: byBody,
      clusters: sortedClusters.map(function (mem, ci2) {
        return { hue: hues[ci2], members: mem.map(function (mm) { return keys[mm]; }) };
      }),
      arcStyles: arcStyles,
      tensePairs: tensePairs.map(function (tp) { return [keys[tp[0]], keys[tp[1]]]; })
    };
  }

  Astr.aspectColors = {
    compute: computeColors, hslToRgb: hslToRgb, contrastOnBg: contrastOnBg, circDh: circDh,
    CONCORDANT: CONCORDANT, TENSE: TENSE, TENSE_MIN: 60, UNREL_MIN: 25
  };
})(globalThis.Astr || (globalThis.Astr = {}));
