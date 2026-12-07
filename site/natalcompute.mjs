/* ============================================================================
 * natalcompute.mjs — server-side natal chart authority (cycle 004, AC-201).
 * Loads the PoC pure core (vendor + src) in vm, exactly like tests/harness.mjs
 * (same ORDER), plus site/lib/natal-aspects.js. Exports:
 *   validateBirth(record)  -> { ok } | { ok:false, error } | { ok:true, warnings[] }
 *   computeSnapshot(record)-> immutable natal snapshot JSON for the client
 * No transit engine code is exposed to the browser (AC-211).
 * ========================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const SITE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
export const REPO_ROOT = path.resolve(SITE_ROOT, '..');

const ORDER = [
  'vendor/astronomy.browser.min.js',
  'src/data.js',
  'src/ephemeris.js',
  'src/houses.js',
  'src/timeres.js',
  'src/format.js',
  'src/describe.js',
  'src/engine.js',
  'site/lib/natal-aspects.js'
];

let loaded = false;
function loadCore() {
  if (loaded) { return globalThis.Astr; }
  for (const rel of ORDER) {
    const code = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    vm.runInThisContext(code, { filename: rel });
  }
  loaded = true;
  return globalThis.Astr;
}

/* --- validation (the single authoritative gate, AC-207) ------------------- */
export function validateBirth(rec) {
  if (!rec || typeof rec !== 'object') { return { ok: false, error: 'record mancante' }; }
  const int = (v) => typeof v === 'number' && isFinite(v) && Math.floor(v) === v;
  if (!int(rec.y) || rec.y < 1900 || rec.y > 2100) { return { ok: false, error: 'anno non valido (1900–2100)' }; }
  if (!int(rec.m) || rec.m < 1 || rec.m > 12) { return { ok: false, error: 'mese non valido' }; }
  if (!int(rec.d) || rec.d < 1 || rec.d > 31) { return { ok: false, error: 'giorno non valido' }; }
  const unknownTime = rec.h === null || rec.h === undefined;
  if (!unknownTime && (!int(rec.h) || rec.h < 0 || rec.h > 23)) { return { ok: false, error: 'ora non valida (0–23)' }; }
  if (!unknownTime && (!int(rec.mi) || rec.mi < 0 || rec.mi > 59)) { return { ok: false, error: 'minuti non validi (0–59)' }; }
  if (typeof rec.lat !== 'number' || !isFinite(rec.lat) || Math.abs(rec.lat) > 90) { return { ok: false, error: 'latitudine non valida (−90…90)' }; }
  if (typeof rec.lon !== 'number' || !isFinite(rec.lon) || Math.abs(rec.lon) > 180) { return { ok: false, error: 'longitudine non valida (−180…180)' }; }
  if (typeof rec.tz !== 'string' || !/^[A-Za-z0-9_+\-/.]+$/.test(rec.tz) || rec.tz.length > 64) { return { ok: false, error: 'fuso orario non valido' }; }
  try {
    new Intl.DateTimeFormat('it-IT', { timeZone: rec.tz });
  } catch (e) {
    return { ok: false, error: 'fuso orario sconosciuto: ' + rec.tz };
  }
  if (rec.place !== undefined && rec.place !== null && rec.place !== '' &&
      (typeof rec.place !== 'string' || rec.place.length > 80)) {
    return { ok: false, error: 'nome del luogo non valido' };
  }
  /* timezone plausibility (manual path notice, D-006 PoC) */
  const warnings = [];
  try {
    const off = new Intl.DateTimeFormat('en-US', { timeZone: rec.tz, timeZoneName: 'longOffset' })
      .formatToParts(new Date(Date.UTC(rec.y, 0, 1))).find((p) => p.type === 'timeZoneName').value;
    if (typeof off === 'string' && off.startsWith('GMT')) {
      const lonDeg = rec.lon;
      const expected = Math.round(lonDeg / 15);
      const m = off.match(/^GMT([+-])(\d{2}):?(\d{2})?$/);
      if (m) {
        const got = (m[1] === '-' ? -1 : 1) * (parseInt(m[2], 10) + (m[3] ? parseInt(m[3], 10) / 60 : 0));
        if (Math.abs(got - expected) > 3) {
          warnings.push('Nota di plausibilità: il fuso ' + rec.tz + ' (' + off + ') sembra lontano dalla longitudine ' +
            rec.lon.toFixed(3) + '\u00b0. Verifica luogo e fuso: i dati verranno comunque interpretati come dichiarati.');
        }
      }
    }
  } catch (e) { /* non-blocking */ }
  if (Math.abs(rec.lat) >= 66.5) {
    warnings.push('A questa latitudine (|\u03c6| \u2265 66,5\u00b0) il sistema Placidus non \u00e8 definito: la carta mostrer\u00e0 i pianeti senza case.');
  }
  /* gap / ambiguous resolution (the same classifier the client pre-check uses) */
  const Astr = loadCore();
  const TR = Astr.timeres;
  const hh = unknownTime ? 12 : rec.h;
  const mm = unknownTime ? 0 : rec.mi;
  const res = TR.resolve(rec.tz, rec.y, rec.m, rec.d, hh, mm);
  if (res.kind === 'error') { return { ok: false, error: res.reason }; }
  if (res.kind === 'gap') {
    return { ok: false, error: 'l\u2019ora locale non esiste: alle ' + hh + ':' + String(mm).padStart(2, '0') +
      ' le lancette sono state portate avanti (passaggio all\u2019ora legale). Scegli un\u2019ora diversa.' };
  }
  if (res.kind === 'ambiguous') {
    warnings.push('ora locale ambigua (fine dell\u2019ora legale): usata la PRIMA occorrenza, ' +
      TR.offsetString(res.candidates[0].offsetSec) + '; la seconda sarebbe ' +
      TR.offsetString(res.candidates[1].offsetSec) + '.');
  }
  if (unknownTime) {
    warnings.push('Ora di nascita sconosciuta: la Luna \u00e8 esclusa e le case non sono calcolate (mezzogiorno locale come riferimento).');
  }
  return { ok: true, warnings };
}

/* --- snapshot (AC-201: same core as the PoC and the Node tests) ----------- */
export function computeSnapshot(rec) {
  const Astr = loadCore();
  const natal = Astr.engine.computeNatal(rec);
  if (natal.status !== 'ok') { return { status: 'error', reason: natal.reason || 'carta non calcolabile' }; }
  const aspects = Astr.natalAspects.compute(natal.points);
  const H = Astr.houses, F = Astr.format;
  const points = natal.points.map((p) => ({
    key: p.key,
    lon: p.lon,
    house: natal.houses ? H.houseOf(p.lon, natal.houses.cusps) : null,
    signText: F.signDegree(p.lon).text
  }));
  return Object.freeze({
    status: 'ok',
    instantUtcMs: natal.instantMs,
    localString: natal.localString,
    utcString: natal.utcString,
    tz: natal.tz,
    offsetSec: natal.offsetSec,
    lat: natal.lat,
    lon: natal.lon,
    unknownTime: natal.unknownTime,
    moonExcluded: natal.moonExcluded,
    note: natal.note,
    houses: natal.houses ? {
      system: natal.houses.system,
      asc: natal.houses.asc, mc: natal.houses.mc, cusps: natal.houses.cusps
    } : null,
    housesReason: natal.housesReason,
    points,
    aspects
  });
}
