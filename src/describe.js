/* ============================================================================
 * C6 — Describer (L4). One source this cycle (English Wikipedia, CC BY-SA).
 * Returns { text, nature, source }. Pure: same triple -> same text.
 *
 * The triple (transiting body, aspect, natal point) is the ONLY input, and
 * each slot is a KEYWORDS lookup, so AC-32 (specific, mentions all three) and
 * AC-33 (traceable to the table) hold BY CONSTRUCTION. The `source` field and
 * the caller's data-source attribute are the pluggable seam: a later source
 * replaces KEYWORDS + SOURCE only. No second voice is built.
 * ========================================================================== */
(function (Astr) {
  'use strict';

  var D = Astr.data;

  function points(key) { return D.KEYWORDS.points[key]; }

  /* nature for a triple: aspect's table nature, except conjunction which
   * depends on the two bodies involved (AC-33). */
  function natureOf(bodyKey, aspectKey, natalKey) {
    var asp = D.ASPECT_BY_KEY[aspectKey];
    if (asp.natura !== 'dipende') { return asp.natura; }
    var a = points(bodyKey), b = points(natalKey);
    return D.conjunctionOutcome(a ? a.tone : '', b ? b.tone : '');
  }

  function describeTransit(tr) {
    var asp = D.ASPECT_BY_KEY[tr.aspect];
    var tb = points(tr.body);
    var nb = points(tr.natal);
    var nat = natureOf(tr.body, tr.aspect, tr.natal);
    var text;
    if (tr.aspect === 'congiunzione') {
      text = 'Il transito di ' + tr.body + ' (' + tb.funzione + ') \u00e8 in congiunzione con ' +
             tr.natal + ' natale (' + nb.funzione + '): l\u2019unione dei due principi risulta ' +
             nat + '.';
    } else {
      text = 'Il transito di ' + tr.body + ' (' + tb.funzione + ') forma un ' + tr.aspect +
             ' con ' + tr.natal + ' natale (' + nb.funzione + '): la relazione \u00e8 ' +
             nat + '.';
    }
    return { text: text, nature: nat, source: D.SOURCE.id };
  }

  Astr.describe = {
    describeTransit: describeTransit,
    natureOf: natureOf
  };
})(globalThis.Astr || (globalThis.Astr = {}));