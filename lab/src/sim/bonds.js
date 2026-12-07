/* Particle Elements — bond pool (pure).
 * Fixed-capacity Structure-of-Arrays pool (indices, not objects) + a Map from
 * pair key to slot, + per-particle adjacency with a hard degree cap.
 * Lifecycle: form (hysteresis r < rForm, age 0), age up, reinforce/weaken,
 * break (strain over a threshold, or the rupture model's state variable).
 *
 * M0-04: the swap-remove iterates ONE declared field list (`FIELDS`), so a field
 * added to the pool is copied on removal by construction. lab/tests/registry.test.mjs
 * reflects over the typed arrays here and fails if one is not in the registry.
 *
 * M0-03: the cooldown is a RESIDUAL TIME (seconds left), decayed every sub-step,
 * not an absolute instant (`until`). A saved/restored state therefore carries no
 * hidden clock: the cooldown is state like any other (D-804).
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  function Bonds(capacity, n, cooldownSlots) {
    this.cap = capacity;
    this.n = 0;
    this.particleCount = n;
    /* The single declared field list: every per-slot field, so swap-remove and
     * the registry can never disagree. */
    this.fields = ['a', 'b', 'age', 'rest', 'strain', 'fatigue', 'strength'];
    this.a = new Int32Array(capacity);
    this.b = new Int32Array(capacity);
    this.age = new Float64Array(capacity);
    this.rest = new Float64Array(capacity);
    this.strain = new Float64Array(capacity);
    this.fatigue = new Float64Array(capacity);
    this.strength = new Float64Array(capacity);
    this.index = new Map();
    this.adj = new Array(n);
    var i;
    for (i = 0; i < n; i++) { this.adj[i] = []; }
    /* cooldown: per particle, a small ring of {partner, remaining seconds} */
    this.cdSlots = cooldownSlots || 4;
    this.cdPartner = new Array(n);
    this.cdUntil = new Array(n);
    for (i = 0; i < n; i++) { this.cdPartner[i] = new Int32Array(this.cdSlots).fill(-1); this.cdUntil[i] = new Float64Array(this.cdSlots); }
    this.formed = 0;
    this.broken = 0;
    this.brokenByCause = { strain: 0, activation: 0, fatigue: 0 };
  }
  Bonds.prototype.key = function (i, j) { return i < j ? i * 100000 + j : j * 100000 + i; };
  Bonds.prototype.has = function (i, j) { return this.index.has(this.key(i, j)); };

  /* Cooldown deadline is now expressed as REMAINING seconds; O(N·slots) decay. */
  Bonds.prototype.decayCooldown = function (dt) {
    var n = this.particleCount, slots = this.cdSlots, partners = this.cdPartner, until = this.cdUntil;
    for (var i = 0; i < n; i++) {
      var u = until[i];
      for (var k = 0; k < slots; k++) { if (u[k] > 0) { u[k] -= dt; if (u[k] < 0) { u[k] = 0; } } }
    }
  };
  Bonds.prototype.cooldownBlocks = function (i, j) {
    var p = this.cdPartner[i], u = this.cdUntil[i];
    for (var k = 0; k < this.cdSlots; k++) { if (p[k] === j && u[k] > 0) { return true; } }
    return false;
  };
  Bonds.prototype.noteCooldown = function (i, j, seconds) {
    var p = this.cdPartner[i], u = this.cdUntil[i], slot = 0;
    for (var k = 1; k < this.cdSlots; k++) { if (u[k] < u[slot]) { slot = k; } }
    p[slot] = j; u[slot] = seconds;
  };
  Bonds.prototype.canAdd = function (i, j, maxDeg) {
    return this.n < this.cap && this.index.get(this.key(i, j)) === undefined &&
      this.adj[i].length < maxDeg && this.adj[j].length < maxDeg &&
      !this.cooldownBlocks(i, j) && !this.cooldownBlocks(j, i);
  };
  Bonds.prototype.add = function (i, j, rest) {
    var s = this.n++;
    this.a[s] = i; this.b[s] = j; this.age[s] = 0; this.rest[s] = rest;
    this.strain[s] = 0; this.fatigue[s] = 0; this.strength[s] = 1;
    this.index.set(this.key(i, j), s);
    this.adj[i].push(j); this.adj[j].push(i);
    this.formed++;
    return s;
  };
  /* Returns [i, j] if it removed something, else null. `cooldown` is the residual
   * time (seconds) the pair must wait before it can re-form. */
  Bonds.prototype.remove = function (k, cooldown) {
    var s = this.index.get(k);
    if (s === undefined) { return null; }
    var i = this.a[s], j = this.b[s];
    this.adj[i].splice(this.adj[i].indexOf(j), 1);
    this.adj[j].splice(this.adj[j].indexOf(i), 1);
    this.index.delete(k);
    if (cooldown !== undefined) { this.noteCooldown(i, j, cooldown); this.noteCooldown(j, i, cooldown); }
    var last = --this.n;
    if (s !== last) {
      /* swap the last slot into the freed one — ONE field list (M0-04) */
      var fields = this.fields;
      for (var f = 0; f < fields.length; f++) { this[fields[f]][s] = this[fields[f]][last]; }
      this.index.set(this.key(this.a[s], this.b[s]), s);
    }
    this.broken++;
    return [i, j];
  };

  PE.Bonds = Bonds;
})();