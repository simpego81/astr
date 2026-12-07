/* Lab3D — deterministic counter-based RNG (pure).
 * unit(seed, a, b) -> [0,1). Same hash as lab/src/sim/rng.js (Math.imul only, engine-independent).
 * The engine draws with a monotonically increasing draw counter, never with the clock.
 */
(function () {
  'use strict';
  var L3 = (globalThis.L3 = globalThis.L3 || {});

  function mix(x) {
    x = (x ^ (x >>> 16)) >>> 0;
    x = Math.imul(x, 0x7feb352d) >>> 0;
    x = (x ^ (x >>> 15)) >>> 0;
    x = Math.imul(x, 0x846ca68b) >>> 0;
    x = (x ^ (x >>> 16)) >>> 0;
    return x >>> 0;
  }
  function unit(seed, a, b) {
    var h = mix(seed >>> 0);
    h = mix((h ^ Math.imul(a | 0, 0x9e3779b1)) | 0);
    h = mix((h ^ Math.imul(b | 0, 0x85ebca6b)) | 0);
    return h / 4294967296;
  }
  /* ~N(0,1): sum of three uniforms, (s-1.5)*2 has variance 1. */
  function gauss(seed, a, b) {
    var s = unit(seed, a, 3 * b) + unit(seed, a, 3 * b + 1) + unit(seed, a, 3 * b + 2);
    return (s - 1.5) * 2.0;
  }

  L3.Rng = { mix: mix, unit: unit, gauss: gauss };
})();
