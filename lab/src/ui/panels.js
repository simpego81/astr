/* Particle Elements — controls, generated from the parameter schema (AC-640).
 * Nothing here hardcodes a parameter: every slider is created from PE.Params.SCHEMA,
 * so the UI, the JSON presets and the docs stay in step by construction.
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  function slider(container, def, get, set) {
    var row = document.createElement('div'); row.className = 'row';
    var label = document.createElement('label'); label.textContent = def.label;
    var input = document.createElement('input');
    input.type = 'range'; input.min = def.min; input.max = def.max;
    input.step = (def.max - def.min) / 200; input.value = get();
    var val = document.createElement('span'); val.className = 'val'; val.textContent = fmt(get());
    var eff = document.createElement('span'); eff.className = 'eff'; eff.title = 'Valore effettivo corrente'; eff.textContent = '';
    input.addEventListener('input', function () { set(Number(input.value)); val.textContent = fmt(get()); });
    row.appendChild(label); row.appendChild(input); row.appendChild(val); row.appendChild(eff);
    row.title = def.desc || '';
    container.appendChild(row);
    return { def: def, eff: eff, val: val, input: input };
  }
  function fmt(v) { return (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(2)); }

  function buildSimControls(container, config, onChange) {
    container.textContent = '';
    var rows = [];
    PE.Params.SCHEMA.forEach(function (def) {
      if (def.phase || def.group !== 'simulazione') { return; }
      rows.push(slider(container, def, function () { return config[def.id]; }, function (v) { config[def.id] = v; onChange(def.id, v); }));
    });
    return rows;
  }

  function buildPhaseParams(container, config, phaseName, onChange) {
    container.textContent = '';
    var rows = [];
    PE.Params.SCHEMA.forEach(function (def) {
      if (!def.phase) { return; }
      rows.push(slider(container, def, function () { return config.phases[phaseName][def.id]; }, function (v) { config.phases[phaseName][def.id] = v; onChange(phaseName, def.id, v); }));
    });
    return rows;
  }

  function buildPhaseControls(container, config) {
    container.textContent = '';
    var names = { fire: 'Fuoco', earth: 'Terra', air: 'Aria', water: 'Acqua' };
    var rows = [];
    config.schedule.order.forEach(function (name) {
      var row = document.createElement('div'); row.className = 'row';
      var label = document.createElement('label'); label.textContent = 'Durata ' + names[name];
      var input = document.createElement('input'); input.type = 'range'; input.min = 2; input.max = 40; input.step = 0.5;
      input.value = config.schedule.duration[name];
      var val = document.createElement('span'); val.className = 'val'; val.textContent = input.value + 's';
      input.addEventListener('input', function () { config.schedule.duration[name] = Number(input.value); val.textContent = input.value + 's'; });
      row.appendChild(label); row.appendChild(input); row.appendChild(val);
      container.appendChild(row); rows.push(row);
    });
    var trow = document.createElement('div'); trow.className = 'row';
    var tl = document.createElement('label'); tl.textContent = 'Durata transizione';
    var ti = document.createElement('input'); ti.type = 'range'; ti.min = 0; ti.max = 12; ti.step = 0.5; ti.value = config.schedule.transition;
    var tv = document.createElement('span'); tv.className = 'val'; tv.textContent = ti.value + 's';
    ti.addEventListener('input', function () { config.schedule.transition = Number(ti.value); tv.textContent = ti.value + 's'; });
    trow.appendChild(tl); trow.appendChild(ti); trow.appendChild(tv); container.appendChild(trow);
    return rows;
  }

  /* Cycle 011 (M2): the population-distribution panel. Everything is created
   * from PE.Population.ORDER / SHAPES (no hardcoded parameter); the inputs only
   * write into config.population and NOTHING is applied until the caller
   * validates the whole config and restarts (UX Q1/Q3: no impossible
   * distribution can reach the engine). */
  var POP_LABELS = { mass: 'Massa', attM: 'Attrazione individuale', repM: 'Repulsione individuale', rhoM: 'Raggio d\'interazione', bondPM: 'Propensione al legame', breakTM: 'Soglia di rottura' };
  var POP_RANGES = { mean: [0.2, 3, 0.01], sd: [0, 1, 0.01] };

  function buildPopulationPanel(container, config, onApply, statsProvider) {
    container.textContent = '';
    var rows = {};
    var modeRow = document.createElement('div'); modeRow.className = 'row';
    var modeLbl = document.createElement('label'); modeLbl.textContent = 'Popolazione';
    var modeSel = document.createElement('select');
    ['dist', 'legacy'].forEach(function (m) {
      var o = document.createElement('option'); o.value = m;
      o.textContent = m === 'dist' ? 'Eterogenea (distribuzioni)' : 'Omogenea (legacy)';
      modeSel.appendChild(o);
    });
    modeSel.value = config.population.mode;
    modeSel.addEventListener('change', function () { config.population.mode = modeSel.value; });
    modeRow.appendChild(modeLbl); modeRow.appendChild(modeSel);
    modeRow.title = 'Eterogenea: le proprietà individuali seguono le distribuzioni dichiarate (integrazione §3). Legacy: comportamento pre-ciclo-011.';
    container.appendChild(modeRow);

    PE.Params.POP_ORDER.forEach(function (name) {
      var spec = config.population.properties[name];
      var head = document.createElement('div'); head.className = 'row pop-head';
      var hl = document.createElement('label'); hl.textContent = POP_LABELS[name] || name;
      head.appendChild(hl);
      var shape = document.createElement('select');
      PE.Params.POP_SHAPES.forEach(function (sh) {
        var o = document.createElement('option'); o.value = sh; o.textContent = sh;
        shape.appendChild(o);
      });
      shape.value = spec.shape;
      shape.addEventListener('change', function () { spec.shape = shape.value; });
      head.appendChild(shape);
      container.appendChild(head);
      ['mean', 'sd'].forEach(function (f) {
        var r = POP_RANGES[f];
        var row = document.createElement('div'); row.className = 'row';
        var lab = document.createElement('label'); lab.textContent = f === 'mean' ? 'media' : 'dev. standard';
        var input = document.createElement('input'); input.type = 'range';
        input.min = r[0]; input.max = r[1]; input.step = r[2]; input.value = spec[f];
        var val = document.createElement('span'); val.className = 'val'; val.textContent = fmt(spec[f]);
        input.addEventListener('input', function () { spec[f] = Number(input.value); val.textContent = fmt(spec[f]); });
        row.appendChild(lab); row.appendChild(input); row.appendChild(val);
        container.appendChild(row);
        (rows[name] || (rows[name] = {}))[f] = input;
      });
    });

    var seedRow = document.createElement('div'); seedRow.className = 'row';
    var sl = document.createElement('label'); sl.textContent = 'Seed popolazione';
    var si = document.createElement('input'); si.type = 'range'; si.min = 1; si.max = 100000; si.step = 1;
    si.value = config.population.seed === undefined ? config.seed : config.population.seed;
    var sv = document.createElement('span'); sv.className = 'val'; sv.textContent = si.value;
    si.addEventListener('input', function () { config.population.seed = Number(si.value); sv.textContent = si.value; });
    sl.title = 'Seme indipendente per la popolazione (vuoto = segue il seed della simulazione).';
    seedRow.appendChild(sl); seedRow.appendChild(si); seedRow.appendChild(sv);
    container.appendChild(seedRow);

    var btn = document.createElement('button'); btn.type = 'button'; btn.textContent = 'Rigenera popolazione';
    btn.addEventListener('click', function () { onApply(); });
    container.appendChild(btn);

    var stats = document.createElement('div'); stats.id = 'popStats'; stats.className = 'small';
    container.appendChild(stats);
    if (statsProvider) { statsProvider(stats); }
    return { rows: rows, stats: stats };
  }

  PE.Panels = { buildSimControls: buildSimControls, buildPhaseParams: buildPhaseParams, buildPhaseControls: buildPhaseControls, buildPopulationPanel: buildPopulationPanel, fmt: fmt };
})();