/* Particle Elements — rendering colours and cached glow sprites.
 * Two palettes: 'spec' (the section 11.2 proposal) and 'project' (the colours
 * already used by the site, src/data.js ELEMENTS). Selectable, so they can be
 * compared instead of assumed.
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  var SPEC = {
    fire: [255, 120, 40], earth: [210, 150, 70], air: [130, 205, 255], water: [70, 150, 225]
  };
  var PROJECT = {
    fire: [255, 75, 30], earth: [200, 160, 80], air: [150, 200, 255], water: [60, 130, 230]
  };
  var cache = {};
  var spriteCache = {};
  var SIZE = 48;

  function rgb(c) { return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  function phaseColor(name, palette) {
    var p = palette === 'project' ? PROJECT : SPEC;
    return p[name] || p.fire;
  }

  /* A pre-rendered radial glow sprite per colour, so we do not pay per-particle
   * gradient or shadowBlur (the two costs measured in the spike). */
  function sprite(c) {
    var key = c.join(',');
    if (spriteCache[key]) { return spriteCache[key]; }
    var cv = document.createElement('canvas');
    cv.width = cv.height = SIZE;
    var ctx = cv.getContext('2d');
    var g = ctx.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2);
    g.addColorStop(0, rgba([255, 255, 255], 0.9));
    g.addColorStop(0.25, rgba(c, 0.85));
    g.addColorStop(0.55, rgba(c, 0.35));
    g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SIZE, SIZE);
    spriteCache[key] = cv;
    return cv;
  }

  function mixColor(a, b, t) {
    return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
  }

  PE.Palette = { phaseColor: phaseColor, rgb: rgb, rgba: rgba, sprite: sprite, mixColor: mixColor, SPEC: SPEC, PROJECT: PROJECT };
})();