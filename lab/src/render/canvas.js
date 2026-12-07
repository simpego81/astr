/* Particle Elements — Canvas 2D renderer. Reads ONLY the immutable snapshot.
 * Bonds are drawn in a few alpha buckets (few strokes, not one per bond). Particles
 * use a cached glow sprite (no per-particle gradient/shadowBlur) with a solid core,
 * so N particles are legible without the costs the feasibility spike flagged.
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  function Renderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = 1; this.ox = 0; this.oy = 0; this.zoom = 1; this.panX = 0; this.panY = 0;
    this.view = { mode: 'bonds', palette: 'spec' };
    this.alpha = 0.34;
  }
  Renderer.prototype.fit = function (w, h) {
    var cw = this.canvas.width, ch = this.canvas.height;
    var s = Math.min(cw / w, ch / h) * 0.9 * this.zoom;
    this.scale = s;
    this.ox = (cw - w * s) / 2 + this.panX;
    this.oy = (ch - h * s) / 2 + this.panY;
  };
  Renderer.prototype.sx = function (x) { return this.ox + x * this.scale; };
  Renderer.prototype.sy = function (y) { return this.oy + y * this.scale; };

  function clustersOf(snap) {
    var n = snap.n, parent = new Int32Array(n), i;
    for (i = 0; i < n; i++) { parent[i] = i; }
    function find(a) { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; }
    for (i = 0; i < snap.edges.length; i += 2) { var ra = find(snap.edges[i]), rb = find(snap.edges[i + 1]); if (ra !== rb) { parent[ra] = rb; } }
    var id = new Int32Array(n), map = {}, next = 0;
    for (i = 0; i < n; i++) { var r = find(i); if (map[r] === undefined) { map[r] = next++; } id[i] = map[r]; }
    return id;
  }
  function clusterColor(id) { var h = (id * 47) % 360; return hsl(h, 65, 60); }
  function hsl(h, s, l) { return 'hsl(' + h + ',' + s + '%,' + l + '%)'; }

  Renderer.prototype.draw = function (snap, phaseName, metrics) {
    var ctx = this.ctx, cw = this.canvas.width, ch = this.canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#05060c';
    ctx.fillRect(0, 0, cw, ch);
    this.fit(snap.w, snap.h);
    var base = PE.Palette.phaseColor(phaseName, this.view.palette);
    var mode = this.view.mode;
    var showBonds = (mode === 'bonds' || mode === 'particles' ? mode === 'bonds' : true) && mode !== 'particles';
    if (mode === 'clusters') { showBonds = true; }

    /* bonds, batched into alpha buckets */
    if (showBonds && snap.edges.length) {
      var BUCKETS = 6, b, edges = snap.edges;
      var per = Math.ceil(edges.length / 2 / BUCKETS) || 1;
      ctx.lineCap = 'round';
      for (b = 0; b < BUCKETS; b++) {
        ctx.beginPath();
        var lo = b * per, hi = Math.min(edges.length / 2, lo + per);
        for (var e = lo; e < hi; e++) {
          var i = edges[e * 2], j = edges[e * 2 + 1];
          ctx.moveTo(this.sx(snap.x[i]), this.sy(snap.y[i]));
          ctx.lineTo(this.sx(snap.x[j]), this.sy(snap.y[j]));
        }
        ctx.strokeStyle = PE.Palette.rgba(base, 0.06 + 0.06 * b);
        ctx.lineWidth = (0.6 + 0.25 * b) * Math.max(1, this.scale * 0.02);
        ctx.stroke();
      }
    }

    var radius = Math.max(1.5, snap.w * 0.006 * this.scale);
    var spriteSize = radius * 6;
    var detLocal = (mode === 'fasi' && metrics && metrics.detLocal) ? metrics.detLocal : null;
    var DET_NAMES = ['fire', 'earth', 'air', 'water'];
    if (mode === 'clusters') {
      var ids = clustersOf(snap);
      for (var t = 0; t < snap.n; t++) {
        ctx.fillStyle = clusterColor(ids[t]);
        ctx.beginPath(); ctx.arc(this.sx(snap.x[t]), this.sy(snap.y[t]), radius, 0, 6.283185307179586); ctx.fill();
      }
    } else {
      ctx.globalCompositeOperation = 'lighter';
      var sprites = {};
      for (var i2 = 0; i2 < snap.n; i2++) {
        var col = base;
        if (mode === 'energy') { col = PE.Palette.mixColor([70, 150, 225], [255, 120, 40], Math.min(1, snap.stress[i2])); }
        /* Cycle 011 (M1): the "Fasi" view colours each particle by the LOCAL
         * phase of its cell (detector map); label -1 (too few particles in the
         * cell) stays the phase base colour — a visible "no local phase". */
        if (detLocal && detLocal[i2] >= 0) { col = PE.Palette.phaseColor(DET_NAMES[detLocal[i2]], this.view.palette); }
        var key = col.join(',');
        if (!sprites[key]) { sprites[key] = PE.Palette.sprite(col); }
        var sp = sprites[key];
        ctx.globalAlpha = this.alpha;
        ctx.drawImage(sp, this.sx(snap.x[i2]) - spriteSize / 2, this.sy(snap.y[i2]) - spriteSize / 2, spriteSize, spriteSize);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = PE.Palette.rgb(base);
      for (var i3 = 0; i3 < snap.n; i3++) {
        ctx.beginPath(); ctx.arc(this.sx(snap.x[i3]), this.sy(snap.y[i3]), radius * 0.5, 0, 6.283185307179586); ctx.fill();
      }
    }

    /* velocity vectors */
    if (mode === 'velocity') {
      ctx.strokeStyle = 'rgba(140,200,255,0.7)'; ctx.lineWidth = 1;
      ctx.beginPath();
      var step = Math.max(1, Math.floor(snap.n / 120));
      for (var v = 0; v < snap.n; v += step) {
        var x0 = this.sx(snap.x[v]), y0 = this.sy(snap.y[v]);
        ctx.moveTo(x0, y0); ctx.lineTo(x0 + snap.vx[v] * this.scale * 0.6, y0 + snap.vy[v] * this.scale * 0.6);
      }
      ctx.stroke();
    }
    /* force arrows (v proportional to acceleration is not snapshotted; show velocity as proxy is misleading,
       so we draw a distinct field glyph using the world flow only in Aria) — kept minimal and labelled in the panel. */
  };

  PE.Renderer = Renderer;
})();