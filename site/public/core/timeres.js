/* ============================================================================
 * C4 — Time resolver (L2). Local civil time + IANA zone -> UTC instant.
 * Uses only Intl (browser's own ICU/tzdata). No network, no data file.
 * Returns {kind:'ok'|'gap'|'ambiguous', candidates:[{utcMs, offsetSec}]}.
 *   gap       -> the local time does not exist (spring-forward) -> caller
 *                REJECTS with a visible message (D4).
 *   ambiguous -> the local time occurs twice (autumn overlap) -> caller uses
 *                the first candidate and shows a warning naming both offsets.
 * ========================================================================== */
(function (Astr) {
  'use strict';

  var fmtCache = Object.create(null);
  var zoneListCache = null;

  function formatter(tz) {
    if (!fmtCache[tz]) {
      fmtCache[tz] = new Intl.DateTimeFormat('en-US', {
        timeZone: tz, hourCycle: 'h23', era: 'short',
        year: 'numeric', month: 'numeric', day: 'numeric',
        hour: 'numeric', minute: 'numeric', second: 'numeric'
      });
    }
    return fmtCache[tz];
  }

  function hasIntl() {
    return typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function' &&
           typeof Intl.DateTimeFormat.prototype.formatToParts === 'function';
  }

  function validateZone(tz) {
    if (!hasIntl() || typeof tz !== 'string' || tz.length === 0) { return false; }
    try { formatter(tz).format(new Date(0)); return true; }
    catch (e) { delete fmtCache[tz]; return false; }
  }

  function supportedZones() {
    if (zoneListCache) { return zoneListCache; }
    try {
      if (typeof Intl.supportedValuesOf === 'function') {
        zoneListCache = Intl.supportedValuesOf('timeZone');
        return zoneListCache;
      }
    } catch (e) { /* fall through */ }
    zoneListCache = [];
    return zoneListCache;
  }

  /* Wall-clock fields for a UTC instant in a zone. */
  function wallFields(tz, utcMs) {
    var parts = formatter(tz).formatToParts(new Date(utcMs));
    var p = {};
    for (var i = 0; i < parts.length; i++) { p[parts[i].type] = parts[i].value; }
    var y = +p.year;
    if (p.era === 'B') { y = 1 - y; }
    return {
      year: y, month: +p.month, day: +p.day,
      hour: +p.hour, minute: +p.minute, second: +p.second
    };
  }

  /* Offset east of UTC, in seconds, in force at a UTC instant. */
  function offsetAt(tz, utcMs) {
    var f = wallFields(tz, utcMs);
    var asUTC = Date.UTC(f.year, f.month - 1, f.day, f.hour, f.minute, f.second);
    return Math.round((asUTC - Math.floor(utcMs / 1000) * 1000) / 1000);
  }

  /* Resolve a local wall time to UTC instant(s). */
  function resolve(tz, year, month, day, hour, minute) {
    if (!validateZone(tz)) {
      return { kind: 'error', reason: 'fuso orario non riconosciuto: ' + tz, candidates: [] };
    }
    if (!isFinite(year) || !isFinite(month) || !isFinite(day) ||
        !isFinite(hour) || !isFinite(minute)) {
      return { kind: 'error', reason: 'data o ora non valide', candidates: [] };
    }
    var naive = Date.UTC(year, month - 1, day, hour, minute, 0);
    if (!isFinite(naive)) {
      return { kind: 'error', reason: 'data fuori intervallo', candidates: [] };
    }
    var probes = [-48, -36, -24, -12, 0, 12, 24, 36, 48];
    var seen = Object.create(null);
    var arr = [];
    for (var i = 0; i < probes.length; i++) {
      var o;
      try { o = offsetAt(tz, naive + probes[i] * 3600e3); }
      catch (e) { continue; }
      var t = naive - o * 1000;
      var verify;
      try { verify = offsetAt(tz, t); } catch (e) { continue; }
      if (verify === o) {
        var k = t + '|' + o;
        if (!seen[k]) { seen[k] = true; arr.push({ utcMs: t, offsetSec: o }); }
      }
    }
    arr.sort(function (a, b) { return a.utcMs - b.utcMs; });
    var kind = arr.length === 0 ? 'gap' : (arr.length > 1 ? 'ambiguous' : 'ok');
    return { kind: kind, candidates: arr };
  }

  /* Format helpers (pure string building, never HTML). */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function utcString(utcMs) {
    var d = new Date(utcMs);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()) +
           ' ' + pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()) + ':' + pad2(d.getUTCSeconds()) + ' UTC';
  }

  function localString(tz, utcMs) {
    if (!validateZone(tz)) { return '?'; }
    var f = wallFields(tz, utcMs);
    return f.year + '-' + pad2(f.month) + '-' + pad2(f.day) + ' ' +
           pad2(f.hour) + ':' + pad2(f.minute) + ':' + pad2(f.second);
  }

  function offsetString(offsetSec) {
    var sign = offsetSec < 0 ? '-' : '+';
    var a = Math.abs(offsetSec);
    var h = Math.floor(a / 3600);
    var m = Math.floor((a % 3600) / 60);
    return 'UTC' + sign + h + ':' + pad2(m);
  }

  Astr.timeres = {
    hasIntl: hasIntl,
    validateZone: validateZone,
    supportedZones: supportedZones,
    wallFields: wallFields,
    offsetAt: offsetAt,
    resolve: resolve,
    utcString: utcString,
    localString: localString,
    offsetString: offsetString
  };
})(globalThis.Astr || (globalThis.Astr = {}));