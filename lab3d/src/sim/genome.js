/* Lab3D — genome schema (pure).
 * Genes are grouped by planet and by level. Level-2 genes have a NEUTRAL value (no effect), so a
 * level-1 individual promoted to level 2 keeps exactly its behaviour (progressive search space).
 * validate() rejects unknown keys, non-finite numbers and out-of-range values (no silent clamping).
 */
(function () {
  'use strict';
  var L3 = (globalThis.L3 = globalThis.L3 || {});

  var VERSION = 'lab3d-genome/1';

  /* key, planet, level, min, max, default, neutral (L2 only), meaning */
  var GENES = [
    { key: 'sigma',   planet: 'Sole',     level: 1, min: 0,    max: 10,  def: 1.0,  desc: 'solar charge injection (energy/s) while slow' },
    { key: 'vS',      planet: 'Sole',     level: 1, min: 0.05, max: 5,   def: 0.7,  desc: 'speed above which the charge drains instead of growing' },
    { key: 'drain',   planet: 'Sole',     level: 1, min: 0,    max: 1,   def: 1.0,  desc: 'weight of the negative (draining) part of the charge rate when v > vS' },
    { key: 'qTh',     planet: 'Luna',     level: 1, min: 0.1,  max: 50,  def: 4.0,  desc: 'charge threshold that triggers a discharge' },
    { key: 'qBond',   planet: 'Venere',   level: 1, min: 0,    max: 1,   def: 0.5,  desc: 'charge (fraction of qTh) above which a particle attracts and captures' },
    { key: 'kRep',    planet: 'Marte',    level: 1, min: 5,    max: 200, def: 50,   desc: 'contact repulsion stiffness (d < 1)' },
    { key: 'eta',     planet: 'Marte',    level: 1, min: 0,    max: 10,  def: 1.0,  desc: 'fraction of the charge released as kinetic energy' },
    { key: 'kBond',   planet: 'Venere',   level: 1, min: 1,    max: 200, def: 30,   desc: 'bond spring stiffness (rest length 1)' },
    { key: 'rForm',   planet: 'Venere',   level: 1, min: 1.05, max: 3,   def: 1.8,  desc: 'capture distance for a new bond' },
    { key: 'vCap',    planet: 'Venere',   level: 1, min: 0.01, max: 5,   def: 0.6,  desc: 'max relative speed for a capture' },
    { key: 'kAtt',    planet: 'Venere',   level: 1, min: 0,    max: 5,   def: 0.3,  desc: 'weak attraction between UNBONDED pairs, 1 < d < rAtt' },
    { key: 'rAtt',    planet: 'Venere',   level: 1, min: 1.1,  max: 4,   def: 3.0,  desc: 'range of the weak attraction' },
    { key: 'gamma',   planet: 'Saturno',  level: 1, min: 0,    max: 10,  def: 0.8,  desc: 'friction rate (1/s)' },
    { key: 'mu',      planet: 'Mercurio', level: 2, min: 0,    max: 1,   def: 0,    neutral: 0,  desc: 'fraction of the charge passed to bonded neighbours at discharge' },
    { key: 'cBond',   planet: 'Saturno',  level: 2, min: 0,    max: 20,  def: 0,    neutral: 0,  desc: 'damping along the bond' },
    { key: 'valence', planet: 'Venere',   level: 2, min: 1,    max: 12,  def: 12,   neutral: 12, desc: 'max bonds per particle', integer: true },
    { key: 'sBreak',  planet: 'Venere',   level: 2, min: 1.1,  max: 10,  def: 10,   neutral: 10, desc: 'bond length that breaks the bond' },
    { key: 'sunFree', planet: 'Sole',     level: 2, min: 0,    max: 1,   def: 1,    neutral: 1,  desc: 'charge rate of an unbonded particle relative to a bonded one' }
  ];
  var BY_KEY = {};
  GENES.forEach(function (g) { BY_KEY[g.key] = g; });

  function defaults() {
    var o = {};
    GENES.forEach(function (g) { o[g.key] = g.def; });
    return o;
  }

  /* Throws on any problem; returns a fresh, complete gene object. */
  function validate(genes) {
    if (!genes || typeof genes !== 'object') { throw new Error('genome: genes must be an object'); }
    var out = {};
    Object.keys(genes).forEach(function (k) {
      if (!BY_KEY[k]) { throw new Error('genome: unknown gene "' + k + '"'); }
    });
    GENES.forEach(function (g) {
      var v = Object.prototype.hasOwnProperty.call(genes, g.key) ? genes[g.key] : (g.level > 1 ? g.neutral : undefined);
      if (typeof v !== 'number' || !isFinite(v)) { throw new Error('genome: gene "' + g.key + '" must be a finite number'); }
      if (v < g.min || v > g.max) { throw new Error('genome: gene "' + g.key + '"=' + v + ' outside [' + g.min + ',' + g.max + ']'); }
      if (g.integer && Math.round(v) !== v) { throw new Error('genome: gene "' + g.key + '" must be an integer'); }
      out[g.key] = v;
    });
    return out;
  }

  /* Random individual of the given level: level-1 genes uniform in range, higher levels at neutral. */
  function random(seed, idx, level) {
    var o = {};
    GENES.forEach(function (g, k) {
      if (g.level > level) { o[g.key] = g.level > 1 ? g.neutral : g.def; return; }
      var u = L3.Rng.unit(seed, 7919 + idx, k);
      var v = g.min + u * (g.max - g.min);
      o[g.key] = g.integer ? Math.round(v) : v;
    });
    return o;
  }

  function exportJSON(genes, meta) {
    return JSON.stringify({ format: VERSION, genes: validate(genes), meta: meta || {} }, null, 2);
  }
  function importJSON(text) {
    var o = JSON.parse(text);
    if (!o || o.format !== VERSION) { throw new Error('genome: unsupported format ' + (o && o.format)); }
    return { genes: validate(o.genes), meta: o.meta || {} };
  }

  /* Hand-tuned existence proof (cycle 015). C15B = C15A with kRep 200 (no interpenetration). */
  var PRESETS = {
    C15B: { sigma: 1, vS: 0.8, drain: 0, qTh: 4, qBond: 0.4, kRep: 200, eta: 3, kBond: 30, rForm: 1.5, vCap: 5,
      kAtt: 1, rAtt: 3, gamma: 0.5, mu: 0.8, cBond: 1, valence: 12, sBreak: 10, sunFree: 1 }
  };

  L3.Genome = { VERSION: VERSION, GENES: GENES, PRESETS: PRESETS, defaults: defaults, validate: validate, random: random,
    exportJSON: exportJSON, importJSON: importJSON };
})();
