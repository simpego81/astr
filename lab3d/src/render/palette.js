/* Lab3D — palette (pure). Speed -> particle colour (blue = still, orange = moving);
 * bond age + deformation -> bond colour (yellow = young / stretched, green = old / stable).
 * No shading, no gradients (requirements v2, section "Rendering live"). */
(function () {
  'use strict';
  var L3 = (globalThis.L3 = globalThis.L3 || {});

  /* Display reference: speed (diameters/second) mapped to full orange. 2.5 separates the four
   * regimes legibly (Fire saturates, Air is clearly warm, Earth/Water stay blue). It is a DISPLAY
   * choice: the observer's frozen vT = 1.0 is independent and must not be changed. */
  var V_REF = 2.5;
  var AGE_REF = 1.0;    /* a bond older than 1 s (and relaxed) is fully green */
  var STRAIN_REF = 0.3; /* |d-1| above 0.3 keeps a bond yellow */

  function clamp01(x) { return x < 0 ? 0 : (x > 1 ? 1 : x); }

  /* blue -> orange, r,g,b in [0,1] */
  function particle(speed) {
    var t = clamp01(speed / V_REF);
    return [0.15 + 0.85 * t, 0.35 + 0.15 * t, 1.0 - 0.95 * t];
  }
  /* freshness f in [0,1]: 0 = young or stretched (yellow), 1 = old and relaxed (green) */
  function freshness(age, dist) {
    var strain = Math.abs(dist - 1);
    return clamp01(age / AGE_REF) * (1 - clamp01(strain / STRAIN_REF));
  }
  function bond(age, dist) {
    var f = freshness(age, dist);
    return [1.0 - 0.9 * f, 0.9 + 0.05 * f, 0.1 + 0.1 * f];
  }
  function css(rgb) {
    var c = function (v) { return Math.round(255 * clamp01(v)); };
    return 'rgb(' + c(rgb[0]) + ',' + c(rgb[1]) + ',' + c(rgb[2]) + ')';
  }

  L3.Palette = { V_REF: V_REF, AGE_REF: AGE_REF, STRAIN_REF: STRAIN_REF, clamp01: clamp01,
    particle: particle, bond: bond, freshness: freshness, css: css };
})();
