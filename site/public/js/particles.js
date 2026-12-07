/* ============================================================================
 * particles.js (cycle 005) — site-local decorative particle layer.
 *
 * Why a site-local copy instead of core/fx.js: the PoC's src/fx.js is FROZEN
 * (cycle 004 boundary — the site must not force a PoC change), yet the operator
 * asked to make the WATER and AIR particles visible. That needs a per-element
 * tint, a dark outline (for contrast on both new hemisphere backgrounds) and a
 * slightly larger/denser dot — none of which the PoC layer offers. The site
 * therefore owns its layer, exactly as it owns its view (natal-view.js).
 *
 * DECORATIVE: reads nothing from the snapshot except the rotation offset (to
 * colour a particle by the sign its angle falls in). Canvas 2D only, no network.
 * Astr.particles.start(canvas) / setRot(deg) / setRunning(bool) / isRunning()
 *   / frames() / prefersReducedMotion() / alpha / reset()
 *
 * Fixed 30 fps step; N = 520; positions in viewBox units (640) mapped to pixels
 * only at draw; devicePixelRatio <= 2; stops on hidden tab and on
 * prefers-reduced-motion at load. AC-120b kept: the whole layer is composited
 * once at globalAlpha 0.34 (<= 0.35).
 * ========================================================================== */
(function (Astr) {
  'use strict';

  var D = Astr.data;
  var V = Astr.view;
  var VB = 640;
  var N = 520;
  var STEP_MS = 33;               /* ~30 fps, fixed step */
  var COMPOSITE = 0.34;           /* alpha of the whole layer (<= AC-120b 0.35) */
  var R_MIN = 250, R_MAX = 296;   /* inside the sign band / house area */
  var PR_VIEWBOX = 3.0;           /* particle radius, viewBox units (was 2.2) */
  var OUTLINE_EXTRA = 1.5;        /* dark rim so a dot reads on light AND dark bg */
  /* deg/s: fuoco, terra, aria, acqua (same speeds as the PoC fx) */
  var ELEM_SPEED = [31, 9, 17, 7];
  /* brightened per-element tints (identity kept, luminance raised so they read
   * against the very dark blue lower hemisphere AND the light blue/green upper) */
  var ELEM_TINT = [
    [255, 150, 80],    /* fuoco */
    [190, 215, 125],   /* terra */
    [255, 238, 150],   /* aria  */
    [125, 190, 255]    /* acqua */
  ];
  var OUTLINE_RGB = [3, 5, 12];

  var canvas = null, ctx = null, oc = null, octx = null;
  var dpr = 1, sizePx = VB;
  var parts = [];
  var running = false, rafId = null, last = 0, frameCount = 0, rot = 0;
  var reduced = false, started = false;

  function rnd() { return Math.random(); }

  function seed() {
    parts = [];
    for (var i = 0; i < N; i++) {
      parts.push({
        theta: rnd() * 360,
        rad: R_MIN + rnd() * (R_MAX - R_MIN),
        sp: 0.85 + rnd() * 0.3,
        phase: rnd() * Math.PI * 2
      });
    }
  }

  function signIndexAt(theta) {
    var lon = V.lonAtTheta(theta, rot);
    var s = Math.floor(lon / 30) % 12;
    return (s + 12) % 12;
  }

  function resize() {
    if (!canvas) { return; }
    var w = canvas.clientWidth || VB, h = canvas.clientHeight || VB;
    sizePx = Math.max(1, Math.min(w, h));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    var pw = Math.round(sizePx * dpr), ph = Math.round(sizePx * dpr);
    canvas.width = pw; canvas.height = ph;
    oc.width = pw; oc.height = ph;
    if (ctx) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    if (octx) { octx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  }

  function ring(path, x, y, r) { path.moveTo(x + r, y); path.arc(x, y, r, 0, Math.PI * 2); }

  function draw() {
    if (!ctx || !octx) { return; }
    var k = sizePx / VB;
    octx.clearRect(0, 0, sizePx, sizePx);
    var core = [null, null, null, null], rim = [null, null, null, null], i;
    for (i = 0; i < 4; i++) { core[i] = new Path2D(); rim[i] = new Path2D(); }
    for (i = 0; i < parts.length; i++) {
      var p = parts[i];
      var el = D.SIGNS[signIndexAt(p.theta)].element;
      var wob = 1 + 0.16 * Math.sin(p.phase + p.theta * 0.05);
      var r = p.rad * wob;
      var t = p.theta * Math.PI / 180;
      var x = (320 + r * Math.cos(t)) * k;
      var y = (320 - r * Math.sin(t)) * k;
      ring(core[el], x, y, PR_VIEWBOX * k);
      ring(rim[el], x, y, (PR_VIEWBOX + OUTLINE_EXTRA) * k);
    }
    /* dark rims first, then bright cores on top (opaque on the offscreen canvas) */
    octx.fillStyle = 'rgb(' + OUTLINE_RGB[0] + ',' + OUTLINE_RGB[1] + ',' + OUTLINE_RGB[2] + ')';
    for (i = 0; i < 4; i++) { octx.fill(rim[i]); }
    for (i = 0; i < 4; i++) {
      var rgb = ELEM_TINT[i];
      octx.fillStyle = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
      octx.fill(core[i]);
    }
    /* one composite, capped by globalAlpha -> canvas alpha <= 0.34 (AC-120b) */
    ctx.clearRect(0, 0, sizePx, sizePx);
    ctx.globalAlpha = COMPOSITE;
    ctx.drawImage(oc, 0, 0, sizePx, sizePx);
    ctx.globalAlpha = 1;
    frameCount++;
  }

  function loop(ts) {
    rafId = null;
    if (!running) { return; }
    if (!last) { last = ts; }
    var dt = ts - last;
    if (dt >= STEP_MS) {
      last = ts;
      var secs = dt / 1000;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var el = D.SIGNS[signIndexAt(p.theta)].element;
        p.theta = (p.theta + ELEM_SPEED[el] * p.sp * secs) % 360;
      }
      draw();
    }
    rafId = window.requestAnimationFrame(loop);
  }

  function startLoop() { if (rafId === null) { last = 0; rafId = window.requestAnimationFrame(loop); } }
  function stopLoop() { if (rafId !== null) { window.cancelAnimationFrame(rafId); rafId = null; } last = 0; }

  function setRunning(b) {
    b = !!b;
    if (b === running) { return; }
    running = b;
    if (running) { startLoop(); } else { stopLoop(); }
  }

  function onVisibility() {
    if (document.visibilityState === 'hidden') { stopLoop(); }
    else if (running) { startLoop(); }
  }

  function start(c) {
    canvas = c;
    if (started) { return; }
    started = true;
    ctx = canvas.getContext('2d');
    oc = document.createElement('canvas');
    octx = oc.getContext('2d');
    seed();
    reduced = false;
    try { reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    resize();
    draw();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', function () { resize(); draw(); });
    running = false;
    if (!reduced) { setRunning(true); }
  }

  Astr.particles = {
    start: start,
    setRot: function (d) { rot = (typeof d === 'number' && isFinite(d)) ? d : 0; },
    setRunning: setRunning,
    isRunning: function () { return running; },
    frames: function () { return frameCount; },
    prefersReducedMotion: function () { return reduced; },
    alpha: COMPOSITE,
    tints: ELEM_TINT,
    reset: function () { stopLoop(); canvas = null; ctx = null; oc = null; octx = null; started = false; running = false; parts = []; frameCount = 0; rot = 0; }
  };
})(globalThis.Astr || (globalThis.Astr = {}));