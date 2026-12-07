/* ============================================================================
 * Natal aspects (site, server-side pure module). IIFE on globalThis.Astr.
 *
 * Reuses the PoC's L0 data (ASPECTS, ORBS, KEYWORDS) and engine.shortestArc.
 * Rules (AC-202, decided in Step 3 of cycle 004):
 *   - Only the 10 bodies initiate AND receive aspects between each other;
 *     Ascendente / Medio Cielo only RECEIVE (they initiate nothing).
 *   - No self-aspects (a body is never in aspect with itself).
 *   - Pair orb limit = max(orb of the two bodies) — deterministic, inclusive.
 *   - Angle points (Asc/MC) use the initiating body's orb.
 *   - Descriptions are built from the SAME KEYWORDS table (seam D-007) with
 *     natal grammar ("Sole … è in congiunzione con Venere natale …").
 *   - Deterministic ordering: orb asc, then canonical body order, then aspect.
 * ========================================================================== */
(function (Astr) {
  'use strict';
  var D = Astr.data;
  var E = Astr.engine;
  var TOL = 1e-9;

  function bodyOrder(key) {
    for (var i = 0; i < D.BODIES.length; i++) { if (D.BODIES[i].key === key) { return i; } }
    return -1;
  }

  function natalText(a, b, aspectKey) {
    var asp = D.ASPECT_BY_KEY[aspectKey];
    var ka = D.KEYWORDS.points[a], kb = D.KEYWORDS.points[b];
    var nat = Astr.describe.natureOf(a, aspectKey, b);
    var text;
    if (aspectKey === 'congiunzione') {
      text = a + ' (' + ka.funzione + ') \u00e8 in congiunzione con ' + b +
             ' (' + kb.funzione + '): l\u2019unione dei due principi \u00e8 ' + nat + '.';
    } else {
      text = a + ' (' + ka.funzione + ') forma un ' + aspectKey + ' con ' + b +
             ' (' + kb.funzione + '): la relazione \u00e8 ' + nat + '.';
    }
    return { text: text, nature: nat, source: D.SOURCE.id };
  }

  function compute(points) {
    var bodies = [], angles = [];
    for (var i = 0; i < points.length; i++) {
      var p = points[i];
      if (D.BODY_BY_KEY[p.key]) { bodies.push(p); }
      else if (p.key === 'Ascendente' || p.key === 'Medio Cielo') { angles.push(p); }
    }
    bodies.sort(function (x, y) { return bodyOrder(x.key) - bodyOrder(y.key); });

    var out = [];
    var seen = {};

    function push(aKey, bKey, asp, orb, limit) {
      var pairKey = aKey + '|' + asp.key + '|' + bKey;
      if (seen[pairKey]) { return; }
      seen[pairKey] = true;
      var d = natalText(aKey, bKey, asp.key);
      out.push({
        id: 'N:' + aKey + ':' + asp.key + ':' + bKey,
        a: aKey, b: bKey, aspect: asp.key,
        orb: Math.round(orb * 10000) / 10000, orbLimit: limit,
        nature: d.nature, desc: d.text, source: d.source
      });
    }

    /* body <-> body (unordered pairs, i < j canonical) */
    for (var bi = 0; bi < bodies.length; bi++) {
      for (var bj = bi + 1; bj < bodies.length; bj++) {
        var ba = bodies[bi], bb = bodies[bj];
        var sep = E.shortestArc(ba.lon, bb.lon);
        var limit = Math.max(D.ORBS[ba.key], D.ORBS[bb.key]);
        for (var ai = 0; ai < D.ASPECTS.length; ai++) {
          var asp = D.ASPECTS[ai];
          var orb = Math.abs(sep - asp.angle);
          if (orb <= limit + TOL) { push(ba.key, bb.key, asp, orb, limit); }
        }
      }
    }
    /* body -> angle (angle receives, body's orb) */
    for (var x = 0; x < bodies.length; x++) {
      for (var y = 0; y < angles.length; y++) {
        var bd = bodies[x], an = angles[y];
        var sep2 = E.shortestArc(bd.lon, an.lon);
        var lim2 = D.ORBS[bd.key];
        for (var aj = 0; aj < D.ASPECTS.length; aj++) {
          var asp2 = D.ASPECTS[aj];
          var orb2 = Math.abs(sep2 - asp2.angle);
          if (orb2 <= lim2 + TOL) { push(bd.key, an.key, asp2, orb2, lim2); }
        }
      }
    }

    out.sort(function (p, q) {
      if (p.orb !== q.orb) { return p.orb - q.orb; }
      var d = bodyOrder(p.a) - bodyOrder(q.a);
      if (d) { return d; }
      d = bodyOrder(p.b) - bodyOrder(q.b);
      if (d) { return d; }
      return p.aspect < q.aspect ? -1 : (p.aspect > q.aspect ? 1 : 0);
    });
    return out;
  }

  Astr.natalAspects = { compute: compute, bodyOrder: bodyOrder };
})(globalThis.Astr || (globalThis.Astr = {}));
