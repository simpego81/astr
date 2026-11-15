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
  function ok(name, cond, detail) { R.push((cond ? 'PASS ' : 'FAIL ') + name + (detail ? ' [' + detail + ']' : '')); }
  function norm(a){ a = a % 360; return a < 0 ? a + 360 : a; }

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

  /* AC-49: each transiting marker angle matches its true longitude within 1 deg */
  var maxAngErr = 0;
  var markers = document.querySelectorAll('#wheelHost .trans-marker');
  for (var i = 0; i < markers.length; i++) {
    var c = markers[i].querySelector('circle');
    var cx = +c.getAttribute('cx'), cy = +c.getAttribute('cy');
    var theta = Math.atan2(-(cy - 320), cx - 320) * 180 / Math.PI; /* screen angle */
    var lonFromTheta = norm(theta - 180);
    var key = markers[i].getAttribute('data-body-id');
    var body = null;
    for (var j = 0; j < snap.transiting.length; j++) { if (snap.transiting[j].key === key) { body = snap.transiting[j]; } }
    var d = Math.abs(((lonFromTheta - body.lon) % 360 + 540) % 360 - 180);
    if (d > maxAngErr) { maxAngErr = d; }
  }
  ok('AC-49 marker angle within 1deg of true longitude', maxAngErr <= 1, 'max=' + maxAngErr.toFixed(3) + 'deg, n=' + markers.length);

  /* AC-59: all marker bounding boxes pairwise disjoint */
  var boxes = [].map.call(document.querySelectorAll('#wheelHost .marker'), function (m) {
    var b = m.getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height, k: m.getAttribute('data-body-id') || m.getAttribute('data-point-id') };
  });
  var overlaps = [];
  for (var a = 0; a < boxes.length; a++) {
    for (var b2 = a + 1; b2 < boxes.length; b2++) {
      var A = boxes[a], B = boxes[b2];
      var sep = !(A.x + A.w <= B.x || B.x + B.w <= A.x || A.y + A.h <= B.y || B.y + B.h <= A.y);
      if (sep) { overlaps.push(A.k + '~' + B.k); }
    }
  }
  ok('AC-59 no two glyph boxes overlap (' + boxes.length + ' markers)', overlaps.length === 0, overlaps.join(','));
  R.push('BOXES ' + boxes.map(function (b) { return b.k + ':x=' + b.x.toFixed(1) + ',y=' + b.y.toFixed(1) + ',w=' + b.w.toFixed(1) + ',h=' + b.h.toFixed(1); }).join(' ; '));

  /* AC-41: empty snapshot shows the explicit message in BOTH containers */
  var empty = { status: 'ok', instantUtcMs: 0, instantLocalString: '', instantUtcString: '', transiting: [], natalPoints: [], transits: [], houses: null, tz: 'UTC' };
  var eh = document.getElementById('emptyWheel'); eh.appendChild(V.renderWheel(empty, null));
  var et = document.getElementById('emptyTable'); et.appendChild(V.renderTable(empty, null));
  ok('AC-41 wheel shows "Nessun transito attivo"', /Nessun transito attivo/.test(eh.textContent) && !!eh.querySelector('[data-empty="true"]'));
  ok('AC-41 table shows "Nessun transito attivo"', /Nessun transito attivo/.test(et.textContent) && !!et.querySelector('[data-empty="true"]'));

  document.getElementById('result').textContent = R.join(' || ');
})();
`;

const html = `<!doctype html><meta charset="utf-8"><title>view-harness</title>
<style>${css}</style>
<body style="width:1280px">
<div id="wheelHost" style="width:640px;height:640px"></div>
<div id="tableHost"></div>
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