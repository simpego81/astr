/* Particle Elements — parameter schema, defaults, validation (pure).
 * Single source of truth (D/AC-640): the UI, the JSON presets, the docs and the
 * tests all read this schema. No parameter is left as a magic number in the
 * simulation code; anything tunable lives here.
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  /* group: where it appears; phase=true => editable per phase (a keyframe field). */
  var SCHEMA = [
    { id: 'kRep', label: 'Repulsione corto raggio', unit: '', min: 0, max: 120, def: 24, group: 'forze', phase: true, desc: 'Rigidita del nucleo: impedisce la sovrapposizione.' },
    { id: 'kAtt', label: 'Attrazione (coesione)', unit: '', min: 0, max: 60, def: 6, group: 'forze', phase: true, desc: 'Tira i vicini verso la distanza r0; deve restare < 0.6*kRep.' },
    { id: 'noise', label: 'Agitazione termica', unit: '', min: 0, max: 30, def: 2, group: 'forze', phase: true, desc: 'Ampiezza del rumore gaussiano (seed deterministico).' },
    { id: 'damping', label: 'Smorzamento (viscosita)', unit: '1/s', min: 0, max: 12, def: 1, group: 'forze', phase: true, desc: 'Dissipa l\'energia cinetica: distinto dall\'attrazione.' },
    { id: 'flow', label: 'Forza di campo (flusso)', unit: '', min: 0, max: 12, def: 0, group: 'forze', phase: true, desc: 'Campo di flusso esplicito (Aria). Con 0 l\'Aria perde il flusso.' },
    { id: 'bondK', label: 'Rigidita del legame', unit: '', min: 0, max: 3600, def: 120, group: 'legami', phase: true, desc: 'Molla: F = -k (r - rest). Limite di stabilita 2/sqrt(dt).' },
    { id: 'bondForm', label: 'Probabilita di formazione', unit: '1/s', min: 0, max: 60, def: 6, group: 'legami', phase: true, desc: 'Tasso di creazione quando due particelle sono vicine e lente.' },
    { id: 'bondBreak', label: 'Soglia di rottura (strain)', unit: '', min: 0.02, max: 2, def: 0.5, group: 'legami', phase: true, desc: 'Deformazione a cui il legame cede: |r-rest|/rest.' },
    { id: 'stressRate', label: 'Accumulo energia interna', unit: '1/s', min: 0, max: 5, def: 0, group: 'energia', phase: true, desc: 'S1: velocita di carica della variabile activation.' },
    { id: 'stressDecay', label: 'Decadimento energia interna', unit: '1/s', min: 0, max: 5, def: 0.1, group: 'energia', phase: true, desc: 'S1: rilassamento dell\'activation.' },
    { id: 'actuator', label: 'Accorciamento del riposo', unit: '1/s', min: 0, max: 2, def: 0, group: 'energia', phase: true, desc: 'S3: il riposo dei legami si accorcia: l\'energia elastica cresce davvero.' },
    { id: 'fatigue', label: 'Tasso di fatica', unit: '1/s', min: 0, max: 5, def: 0, group: 'energia', phase: true, desc: 'S4: danno cumulativo proporzionale a |strain|*dt.' },
    { id: 'fatigueBreak', label: 'Soglia di fatica', unit: '', min: 0.05, max: 20, def: 4, group: 'energia', phase: true, desc: 'S4: fatica a cui il legame cede.' },
    { id: 'activationBreak', label: 'Soglia di attivazione', unit: '', min: 0.1, max: 1, def: 0.8, group: 'energia', phase: true, desc: 'S1: energia interna a cui un legame gia sollecitato cede.' },

    { id: 'count', label: 'Numero di particelle', unit: '', min: 50, max: 4000, def: 500, group: 'simulazione', phase: false, desc: 'Richiede un riavvio per avere effetto.' },
    { id: 'seed', label: 'Seed', unit: '', min: 1, max: 1000000, def: 1, group: 'simulazione', phase: false, desc: 'Seme del generatore deterministico; richiede un riavvio.' },
    { id: 'fieldW', label: 'Larghezza campo', unit: '', min: 20, max: 120, def: 48, group: 'simulazione', phase: false, desc: 'Dominio in unita di mondo; richiede un riavvio.' },
    { id: 'fieldH', label: 'Altezza campo', unit: '', min: 12, max: 80, def: 27, group: 'simulazione', phase: false, desc: 'Dominio in unita di mondo; richiede un riavvio.' },
    { id: 'r0', label: 'Distanza preferita', unit: '', min: 0.4, max: 4, def: 1.2, group: 'simulazione', phase: false, desc: 'Distanza di equilibrio tra le particelle; richiede un riavvio.' },
    { id: 'rc', label: 'Raggio di interazione', unit: '', min: 0.8, max: 8, def: 3.5, group: 'simulazione', phase: false, desc: 'Oltre questa distanza la coppia non interagisce; richiede un riavvio.' },
    { id: 'maxBonds', label: 'Max legami per particella', unit: '', min: 1, max: 12, def: 6, group: 'simulazione', phase: false, desc: 'Tetto di coordinazione; richiede un riavvio.' },
    { id: 'cooldown', label: 'Raffreddamento anti-sfarfallio', unit: 's', min: 0, max: 3, def: 0.6, group: 'simulazione', phase: false, desc: 'Una coppia non si rilega entro questo tempo da una rottura; richiede un riavvio.' },
    { id: 'rForm', label: 'Raggio di formazione legame', unit: '', min: 0.4, max: 6, def: 2.0, group: 'simulazione', phase: false, desc: 'Distanza sotto cui un legame puo nascere; richiede un riavvio.' },
    { id: 'simSpeed', label: 'Velocita simulazione', unit: 'x', min: 0.1, max: 4, def: 1, group: 'simulazione', phase: false, desc: 'Moltiplicatore del tempo simulato per secondo reale.' },
    { id: 'wallK', label: 'Forza delle pareti morbide', unit: '', min: 0, max: 400, def: 60, group: 'simulazione', phase: false, desc: 'Richiamo verso linterno vicino al bordo: evita che le particelle si accumulino sulle pareti.' },
    { id: 'wallMargin', label: 'Margine delle pareti', unit: '', min: 0.5, max: 12, def: 3, group: 'simulazione', phase: false, desc: 'Spessore della zona di richiamo lungo il bordo.' }
  ];
  var BY_ID = {};
  SCHEMA.forEach(function (p) { BY_ID[p.id] = p; });

  var PHASE_IDS = ['kRep', 'kAtt', 'noise', 'damping', 'flow', 'bondK', 'bondForm', 'bondBreak', 'stressRate', 'stressDecay', 'actuator', 'fatigue', 'fatigueBreak', 'activationBreak'];

  /* M0-09 / D-808: integrator stability bound (a numerical tolerance, A5). */
  var STABILITY_LIMIT = 2, STABILITY_MARGIN = 0.95;

  /* Default keyframes per phase. Fire = repulsion, no cohesion, no bonds.
   * Earth = cooling, cohesion, bonds form. Air = flow, elastic bonds.
   * Water = near-frozen ordered network + energy charging (chosen rupture model).
   *
   * Cycle 011 (M1), AIR + EARTH keyframe experiments (BOTH REVERTED): during
   * V2.2 both keyframes were re-tuned (earth: slow formation bondForm 5 /
   * bondBreak 0.35 to keep condensation ongoing; air: sub-percolation churning
   * groups kAtt 5 / noise 1.4 / damping 2.2 / flow 10 / bondK 25 / bondForm 2 /
   * bondBreak 0.2) to expose each phase's canonical DYNAMICS — and both were
   * then REVERTED to the historical values below. Reason (reproduced across
   * ~15 variants): without a saturated bond network the attraction free-fall
   * penetrates the soft core (rattle regime: overlap up to 89%, meanNN 0.16
   * at 12 s), and a moderate exclusion core is NOT integrable at dt=1/240
   * (two documented rejections in forces.js). Those measurements were taken
   * with the INVERTED pair-force sign (fixed in cycle 013).
   *
   * Cycle 014 (C1 of cycle 013): with the CORRECT sign, the collapse comes from
   * the long-range pair attraction (ablation: kAtt=0 -> network open; bondK=0 &
   * form=0 & kAtt>0 -> still collapse). The core is reworked by enabling the
   * exclusion core (EXCL_CORE=10, forces.js) AND scaling cohesion x0.25 here:
   * earth kAtt 12->3, air 6->1.5, water 12->3. This returns the three sim metrics
   * (meanNN, overlap, pinning) inside threshold with the thresholds UNCHANGED, on
   * 5 selection + 3 reserved seeds. The cycle-010 visual defects (Air reads as a
   * frozen network) and the terra/acqua regimes (0/3) remain OPEN (cycle-013
   * conditions C5/C6): the reduced cohesion does not create order. The V2.2
   * validation Regista uses its own DECLARED keyframes (lab/tools/detect.mjs). */
  function defaultPhases() {
    return {
      fire:  { kRep: 24, kAtt: 0,  noise: 6,   damping: 0.4, flow: 0,    bondK: 120, bondForm: 0,  bondBreak: 0.12, stressRate: 0,    stressDecay: 0.5,  actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 },
      earth: { kRep: 24, kAtt: 3,  noise: 0.8, damping: 3.0, flow: 0,    bondK: 120, bondForm: 14, bondBreak: 0.5,  stressRate: 0,    stressDecay: 0.5,  actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 },
      air:   { kRep: 24, kAtt: 1.5, noise: 1.6, damping: 0.8, flow: 6,    bondK: 40,  bondForm: 5,  bondBreak: 0.7,  stressRate: 0,    stressDecay: 0.3,  actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 },
      water: { kRep: 24, kAtt: 3,  noise: 0,    damping: 6.0, flow: 0.15, bondK: 200, bondForm: 24, bondBreak: 0.5,  stressRate: 0.07, stressDecay: 0,    actuator: 0, fatigue: 0, fatigueBreak: 4, activationBreak: 0.8 }
    };
  }

  function defaults() {
    var c = {
      schema: 'particle-elements/v1',
      engineVersion: '1.0.0',
      model: 'C',          /* A | B | C */
      rupture: 'S1',       /* S1 activation | S2 elastic | S3 actuator | S4 fatigue */
      schedule: { order: ['fire', 'earth', 'air', 'water'], duration: { fire: 8, earth: 12, air: 12, water: 14 }, transition: 4, mode: 'timeline' },
      phases: defaultPhases(),
      /* Cycle 011 (M2): heterogeneous population. mode 'dist' = per-particle
       * multipliers from the declared distributions; 'legacy' = all 1 (the
       * pre-cycle-011 engine). seed undefined = follow the engine seed. */
      population: {
        mode: 'dist',
        seed: undefined,
        properties: JSON.parse(JSON.stringify(PE.Population.DEFAULT_PROPERTIES)),
        corr: JSON.parse(JSON.stringify(PE.Population.DEFAULT_CORR))
      },
      view: { mode: 'bonds', palette: 'spec' }
    };
    SCHEMA.forEach(function (p) { if (!p.phase) { c[p.id] = p.def; } });
    return c;
  }

  function clampTo(param, v) { return Math.min(param.max, Math.max(param.min, v)); }

  /* Validate a candidate config against the schema. Returns {ok, config, errors[]}. */
  function validate(raw) {
    var errors = [];
    if (!raw || typeof raw !== 'object') { return { ok: false, config: null, errors: ['config non e un oggetto'] }; }
    if (raw.schema !== 'particle-elements/v1') { errors.push('schema non riconosciuto: ' + raw.schema); }
    var c = defaults();
    if (typeof raw.engineVersion === 'string') { c.engineVersion = raw.engineVersion; }
    if (raw.model === 'A' || raw.model === 'B' || raw.model === 'C') { c.model = raw.model; }
    if (raw.rupture === 'S1' || raw.rupture === 'S2' || raw.rupture === 'S3' || raw.rupture === 'S4') { c.rupture = raw.rupture; }
    if (raw.schedule && typeof raw.schedule === 'object') {
      var s = raw.schedule;
      if (Array.isArray(s.order) && s.order.length === 4 && s.order.every(function (n) { return ['fire', 'earth', 'air', 'water'].indexOf(n) >= 0; })) { c.schedule.order = s.order.slice(); }
      if (s.duration) { ['fire', 'earth', 'air', 'water'].forEach(function (n) { if (Number.isFinite(s.duration[n]) && s.duration[n] > 0) { c.schedule.duration[n] = Math.min(120, s.duration[n]); } }); }
      if (Number.isFinite(s.transition) && s.transition >= 0) { c.schedule.transition = Math.min(30, s.transition); }
      if (s.mode === 'timeline') { c.schedule.mode = s.mode; }
      else if (s.mode === 'adaptive') { errors.push('modalita adaptive rimossa (M0-08): usare timeline'); }
      else if (s.mode !== undefined) { errors.push('modalita sconosciuta: ' + s.mode); }
      /* M0-09: the order must be a permutation (no duplicates) */
      if (Array.isArray(s.order)) {
        var seen = {}, dup = false;
        s.order.forEach(function (nm) { if (seen[nm]) { dup = true; } seen[nm] = true; });
        if (dup) { errors.push('schedule.order contiene duplicati'); }
      }
    }
    SCHEMA.forEach(function (p) {
      if (!p.phase) { if (Number.isFinite(raw[p.id])) { c[p.id] = clampTo(p, raw[p.id]); } }
    });
    if (raw.phases && typeof raw.phases === 'object') {
      Object.keys(c.phases).forEach(function (name) {
        var src = raw.phases[name];
        if (!src) { return; }
        PHASE_IDS.forEach(function (id) {
          if (Number.isFinite(src[id])) { c.phases[name][id] = clampTo(BY_ID[id], src[id]); }
        });
      });
    }
    /* cross constraints (AC-643 / M0-09) */
    Object.keys(c.phases).forEach(function (name) {
      var k = c.phases[name];
      /* M0-09 / D-807: anti-collapse WITHOUT the kRep>0 exception. With kRep=0 the
       * only safe attraction is 0. Applies to each phase (the worst case is the
       * phase itself; with a population it will be min rep vs max att). */
      if (k.kAtt >= 0.6 * k.kRep && !(k.kRep === 0 && k.kAtt === 0)) {
        errors.push('fase ' + name + ': kAtt (' + k.kAtt + ') deve essere < 0.6*kRep (' + (0.6 * k.kRep).toFixed(1) + ')');
      }
    });
    /* Cycle 011 (M2): population distributions — validated, merged with defaults
     * (a partial population object is legal: the params suite builds one). */
    c.population = validatePopulation(raw.population, errors);
    /* Cycle 012 (G-M1b): optional planetary mode. Absent → legacy (no key). */
    c.planets = validatePlanets(raw.planets, errors);
    /* M0-09 / D-808: integrator stability on the worst case. omega = sqrt(k/m);
     * the method is stable for omega*dt < 2. We reject at a declared numerical
     * margin (A5: a tolerance, not a project threshold). With a population the
     * worst case uses the DECLARED minimum mass (dist) or 1 (legacy). */
    var maxK = 0, i2;
    Object.keys(c.phases).forEach(function (name) { if (c.phases[name].bondK > maxK) { maxK = c.phases[name].bondK; } });
    /* Cycle 012: the planetary modulation multiplies the base strengths by up
     * to exp(L). The stability and repulsion-budget checks must use the
     * ENVELOPE, not the declared maxima (Destroyer c2). */
    var envUp = c.planets ? Math.exp(c.planets.L) : 1;
    if (c.planets) { maxK *= envUp; }
    var minM = c.population.mode === 'dist' ? c.population.properties.mass.min : 1;
    if (minM <= 0) { errors.push('massa minima non positiva: ' + minM); }
    else {
      var omega = Math.sqrt(maxK / minM), wdt = omega * PE.Engine.getDt();
      if (wdt >= STABILITY_LIMIT * STABILITY_MARGIN) {
        errors.push('stabilita: omega_max*dt = ' + wdt.toFixed(3) + ' >= ' + (STABILITY_LIMIT * STABILITY_MARGIN).toFixed(2) + ' (limite ' + STABILITY_LIMIT + ' con margine ' + STABILITY_MARGIN + ')');
      }
    }
    /* Cycle 011 (D-813): worst-case short-range repulsion. The soft core reaches
     * Q_ij at r=0; the per-step velocity kick Q/m·dt must stay far below the
     * VMAX clamp so the clamp cannot become the hidden integrator. Declared
     * budget: Q_max/m_min·dt <= 4 (at dt=1/240 that is Q/m <= 960). */
    if (c.population.mode === 'dist') {
      var maxRep = 0;
      Object.keys(c.phases).forEach(function (name) { if (c.phases[name].kRep > maxRep) { maxRep = c.phases[name].kRep; } });
      var kick = maxRep * c.population.properties.repM.max / c.population.properties.mass.min * PE.Engine.getDt();
      if (c.planets) { kick *= envUp; }
      if (kick > 4) { errors.push('stabilita repulsione: Q_max/m_min*dt = ' + kick.toFixed(2) + ' > 4 (riduci repM.max o alza mass.min)'); }
    }
    if (c.schedule.transition > Math.min(c.schedule.duration.fire, c.schedule.duration.earth, c.schedule.duration.air, c.schedule.duration.water)) {
      errors.push('la transizione (' + c.schedule.transition + 's) non puo superare la durata della fase piu corta');
    }
    if (c.rForm < c.r0) { errors.push('rForm (' + c.rForm + ') deve essere >= r0 (' + c.r0 + ')'); }
    /* M0-09: cells must reach the formation radius; else a pair can form a bond
     * outside the neighbour scan. */
    if (c.rForm > c.rc) { errors.push('rForm (' + c.rForm + ') deve essere <= rc (' + c.rc + ')'); }
    return { ok: errors.length === 0, config: c, errors: errors };
  }

  /* M0-09 / AC-808: the #selftest&t= parameter must be bounded. A declared limit
   * prevents an unbounded simulated-time loop from a hand-edited URL. */
  var SELFTEST_MAX_SECONDS = 600;
  function validateSelftestTime(t) {
    if (t === undefined || t === null || t === '') { return { ok: true, seconds: 46 }; }
    var v = Number(t);
    if (!Number.isFinite(v) || v <= 0) { return { ok: false, seconds: 46, error: 't non numerico o non positivo' }; }
    if (v > SELFTEST_MAX_SECONDS) { return { ok: false, seconds: SELFTEST_MAX_SECONDS, error: 't (' + v + 's) oltre il limite ' + SELFTEST_MAX_SECONDS + 's' }; }
    return { ok: true, seconds: v };
  }

  /* Cycle 011 (M2): validate/merge the population spec. Partial input is legal
   * (unknown keys dropped, every field clamped/checked). Q1/Q3 of the UX check:
   * no impossible distribution can survive into the config. */
  function validatePopulation(raw, errors) {
    var d = defaults().population;
    var out = { mode: d.mode, seed: undefined, properties: {}, corr: {} };
    var hasRaw = raw && typeof raw === 'object';
    if (hasRaw) {
      if (raw.mode === 'legacy' || raw.mode === 'dist') { out.mode = raw.mode; }
      else if (raw.mode !== undefined) { errors.push('population.mode sconosciuto: ' + raw.mode); }
      if (Number.isFinite(raw.seed)) { out.seed = Math.min(1000000, Math.max(1, Math.round(raw.seed))); }
    }
    var src = hasRaw && raw.properties && typeof raw.properties === 'object' ? raw.properties : {};
    PE.Population.ORDER.forEach(function (name) {
      var def = d.properties[name], s = src[name] && typeof src[name] === 'object' ? src[name] : {};
      var spec = { shape: def.shape, mean: def.mean, sd: def.sd, min: def.min, max: def.max };
      if (PE.Population.SHAPES.indexOf(s.shape) >= 0) { spec.shape = s.shape; }
      else if (s.shape !== undefined) { errors.push('population.properties.' + name + '.shape sconosciuta: ' + s.shape); }
      ['mean', 'sd', 'min', 'max'].forEach(function (f) {
        if (Number.isFinite(s[f])) {
          var lim = f === 'mean' || f === 'sd' ? [0, 100] : [0.01, 100];
          spec[f] = Math.min(lim[1], Math.max(lim[0], s[f]));
        }
      });
      if (spec.sd < 0) { spec.sd = 0; }
      if (spec.min >= spec.max) { errors.push('population.properties.' + name + ': min (' + spec.min + ') deve essere < max (' + spec.max + ')'); spec.max = spec.min + 0.01; }
      if (name === 'mass' && spec.min <= 0) { errors.push('population.properties.mass.min deve essere > 0'); }
      if (name === 'rhoM' && spec.max > 1) { spec.max = 1; }  /* per-pair radius cannot exceed the grid's rc */
      out.properties[name] = spec;
    });
    if (hasRaw && raw.corr && typeof raw.corr === 'object') {
      Object.keys(raw.corr).forEach(function (key) {
        var parts = key.split('-');
        if (parts.length === 2 && PE.Population.ORDER.indexOf(parts[0]) >= 0 && PE.Population.ORDER.indexOf(parts[1]) >= 0) {
          var v = Number(raw.corr[key]);
          if (Number.isFinite(v)) { out.corr[key] = Math.max(-0.9, Math.min(0.9, v)); }
        } else { errors.push('population.corr chiave sconosciuta: ' + key); }
      });
    }
    return out;
  }

  /* Cycle 012 (G-M1b): validate/merge the optional planetary block. Absent →
   * null (legacy). Unknown keys are dropped; L bounds the log-clamp; kappa ∈
   * [0,1]; refresh ≥ 1; periods positive and bounded; shapes from the list. */
  function validatePlanets(raw, errors) {
    if (raw === undefined || raw === null) { return null; }
    if (typeof raw !== 'object') { errors.push('planets non e un oggetto'); return null; }
    var PLAN = PE.Planets.PLANETS, SH = PE.Planets.SHAPES;
    var out = { L: 1.0, kappa: 0.25, refresh: 8, kM: 0, kT: 0, sens: { sd: 0.3, min: 0.1, max: 2.5 }, planets: {} };
    if (Number.isFinite(raw.L)) { out.L = Math.min(1.5, Math.max(0.05, raw.L)); }
    if (Number.isFinite(raw.kappa)) { out.kappa = Math.min(1, Math.max(0, raw.kappa)); }
    if (Number.isFinite(raw.refresh)) { out.refresh = Math.min(64, Math.max(1, Math.round(raw.refresh))); }
    if (Number.isFinite(raw.kM)) { out.kM = Math.min(200, Math.max(0, raw.kM)); }
    if (Number.isFinite(raw.kT)) { out.kT = Math.min(200, Math.max(0, raw.kT)); }
    if (raw.sens && typeof raw.sens === 'object') {
      ['sd', 'min', 'max'].forEach(function (f) { if (Number.isFinite(raw.sens[f])) { out.sens[f] = Math.min(10, Math.max(0, raw.sens[f])); } });
      if (out.sens.min >= out.sens.max) { errors.push('planets.sens: min deve essere < max'); out.sens.max = out.sens.min + 0.1; }
    }
    for (var q = 0; q < PLAN.length; q++) {
      var name = PLAN[q], src = (raw.planets && raw.planets[name]) || {};
      var def = PE.Planets.DEF[name];
      var p = { T: def.T, shape: def.shape, A: def.A };
      if (Number.isFinite(src.T)) { p.T = Math.min(3600, Math.max(0.5, src.T)); }
      if (Number.isFinite(src.A)) { p.A = Math.min(3, Math.max(0, src.A)); }
      if (SH.indexOf(src.shape) >= 0) { p.shape = src.shape; }
      else if (src.shape !== undefined) { errors.push('planets.' + name + '.shape sconosciuta: ' + src.shape); }
      out.planets[name] = p;
    }
    return out;
  }

  function phaseIds() { return PHASE_IDS.slice(); }

  PE.Params = { SCHEMA: SCHEMA, BY_ID: BY_ID, PHASE_IDS: PHASE_IDS, defaults: defaults, defaultPhases: defaultPhases, validate: validate, clampTo: clampTo, validateSelftestTime: validateSelftestTime, SELFTEST_MAX_SECONDS: SELFTEST_MAX_SECONDS, STABILITY_LIMIT: STABILITY_LIMIT, STABILITY_MARGIN: STABILITY_MARGIN, POP_ORDER: PE.Population.ORDER, POP_SHAPES: PE.Population.SHAPES };
})();