/* Particle Elements — uniform spatial grid (pure).
 * Counting-style linked-list grid rebuilt each step. Cell size = interaction
 * radius, so a neighbourhood scan visits 9 cells. Deterministic iteration:
 * insertion walks id 0..N-1, and buckets are walked in storage order.
 * Out-of-range positions are clamped AND counted (grid.escaped), so a NaN or a
 * runaway particle is visible instead of silently dropping out of the scan.
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  function Grid(worldW, worldH, cell) {
    this.cell = cell;
    this.nx = Math.max(1, Math.ceil(worldW / cell));
    this.ny = Math.max(1, Math.ceil(worldH / cell));
    this.head = new Int32Array(this.nx * this.ny);
    this.next = new Int32Array(0);
    this.escaped = 0;
  }
  Grid.prototype.ensure = function (n) {
    if (this.next.length < n) { this.next = new Int32Array(n); }
    this.escaped = 0;
  };
  Grid.prototype.build = function (x, y, n) {
    this.ensure(n);
    var head = this.head, next = this.next, nx = this.nx, ny = this.ny, cell = this.cell;
    head.fill(-1);
    for (var i = 0; i < n; i++) {
      var xi = x[i], yi = y[i];
      var gx = Math.floor(xi / cell), gy = Math.floor(yi / cell);
      if (!(gx >= 0 && gx < nx && gy >= 0 && gy < ny)) { this.escaped++; gx = gx < 0 ? 0 : (gx >= nx ? nx - 1 : gx); gy = gy < 0 ? 0 : (gy >= ny ? ny - 1 : gy); if (!(gx >= 0)) { gx = 0; } if (!(gy >= 0)) { gy = 0; } }
      var c = gx + nx * gy;
      next[i] = head[c];
      head[c] = i;
    }
  };

  PE.Grid = Grid;
})();