/* ============================================================================
 * C3 — Houses (L1). Placidus cusps, Ascendant, Midheaven. Pure.
 * All sidereal-time / obliquity input arrives THROUGH the C2 adapter, so this
 * file contains no direct engine-library reference (Critic A6).
 *
 * Ascendant east-of-the-meridian rule (Architect feasibility finding 3):
 * the atan2 formula can return the WESTERN ecliptic/horizon intersection at
 * high latitude. We enforce that the Ascendant's right ascension lies in
 * (ARMC, ARMC+180), i.e. sin(RA_asc - ARMC) > 0 (it is "east of the meridian",
 * a risen-in-the-east point). Verified: this leaves |lat| <= 66.5 unchanged
 * and corrects the ~180 deg flip above the polar circle.
 *
 * Placidus is UNDEFINED at |lat| >= 90 - eps (~66.56); per D3/AC-15 houses are
 * suppressed at |lat| >= 66.5 with a visible message.
 * ========================================================================== */
(function (Astr) {
  'use strict';

  var R = Math.PI / 180;
  var EPHEM = Astr.ephemeris;
  var HOUSE_LAT_LIMIT = 66.5; /* D3 */

  function norm360(x) { var y = x % 360; return y < 0 ? y + 360 : y; }
  function dAng(a, b) { return Math.abs(((a - b) % 360 + 540) % 360 - 180); }

  function lonFromRA(ra, eps) {
    return norm360(Math.atan2(Math.sin(ra * R), Math.cos(ra * R) * Math.cos(eps * R)) / R);
  }

  function ascMcRaw(armc, eps, lat) {
    var mc = norm360(Math.atan2(Math.sin(armc * R), Math.cos(armc * R) * Math.cos(eps * R)) / R);
    var asc = norm360(Math.atan2(
      Math.cos(armc * R),
      -(Math.sin(armc * R) * Math.cos(eps * R) + Math.tan(lat * R) * Math.sin(eps * R))
    ) / R);
    /* east-of-meridian rule */
    var alpha = norm360(Math.atan2(Math.sin(asc * R) * Math.cos(eps * R), Math.cos(asc * R)) / R);
    if (Math.sin((alpha - armc) * R) < 0) { asc = norm360(asc + 180); }
    return { asc: asc, mc: mc };
  }

  /* Placidus cusps[1..12] or null when undefined at this latitude. */
  function placidus(armc, eps, lat) {
    if (Math.abs(lat) >= 90 - eps) { return null; }
    var am = ascMcRaw(armc, eps, lat);
    var c = [];
    c[1] = am.asc; c[10] = am.mc; c[4] = norm360(am.mc + 180); c[7] = norm360(am.asc + 180);
    var spec = [[11, 1 / 3, false], [12, 2 / 3, false], [2, 1 / 3, true], [3, 2 / 3, true]];
    for (var i = 0; i < spec.length; i++) {
      var h = spec[i][0], f = spec[i][1], night = spec[i][2];
      var lam = norm360(am.mc + 30 * (h === 11 ? 1 : h === 12 ? 2 : h === 2 ? 4 : 5));
      var ok = false;
      for (var it = 0; it < 100; it++) {
        var dec = Math.asin(Math.sin(eps * R) * Math.sin(lam * R));
        var x = -Math.tan(lat * R) * Math.tan(dec);
        if (Math.abs(x) >= 1) { return null; }
        var sa = Math.acos(x) / R; /* diurnal semi-arc */
        var ra = night ? armc + sa + (180 - sa) * f : armc + sa * f;
        var nl = lonFromRA(norm360(ra), eps);
        if (dAng(nl, lam) < 1e-9) { lam = nl; ok = true; break; }
        lam = nl;
      }
      if (!ok) { return null; }
      c[h] = lam;
    }
    c[5] = norm360(c[11] + 180); c[6] = norm360(c[12] + 180);
    c[8] = norm360(c[2] + 180); c[9] = norm360(c[3] + 180);
    return c;
  }

  /* Public: houses for an instant and place. Returns {status, ...}. */
  function computeHouses(instantMs, lat, lon) {
    if (typeof lat !== 'number' || typeof lon !== 'number' || !isFinite(lat) || !isFinite(lon)) {
      return { status: 'undefined', reason: 'coordinate non valide' };
    }
    if (Math.abs(lat) >= HOUSE_LAT_LIMIT) {
      return {
        status: 'undefined',
        reason: 'il sistema Placidus non \u00e8 definito alle latitudini polari ' +
                '(|\u03c6| \u2265 66,5\u00b0)'
      };
    }
    var gast = EPHEM.siderealTimeDeg(instantMs);
    var eps = EPHEM.trueObliquityDeg(instantMs);
    if (!isFinite(gast) || !isFinite(eps)) {
      return { status: 'undefined', reason: 'tempo siderale o obliquit\u00e0 non calcolabili' };
    }
    var armc = norm360(gast + lon);
    var cusps = placidus(armc, eps, lat);
    if (!cusps) {
      return { status: 'undefined', reason: 'Placidus non definito a questa latitudine' };
    }
    var am = ascMcRaw(armc, eps, lat);
    return {
      status: 'ok',
      asc: am.asc,
      mc: am.mc,
      cusps: cusps,
      armc: armc,
      eps: eps,
      system: 'Placidus'
    };
  }

  /* Which Placidus house (1..12) contains a given ecliptic longitude. */
  function houseOf(lon, cusps) {
    if (!cusps) { return null; }
    for (var h = 1; h <= 12; h++) {
      var a = cusps[h];
      var b = cusps[h === 12 ? 1 : h + 1];
      var span = norm360(b - a);
      var rel = norm360(lon - a);
      if (rel < span || span === 0) { return h; }
    }
    return null;
  }

  Astr.houses = {
    computeHouses: computeHouses,
    ascMcRaw: ascMcRaw,
    placidus: placidus,
    houseOf: houseOf,
    dAng: dAng,
    norm360: norm360,
    HOUSE_LAT_LIMIT: HOUSE_LAT_LIMIT
  };
})(globalThis.Astr || (globalThis.Astr = {}));