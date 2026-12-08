/* Lab3D — 3D particle engine with solar charge (model S3, cycle 015). Pure: no DOM, no clock.
 *
 * Forces never read time. The state is (x, v, q, bonds); the only counters are `step` (used for
 * logging only) and `draws` (RNG draw counter, advanced only when a random number is consumed).
 *
 *  - Marte   contact repulsion  f = kRep (1 - d)          for d < 1   (unit diameter)
 *  - Venere  bonds: captured when d < rForm and |v_rel| < vCap; spring kBond (d - 1), rest length 1
 *  - Saturno friction gamma (rate) and bond damping cBond
 *  - Sole    charge  dq/dt = sigma r B,  r = 1 - v^2/vS^2 (times `drain` when negative),
 *            B = 1 if bonded else sunFree,  q >= 0
 *  - Venere  attraction kAtt and capture act only between particles with q >= qBond*qTh
 *  - Luna    discharge when q >= qTh: break own bonds, release eta*q as pair impulses
 *  - Mercurio at discharge, pass mu*q of charge to the bonded neighbours (cascade)
 *
 * Integrator: semi-implicit Euler, fixed dt. Box [0,L]^3 with reflecting walls.
 */
(function () {
  'use strict';
  var L3 = (globalThis.L3 = globalThis.L3 || {});

  var DEFAULTS = { n: 1000, box: 12, dt: 1 / 240, vmax: 50, v0: 3.0, seed: 1 };
  var MAX_EVENTS = 4000; /* bounded discharge-event buffer (C-1504a) */

  /* === exact-v1 math profile (cycle 029, D-029-EXACTV1) ============================================
   * ECMA-262 fixes `+ - * /`, `Math.sqrt` and the integer ops, but NOT `exp`/`cbrt`: two conforming
   * engines may return different bits, and this system is chaotic (~14 s horizon), so 1 ulp does not
   * stay 1 ulp. `exact-v1` replaces the only two such functions in the PHYSICS path with versions made
   * ONLY of exact operations, so the same (genes, seed, n, t) gives the same state, byte for byte, on
   * every JS engine. Evidence: cycles/evidence-027/ (0/20000 exp, 0/6000 cbrt on V8 + SpiderMonkey +
   * JavaScriptCore). The trigonometric functions of render/webgl.js stay native: they enter no hash.
   */
  var EXACT_PROFILE = 'exact-v1';
  var EXP_COEFF = [1, 1, 1 / 2, 1 / 6, 1 / 24, 1 / 120, 1 / 720, 1 / 5040, 1 / 40320, 1 / 362880,
    1 / 3628800, 1 / 39916800, 1 / 479001600];
  var EXP_LO = -0.25, EXP_HI = 0; /* supported argument domain; the engine uses x = -gamma*dt in [-0.0417, 0] */
  function expExact(x) {
    /* NaN-safe fail-fast (D-2901): an out-of-contract dt/gamma must fail visibly, never silently */
    if (!(x <= EXP_HI && x >= EXP_LO)) {
      throw new Error('exact-v1 exp: argument ' + x + ' outside [' + EXP_LO + ', ' + EXP_HI + ']');
    }
    var r = EXP_COEFF[12];
    for (var i = 11; i >= 0; i--) { r = r * x + EXP_COEFF[i]; }
    return r;
  }
  function cbrtExact(t) {
    if (t === 0) { return 0; }
    var y = t > 1 ? t / 3 : 1; /* fixed seed + fixed iteration count: no data-dependent control flow */
    for (var i = 0; i < 80; i++) { y = (2 * y + t / (y * y)) / 3; }
    return y;
  }
  L3.MathExact = { PROFILE: EXACT_PROFILE, exp: expExact, cbrt: cbrtExact, EXP_DOMAIN: [EXP_LO, EXP_HI] };
  /* single source of truth for the simulation box (cbrt of n/200), used by the GA and the page (F-2903) */
  L3.boxFor = function (n) { return 12 * cbrtExact(n / 200); };
  /* the default box is the one that matches the default n (cycle 031: the default simulation is N=1000) */
  DEFAULTS.box = L3.boxFor(DEFAULTS.n);

  function Engine(genes, opts) {
    var o = {};
    var k;
    opts = opts || {};
    for (k in DEFAULTS) { o[k] = Object.prototype.hasOwnProperty.call(opts, k) ? opts[k] : DEFAULTS[k]; }
    this.opts = o;
    this.g = L3.Genome.validate(genes);
    var n = o.n;
    this.n = n;
    this.x = new Float64Array(n); this.y = new Float64Array(n); this.z = new Float64Array(n);
    this.vx = new Float64Array(n); this.vy = new Float64Array(n); this.vz = new Float64Array(n);
    this.fx = new Float64Array(n); this.fy = new Float64Array(n); this.fz = new Float64Array(n);
    this.q = new Float64Array(n);
    this.deg = new Int32Array(n);
    this.adj = []; /* adjacency lists (partner ids), kept sorted by insertion */
    for (var i = 0; i < n; i++) { this.adj.push([]); }
    this.bondAge = new Map(); /* key i*n+j (i<j) -> step of creation */
    this.lastDis = new Float64Array(n).fill(-Infinity); /* step a bonded neighbour last discharged (observation only) */
    this.step = 0;
    this.draws = 0;
    this.counters = { clamps: 0, discharges: 0, formed: 0, broken: 0, wallHits: 0, nan: 0 };
    this.events = []; /* discharge events {step, i, dtNb} (dtNb: seconds since a bonded neighbour discharged) */
    /* grid */
    this.cell = Math.max(1, this.g.rForm, this.g.kAtt > 0 ? this.g.rAtt : 1);
    this.nc = Math.max(1, Math.floor(o.box / this.cell));
    this.cs = o.box / this.nc;
    this.head = new Int32Array(this.nc * this.nc * this.nc);
    this.next = new Int32Array(n);
    this.nbh = new Int32Array(27); /* scratch: heads of the neighbouring cells (substep) */
    this.brk = []; /* scratch: bonds to break (substep) */
    this.init();
  }

  Engine.prototype.rand = function () { return L3.Rng.unit(this.opts.seed, 1000003, this.draws++); };
  Engine.prototype.gauss = function () { return L3.Rng.gauss(this.opts.seed, 2000003, this.draws++); };

  Engine.prototype.init = function () {
    var n = this.n, L = this.opts.box, i, j, tries;
    for (i = 0; i < n; i++) {
      for (tries = 0; tries < 1000; tries++) {
        var px = 0.5 + this.rand() * (L - 1), py = 0.5 + this.rand() * (L - 1), pz = 0.5 + this.rand() * (L - 1);
        var ok = true;
        for (j = 0; j < i && ok; j++) {
          var dx = px - this.x[j], dy = py - this.y[j], dz = pz - this.z[j];
          if (dx * dx + dy * dy + dz * dz < 1.0) { ok = false; }
        }
        if (ok) { break; }
      }
      this.x[i] = px; this.y[i] = py; this.z[i] = pz;
      var s = this.opts.v0 / Math.sqrt(3);
      this.vx[i] = this.gauss() * s; this.vy[i] = this.gauss() * s; this.vz[i] = this.gauss() * s;
      this.q[i] = 0; /* initial state = Fire: everybody fast and just discharged */
    }
  };

  Engine.prototype.buildGrid = function () {
    var n = this.n, nc = this.nc, cs = this.cs, head = this.head, next = this.next;
    head.fill(-1);
    for (var i = 0; i < n; i++) {
      var cx = Math.min(nc - 1, Math.max(0, Math.floor(this.x[i] / cs)));
      var cy = Math.min(nc - 1, Math.max(0, Math.floor(this.y[i] / cs)));
      var cz = Math.min(nc - 1, Math.max(0, Math.floor(this.z[i] / cs)));
      var c = cx + nc * (cy + nc * cz);
      next[i] = head[c]; head[c] = i;
    }
  };

  /* Calls fn(i, j, dx, dy, dz, d2) for every unordered pair (i<j) in neighbouring cells. */
  Engine.prototype.forPairs = function (fn) {
    var nc = this.nc, head = this.head, next = this.next;
    for (var cz = 0; cz < nc; cz++) {
      for (var cy = 0; cy < nc; cy++) {
        for (var cx = 0; cx < nc; cx++) {
          var c = cx + nc * (cy + nc * cz);
          for (var i = head[c]; i !== -1; i = next[i]) {
            for (var oz = -1; oz <= 1; oz++) {
              var zz = cz + oz; if (zz < 0 || zz >= nc) { continue; }
              for (var oy = -1; oy <= 1; oy++) {
                var yy = cy + oy; if (yy < 0 || yy >= nc) { continue; }
                for (var ox = -1; ox <= 1; ox++) {
                  var xx = cx + ox; if (xx < 0 || xx >= nc) { continue; }
                  var c2 = xx + nc * (yy + nc * zz);
                  for (var j = head[c2]; j !== -1; j = next[j]) {
                    if (j <= i) { continue; }
                    var dx = this.x[j] - this.x[i], dy = this.y[j] - this.y[i], dz = this.z[j] - this.z[i];
                    fn.call(this, i, j, dx, dy, dz, dx * dx + dy * dy + dz * dz);
                  }
                }
              }
            }
          }
        }
      }
    }
  };

  /* Calls fn(j) for every j != i within `radius`, using the grid built by buildGrid(). */
  Engine.prototype.forEachNear = function (i, radius, fn) {
    var nc = this.nc, head = this.head, next = this.next, cs = this.cs, r2 = radius * radius;
    var xi = this.x[i], yi = this.y[i], zi = this.z[i];
    var cx = Math.min(nc - 1, Math.max(0, Math.floor(xi / cs)));
    var cy = Math.min(nc - 1, Math.max(0, Math.floor(yi / cs)));
    var cz = Math.min(nc - 1, Math.max(0, Math.floor(zi / cs)));
    for (var oz = -1; oz <= 1; oz++) {
      var zz = cz + oz; if (zz < 0 || zz >= nc) { continue; }
      for (var oy = -1; oy <= 1; oy++) {
        var yy = cy + oy; if (yy < 0 || yy >= nc) { continue; }
        for (var ox = -1; ox <= 1; ox++) {
          var xx = cx + ox; if (xx < 0 || xx >= nc) { continue; }
          for (var j = head[xx + nc * (yy + nc * zz)]; j !== -1; j = next[j]) {
            if (j === i) { continue; }
            var dx = this.x[j] - xi, dy = this.y[j] - yi, dz = this.z[j] - zi;
            if (dx * dx + dy * dy + dz * dz < r2) { fn(j); }
          }
        }
      }
    }
  };

  Engine.prototype.key = function (i, j) { return i < j ? i * this.n + j : j * this.n + i; };
  /* adj and bondAge are always in sync; scanning the shorter adjacency list (<= valence entries) is cheaper than a Map lookup. */
  Engine.prototype.bonded = function (i, j) {
    var a = this.adj[i], b = this.adj[j];
    return a.length <= b.length ? a.indexOf(j) !== -1 : b.indexOf(i) !== -1;
  };
  Engine.prototype.addBond = function (i, j) {
    this.bondAge.set(this.key(i, j), this.step);
    this.adj[i].push(j); this.adj[j].push(i);
    this.deg[i]++; this.deg[j]++;
    this.counters.formed++;
  };
  Engine.prototype.removeBond = function (i, j) {
    if (!this.bondAge.delete(this.key(i, j))) { return; }
    var a = this.adj[i], b = this.adj[j];
    a.splice(a.indexOf(j), 1); b.splice(b.indexOf(i), 1);
    this.deg[i]--; this.deg[j]--;
    this.counters.broken++;
  };
  Engine.prototype.bondCount = function () { return this.bondAge.size; };

  Engine.prototype.substep = function () {
    var g = this.g, n = this.n, dt = this.opts.dt, L = this.opts.box, i, j, k;
    var x = this.x, y = this.y, z = this.z, vx = this.vx, vy = this.vy, vz = this.vz;
    var fx = this.fx, fy = this.fy, fz = this.fz;
    fx.fill(0); fy.fill(0); fz.fill(0);
    this.buildGrid();

    /* contact repulsion (Marte) + capture (Venere).
     * Exact optimisation (cycle 023): same pairs, same visiting order, same arithmetic as forPairs() + closure, but
     *  - the 27 neighbour-cell heads are collected once per cell, not once per particle;
     *  - a pair farther than R2 (= max(contact, rForm, rAtt)^2) cannot fire any branch, so it is dropped before them;
     *  - every cell list is in DESCENDING index order (buildGrid pushes i ascending at the head), so the first j <= i
     *    ends the list: `break` visits exactly the pairs the old `continue` visited.
     * tests/exact.test.mjs proves the state is bit-identical to tests/ref/engine-ref.js. */
    var rf2 = g.rForm * g.rForm, vcap2 = g.vCap * g.vCap, val = g.valence, kRep = g.kRep;
    var ra2 = g.rAtt * g.rAtt, kAtt = g.kAtt, rAtt = g.rAtt, qB = g.qBond * g.qTh, q = this.q, deg = this.deg;
    var R2 = Math.max(1.0, rf2, kAtt > 0 ? ra2 : 0);
    var nc = this.nc, head = this.head, next = this.next, nbh = this.nbh;
    for (var cz = 0; cz < nc; cz++) {
      for (var cy = 0; cy < nc; cy++) {
        for (var cx = 0; cx < nc; cx++) {
          var first = head[cx + nc * (cy + nc * cz)];
          if (first === -1) { continue; }
          var m = 0;
          for (var oz = -1; oz <= 1; oz++) {
            var zz = cz + oz; if (zz < 0 || zz >= nc) { continue; }
            for (var oy = -1; oy <= 1; oy++) {
              var yy = cy + oy; if (yy < 0 || yy >= nc) { continue; }
              for (var ox = -1; ox <= 1; ox++) {
                var xx = cx + ox; if (xx < 0 || xx >= nc) { continue; }
                var h = head[xx + nc * (yy + nc * zz)];
                if (h !== -1) { nbh[m++] = h; }
              }
            }
          }
          for (i = first; i !== -1; i = next[i]) {
            var xi = x[i], yi = y[i], zi = z[i];
            for (var t = 0; t < m; t++) {
              for (j = nbh[t]; j !== -1; j = next[j]) {
                if (j <= i) { break; }
                var dx = x[j] - xi, dy = y[j] - yi, dz = z[j] - zi;
                var d2 = dx * dx + dy * dy + dz * dz;
                if (d2 >= R2) { continue; }
                var active = q[i] >= qB && q[j] >= qB; /* Venere acts only between charged particles */
                if (d2 < 1.0 && d2 > 1e-12) {
                  var d = Math.sqrt(d2), f = kRep * (1 - d) / d;
                  fx[i] -= f * dx; fy[i] -= f * dy; fz[i] -= f * dz;
                  fx[j] += f * dx; fy[j] += f * dy; fz[j] += f * dz;
                } else if (active && kAtt > 0 && d2 < ra2 && !(deg[i] > 0 && deg[j] > 0 && this.bonded(i, j))) {
                  /* Venere: weak attraction, tapered to zero at d = 1 and at d = rAtt (continuous) */
                  var dd = Math.sqrt(d2), u = (dd - 1) / (rAtt - 1), fa = kAtt * 4 * u * (1 - u) / dd;
                  fx[i] += fa * dx; fy[i] += fa * dy; fz[i] += fa * dz;
                  fx[j] -= fa * dx; fy[j] -= fa * dy; fz[j] -= fa * dz;
                }
                if (active && d2 < rf2 && deg[i] < val && deg[j] < val) {
                  var rvx = vx[j] - vx[i], rvy = vy[j] - vy[i], rvz = vz[j] - vz[i];
                  if (rvx * rvx + rvy * rvy + rvz * rvz < vcap2 && !this.bonded(i, j)) { this.addBond(i, j); }
                }
              }
            }
          }
        }
      }
    }

    /* bond springs + damping, breaking by stretch */
    var brk = this.brk; brk.length = 0;
    var sb = g.sBreak;
    this.bondAge.forEach(function (age, key) {
      var a = Math.floor(key / n), b = key - a * n;
      var dx = x[b] - x[a], dy = y[b] - y[a], dz = z[b] - z[a];
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > sb) { brk.push(a, b); return; }
      if (d < 1e-9) { return; }
      var ux = dx / d, uy = dy / d, uz = dz / d;
      var vrel = (vx[b] - vx[a]) * ux + (vy[b] - vy[a]) * uy + (vz[b] - vz[a]) * uz;
      var f = g.kBond * (d - 1) + g.cBond * vrel;
      fx[a] += f * ux; fy[a] += f * uy; fz[a] += f * uz;
      fx[b] -= f * ux; fy[b] -= f * uy; fz[b] -= f * uz;
    });
    for (k = 0; k < brk.length; k += 2) { this.removeBond(brk[k], brk[k + 1]); }

    /* integrate (semi-implicit Euler) + friction (Saturno, exact decay) + walls */
    var damp = L3.MathExact.exp(-g.gamma * dt), vmax = this.opts.vmax, vmax2 = vmax * vmax;
    for (i = 0; i < n; i++) {
      vx[i] = (vx[i] + fx[i] * dt) * damp; vy[i] = (vy[i] + fy[i] * dt) * damp; vz[i] = (vz[i] + fz[i] * dt) * damp;
      var s2 = vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i];
      if (s2 > vmax2) { var sc = vmax / Math.sqrt(s2); vx[i] *= sc; vy[i] *= sc; vz[i] *= sc; this.counters.clamps++; }
      x[i] += vx[i] * dt; y[i] += vy[i] * dt; z[i] += vz[i] * dt;
      if (x[i] < 0.5) { x[i] = 1 - x[i]; vx[i] = -vx[i]; this.counters.wallHits++; } else if (x[i] > L - 0.5) { x[i] = 2 * L - 1 - x[i]; vx[i] = -vx[i]; this.counters.wallHits++; }
      if (y[i] < 0.5) { y[i] = 1 - y[i]; vy[i] = -vy[i]; this.counters.wallHits++; } else if (y[i] > L - 0.5) { y[i] = 2 * L - 1 - y[i]; vy[i] = -vy[i]; this.counters.wallHits++; }
      if (z[i] < 0.5) { z[i] = 1 - z[i]; vz[i] = -vz[i]; this.counters.wallHits++; } else if (z[i] > L - 0.5) { z[i] = 2 * L - 1 - z[i]; vz[i] = -vz[i]; this.counters.wallHits++; }
      if (!(isFinite(x[i]) && isFinite(y[i]) && isFinite(z[i]))) { this.counters.nan++; }
    }

    /* solar charge (Sole) */
    var invVs2 = 1 / (g.vS * g.vS);
    for (i = 0; i < n; i++) {
      var sp2 = vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i];
      var B = this.deg[i] > 0 ? 1 : g.sunFree;
      var rate = 1 - sp2 * invVs2;
      if (rate < 0) { rate *= g.drain; }
      var qn = this.q[i] + g.sigma * rate * B * dt;
      this.q[i] = qn > 0 ? qn : 0;
    }

    /* discharge (Luna -> Marte + Mercurio), deterministic order */
    for (i = 0; i < n; i++) {
      if (this.q[i] < g.qTh) { continue; }
      this.discharge(i);
    }
    this.step++;
  };

  Engine.prototype.discharge = function (i) {
    var g = this.g, dt = this.opts.dt, q = this.q[i], j, k;
    var x = this.x, y = this.y, z = this.z;
    var partners = this.adj[i].slice();
    /* observation only: time since a (then) bonded neighbour discharged on this particle */
    this.events.push({ step: this.step, i: i, dtNb: (this.step - this.lastDis[i]) * dt });
    /* C-1504a: bounded event buffer (the page runs with accelerated time) */
    if (this.events.length > MAX_EVENTS) { this.events.splice(0, this.events.length - MAX_EVENTS); }
    for (k = 0; k < partners.length; k++) { this.lastDis[partners[k]] = this.step; }
    this.counters.discharges++;

    var targets = partners;
    if (targets.length === 0) {
      /* unbonded: neighbours within rForm, via the spatial grid (C-1504b; the grid was built at the
       * start of the substep, so positions are within v*dt of the current ones — rForm >> v*dt) */
      targets = [];
      (function (self) {
        self.forEachNear(i, g.rForm, function (j) { targets.push(j); });
      })(this);
    }
    var E = g.eta * q;
    if (targets.length === 0) {
      /* isolated: random-direction kick (momentum not conserved; declared) */
      var ux0 = this.gauss(), uy0 = this.gauss(), uz0 = this.gauss();
      var nn = Math.sqrt(ux0 * ux0 + uy0 * uy0 + uz0 * uz0) || 1;
      var v = Math.sqrt(2 * E);
      this.vx[i] += v * ux0 / nn; this.vy[i] += v * uy0 / nn; this.vz[i] += v * uz0 / nn;
    } else {
      var Ep = E / targets.length, J = Math.sqrt(Ep); /* two unit masses at rest each get J^2/2 */
      for (k = 0; k < targets.length; k++) {
        j = targets[k];
        var dx = x[j] - x[i], dy = y[j] - y[i], dz = z[j] - z[i];
        var d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
        dx /= d; dy /= d; dz /= d;
        this.vx[i] -= J * dx; this.vy[i] -= J * dy; this.vz[i] -= J * dz;
        this.vx[j] += J * dx; this.vy[j] += J * dy; this.vz[j] += J * dz;
      }
    }
    /* Mercurio: charge transfer to bonded neighbours */
    if (partners.length > 0 && g.mu > 0) {
      var share = g.mu * q / partners.length;
      for (k = 0; k < partners.length; k++) { this.q[partners[k]] += share; }
    }
    for (k = 0; k < partners.length; k++) { this.removeBond(i, partners[k]); }
    this.q[i] = 0;
  };

  /* Advance `seconds` of simulated time; onSample(engine) every `every` seconds (optional). */
  Engine.prototype.run = function (seconds, every, onSample) {
    var dt = this.opts.dt, steps = Math.round(seconds / dt), per = every ? Math.max(1, Math.round(every / dt)) : 0;
    for (var s = 0; s < steps; s++) {
      this.substep();
      if (per && this.step % per === 0 && onSample) { onSample(this); }
    }
  };

  Engine.prototype.kinetic = function () {
    var e = 0;
    for (var i = 0; i < this.n; i++) { e += 0.5 * (this.vx[i] * this.vx[i] + this.vy[i] * this.vy[i] + this.vz[i] * this.vz[i]); }
    return e;
  };

  L3.Engine = Engine;
  L3.ENGINE_DEFAULTS = DEFAULTS;
  L3.ENGINE_VERSION = 'lab3d-engine/2';
})();
