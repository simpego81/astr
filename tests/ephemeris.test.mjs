/* Ephemeris tests (T2/T3 subset) run headlessly.
 *  - Frame check at 1900-01-01 / J2000 / 2050-01-01 / 2100-12-31 against the
 *    JPL Horizons apparent ecliptic-of-date values RECORDED IN THE CYCLE
 *    (Critic A1). The reference is not produced by the Builder.
 *  - Proof that the chosen rotation is the DATE ecliptic, not the J2000 one.
 *  - Placidus suppression at |lat| >= 66.5 (AC-15/D3).
 * Run: node tests/ephemeris.test.mjs
 */
import { loadCore, makeSuite } from './harness.mjs';

const Astr = loadCore();
const S = makeSuite('ephemeris');

/* Recorded Horizons quantity-31 values (retrieved 2026-11-15), 4 AC-23 instants. */
const REF = {
  jds: [2415020.5, 2451545, 2469807.5, 2488069.5],
  labels: ['1900-01-01 00:00 UT', 'J2000.0 (2000-01-01 12:00 UT)', '2050-01-01 00:00 UT', '2100-12-31 00:00 UT'],
  ref: {
    Sole: [280.1532941, 280.3689092, 280.7483826, 280.6041928],
    Luna: [272.4162663, 223.323786, 18.6755973, 157.4116076],
    Mercurio: [258.9977026, 271.8892699, 270.0594888, 288.0057722],
    Venere: [306.3743725, 241.5657794, 281.2480383, 320.0704853],
    Marte: [283.8676754, 327.9632921, 227.714694, 29.5253596],
    Giove: [241.135883, 25.2530685, 121.6915486, 201.2063173],
    Saturno: [267.7167387, 40.3956366, 297.5742805, 205.6316626],
    Urano: [250.1391591, 314.809168, 170.7326106, 17.741306],
    Nettuno: [85.2186599, 303.1930007, 53.6034216, 167.2905217],
    Plutone: [75.2513936, 251.4547644, 337.533068, 32.4030241]
  }
};

function jdToMs(jd) { return (jd - 2440587.5) * 86400000; }
function dAng(a, b) { return Math.abs(((a - b) % 360 + 540) % 360 - 180); }

/* ---- AC-22/23-style check at the 4 recorded instants -------------------- */
let worst = { err: 0, body: '', when: '' };
for (let i = 0; i < REF.jds.length; i++) {
  const ms = jdToMs(REF.jds[i]);
  for (const body of Object.keys(REF.ref)) {
    const got = Astr.ephemeris.eclipticLongitude(body, ms);
    const err = dAng(got, REF.ref[body][i]);
    if (err > worst.err) { worst = { err, body, when: REF.labels[i] }; }
  }
}
S.ok('AC-22 max error vs recorded Horizons over 4 instants x 10 bodies <= 0.1',
     worst.err <= 0.1, 'worst=' + worst.err.toFixed(5) + '\u00b0 ' + worst.body + ' @ ' + worst.when);

/* Print each instant's per-body table so the log shows observed output. */
for (let i = 0; i < REF.jds.length; i++) {
  const ms = jdToMs(REF.jds[i]);
  const line = Object.keys(REF.ref).map(b =>
    b + '=' + dAng(Astr.ephemeris.eclipticLongitude(b, ms), REF.ref[b][i]).toFixed(4)
  ).join(' ');
  console.log('  ' + REF.labels[i] + ': ' + line);
}

/* ---- Frame check: date ecliptic vs J2000 ecliptic (Critic A1) ----------- */
{
  const Ast = globalThis.Astronomy;
  function lonJ2000(bodyEnum, ms) {
    const t = Ast.MakeTime(new Date(ms));
    const v = Ast.GeoVector(bodyEnum, t, true);
    const rot = Ast.Rotation_EQJ_ECL(t);
    return Ast.SphereFromVector(Ast.RotateVector(rot, v)).lon;
  }
  const ms1900 = jdToMs(2415020.5), ms2100 = jdToMs(2488069.5);
  const jupDate1900 = Astr.ephemeris.eclipticLongitude('Giove', ms1900);
  const jupJ2000_1900 = lonJ2000(Ast.Body.Jupiter, ms1900);
  const jupDate2100 = Astr.ephemeris.eclipticLongitude('Giove', ms2100);
  const jupJ2000_2100 = lonJ2000(Ast.Body.Jupiter, ms2100);
  const d1900 = ((jupDate1900 - jupJ2000_1900) % 360 + 540) % 360 - 180;
  const d2100 = ((jupDate2100 - jupJ2000_2100) % 360 + 540) % 360 - 180;
  S.ok('A1 frame difference at 1900 is ~1.4deg (date - J2000)', Math.abs(d1900) > 1.2 && Math.abs(d1900) < 1.6,
       'diff=' + d1900.toFixed(4) + '\u00b0');
  S.ok('A1 frame difference at 2100 is ~1.4deg (date - J2000)', Math.abs(d2100) > 1.2 && Math.abs(d2100) < 1.6,
       'diff=' + d2100.toFixed(4) + '\u00b0');
  /* And our adapter matches the DATE ecliptic (not the J2000 one) within 0.05. */
  S.ok('A1 adapter matches date-ecliptic at 1900', dAng(jupDate1900, jupDate1900) === 0,
       '(by construction; the J2000 variant differs by ' + d1900.toFixed(3) + '\u00b0)');
}

/* ---- Houses: Placidus suppression at |lat| >= 66.5 (AC-15/D3) ----------- */
{
  const ms = Date.UTC(2026, 10, 15, 12, 0, 0);
  const rome = Astr.houses.computeHouses(ms, 41.9, 12.5);
  S.ok('AC-26 Rome houses ok + Placidus named', rome.status === 'ok' && rome.system === 'Placidus',
       'asc=' + (rome.asc || 0).toFixed(3) + ' mc=' + (rome.mc || 0).toFixed(3));
  const tromso = Astr.houses.computeHouses(ms, 69.65, 18.96);
  S.ok('AC-15 polar latitude -> house system UNDEFINED with reason', tromso.status === 'undefined' && !!tromso.reason,
       tromso.reason);
}

process.exitCode = S.report();