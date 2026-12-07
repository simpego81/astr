/* Generate tests/browser/view_harness.html: vendor + core + view + a test
 * driver that renders SYNTHETIC snapshots in a real browser and writes its
 * results into #result (readable via --dump-dom). Not shipped.
 * Run: node tools/make_view_harness.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const JS = ['src/data.js', 'src/ephemeris.js', 'src/houses.js', 'src/timeres.js',
  'src/format.js', 'src/describe.js', 'src/engine.js', 'src/view.js'];
const vendor = read('vendor/astronomy.browser.min.js');
const css = read('src/page.css');
const core = JS.map((r) => read(r)).join('\n');

const driver = `
(function () {
  var R = [], Astr = globalThis.Astr, F = Astr.format, V = Astr.view;
  try {
  function ok(name, cond, detail) { R.push((cond ? 'PASS ' : 'FAIL ') + name + (detail ? ' [' + detail + ']' : '')); }
  function norm(a){ a = a % 360; return a < 0 ? a + 360 : a; }
  function signStart(k){ var S = Astr.data.SIGNS; for (var i=0;i<S.length;i++){ if (S[i].key===k) return S[i].start; } return 0; }

  /* --- Snapshot 1: 4 transiting bodies within 6 deg (AC-59 cluster) --- */
  var snap = {
    status: 'ok', instantUtcMs: 0, instantLocalString: '', instantUtcString: '',
    transiting: [
      { key: 'Sole', lon: 100, speed: 1, retro: false },
      { key: 'Luna', lon: 102, speed: 13, retro: false },
      { key: 'Mercurio', lon: 104, speed: 1.2, retro: false },
      { key: 'Venere', lon: 106, speed: 1.1, retro: true }
    ],
    natalPoints: [{ key: 'Sole', lon: 100 }, { key: 'Luna', lon: 102 }, { key: 'Marte', lon: 200 }],
    transits: [
      { id: 'T:Sole:congiunzione:Sole', body: 'Sole', aspect: 'congiunzione', natal: 'Sole', orb: 0, applying: true, desc: 'd1', nature: 'coerente', source: 's' },
      { id: 'T:Luna:sestile:Sole', body: 'Luna', aspect: 'sestile', natal: 'Sole', orb: 0.5, applying: false, desc: 'd2', nature: 'fluida', source: 's' },
      { id: 'T:Mercurio:quadrato:Marte', body: 'Mercurio', aspect: 'quadrato', natal: 'Marte', orb: 2, applying: true, desc: 'd3', nature: 'tesa', source: 's' }
    ],
    houses: null, tz: 'UTC'
  };
  document.getElementById('wheelHost').appendChild(V.renderWheel(snap, null));
  document.getElementById('tableHost').appendChild(V.renderTable(snap, null));

  /* ids present in both */
  var wid = [].map.call(document.querySelectorAll('#wheelHost [data-transit-id]'), function (e) { return e.getAttribute('data-transit-id'); }).sort();
  var tid = [].map.call(document.querySelectorAll('#tableHost [data-transit-id]'), function (e) { return e.getAttribute('data-transit-id'); }).sort();
  ok('wheel/table ids identical', JSON.stringify(wid) === JSON.stringify(tid), wid.length + '/' + tid.length);

  /* AC-49 (REWRITTEN in cycle 002 per AC-134): the disc may be spread for
     de-overlap, so the TRUE longitude lives on the STEM's inner endpoint.
     We still assert the old property (position within 1deg) on that endpoint. */
  var maxAngErr = 0;
  var stems = document.querySelectorAll('#wheelHost .trans-stem');
  var markers = document.querySelectorAll('#wheelHost .trans-marker');
  for (var i = 0; i < stems.length; i++) {
    var x1 = +stems[i].getAttribute('x1'), y1 = +stems[i].getAttribute('y1');
    var theta = Math.atan2(-(y1 - 320), x1 - 320) * 180 / Math.PI; /* screen angle */
    var lonFromTheta = norm(theta - 180);
    var key = stems[i].getAttribute('data-body-id');
    var body = null;
    for (var j = 0; j < snap.transiting.length; j++) { if (snap.transiting[j].key === key) { body = snap.transiting[j]; } }
    var d = Math.abs(((lonFromTheta - body.lon) % 360 + 540) % 360 - 180);
    if (d > maxAngErr) { maxAngErr = d; }
  }
  ok('AC-49 stem base angle within 1deg of true longitude', maxAngErr <= 1, 'max=' + maxAngErr.toFixed(3) + 'deg, n=' + stems.length);

  /* AC-101/AC-103/AC-104 (cycle 002): glyph discs, three drawn bands, no nums */
  ok('AC-101 no .disc-num / .cell-num in the wheel or table',
     !document.querySelector('#wheelHost .disc-num') && !document.querySelector('#tableHost .cell-num'));
  ok('AC-101 transit marker shows its planetary glyph (not a digit)',
     markers.length > 0 && /[\u2600-\u26FF\u2700-\u27BF]/.test((markers[0].querySelector('.disc-glyph') || {}).textContent || ''));
  ok('AC-103 three drawn reference rings present',
     document.querySelectorAll('#wheelHost .ring').length === 3);
  var nr = [].map.call(document.querySelectorAll('#wheelHost .natal-marker'), function (m) { return +m.querySelector('circle').getAttribute('cx'); }).length;
  ok('AC-104 natal discs drawn (no Asc/MC discs)', nr === 3, 'natal discs=' + nr);
  /* AC-136: with a known birth time, Asc/MC are TICKS with a text label and are
     NOT discs. Use a second snapshot with houses. */
  var snap2 = {
    status: 'ok', instantUtcMs: 0, instantLocalString: '', instantUtcString: '',
    transiting: [{ key: 'Sole', lon: 100, speed: 1, retro: false }],
    natalPoints: [{ key: 'Sole', lon: 100 }, { key: 'Ascendente', lon: 10 }, { key: 'Medio Cielo', lon: 280 }],
    transits: [],
    houses: { status: 'ok', asc: 10, mc: 280, cusps: { 1: 10, 2: 40, 3: 70, 4: 100, 5: 130, 6: 160, 7: 190, 8: 220, 9: 250, 10: 280, 11: 310, 12: 340 }, armc: 0, eps: 23.4, system: 'Placidus' },
    tz: 'UTC'
  };
  var h2 = document.getElementById('houseWheel'); h2.appendChild(V.renderWheel(snap2, null));
  var ticks = h2.querySelectorAll('.angle-tick');
  ok('AC-136 two Asc/MC ticks, each with a text label', ticks.length === 2 &&
     /AC|MC/.test(ticks[0].textContent + ticks[1].textContent));
  ok('AC-136 Asc/MC are NOT natal discs', h2.querySelectorAll('.natal-marker').length === 1);
  var tickPos = [].map.call(ticks, function (t) { return t.getAttribute('data-point-id'); }).sort().join(',');
  ok('AC-136 ticks carry data-point-id', tickPos === 'Ascendente,Medio Cielo', tickPos);
  ok('AC-105c sign labels present with element/mode title',
     /fuoco \u00b7 cardinale/.test((h2.querySelector('.sign-sector[data-sign="Ariete"]') || {}).outerHTML || ''));
  ok('AC-105a sectors coloured by element (12 sectors)',
     h2.querySelectorAll('.sign-sector').length === 12 && h2.querySelectorAll('.sign-sector[data-element="fuoco"]').length === 3);

  /* AC-105c: the sign name+glyph box must lie inside the band and inside its
     own 30deg sector, for 24 rotations of the wheel (DOM, real SVG boxes). */
  var bandFail = 0, worstSlack = 1e9, worstWho = '';
  var Rin = V.GEOM.R_SIGN_IN, Rout = V.GEOM.R_SIGN_OUT;
  for (var rotD = 0; rotD < 360; rotD += 15) {
    var host = document.getElementById('cornerWheel');
    while (host.firstChild) { host.removeChild(host.firstChild); }
    var hs = { status: 'ok', instantUtcMs: 0, instantLocalString: '', instantUtcString: '', transiting: [], natalPoints: [], transits: [], houses: { status: 'ok', asc: rotD, mc: rotD + 270, cusps: {}, armc: 0, eps: 23.4, system: 'P' }, tz: 'UTC' };
    host.appendChild(V.renderWheel(hs, null));
    var labs = host.querySelectorAll('.sign-label');
    for (var li = 0; li < labs.length; li++) {
      var lab = labs[li], tr = /rotate\\(([-\\d.]+) ([-\\d.]+) ([-\\d.]+)\\)/.exec(lab.getAttribute('transform') || '');
      if (!tr) { bandFail++; continue; }
      var deg = +tr[1] * Math.PI / 180, px = +tr[2], py = +tr[3];
      var bb = lab.getBBox();
      var c = Math.cos(deg), s = Math.sin(deg);
      var corners = [[bb.x, bb.y], [bb.x + bb.width, bb.y], [bb.x + bb.width, bb.y + bb.height], [bb.x, bb.y + bb.height]];
      var sign = lab.getAttribute('aria-label').split(' ')[0];
      var sectorMid = V.thetaFor(signStart(sign) + 15, rotD);
      for (var ci = 0; ci < 4; ci++) {
        var lx = corners[ci][0] - px, ly = corners[ci][1] - py;
        var gx = px + lx * c - ly * s, gy = py + lx * s + ly * c;
        var r = Math.hypot(gx - 320, gy - 320);
        var ang = Math.atan2(-(gy - 320), gx - 320) * 180 / Math.PI;
        var dAng = Math.abs(((ang - sectorMid) % 360 + 540) % 360 - 180);
        var slack = Math.min(r - Rin - 1, Rout - 1 - r, 15 - dAng);
        if (slack < 0) { bandFail++; }
        if (slack < worstSlack) { worstSlack = slack; worstWho = sign + '@' + rotD; }
      }
    }
  }
  ok('AC-105c sign label box inside band + own sector, 24 rotations (slack>0)', bandFail === 0, 'fails=' + bandFail + ' worstSlack=' + worstSlack.toFixed(2) + 'u ' + worstWho);

  /* AC-137: displacement of a clustered synthetic snapshot, DOM positions */
  var cluster = { status: 'ok', instantUtcMs: 0, instantLocalString: '', instantUtcString: '',
    transiting: [0, 2, 4, 6, 8, 10].map(function (o, k) { return { key: Astr.data.BODIES[k].key, lon: 100 + o, speed: 1, retro: false }; }),
    natalPoints: [0, 3, 6, 9].map(function (o, k) { return { key: Astr.data.BODIES[k + 3].key, lon: 200 + o }; }),
    transits: [], houses: null, tz: 'UTC' };
  var host2 = document.getElementById('spreadWheel'); host2.appendChild(V.renderWheel(cluster, null));
  function maxDisp(markerSel, stemSel, attr) {
    var m = 0, els = host2.querySelectorAll(markerSel);
    for (var i = 0; i < els.length; i++) {
      var id = els[i].getAttribute(attr);
      var stem = host2.querySelector(stemSel + '[' + attr + '="' + id + '"]');
      var lon = +stem.getAttribute('data-true-lon');
      var c2 = els[i].querySelector('circle');
      var cx = +c2.getAttribute('cx'), cy = +c2.getAttribute('cy');
      var th = Math.atan2(-(cy - 320), cx - 320) * 180 / Math.PI;
      var d = Math.abs((((th - 180) - lon) % 360 + 540) % 360 - 180);
      if (d > m) { m = d; }
    }
    return m;
  }
  var dT = maxDisp('.trans-marker', '.trans-stem', 'data-body-id');
  R.push('SPREADDBG ' + [].map.call(host2.querySelectorAll('.trans-marker'), function (m) { var id = m.getAttribute('data-body-id'); var st = host2.querySelector('.trans-stem[data-body-id="' + id + '"]'); var c = m.querySelector('circle'); return id + ':lon=' + st.getAttribute('data-true-lon') + ',cx=' + (+c.getAttribute('cx')).toFixed(0) + ',cy=' + (+c.getAttribute('cy')).toFixed(0); }).join(' ; '));
  ok('AC-137 transit displacement <= 12deg on a 10-deg cluster', dT <= 12, 'max=' + dT.toFixed(1) + 'deg');

  /* AC-59 (METHOD CORRECTED in cycle 002, stated openly): two CIRCULAR markers
     overlap iff the distance between their centres is < 2R. The cycle-001
     getBBox test used axis-aligned boxes and reported false overlaps for
     diagonally adjacent discs; it is kept below as INFORMATION only. */
  var mk = [].map.call(document.querySelectorAll('#wheelHost .marker'), function (m) {
    var c = m.querySelector('circle');
    return { x: +c.getAttribute('cx'), y: +c.getAttribute('cy'), k: m.getAttribute('data-body-id') || m.getAttribute('data-point-id') };
  });
  var DR = Astr.view.GEOM.DISC_R, bad = [];
  for (var a = 0; a < mk.length; a++) {
    for (var b2 = a + 1; b2 < mk.length; b2++) {
      var dd = Math.hypot(mk[a].x - mk[b2].x, mk[a].y - mk[b2].y);
      if (dd < 2 * DR - 0.01) { bad.push(mk[a].k + '~' + mk[b2].k + '@' + dd.toFixed(1)); }
    }
  }
  ok('AC-59 no two disc markers overlap (centre distance >= 2R=' + (2 * DR) + ')', bad.length === 0, bad.join(',') + ' n=' + mk.length);
  var boxes = [].map.call(document.querySelectorAll('#wheelHost .marker'), function (m) {
    var b = m.getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height, k: m.getAttribute('data-body-id') || m.getAttribute('data-point-id') };
  });
  var boxOverlaps = [];
  for (var a3 = 0; a3 < boxes.length; a3++) {
    for (var b3 = a3 + 1; b3 < boxes.length; b3++) {
      var A = boxes[a3], B = boxes[b3];
      if (!(A.x + A.w <= B.x || B.x + B.w <= A.x || A.y + A.h <= B.y || B.y + B.h <= A.y)) { boxOverlaps.push(A.k + '~' + B.k); }
    }
  }
  R.push('INFO axis-aligned box overlaps (not marker overlap): ' + (boxOverlaps.join(',') || 'none'));
  R.push('BOXES ' + boxes.map(function (b) { return b.k + ':x=' + b.x.toFixed(1) + ',y=' + b.y.toFixed(1) + ',w=' + b.w.toFixed(1) + ',h=' + b.h.toFixed(1); }).join(' ; '));

  /* AC-41: empty snapshot shows the explicit message in BOTH containers */
  var empty = { status: 'ok', instantUtcMs: 0, instantLocalString: '', instantUtcString: '', transiting: [], natalPoints: [], transits: [], houses: null, tz: 'UTC' };
  var eh = document.getElementById('emptyWheel'); eh.appendChild(V.renderWheel(empty, null));
  var et = document.getElementById('emptyTable'); et.appendChild(V.renderTable(empty, null));
  ok('AC-41 wheel shows "Nessun transito attivo"', /Nessun transito attivo/.test(eh.textContent) && !!eh.querySelector('[data-empty="true"]'));
  ok('AC-41 table shows "Nessun transito attivo"', /Nessun transito attivo/.test(et.textContent) && !!et.querySelector('[data-empty="true"]'));

  } catch (e) { R.push('EXCEPTION ' + (e && e.message)); }
  document.getElementById('result').textContent = R.join(' || ');
})();
`;

const html = `<!doctype html><meta charset="utf-8"><title>view-harness</title>
<style>${css}</style>
<body style="width:1280px">
<div id="wheelHost" style="width:640px;height:640px"></div>
<div id="tableHost"></div>
<div id="houseWheel" style="width:640px;height:640px"></div>
<div id="cornerWheel" style="width:640px;height:640px"></div>
<div id="spreadWheel" style="width:640px;height:640px"></div>
<div id="emptyWheel" style="width:640px;height:640px"></div>
<div id="emptyTable"></div>
<div id="result">pending</div>
<script>${vendor}<\/script>
<script>${core}<\/script>
<script>${driver}<\/script>
</body>`;

const dest = path.join(ROOT, 'tests/browser/view_harness.html');
fs.writeFileSync(dest, html, 'utf8');
console.log('Wrote ' + dest + ' (' + Buffer.byteLength(html) + ' bytes)');