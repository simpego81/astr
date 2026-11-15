/* ============================================================================
 * Formatting helpers (pure). Longitude -> sign + degree + TRUNCATED arcminute.
 * AC-27: 29.999 -> "Ariete 29°59′", 30.000 -> "Toro 0°00′",
 *        359.999 -> "Pesci 29°59′", 0.000 -> "Ariete 0°00′".
 * Arcminutes are FLOORED (Critic A2): naive rounding gives 60′ at 29.999.
 * ========================================================================== */
(function (Astr) {
  'use strict';
  var D = Astr.data;

  function norm360(x) { var y = x % 360; return y < 0 ? y + 360 : y; }

  function signDegree(lon) {
    var L = norm360(lon);
    var idx = Math.floor(L / 30);
    if (idx > 11) { idx = 11; }
    var sign = D.SIGNS[idx];
    var within = L - sign.start;
    if (within < 0) { within = 0; }
    var deg = Math.floor(within);
    var arcmin = Math.floor((within - deg) * 60);
    return { sign: sign.key, glyph: sign.glyph, deg: deg, arcmin: arcmin,
             text: sign.key + ' ' + deg + '\u00b0' + (arcmin < 10 ? '0' : '') + arcmin + '\u2032' };
  }

  function formatOrb(orb) {
    return (Math.round(orb * 100) / 100).toFixed(2).replace('.', ',') + '\u00b0';
  }

  Astr.format = { signDegree: signDegree, formatOrb: formatOrb, norm360: norm360 };
})(globalThis.Astr || (globalThis.Astr = {}));