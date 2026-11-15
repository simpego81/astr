/* ============================================================================
 * C5 — Engine (L3). Pure, deterministic.
 *   computeNatal(birth)            -> NatalChart
 *   computeSnapshot(natal, ms)     -> Snapshot (immutable)
 * Both wheel and table render ONLY from one Snapshot (AC-54/55).
 * Every longitude and the resolved instant are finite-checked: a NaN becomes a
 * VISIBLE error status, never a plausible empty sky (Art. 17; Destroyer P3).
 * ========================================================================== */
(function (Astr) {
  'use strict';

  var D = Astr.data;
  var E = Astr.ephemeris;
  var H = Astr.houses;
  var TR = Astr.timeres;

  var TOL = 1e-9;      /* inclusive-orb tolerance (Architect AC-28 caveat) */
  var MIN_MS = 60 * 1000;

  function shortestArc(a, b) {
    return Math.abs(((a - b) % 360 + 540) % 360 - 180);
  }

  /* ---- Natal chart ------------------------------------------------------- */
  /* birth = { y, m, d, h (0-23|null), mi (0-59), lat, lon, tz }             */
  function computeNatal(birth) {
    if (!birth || typeof birth !== 'object') {
      return { status: 'error', reason: 'dati di nascita assenti' };
    }
    var unknownTime = (birth.h === null || birth.h === undefined);
    var tz = birth.tz;
    var res, note = null;
    var hh = unknownTime ? 12 : birth.h;
    var mm = unknownTime ? 0 : birth.mi;

    res = TR.resolve(tz, birth.y, birth.m, birth.d, hh, mm);
    if (res.kind === 'error') {
      return { status: 'error', reason: res.reason };
    }
    if (res.kind === 'gap') {
      return {
        status: 'gap',
        reason: 'l\u2019ora locale non esiste: alle ' + pad2(hh) + ':' + pad2(mm) +
                ' le lancette sono state portate avanti (passaggio all\u2019ora legale).'
      };
    }
    if (res.kind === 'ambiguous') {
      note = 'ora locale ambigua (fine dell\u2019ora legale): usata la PRIMA occorrenza, ' +
             TR.offsetString(res.candidates[0].offsetSec) + '; la seconda sarebbe ' +
             TR.offsetString(res.candidates[1].offsetSec) + '.';
    }
    var instantMs = res.candidates[0].utcMs;
    if (!isFinite(instantMs)) {
      return { status: 'error', reason: 'istante di nascita non calcolabile' };
    }
    var offsetSec = res.candidates[0].offsetSec;

    var natalPoints = [];
    var excludeMoon = unknownTime;
    for (var i = 0; i < D.BODIES.length; i++) {
      var b = D.BODIES[i];
      if (excludeMoon && b.key === 'Luna') { continue; }
      var lon = E.eclipticLongitude(b.key, instantMs);
      if (!isFinite(lon)) {
        return { status: 'error', reason: 'longitudine natale non disponibile per ' + b.key };
      }
      natalPoints.push({ key: b.key, lon: lon });
    }

    var houses = null;
    if (!unknownTime) {
      houses = H.computeHouses(instantMs, birth.lat, birth.lon);
      if (houses.status === 'ok') {
        natalPoints.push({ key: 'Ascendente', lon: houses.asc });
        natalPoints.push({ key: 'Medio Cielo', lon: houses.mc });
      }
      /* houses.status === 'undefined' -> no Asc/MC, note is surfaced by app */
    }

    return {
      status: 'ok',
      instantMs: instantMs,
      tz: tz,
      offsetSec: offsetSec,
      lat: birth.lat,
      lon: birth.lon,
      unknownTime: unknownTime,
      houses: houses && houses.status === 'ok' ? houses : null,
      housesReason: houses && houses.status === 'undefined' ? houses.reason : null,
      points: natalPoints,
      note: note,
      moonExcluded: excludeMoon,
      localString: TR.localString(tz, instantMs),
      utcString: TR.utcString(instantMs)
    };
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ---- Aspect detection (AC-28/29) -------------------------------------- */
  function detectAspects(transiting, natalPoints) {
    var out = [];
    for (var ti = 0; ti < transiting.length; ti++) {
      var t = transiting[ti];
      var orb = D.ORBS[t.key];
      if (typeof orb !== 'number') { continue; }
      for (var ni = 0; ni < natalPoints.length; ni++) {
        var n = natalPoints[ni];
        var sep = shortestArc(t.lon, n.lon);
        for (var ai = 0; ai < D.ASPECTS.length; ai++) {
          var asp = D.ASPECTS[ai];
          var orbVal = Math.abs(sep - asp.angle);
          if (orbVal <= orb + TOL) {
            var lonNext = t.lon + t.speed * (1 / 1440); /* +1 minute */
            var sepNext = shortestArc(((lonNext % 360) + 360) % 360, n.lon);
            var applying = Math.abs(sepNext - asp.angle) < Math.abs(sep - asp.angle) - 1e-12;
            out.push({
              id: 'T:' + t.key + ':' + asp.key + ':' + n.key,
              body: t.key, aspect: asp.key, natal: n.key,
              orb: orbVal, orbLimit: orb, applying: applying,
              bodyIndex: ti, natalIndex: ni, aspectAngle: asp.angle
            });
          }
        }
      }
    }
    out.sort(function (a, b) {
      if (a.orb !== b.orb) { return a.orb - b.orb; }
      if (a.bodyIndex !== b.bodyIndex) { return a.bodyIndex - b.bodyIndex; }
      if (a.natalIndex !== b.natalIndex) { return a.natalIndex - b.natalIndex; }
      return a.aspectAngle - b.aspectAngle;
    });
    /* attach descriptions (AC-32/33/54: same text on wheel and table) */
    for (var k = 0; k < out.length; k++) {
      var d = Astr.describe.describeTransit(out[k]);
      out[k].desc = d.text;
      out[k].nature = d.nature;
      out[k].source = d.source;
    }
    return out;
  }

  /* ---- Snapshot ---------------------------------------------------------- */
  function computeSnapshot(natal, instantMs) {
    if (!natal || natal.status !== 'ok') {
      return Object.freeze({ status: 'error', reason: 'carta natale non disponibile', instantUtcMs: instantMs });
    }
    if (typeof instantMs !== 'number' || !isFinite(instantMs)) {
      return Object.freeze({ status: 'error', reason: 'istante non valido', instantUtcMs: instantMs });
    }
    var transiting = [];
    for (var i = 0; i < D.BODIES.length; i++) {
      var b = D.BODIES[i];
      var lon = E.eclipticLongitude(b.key, instantMs);
      if (!isFinite(lon)) {
        return Object.freeze({
          status: 'error',
          reason: 'longitudine non disponibile per ' + b.key + ' all\u2019istante richiesto',
          instantUtcMs: instantMs
        });
      }
      var speed = E.speedDegPerDay(b.key, instantMs);
      if (!isFinite(speed)) { speed = 0; }
      var retro = (b.key !== 'Sole' && b.key !== 'Luna') && speed < 0;
      transiting.push({ key: b.key, lon: ((lon % 360) + 360) % 360, speed: speed, retro: retro });
    }

    var transits = detectAspects(transiting, natal.points);

    /* house of each transiting body (Should-have AC-43) */
    if (natal.houses) {
      for (var j = 0; j < transiting.length; j++) {
        transiting[j].house = H.houseOf(transiting[j].lon, natal.houses.cusps);
      }
    }

    return Object.freeze({
      status: 'ok',
      instantUtcMs: instantMs,
      instantLocalString: TR.localString(natal.tz, instantMs),
      instantUtcString: TR.utcString(instantMs),
      transiting: transiting,
      natalPoints: natal.points,
      transits: transits,
      houses: natal.houses,
      tz: natal.tz,
      error: null
    });
  }

  Astr.engine = {
    computeNatal: computeNatal,
    computeSnapshot: computeSnapshot,
    detectAspects: detectAspects,
    shortestArc: shortestArc
  };
})(globalThis.Astr || (globalThis.Astr = {}));