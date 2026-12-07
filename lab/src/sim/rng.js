/* Particle Elements — deterministic random number generator (pure).
 * A counter-based hash RNG: unit(seed, step, id, channel) -> [0,1).
 * No un-seeded randomness, no clock, no transcendentals: identical on any JS engine that
 * implements 32-bit integer multiplication (Math.imul) exactly.
 * The Gaussian is a sum of three uniforms (variance 3/12 -> scaled to 1).
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  function mix(x) {
    x = (x ^ (x >>> 16)) >>> 0;
    x = Math.imul(x, 0x7feb352d) >>> 0;
    x = (x ^ (x >>> 15)) >>> 0;
    x = Math.imul(x, 0x846ca68b) >>> 0;
    x = (x ^ (x >>> 16)) >>> 0;
    return x >>> 0;
  }
  function unit(seed, step, id, chan) {
    var h = mix(seed >>> 0);
    h = mix((h ^ Math.imul(step | 0, 0x9e3779b1)) | 0);
    h = mix((h ^ Math.imul(id | 0, 0x85ebca6b)) | 0);
    h = mix((h ^ Math.imul(chan | 0, 0xc2b2ae35)) | 0);
    return h / 4294967296;
  }
  /* ~N(0,1): sum of three uniforms, (s-1.5)*2 has variance 1. */
  function gauss(seed, step, id, chan) {
    var s = unit(seed, step, id, chan) + unit(seed, step, id, chan + 1) + unit(seed, step, id, chan + 2);
    return (s - 1.5) * 2.0;
  }

  PE.Rng = { mix: mix, unit: unit, gauss: gauss };
})();