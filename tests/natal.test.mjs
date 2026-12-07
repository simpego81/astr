/* tests/natal.test.mjs — cycle 004 pure-module tests (Node, no browser).
 * Covers: natal aspects (site/lib/natal-aspects.js), validateBirth +
 * computeSnapshot (site/natalcompute.mjs), aspect-colors + house-icons
 * (site/public/js/*.js — pure IIFEs on globalThis.Astr, loaded via vm). */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { ROOT, loadCore, makeSuite } from './harness.mjs';
import { validateBirth, computeSnapshot } from '../site/natalcompute.mjs';

const suite = makeSuite('natal');
const Astr = loadCore();
for (const rel of ['site/lib/natal-aspects.js', 'site/public/js/house-icons.js', 'site/public/js/aspect-colors.js']) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), { filename: rel });
}

const FIXTURE = { y: 1990, m: 6, d: 15, h: 14, mi: 30, lat: 41.9028, lon: 12.4964, tz: 'Europe/Rome', place: 'Roma' };

/* ---- 1. natal aspects (AC-202) ---- */
const natal = Astr.engine.computeNatal(FIXTURE);
suite.ok('fixture: natal status ok', natal.status === 'ok');
const asp = Astr.natalAspects.compute(natal.points);
const asp2 = Astr.natalAspects.compute(natal.points);
suite.ok('aspetti natali: presenti', asp.length > 0, 'count=' + asp.length);
suite.eq('aspetti natali: deterministici', JSON.stringify(asp), JSON.stringify(asp2));
suite.ok('aspetti natali: nessun auto-aspetto', asp.every((a) => a.a !== a.b));
suite.ok('aspetti natali: Asc/MC non iniziano mai', asp.every((a) => !['Ascendente', 'Medio Cielo'].includes(a.a)));
const A = Astr.data.ASPECT_BY_KEY;
suite.ok('aspetti natali: chiavi valide', asp.every((a) => !!A[a.aspect]));
const lonByKey = {};
natal.points.forEach((p) => { lonByKey[p.key] = p.lon; });
const sep = (x, y) => Math.abs(((x - y) % 360 + 540) % 360 - 180);
suite.ok('aspetti natali: orb coerente con la separazione reale (check indipendente)',
  asp.every((a) => Math.abs(sep(lonByKey[a.a], lonByKey[a.b]) - A[a.aspect].angle) <= a.orbLimit + 1e-6));
suite.ok('aspetti natali: descrizioni non vuote e con entrambi i pianeti',
  asp.every((a) => a.desc && a.desc.includes(a.a) && a.desc.includes(a.b) && a.nature && a.source));
suite.ok('aspetti natali: ordinamento per orbe crescente',
  asp.every((a, i) => i === 0 || asp[i - 1].orb <= a.orb));

/* ---- 2. validateBirth (AC-207) ---- */
suite.ok('validate: record valido', validateBirth(FIXTURE).ok === true);
suite.ok('validate: gap 2026-03-29 02:30 Europe/Rome rifiutato',
  validateBirth({ ...FIXTURE, y: 2026, m: 3, d: 29, h: 2, mi: 30 }).ok === false);
const amb = validateBirth({ ...FIXTURE, y: 2026, m: 10, d: 25, h: 2, mi: 30 });
suite.ok('validate: ora ambigua accetta con avviso', amb.ok === true && amb.warnings.some((w) => /ambigua/i.test(w)));
const pol = validateBirth({ ...FIXTURE, lat: 70, lon: 20 });
suite.ok('validate: latitudine polare accetta con avviso case', pol.ok === true && pol.warnings.some((w) => /Placidus/i.test(w)));
suite.ok('validate: tz sconosciuta rifiutata', validateBirth({ ...FIXTURE, tz: 'Bad/Zone' }).ok === false);
suite.ok('validate: anno fuori intervallo rifiutato', validateBirth({ ...FIXTURE, y: 1800 }).ok === false);
suite.ok('validate: lat fuori intervallo rifiutata', validateBirth({ ...FIXTURE, lat: 999 }).ok === false);
const uk = validateBirth({ ...FIXTURE, h: null });
suite.ok('validate: ora sconosciuta accetta con avviso Luna', uk.ok === true && uk.warnings.some((w) => /sconosciuta/i.test(w)));

/* ---- 3. computeSnapshot (AC-201/211) ---- */
const snap = computeSnapshot(FIXTURE);
suite.ok('snapshot: status ok', snap.status === 'ok');
suite.ok('snapshot: 10 pianeti + Asc + MC', snap.points.length === 12, JSON.stringify(snap.points.map((p) => p.key)));
suite.ok('snapshot: 12 cuspidi', snap.houses && snap.houses.cusps.length === 13 && snap.houses.cusps[1] !== undefined);
suite.ok('snapshot: aspetti presenti e uguali agli aspetti natali (stessa fonte)',
  snap.aspects.length === asp.length && JSON.stringify(snap.aspects.map((a) => a.id)) === JSON.stringify(asp.map((a) => a.id)));
suite.ok('snapshot: ogni punto ha casa e segno', snap.points.every((p) => p.house >= 1 && p.house <= 12 && /°/.test(p.signText)));
suite.ok('snapshot: immutabile', Object.isFrozen(snap));
const snapNoT = computeSnapshot({ ...FIXTURE, h: null });
suite.ok('snapshot: ora sconosciuta -> senza Luna e case', snapNoT.status === 'ok' && snapNoT.moonExcluded === true && snapNoT.houses === null);
const snapPolar = computeSnapshot({ ...FIXTURE, lat: 70, lon: 20 });
suite.ok('snapshot: polare -> housesReason presente', snapPolar.status === 'ok' && snapPolar.houses === null && !!snapPolar.housesReason);

/* ---- 4. aspect-colors (AC-213) ---- */
const BODIES = Astr.data.BODIES.map((b) => ({ key: b.key }));
const AC = Astr.aspectColors;
/* (a) catena di trigoni: Sole-Venere-Marte un cluster */
const chainAspects = [
  { id: 'N1', a: 'Sole', b: 'Venere', aspect: 'trigono' },
  { id: 'N2', a: 'Venere', b: 'Marte', aspect: 'sestile' }
];
const c1 = AC.compute(BODIES, chainAspects, 123.4);
suite.ok('colori: Sole/Venere/Marte in un unico cluster', c1.byBody.Sole.cluster === c1.byBody.Venere.cluster && c1.byBody.Venere.cluster === c1.byBody.Marte.cluster);
suite.ok('colori: stesso cluster -> stessa tinta (ΔHue = 0)', AC.circDh(c1.byBody.Sole.hue, c1.byBody.Venere.hue) < 1);
suite.ok('colori: sfumature diverse (luminosità diversa)', Math.abs(c1.byBody.Sole.l - c1.byBody.Venere.l) >= 0.05);
const keys = Object.keys(c1.byBody);
let worstPair = 999, pairNames = '';
for (let i = 0; i < keys.length; i++) {
  for (let j = i + 1; j < keys.length; j++) {
    if (c1.byBody[keys[i]].cluster === c1.byBody[keys[j]].cluster) { continue; }
    const dh = AC.circDh(c1.byBody[keys[i]].hue, c1.byBody[keys[j]].hue);
    if (dh < worstPair) { worstPair = dh; pairNames = keys[i] + '/' + keys[j]; }
  }
}
suite.ok('colori: cluster non collegati separati >= 25° (ΔHue min ' + worstPair.toFixed(1) + '°, ' + pairNames + '; 9 cluster: 60° per tutte le coppie è impossibile, limite documentato)', worstPair >= 24.9);
let minC = 999;
for (const k of keys) { minC = Math.min(minC, c1.byBody[k].contrast); }
suite.ok('colori: contrasto >= 4,5:1 su fondo scuro (min ' + minC.toFixed(2) + ')', minC >= 4.5);
/* (b) quadrato fra due cluster: arco in rottura */
const tenseAspects = [
  { id: 'N1', a: 'Sole', b: 'Venere', aspect: 'trigono' },
  { id: 'N2', a: 'Giove', b: 'Saturno', aspect: 'sestile' },
  { id: 'N3', a: 'Venere', b: 'Giove', aspect: 'quadrato' }
];
const c2 = AC.compute(BODIES, tenseAspects, 0);
suite.ok('colori: due cluster distinti', c2.byBody.Sole.cluster !== c2.byBody.Giove.cluster);
suite.eq('colori: arco teso in modalita break', c2.arcStyles.N3.mode, 'break');
suite.eq('colori: arco armonico in modalita blend', c2.arcStyles.N1.mode, 'blend');
const dhTense = AC.circDh(c2.byBody.Venere.hue, c2.byBody.Giove.hue);
suite.ok('colori: pianeti in quadrato separati >= 60° (' + dhTense.toFixed(1) + '°)', dhTense >= 59.9);
/* (c) determinismo */
const c3 = AC.compute(BODIES, chainAspects, 123.4);
suite.eq('colori: deterministici', JSON.stringify(c1), JSON.stringify(c3));
/* (d) carta reale: tutti gli invarianti */
const real = AC.compute(BODIES, snap.aspects, snap.houses.asc);
let realMinC = 999, realMinTense = 999, realMinUnrel = 999;
for (const k of Object.keys(real.byBody)) { realMinC = Math.min(realMinC, real.byBody[k].contrast); }
const rk = Object.keys(real.byBody);
const tenseSet = new Set(real.tensePairs.map((p) => p.slice().sort().join('|')));
for (let i = 0; i < rk.length; i++) {
  for (let j = i + 1; j < rk.length; j++) {
    const dh = AC.circDh(real.byBody[rk[i]].hue, real.byBody[rk[j]].hue);
    if (real.byBody[rk[i]].cluster !== real.byBody[rk[j]].cluster) {
      const isTense = tenseSet.has([rk[i], rk[j]].sort().join('|'));
      if (isTense) { realMinTense = Math.min(realMinTense, dh); } else { realMinUnrel = Math.min(realMinUnrel, dh); }
    }
  }
}
suite.ok('colori (carta reale): contrasto min ' + realMinC.toFixed(2) + ' >= 4,5', realMinC >= 4.5);
suite.ok('colori (carta reale): coppie tese ΔHue ' + realMinTense.toFixed(1) + '° >= 60', realMinTense >= 59.9);
suite.ok('colori (carta reale): cluster non collegati ΔHue ' + realMinUnrel.toFixed(1) + '° >= 25', realMinUnrel >= 24.9);
suite.ok('colori (carta reale): archi stile presenti per ogni aspetto fra pianeti',
  snap.aspects.every((a) => !!real.arcStyles[a.id] || !real.byBody[a.a] || !real.byBody[a.b]));
const real2 = AC.compute(BODIES, snap.aspects, snap.houses.asc);
suite.eq('colori (carta reale): deterministici', JSON.stringify(real), JSON.stringify(real2));

/* ---- 5. house icons (AC-212) ---- */
const HI = Astr.houseIcons;
suite.eq('icone: dodici', HI.ICONS.length, 12);
suite.ok('icone: significati distinti e non vuoti',
  new Set(HI.ICONS.map((i) => i.meaning)).size === 12 && HI.ICONS.every((i) => i.paths.length && i.paths.every((p) => p.length > 4)));
suite.ok('icone: numerali I..XII unici', new Set(HI.ICONS.map((i) => i.roman)).size === 12);
/* builder senza DOM: helper finto */
const fakeNodes = [];
const fakeSvg = (tag, attrs) => {
  const n = { tag, attrs: attrs || {}, children: [] };
  n.appendChild = (c) => { n.children.push(c); return c; };
  fakeNodes.push(n);
  return n;
};
const before = fakeNodes.length;
const g = HI.buildIcon(HI.ICONS[0], 10, 10, 30, fakeSvg);
suite.ok('icone: builder produce un gruppo con N path', g.tag === 'g' && g.children.length === HI.ICONS[0].paths.length && fakeNodes.length - before === HI.ICONS[0].paths.length + 1);
suite.ok('icone: builder usa stroke (no fill)', g.children.every((c) => c.attrs.fill === 'none' && c.attrs['stroke-width'] === '1.9'));

/* ---- 6. page weight (AC-216) ---- */
const CLIENT_FILES = [
  'site/public/app.html', 'site/public/css/site.css',
  'site/public/core/data.js', 'site/public/core/format.js', 'site/public/core/timeres.js', 'site/public/js/particles.js',
  'site/public/js/house-icons.js', 'site/public/js/aspect-colors.js', 'site/public/js/natal-view.js', 'site/public/js/natal-app.js'
];
let w = 0, missing = [];
for (const rel of CLIENT_FILES) {
  const f = path.join(ROOT, rel);
  if (!fs.existsSync(f)) { missing.push(rel); continue; }
  w += fs.statSync(f).size;
}
suite.ok('peso client: ' + (w / 1024).toFixed(1) + ' KiB <= 150 KiB (AC-216)', missing.length === 0 && w <= 150 * 1024);

process.exit(suite.report());
