/* ============================================================================
 * C9 — Decorative particle layer (L5fx, NEW in cycle 002; revised 2026-11-19).
 * Canvas 2D only: NO p5, NO CDN, NO network (AC-121, D13). DECORATIVE: reads
 * NOTHING from the Snapshot (AC-122, D14); it uses only the rotation offset to
 * colour a particle by the sign its angle falls in (AC-126/AC-127).
 *
 *   Astr.fx.start(canvas) / setRot(deg) / setRunning(bool) / isRunning()
 *   Astr.fx.frames() / prefersReducedMotion() / reset()
 *
 * Revised after the operator reported the layer looked static: (1) particles are
 * drawn OPAQUE on an OFFSCREEN canvas, then composited once with globalAlpha
 * 0.32 -> keeps AC-120b (canvas alpha <= 0.35/pixel) while being clearly visible,
 * with a colour per element (AC-127); (2) speeds now follow zodiaco-flusso.html
 * (fuoco 31, aria 17, terra 9, acqua 7 deg/s) instead of ~1 deg/s. Direction is
 * COUNTERCLOCKWISE (theta increasing) to match the drawn sign order (AC-126),
 * opposite to zodiaco-flusso.html.
 *
 * Fixed 30 fps step; N = 520; positions in viewBox units mapped to pixels only at
 * draw; devicePixelRatio <= 2; no white flash; stops on hidden tab and on
 * prefers-reduced-motion at load.
 * ========================================================================== */
(function (Astr) {
  'use strict';

  var D = Astr.data;
  var V = Astr.view;
  var VB = 640;
  var N = 520;
  var STEP_MS = 33;              /* ~30 fps, fixed step */
  var COMPOSITE = 0.32;          /* alpha of the whole layer (<= AC-120b 0.35) */
  var R_MIN = 250, R_MAX = 296;  /* inside the sign band (AC-126 zone) */
  var PR_VIEWBOX = 2.2;          /* particle radius, viewBox units */
  var ELEM_SPEED = [31, 9, 17, 7]; /* deg/s: fuoco, terra, aria, acqua (from zodiaco-flusso) */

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
        phase: rnd() * Math.PI * 2,
        tint: 0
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

  function draw() {
    if (!ctx || !octx) { return; }
    var k = sizePx / VB;
    octx.clearRect(0, 0, sizePx, sizePx);
    var paths = [null, null, null, null], i;
    for (i = 0; i < 4; i++) { paths[i] = new Path2D(); }
    for (i = 0; i < parts.length; i++) {
      var p = parts[i];
      var si = signIndexAt(p.theta);
      var el = D.SIGNS[si].element;
      p.tint = el;
      var wob = 1 + 0.16 * Math.sin(p.phase + p.theta * 0.05);
      var r = p.rad * wob;
      var t = p.theta * Math.PI / 180;
      var x = (320 + r * Math.cos(t)) * k;
      var y = (320 - r * Math.sin(t)) * k;
      paths[el].moveTo(x + PR_VIEWBOX * k, y);
      paths[el].arc(x, y, PR_VIEWBOX * k, 0, Math.PI * 2);
    }
    /* opaque on the offscreen canvas, one path per element (colour per element) */
    for (i = 0; i < 4; i++) {
      var rgb = D.ELEMENTS[i].rgb;
      octx.fillStyle = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
      octx.fill(paths[i]);
    }
    /* one composite, capped by globalAlpha -> canvas alpha <= 0.32 (AC-120b) */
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

  function startLoop() {
    if (rafId === null) { last = 0; rafId = window.requestAnimationFrame(loop); }
  }
  function stopLoop() {
    if (rafId !== null) { window.cancelAnimationFrame(rafId); rafId = null; }
    last = 0;
  }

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

  Astr.fx = {
    start: start,
    setRot: function (d) { rot = (typeof d === 'number' && isFinite(d)) ? d : 0; },
    setRunning: setRunning,
    isRunning: function () { return running; },
    frames: function () { return frameCount; },
    prefersReducedMotion: function () { return reduced; },
    alpha: COMPOSITE,
    reset: function () { stopLoop(); canvas = null; ctx = null; oc = null; octx = null; started = false; running = false; parts = []; frameCount = 0; rot = 0; }
  };
})(globalThis.Astr || (globalThis.Astr = {}));