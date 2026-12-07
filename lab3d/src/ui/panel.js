/* Lab3D — UI panel (DOM). Builds the controls from the genome schema and shows the observer
 * state. Never touches the simulation; everything goes through the hooks. DOM built via createElement. */
(function () {
  'use strict';
  var L3 = (globalThis.L3 = globalThis.L3 || {});

  function el(doc, tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) { n.className = cls; }
    if (text !== undefined) { n.textContent = text; }
    return n;
  }

  function build(doc, host, hooks) {
    var refs = { sliders: {}, cells: {} };
    host.appendChild(el(doc, 'h1', '', 'Lab3D — ciclo Fuoco → Terra → Aria → Acqua'));

    /* --- controls --- */
    var controls = el(doc, 'div', 'row');
    function button(label, fn, title) {
      var b = el(doc, 'button', '', label);
      if (title) { b.title = title; }
      b.addEventListener('click', fn);
      controls.appendChild(b);
      return b;
    }
    refs.playBtn = button('Pausa', function () { hooks.onPauseToggle(); });
    button('Passo', function () { hooks.onStep(); }, 'Avanza 0,25 s simulati');
    button('Riavvia', function () { hooks.onReset(false); }, 'Stesso genoma e seed, stato iniziale');
    refs.viewBtn = button('Vista', function () { hooks.onViewToggle(); }, 'Mostra/nascondi legami e box');
    button('Reset vista', function () { hooks.onViewReset(); });
    host.appendChild(controls);

    var speedRow = el(doc, 'div', 'row');
    speedRow.appendChild(el(doc, 'label', '', 'Velocità'));
    refs.speed = el(doc, 'input'); refs.speed.type = 'range'; refs.speed.min = '0'; refs.speed.max = '6'; refs.speed.step = '1'; refs.speed.value = '2';
    refs.speedVal = el(doc, 'span', 'val', '1×');
    refs.speed.addEventListener('input', function () { hooks.onSpeed(0.25 * Math.pow(2, Number(refs.speed.value))); });
    speedRow.appendChild(refs.speed); speedRow.appendChild(refs.speedVal);
    host.appendChild(speedRow);

    var seedRow = el(doc, 'div', 'row');
    seedRow.appendChild(el(doc, 'label', '', 'Seed'));
    refs.seed = el(doc, 'input'); refs.seed.type = 'number'; refs.seed.value = '1'; refs.seed.min = '0';
    seedRow.appendChild(refs.seed);
    seedRow.appendChild(el(doc, 'label', '', 'Particelle'));
    refs.n = el(doc, 'input'); refs.n.type = 'number'; refs.n.value = '200'; refs.n.min = '50'; refs.n.max = '1200'; refs.n.step = '50';
    seedRow.appendChild(refs.n);
    var apply = el(doc, 'button', '', 'Applica');
    apply.title = 'Riavvia la simulazione con seed/genoma correnti';
    apply.addEventListener('click', function () { hooks.onReset(true); });
    seedRow.appendChild(apply);
    host.appendChild(seedRow);

    /* --- status --- */
    var status = el(doc, 'div', 'status');
    refs.phase = el(doc, 'div', 'phase', '—');
    status.appendChild(refs.phase);
    refs.seq = el(doc, 'div', 'seq', '(sequenza: —)');
    status.appendChild(refs.seq);
    refs.metrics = el(doc, 'div', 'metrics');
    status.appendChild(refs.metrics);
    refs.msg = el(doc, 'div', 'msg', '');
    status.appendChild(refs.msg);
    host.appendChild(status);

    var legend = el(doc, 'div', 'legend');
    var l1 = el(doc, 'span', '', '● ferma'); l1.style.color = L3.Palette.css(L3.Palette.particle(0));
    var l2 = el(doc, 'span', '', '● veloce'); l2.style.color = L3.Palette.css(L3.Palette.particle(L3.Palette.V_REF));
    var l3 = el(doc, 'span', '', '— legame debole'); l3.style.color = L3.Palette.css(L3.Palette.bond(0, 1));
    var l4 = el(doc, 'span', '', '— legame forte'); l4.style.color = L3.Palette.css(L3.Palette.bond(L3.Palette.AGE_REF, 1));
    [l1, l2, l3, l4].forEach(function (n) { legend.appendChild(n); });
    host.appendChild(legend);

    /* --- genome: sliders --- */
    var genesBox = el(doc, 'details', 'genes');
    genesBox.appendChild(el(doc, 'summary', '', 'Genoma (17 geni)'));
    refs.reset2 = el(doc, 'button', '', 'Preset C15B');
    refs.reset2.addEventListener('click', function () { hooks.onPreset(); });
    genesBox.appendChild(refs.reset2);
    genesBox.appendChild(el(doc, 'div', 'hint', 'L1 = forze di base · L2 = raffinamento (0/1/12 = neutro)'));
    L3.Genome.GENES.forEach(function (g) {
      var row = el(doc, 'div', 'grow');
      row.appendChild(el(doc, 'span', 'gname', g.key + ' (' + g.planet + ')'));
      var r = el(doc, 'input'); r.type = 'range'; r.min = String(g.min); r.max = String(g.max);
      r.step = g.integer ? '1' : String(g.max > 100 ? 1 : (g.max - g.min) / 200);
      r.value = String(g.def);
      var v = el(doc, 'span', 'val', String(g.def));
      r.addEventListener('input', function () { v.textContent = r.value; });
      refs.sliders[g.key] = r; refs.cells[g.key] = v;
      row.appendChild(r); row.appendChild(v);
      genesBox.appendChild(row);
    });
    host.appendChild(genesBox);

    /* --- genome: export/import --- */
    var io = el(doc, 'div', 'io');
    io.appendChild(el(doc, 'div', 'hint', 'Genoma esportabile: copia il testo o scarica il file; per riprodurre un individuo reimportalo.'));
    refs.text = el(doc, 'textarea'); refs.text.rows = 5;
    io.appendChild(refs.text);
    var ioRow = el(doc, 'div', 'row');
    var bExp = el(doc, 'button', '', 'Esporta');
    bExp.addEventListener('click', function () { refs.text.value = L3.Genome.exportJSON(readGenes(), { seed: Number(refs.seed.value) }); });
    var bDl = el(doc, 'button', '', 'Scarica JSON');
    bDl.addEventListener('click', function () {
      refs.text.value = L3.Genome.exportJSON(readGenes(), { seed: Number(refs.seed.value) });
      hooks.onDownload(refs.text.value);
    });
    var bImp = el(doc, 'button', '', 'Importa');
    bImp.addEventListener('click', function () { hooks.onImport(refs.text.value); });
    ioRow.appendChild(bExp); ioRow.appendChild(bDl); ioRow.appendChild(bImp);
    io.appendChild(ioRow);
    host.appendChild(io);

    function readGenes() {
      var o = {};
      L3.Genome.GENES.forEach(function (g) { o[g.key] = Number(refs.sliders[g.key].value); });
      return o;
    }
    function setGenes(g) {
      L3.Genome.GENES.forEach(function (q) { if (g[q.key] !== undefined) { refs.sliders[q.key].value = String(g[q.key]); refs.cells[q.key].textContent = String(g[q.key]); } });
    }

    return {
      readGenes: readGenes, setGenes: setGenes,
      seed: function () { return Number(refs.seed.value) || 0; },
      n: function () { return Math.max(50, Math.min(1200, Number(refs.n.value) || 200)); },
      setSpeed: function (f) { refs.speed.value = String(Math.max(0, Math.min(6, Math.round(Math.log(f / 0.25) / Math.LN2)))); },
      setSpeedLabel: function (f) { refs.speedVal.textContent = (f < 1 ? f.toFixed(2) : f) + '×'; },
      setPaused: function (p) { refs.playBtn.textContent = p ? 'Riprendi' : 'Pausa'; },
      setView: function (bonds, box) { refs.viewBtn.textContent = (bonds && box) ? 'Vista: tutto' : 'Vista: essenziale'; },
      message: function (t, bad) { refs.msg.textContent = t; refs.msg.className = 'msg' + (bad ? ' bad' : ''); },
      genomeText: function (t) { refs.text.value = t; },
      status: function (s) {
        refs.phase.textContent = 'Fase: ' + s.label + (s.paused ? ' (in pausa)' : '');
        refs.phase.className = 'phase p' + s.label;
        refs.seq.textContent = 'sequenza: ' + (s.seq || '—') + '   ·   cicli completi: ' + s.cycles;
        refs.metrics.textContent = 't ' + s.t.toFixed(1) + ' s · legami ' + s.bonds + ' · v media ' + s.meanSpeed.toFixed(2) +
          ' · carica media ' + s.meanCharge.toFixed(2) + ' · ' + s.fps.toFixed(0) + ' fps' +
          (typeof s.lit === 'number' ? ' · pixel accesi ' + s.lit : '');
      }
    };
  }

  L3.Panel = { build: build };
})();
