/* ============================================================================
 * C2 — Ephemeris adapter (L1). The ONLY place the global `Astronomy` exists.
 *
 * Interface (D1 seam): (bodyKey, instantMs) -> { lon, speedDegPerDay }
 *                       plus sidereal time, obliquity, deltaT.
 * Tropical, geocentric, APPARENT ecliptic longitude OF DATE ("equinozio vero
 * della data"): we use Rotation_EQJ_ECT (ecliptic of date), NEVER
 * Rotation_EQJ_ECL (J2000 ecliptic). At J2000 the two nearly coincide, so the
 * distinction is invisible there and ~1.4 deg at 1900/2100 (Critic A1).
 *
 * `Astronomy.` must appear in this file and nowhere else in src/.
 * ========================================================================== */
(function (Astr) {
  'use strict';

  /* Italian key -> astronomy-engine Body enum name (library-internal names). */
  var ENGINE_NAME = {
    'Sole': 'Sun',
    'Luna': 'Moon',
    'Mercurio': 'Mercury',
    'Venere': 'Venus',
    'Marte': 'Mars',
    'Giove': 'Jupiter',
    'Saturno': 'Saturn',
    'Urano': 'Uranus',
    'Nettuno': 'Neptune',
    'Plutone': 'Pluto'
  };

  function hasEngine() {
    return typeof Astronomy !== 'undefined' && Astronomy !== null;
  }

  function assertEngine() {
    if (!hasEngine()) {
      throw new Error('motore astronomico non disponibile (Astronomy assente)');
    }
  }

  function makeTime(instantMs) {
    assertEngine();
    return Astronomy.MakeTime(new Date(instantMs));
  }

  function norm360(x) {
    var y = x % 360;
    return y < 0 ? y + 360 : y;
  }

  /* Apparent, geocentric, ecliptic longitude of date, in [0, 360). */
  function eclipticLongitude(bodyKey, instantMs) {
    if (typeof instantMs !== 'number' || !isFinite(instantMs)) {
      throw new Error('istante non finito nel calcolo della longitudine');
    }
    var t = makeTime(instantMs);
    var name = ENGINE_NAME[bodyKey];
    if (bodyKey === 'Sole') {
      return norm360(Astronomy.SunPosition(t).elon);
    }
    if (bodyKey === 'Luna') {
      return norm360(Astronomy.EclipticGeoMoon(t).lon);
    }
    if (!name) {
      throw new Error('corpo sconosciuto: ' + bodyKey);
    }
    var vec = Astronomy.GeoVector(Astronomy.Body[name], t, true);
    var rot = Astronomy.Rotation_EQJ_ECT(t);          /* ecliptic OF DATE */
    var ecl = Astronomy.RotateVector(rot, vec);
    return norm360(Astronomy.SphereFromVector(ecl).lon);
  }

  /* Signed angular speed in degrees/day (finite difference, +/- 0.5 day). */
  function speedDegPerDay(bodyKey, instantMs) {
    var half = 0.5 * 86400000;
    var a = eclipticLongitude(bodyKey, instantMs - half);
    var b = eclipticLongitude(bodyKey, instantMs + half);
    var d = ((b - a) % 360 + 540) % 360 - 180;
    return d;
  }

  /* Greenwich apparent sidereal time, degrees, for the ecliptic-of-date frame. */
  function siderealTimeDeg(instantMs) {
    return norm360(Astronomy.SiderealTime(makeTime(instantMs)) * 15);
  }

  /* True obliquity of the ecliptic, degrees. */
  function trueObliquityDeg(instantMs) {
    return Astronomy.e_tilt(makeTime(instantMs)).tobl;
  }

  /* TT - UT1, seconds (Espenak-Meeus). TT = UT + deltaT (Critic A11).
   * astronomy-engine's DeltaT_EspenakMeeus takes UT as a day number. */
  function deltaTSeconds(instantMs) {
    var t = makeTime(instantMs);
    return Astronomy.DeltaT_EspenakMeeus(t.ut);
  }

  Astr.ephemeris = {
    hasEngine: hasEngine,
    assertEngine: assertEngine,
    eclipticLongitude: eclipticLongitude,
    speedDegPerDay: speedDegPerDay,
    siderealTimeDeg: siderealTimeDeg,
    trueObliquityDeg: trueObliquityDeg,
    deltaTSeconds: deltaTSeconds,
    norm360: norm360
  };
})(globalThis.Astr || (globalThis.Astr = {}));