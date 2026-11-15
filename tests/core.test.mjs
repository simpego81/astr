/* Core unit tests (T1): AC-27, AC-28/29, AC-30, AC-32/33, AC-44, timeres,
 * ΔT sign, and the NaN -> visible-error guard. Run: node tests/core.test.mjs */
import { loadCore, makeSuite } from './harness.mjs';

const Astr = loadCore();
const S = makeSuite('core');

/* ---- AC-27: sign + degree + TRUNCATED arcminute ------------------------ */
{
  const cases = [
    [29.999, 'Ariete 29\u00b059\u2032'],
    [29.99999, 'Ariete 29\u00b059\u2032'],
    [30.000, 'Toro 0\u00b000\u2032'],
    [359.999, 'Pesci 29\u00b059\u2032'],
    [0.000, 'Ariete 0\u00b000\u2032'],
    [90.0, 'Cancro 0\u00b000\u2032'],
    [119.9999, 'Cancro 29\u00b059\u2032'],
    [120.000, 'Leone 0\u00b000\u2032']
  ];
  for (const [lon, want] of cases) {
    const got = Astr.format.signDegree(lon).text;
    S.ok('AC-27 ' + lon + ' -> ' + want, got === want, 'got=' + got);
  }
}

/* ---- AC-28: aspect detection incl. wrap-around and exact orb limit ----- */
{
  const transiting = [{ key: 'Sole', lon: 0, speed: 1 }, { key: 'Luna', lon: 10, speed: 13 }];
  const natal = [{ key: 'Sole', lon: 0 }, { key: 'Luna', lon: 60 }, { key: 'Marte', lon: 180 }];
  const tr = Astr.engine.detectAspects(transiting, natal);
  const ids = tr.map(t => t.id).sort();
  const want = ['T:Sole:congiunzione:Sole', 'T:Sole:sestile:Luna', 'T:Sole:opposizione:Marte'].sort();
  S.eq('AC-29 fixture set == expected', JSON.stringify(ids), JSON.stringify(want));

  const wrap = Astr.engine.detectAspects([{ key: 'Sole', lon: 359.5, speed: 1 }], [{ key: 'Luna', lon: 1.0 }]);
  S.ok('AC-28 wrap-around conjunction active', wrap.length === 1 && wrap[0].aspect === 'congiunzione',
       'n=' + wrap.length + ' orb=' + (wrap[0] && wrap[0].orb.toFixed(4)));

  const atLimit = Astr.engine.detectAspects([{ key: 'Sole', lon: 2.0, speed: 1 }], [{ key: 'Luna', lon: 0 }]);
  S.ok('AC-28 exactly at orb limit is ACTIVE', atLimit.length === 1, 'n=' + atLimit.length);

  const beyond = Astr.engine.detectAspects([{ key: 'Sole', lon: 2.0001, speed: 1 }], [{ key: 'Luna', lon: 0 }]);
  S.ok('AC-28 just beyond orb limit is INACTIVE', beyond.length === 0, 'n=' + beyond.length);
}

/* ---- AC-30: orb value + display ---------------------------------------- */
{
  const tr = Astr.engine.detectAspects([{ key: 'Sole', lon: 58, speed: 1 }], [{ key: 'Luna', lon: 0 }]);
  S.ok('AC-30 sextile orb == |58-60| = 2', tr.length === 1 && Math.abs(tr[0].orb - 2) < 1e-12,
       'orb=' + (tr[0] && tr[0].orb));
  S.eq('AC-30 display 0.4234 -> 0,42\u00b0', Astr.format.formatOrb(0.4234), '0,42\u00b0');
}

/* ---- AC-32 / AC-33: description slots, uniqueness over all triples ----- */
{
  const D = Astr.data;
  const natalKeys = D.BODIES.map(b => b.key).concat(['Ascendente', 'Medio Cielo']);
  const seen = new Set();
  let natures = { tesa: 0, fluida: 0, dipende: 0 };
  let conjNatures = new Set();
  let missing = 0, dup = 0, nonEmpty = 0;
  for (const b of D.BODIES) {
    for (const nk of natalKeys) {
      for (const asp of D.ASPECTS) {
        const d = Astr.describe.describeTransit({ body: b.key, aspect: asp.key, natal: nk });
        if (!d.text || d.text.length === 0) { missing++; }
        else nonEmpty++;
        if (!d.text.includes(b.key) || !d.text.includes(asp.key) || !d.text.includes(nk)) { missing++; }
        if (asp.key === 'congiunzione') { conjNatures.add(d.nature); }
        else {
          if (d.nature !== asp.natura) { missing++; }
          natures[asp.natura]++;
        }
        if (seen.has(d.text)) { dup++; }
        seen.add(d.text);
        if (d.source !== D.SOURCE.id) { missing++; }
      }
    }
  }
  S.eq('AC-32 all 600 triples non-empty with all 3 slots (0 missing)', missing, 0);
  S.eq('AC-32 descriptions unique (0 duplicates)', dup, 0);
  S.eq('AC-32/33 total triples generated', seen.size, 600);
  S.ok('AC-33 fluid aspects labelled fluida', natures.fluida > 0, 'fluida=' + natures.fluida);
  S.ok('AC-33 tense aspects labelled tesa', natures.tesa > 0, 'tesa=' + natures.tesa);
  S.ok('AC-33 conjunction nature depends on bodies (>=2 outcomes)', conjNatures.size >= 2,
       'outcomes=' + [...conjNatures].join(','));
}

/* ---- AC-44: ordering by ascending orb, deterministic tie-break --------- */
{
  const transiting = [{ key: 'Sole', lon: 0, speed: 1 }, { key: 'Luna', lon: 0, speed: 13 }];
  const natal = [{ key: 'Sole', lon: 0 }, { key: 'Luna', lon: 61.5 }, { key: 'Marte', lon: 179 }];
  const a = Astr.engine.detectAspects(transiting, natal);
  let asc = true;
  for (let i = 1; i < a.length; i++) { if (a[i].orb < a[i - 1].orb - 1e-15) { asc = false; } }
  S.ok('AC-44 orbs ascending', asc, a.map(x => x.orb.toFixed(3)).join(','));
  const b = Astr.engine.detectAspects(transiting, natal);
  S.eq('AC-44 deterministic across calls', a.map(x => x.id).join('|'), b.map(x => x.id).join('|'));
}

/* ---- ΔT sign and magnitude (Critic A11) --------------------------------- */
{
  const dt2026 = Astr.ephemeris.deltaTSeconds(Date.UTC(2026, 10, 15, 0, 0, 0));
  const dt1900 = Astr.ephemeris.deltaTSeconds(Date.UTC(1900, 0, 1, 0, 0, 0));
  S.ok('A11 ΔT(2026-11-15) ~ 75.6 s', dt2026 > 74 && dt2026 < 78, 'ΔT=' + dt2026.toFixed(3));
  S.ok('A11 ΔT(1900-01-01) is small/negative (sign pin)', dt1900 < 2, 'ΔT=' + dt1900.toFixed(3));
}

/* ---- NaN -> visible error (not a plausible empty sky) ------------------ */
{
  const bad = Astr.engine.computeSnapshot({ status: 'ok', tz: 'UTC', points: [] }, NaN);
  S.ok('NaN instant -> status error', bad.status === 'error', 'status=' + bad.status);

  const birth = { y: 1990, m: 6, d: 15, h: 10, mi: 30, lat: 41.9, lon: 12.5, tz: 'Europe/Rome' };
  const natal = Astr.engine.computeNatal(birth);
  S.ok('natal computed', natal.status === 'ok', JSON.stringify(natal.reason || ''));
  const inst = Date.UTC(2026, 10, 15, 9, 0, 0);
  const good = Astr.engine.computeSnapshot(natal, inst);
  S.ok('valid snapshot ok', good.status === 'ok' && good.transits.length >= 0, 'n=' + good.transits.length);

  const orig = Astr.ephemeris.eclipticLongitude;
  Astr.ephemeris.eclipticLongitude = function (key, ms) {
    if (key === 'Saturno') { return NaN; }
    return orig(key, ms);
  };
  const poisoned = Astr.engine.computeSnapshot(natal, inst);
  Astr.ephemeris.eclipticLongitude = orig;
  S.ok('NaN longitude -> status error (not empty)', poisoned.status === 'error',
       'status=' + poisoned.status + ' reason=' + (poisoned.reason || ''));
}

/* ---- Time resolver: gap / ambiguous / normal --------------------------- */
{
  const gap = Astr.timeres.resolve('Europe/Rome', 2024, 3, 31, 2, 30);
  S.eq('AC-14 gap rejected', gap.kind, 'gap');
  const amb = Astr.timeres.resolve('Europe/Rome', 2024, 10, 27, 2, 30);
  S.eq('AC-14 ambiguous detected', amb.kind, 'ambiguous');
  S.ok('AC-14 ambiguity names two offsets', amb.candidates.length === 2 &&
       Math.abs(amb.candidates[0].offsetSec - 7200) < 1 &&
       Math.abs(amb.candidates[1].offsetSec - 3600) < 1,
       amb.candidates.map(c => c.offsetSec).join(' / '));
  const ok = Astr.timeres.resolve('Europe/Rome', 2024, 7, 1, 12, 0);
  S.eq('AC-11 normal DST offset', ok.kind, 'ok');
  S.eq('AC-11 Rome July offset = +2h', ok.candidates[0].offsetSec, 7200);
  S.ok('zone validation', Astr.timeres.validateZone('Europe/Rome') === true &&
       Astr.timeres.validateZone('Not/AZone') === false);
}

/* ---- Place list: every row valid, in range ----------------------------- */
{
  const P = Astr.data.PLACES;
  let bad = 0, badZone = 0;
  for (const r of P) {
    if (!isFinite(r[2]) || r[2] < -90 || r[2] > 90) { bad++; }
    if (!isFinite(r[3]) || r[3] < -180 || r[3] > 180) { bad++; }
    if (!Astr.timeres.validateZone(r[4])) { badZone++; }
  }
  S.eq('AC-09 all place rows have in-range coords', bad, 0);
  S.eq('AC-09 all place rows have a valid IANA zone', badZone, 0);
  console.log('place rows: ' + P.length);
}

process.exitCode = S.report();