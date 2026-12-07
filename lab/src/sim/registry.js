/* Particle Elements — state-field registry (pure).
 *
 * Single declared list of every state field that must enter the determinism hash
 * (AC-801 / M0-01). A field is either:
 *   - state   : true physical/state data, folded into the hash at its LIVE length
 *               (a typed array may be allocated with a larger capacity than the
 *               number of live elements, e.g. the bond pool);
 *   - derived : recomputed every step from the state (forces, spatial index,
 *               adjacency). Verified for coherence, NOT folded into the hash.
 *
 * The registry is authoritative: lab/tests/registry.test.mjs reflects over the
 * own typed-array properties of Engine and Bonds and FAILS if any typed array is
 * not declared here. Adding a state array without registering it is therefore a
 * test failure, not a silent gap (the cycle-006 missing-state-fields defect).
 *
 * Nested state (bond cooldown rings, stored as arrays of typed arrays) is declared
 * separately in `bondsNested` with its own live length (per particle).
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  var Registry = {
    /* Engine — flat Float64Array fields sized n. Cycle 011 (M2): the population
     * property multipliers are STATE (generated once per reset, folded into the
     * hash — the population is part of the determinism contract). */
    engineState: ['x', 'y', 'vx', 'vy', 'stress', 'energy', 'susc', 'mass', 'attM', 'repM', 'rhoM', 'bondPM', 'breakTM'],
    /* Cycle 012 (G-M1b): effective (planetary) multiplier arrays — DERIVED
     * (recomputed every `refresh` substeps from the planetary state; not hashed).
     * In legacy mode repE===repM and rhoE===rhoM (aliased) and attS holds
     * sqrt(attM), so pairCoeffs produces bit-identical values (AC-1202). */
    engineDerived: ['ax', 'ay', 'attS', 'bondPS', 'repE', 'rhoE', 'repEP', 'rhoEP', 'attSP', 'formE', 'breakE', 'dampE', 'noiseE', 'stressE', 'formS'],
    engineAll: ['x', 'y', 'vx', 'vy', 'ax', 'ay', 'stress', 'energy', 'susc', 'mass', 'attM', 'repM', 'rhoM', 'bondPM', 'breakTM', 'attS', 'bondPS', 'repE', 'rhoE', 'repEP', 'rhoEP', 'attSP', 'formE', 'breakE', 'dampE', 'noiseE', 'stressE', 'formS'],
    /* Engine — scalar state folded into the hash */
    engineScalars: ['t', 'step', 'tick', 'flowPhase'],

    /* Bonds — flat arrays sized capacity, live length = bonds.n */
    bondsState: ['a', 'b', 'age', 'rest', 'strain', 'fatigue', 'strength'],
    /* Bonds — nested per-particle rings (cooldown as residual time) */
    bondsNested: ['cdPartner', 'cdUntil'],
    /* Bonds — derived / verified for coherence, not hashed */
    bondsDerived: ['index', 'adj'],

    /* Every typed-array field name, state or derived (reflection check). */
    everyEngineField: function () { return this.engineAll.slice(); },
    everyBondsField: function () { return this.bondsState.concat(['index', 'adj', 'cdPartner', 'cdUntil']); },

    /* Fold-ready segments of an engine at its live lengths. */
    segments: function (eng) {
      var segs = [], i;
      for (i = 0; i < this.engineState.length; i++) { segs.push({ name: this.engineState[i], array: eng[this.engineState[i]], len: eng.n }); }
      var b = eng.bonds;
      for (i = 0; i < this.bondsState.length; i++) { segs.push({ name: 'bond.' + this.bondsState[i], array: b[this.bondsState[i]], len: b.n }); }
      /* nested cooldown rings: fold only the live particles */
      for (i = 0; i < this.bondsNested.length; i++) {
        segs.push({ name: 'bond.' + this.bondsNested[i], nested: b[this.bondsNested[i]], len: eng.n });
      }
      /* Cycle 012 (G-M1b): planetary per-particle state (sens/eps/phi per
       * planet) folded at the live length. Absent in legacy mode. */
      if (eng.planets && PE.Planets) {
        var P = PE.Planets.PLANETS;
        for (i = 0; i < P.length; i++) {
          segs.push({ name: 'pl.sens.' + P[i], array: eng.planets.sens[P[i]], len: eng.n });
          segs.push({ name: 'pl.eps.' + P[i], array: eng.planets.eps[P[i]], len: eng.n });
          segs.push({ name: 'pl.phi.' + P[i], array: eng.planets.phi[P[i]], len: eng.n });
        }
      }
      return segs;
    }
  };

  PE.Registry = Registry;
})();