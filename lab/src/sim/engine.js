/* Particle Elements — simulation engine (pure: no DOM, no clock, no un-seeded
 * randomness). See lab/tests/static.test.mjs and tools/build.mjs which enforce this.
 *
 * Fixed timestep (default dt = 1/240, cycle 010 §V0.4) with an accumulator capped
 * at `CAP_SECONDS / dt` sub-steps per frame. If real time outruns the cap, the
 * extra time is DROPPED and counted (simLostTime), never fed back (no spiral of
 * death) — AC/D-604.
 *
 * M0 corrections (cycle 009):
 *  - M0-01/02: the full-state hash is generated from PE.Registry and folds the EXACT
 *    bits of every registered state array (no round(v*1e6), no 1e9 substitution);
 *    a non-finite value makes the hash THROW instead of being hidden.
 *  - M0-03: a saved `tick` counter drives the noise; the cooldown is residual time;
 *    the flow field carries its own phase in the state; bond formation is indexed
 *    by the unordered pair and by `tick` (visit-order independent).
 *  - M0-05: fail-fast — any non-finite state value is detected and named.
 *  - M0-06: per-step energy account accumulation for PE.Ledger (independent formulas).
 *  - M0-07: the fixed rupture impulse is REMOVED; bondK = 0 no longer skips ageing,
 *    strain or rupture (only the spring force disappears).
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  var DT = 1 / 240, CAP_SECONDS = 1 / 30, VMAX = 30, AMAX = 2000;
  var CHAN_NOISE_X = 10, CHAN_NOISE_Y = 20, CHAN_FORM = 30;

  function modelFlags(model) {
    switch (model) {
      case 'A': return { localNoise: false, densityAttr: false, localStress: false, ambient: false };
      case 'B': return { localNoise: true, densityAttr: true, localStress: true, ambient: true };
      default: return { localNoise: true, densityAttr: true, localStress: true, ambient: false };
    }
  }

  function Engine(config) {
    this.config = config;
    this.flags = modelFlags(config.model);
    this.ambient = null;
    if (this.flags.ambient) {
      var keys = ['kRep', 'kAtt', 'noise', 'flow', 'bondK', 'bondForm', 'bondBreak'];
      var names = config.schedule.order, avg = {};
      keys.forEach(function (k) { var s = 0; names.forEach(function (n) { s += config.phases[n][k]; }); avg[k] = s / names.length; });
      this.ambient = avg;
    }
    this.phase = new PE.Phase.Controller(config);
    this.accumulator = 0;
    this.allocs(config.count);
    this.probationMetrics = null;
    this.history = [];
  }

  Engine.prototype.allocs = function (n) {
    this.n = n;
    this.w = this.config.fieldW; this.h = this.config.fieldH; this.r0 = this.config.r0;
    this.x = new Float64Array(n); this.y = new Float64Array(n);
    this.vx = new Float64Array(n); this.vy = new Float64Array(n);
    this.ax = new Float64Array(n); this.ay = new Float64Array(n);
    this.stress = new Float64Array(n); this.energy = new Float64Array(n);
    this.susc = new Float64Array(n);
    /* Cycle 011 (M2): heterogeneous population state (registered, hashed). */
    this.mass = new Float64Array(n);
    this.attM = new Float64Array(n); this.repM = new Float64Array(n); this.rhoM = new Float64Array(n);
    this.bondPM = new Float64Array(n); this.breakTM = new Float64Array(n);
    /* derived (recomputed at reset, not hashed): the square roots the hot
     * pair loop needs — no Math.sqrt in the inner loop. */
    this.attS = new Float64Array(n); this.bondPS = new Float64Array(n);
    /* Cycle 012 (G-M1b): effective multipliers used by pairCoeffs. In legacy
     * mode repE===repM and rhoE===rhoM (aliased → bit-identical), attS already
     * holds sqrt(attM). In planetary mode separate buffers hold base×mod. */
    var planetsOn = !!(this.config.planets);
    this.repE = planetsOn ? new Float64Array(n) : this.repM;
    this.rhoE = planetsOn ? new Float64Array(n) : this.rhoM;
    this.repEP = planetsOn ? new Float64Array(n) : null;
    this.rhoEP = planetsOn ? new Float64Array(n) : null;
    this.attSP = planetsOn ? new Float64Array(n) : null;
    this.formE = new Float64Array(n); this.breakE = new Float64Array(n);
    this.formS = new Float64Array(n);
    this.dampE = new Float64Array(n); this.noiseE = new Float64Array(n); this.stressE = new Float64Array(n);
    this.kM = 0; this.kT = 0; this.planets = null; this._planetaryChanged = false;
    this.popMode = this.config.population ? this.config.population.mode : 'legacy';
    var cap = Math.max(64, n * this.config.maxBonds);
    this.bonds = new PE.Bonds(cap, n, 4);
    this.grid = new PE.Grid(this.config.fieldW, this.config.fieldH, this.config.rc);
    this.safety = { vmax: 0, amax: 0, boundary: 0, escaped: 0, lostTime: 0, antiCollapse: 0 };
    this.nan = false; this.nanField = null;
    this.t = 0; this.step = 0; this.tick = 0; this.flowPhase = 0;
    this.formedPrev = 0; this.brokenPrev = 0;
    this.currentGlobals = { kRep: 24, kAtt: 6, bondK: 120 };
    this.prevGlobals = this.currentGlobals;
    this._pc = [0, 0, 0, 0, 0, 0]; this._pcOld = [0, 0, 0, 0, 0, 0];  /* pairCoeffs scratch */
    this.popStats = null;
    /* M0-06: running energy accounts (independent formulas) */
    this.ledger = PE.Ledger.accounts();
    this.momentum0 = null;
  };

  Engine.prototype.reset = function (seed, count) {
    var n = count || this.config.count;
    this.allocs(n);
    var cfg = this.config, rand = function (i, c) { return PE.Rng.unit(seed, 0, i, c); };
    for (var i = 0; i < n; i++) {
      this.x[i] = rand(i, 1) * cfg.fieldW;
      this.y[i] = rand(i, 2) * cfg.fieldH;
      this.vx[i] = (rand(i, 3) - 0.5) * 4;
      this.vy[i] = (rand(i, 4) - 0.5) * 4;
      this.stress[i] = 0; this.energy[i] = 0;
      this.susc[i] = this.flags.densityAttr ? (0.6 + 0.8 * rand(i, 5)) : 1;
    }
    /* Cycle 011 (M2): the population is generated from the declared
     * distributions (deterministic: same config + seed -> same arrays; they are
     * registered state, so the full-state hash certifies it). 'legacy' fills 1. */
    var pop = PE.Population.generate(cfg, n, seed);
    for (i = 0; i < n; i++) {
      this.mass[i] = pop.mass[i]; this.attM[i] = pop.attM[i]; this.repM[i] = pop.repM[i];
      this.rhoM[i] = pop.rhoM[i]; this.bondPM[i] = pop.bondPM[i]; this.breakTM[i] = pop.breakTM[i];
      this.attS[i] = Math.sqrt(pop.attM[i]); this.bondPS[i] = Math.sqrt(pop.bondPM[i]);
      if (this.popMode === 'dist') { this.susc[i] = 1; }  /* superseded by the multipliers */
    }
    this.popStats = PE.Population.stats(pop, n);
    /* Cycle 012 (G-M1b): effective multipliers. Legacy: identity (repE/rhoE
     * alias the population arrays; form/damp/noise/stress = 1) → pairCoeffs
     * values are bit-identical to pre-cycle-012 (AC-1202). */
    for (i = 0; i < n; i++) {
      this.formE[i] = 1; this.breakE[i] = 1; this.formS[i] = 1;
      this.dampE[i] = 1; this.noiseE[i] = 1; this.stressE[i] = 1;
      if (this.repE !== this.repM) { this.repE[i] = this.repM[i]; this.rhoE[i] = this.rhoM[i]; }
      if (this.repEP) { this.repEP[i] = this.repM[i]; this.rhoEP[i] = this.rhoM[i]; this.attSP[i] = this.attS[i]; }
    }
    this.kM = 0; this.kT = 0; this._planetaryChanged = false;
    /* Cycle 012 (G-M1b): in planetary mode the BASE parameters are CONSTANT
     * (the mean of the four reference keyframes) — the schedule/Regista must
     * NOT drive the dynamics (AC-1204). Computed once per reset. */
    this.planetsBase = null;
    if (cfg.planets) {
      var idsP = PE.Params.PHASE_IDS, nmP = ['fire', 'earth', 'air', 'water'], baseP = {};
      idsP.forEach(function (id) { var sp = 0; nmP.forEach(function (nm) { sp += cfg.phases[nm][id]; }); baseP[id] = sp / nmP.length; });
      this.planetsBase = baseP;
    }
    this.planets = cfg.planets ? PE.Planets.create(cfg, n, seed) : null;
    if (this.planets) { PE.Planets.apply(this.planets, this, 0); this._planetaryChanged = false; }
    this.t = 0; this.step = 0; this.tick = 0; this.flowPhase = 0; this.nan = false; this.nanField = null;
    this.phase = new PE.Phase.Controller(cfg);
    this.currentGlobals = this.phase.at(0).params;
    this.prevGlobals = this.currentGlobals;
    this.momentum0 = PE.Ledger.momentum(this);
  };

  /* Reset the running ledger accounts (start of a measurement window). */
  Engine.prototype.resetLedger = function () { PE.Ledger.zero(this.ledger); return this.ledger; };

  /* Independent kinematic energy delta of a velocity increment dv on a particle
   * of mass m: m·v·dv + ½m|dv|². Cycle 011: mass-aware (legacy m=1 -> identical). */
  function accelWork(m, vx0, vy0, dvx, dvy) { return m * ((vx0 * dvx + vy0 * dvy) + 0.5 * (dvx * dvx + dvy * dvy)); }

  /* One fixed sub-step with the given effective (interpolated) parameters. */
  Engine.prototype.substep = function (t) {
    var cfg = this.config, ph = this.phase.at(t), p = ph.params, flags = this.flags;
    if (this.planets) { p = this.planetsBase; }   /* no scheduler: constant base */
    if (this.ambient) {
      var A = this.ambient;
      p = Object.assign({}, p, { kRep: A.kRep, kAtt: A.kAtt, noise: A.noise, flow: A.flow, bondK: A.bondK, bondForm: A.bondForm, bondBreak: A.bondBreak });
    }
    this.currentGlobals = p;
    var prevG = this.prevGlobals;
    /* Cycle 012 (G-M1b): refresh the planetary multipliers on cadence; the
     * modulation ΔU between refreshes is accounted (acc.planet). */
    if (this.planets && this.step % this.planets.refresh === 0) {
      PE.Planets.apply(this.planets, this, t);
      this._planetaryChanged = true;
    } else { this._planetaryChanged = false; }
    var useOld = this._planetaryChanged && this.repEP !== null;
    var globalsChanged = this._planetaryChanged || (prevG !== null && (prevG.kRep !== p.kRep || prevG.kAtt !== p.kAtt || prevG.bondK !== p.bondK));
    var acc = this.ledger;
    var n = this.n, x = this.x, y = this.y, vx = this.vx, vy = this.vy, ax = this.ax, ay = this.ay;
    var r0 = cfg.r0, rc = cfg.rc, rForm = cfg.rForm, maxDeg = cfg.maxBonds, i;
    ax.fill(0); ay.fill(0);
    this.grid.build(x, y, n);
    if (this.grid.escaped > 0) { this.safety.escaped += this.grid.escaped; }

    var g = this.grid, head = g.head, next = g.next, nx = g.nx, ny = g.ny;
    var rc2 = rc * rc;
    var mass = this.mass, pc = this._pc, pcOld = this._pcOld;
    /* --- pair repulsion + attraction (Cycle 011: effective PER-PAIR coefficients
     *     through the single source PE.Forces.pairCoeffs; ax is a FORCE, the
     *     integrator divides by mass; anti-collapse clamps are COUNTED) --- */
    for (var gy = 0; gy < ny; gy++) {
      for (var gx = 0; gx < nx; gx++) {
        for (i = head[gx + nx * gy]; i !== -1; i = next[i]) {
          for (var ox = 0; ox <= 1; ox++) {
            for (var oy = (ox === 0 ? 0 : -1); oy <= 1; oy++) {
              var cx = gx + ox, cy = gy + oy;
              if (cx < 0 || cy < 0 || cx >= nx || cy >= ny) { continue; }
              for (var j = head[cx + nx * cy]; j !== -1; j = next[j]) {
                if (j === i) { continue; }
                if (ox === 0 && oy === 0 && j < i) { continue; }
                var dx = x[j] - x[i], dy = y[j] - y[i];
                var d2 = dx * dx + dy * dy;
                if (d2 >= rc2 || d2 === 0) { continue; }
                var d = Math.sqrt(d2);
                PE.Forces.pairCoeffs(pc, this, i, j, p);
                if (d >= pc[3]) { continue; }   /* per-pair interaction radius (dist) */
                var f = PE.Forces.pairForce(d, pc[2], pc[3], pc[0], pc[1], pc[5]);
                if (pc[4]) { this.safety.antiCollapse++; }
                var inv = f / d;
                ax[i] -= dx * inv; ay[i] -= dy * inv;   /* f>0 = repulsion: push i AWAY from j (cycle 013, D-012-SIGN) */
                ax[j] += dx * inv; ay[j] += dy * inv;
                /* Cycle 012 (G-M1b): components M (momentum exchange, internal →
                 * conserves momentum) and T (tangential, non-conservative).
                 * Off by default (kM=kT=0 → legacy identical). */
                if (this.kM > 0 || this.kT > 0) {
                  var ux = dx / d, uy = dy / d, mi2 = mass[i], mj2 = mass[j];
                  if (this.kM > 0) {
                    var vr = (vx[i] - vx[j]) * ux + (vy[i] - vy[j]) * uy;
                    var Fm = -this.kM * vr;
                    ax[i] += Fm * ux; ay[i] += Fm * uy; ax[j] -= Fm * ux; ay[j] -= Fm * uy;
                    acc.mom += accelWork(mi2, vx[i], vy[i], Fm * ux * DT / mi2, Fm * uy * DT / mi2)
                             + accelWork(mj2, vx[j], vy[j], -Fm * ux * DT / mj2, -Fm * uy * DT / mj2);
                  }
                  if (this.kT > 0) {
                    var vt = (vx[i] - vx[j]) * (-uy) + (vy[i] - vy[j]) * ux;
                    var Ft = -this.kT * vt, tx = -uy, ty = ux;   /* tangential friction (dissipative) */
                    ax[i] += Ft * tx; ay[i] += Ft * ty; ax[j] -= Ft * tx; ay[j] -= Ft * ty;
                    acc.tang += accelWork(mi2, vx[i], vy[i], Ft * tx * DT / mi2, Ft * ty * DT / mi2)
                              + accelWork(mj2, vx[j], vy[j], -Ft * tx * DT / mj2, -Ft * ty * DT / mj2);
                  }
                }
                if (globalsChanged) {
                  PE.Forces.pairCoeffs(pcOld, this, i, j, useOld ? p : prevG, useOld);
                  var dU = PE.Forces.pairPotential(d, pc[2], pc[3], pc[0], pc[1], pc[5]) - PE.Forces.pairPotential(d, pcOld[2], pcOld[3], pcOld[0], pcOld[1], pcOld[5]);
                  if (useOld) { acc.planet += dU; } else { acc.regia += dU; }
                }
              }
            }
          }
        }
      }
    }

    /* --- bonds: strain, age, fatigue, rupture (M0-07: independent of bondK) --- */
    var bonds = this.bonds, kSpring = p.bondK, dead = null;
    var breakTM = this.breakTM;
    bonds.decayCooldown(DT);
    if (bonds.n > 0) {
      for (var s = 0; s < bonds.n; s++) {
        var a = bonds.a[s], b = bonds.b[s];
        var bdx = x[a] - x[b], bdy = y[a] - y[b];
        var br = Math.hypot(bdx, bdy) || 1e-9;
        var rest = bonds.rest[s], strain = (br - rest) / rest;
        bonds.age[s] += DT;
        bonds.strain[s] = strain;
        if (globalsChanged) { acc.regia += PE.Forces.bondPotential(br, rest, kSpring) - PE.Forces.bondPotential(br, rest, prevG.bondK); }
        if (kSpring > 0) {
          var ux = bdx / br, uy = bdy / br;
          var rvn = (vx[a] - vx[b]) * ux + (vy[a] - vy[b]) * uy;
          var fdamp = -0.3 * rvn;
          /* M0-06: the spring damper is a declared sink; its work is measured with
           * an independent formula (the same kinematic identity used elsewhere).
           * Cycle 011: mass-aware — the damper force is equal/opposite, so the two
           * velocity increments differ when the masses differ (dv = F·dt/m). */
          var ma = mass[a], mb = mass[b];
          var dvax = fdamp * ux * DT / ma, dvay = fdamp * uy * DT / ma;
          var dvbx = -fdamp * ux * DT / mb, dvby = -fdamp * uy * DT / mb;
          acc.damper += accelWork(ma, vx[a], vy[a], dvax, dvay) + accelWork(mb, vx[b], vy[b], dvbx, dvby);
          var fspring = -kSpring * (br - rest) + fdamp;
          ax[a] += fspring * ux; ay[a] += fspring * uy;
          ax[b] -= fspring * ux; ay[b] -= fspring * uy;
        }
        var restBefore = rest;
        if (this.config.rupture === 'S3') { rest = rest * (1 - p.actuator * DT); bonds.rest[s] = rest; }
        if (this.config.rupture === 'S4') { bonds.fatigue[s] += Math.abs(strain) * p.fatigue * DT; }
        if (rest !== restBefore) {
          /* actuator changes the spring's rest length at fixed positions: a source */
          var uAfter = PE.Forces.bondPotential(br, rest, kSpring);
          var uBefore = PE.Forces.bondPotential(br, restBefore, kSpring);
          acc.actuator += (uAfter - uBefore);
        }
        var sbar = 0.5 * (this.stress[a] + this.stress[b]);
        var strength = 1 / (1 + 0.8 * sbar);
        bonds.strength[s] = strength;
        /* Cycle 011 (M2): the break threshold is per-pair (mean of the two
         * individual multipliers; legacy = 1 everywhere -> identical behaviour). */
        var sigma = p.bondBreak * strength * 0.5 * (breakTM[a] * this.breakE[a] + breakTM[b] * this.breakE[b]);
        var cause = null;
        if (this.config.rupture === 'S4') { if (bonds.fatigue[s] > p.fatigueBreak) { cause = 'fatigue'; } }
        if (!cause && Math.abs(strain) > sigma) { cause = 'strain'; }
        if (!cause && this.config.rupture === 'S1' && sbar > p.activationBreak && Math.abs(strain) > 0.15 * sigma) { cause = 'activation'; }
        if (cause && bonds.age[s] > 0.15) { (dead || (dead = [])).push([s, cause]); }
      }
    }
    if (dead) {
      dead.sort(function (u, w) { return w[0] - u[0]; });
      for (var q = 0; q < dead.length; q++) {
        var s2 = dead[q][0], cause = dead[q][1];
        var a2 = bonds.a[s2], b2 = bonds.b[s2];
        var br2 = Math.hypot(x[a2] - x[b2], y[a2] - y[b2]) || 1e-9;
        /* M0-07: no fixed rupture impulse. The elastic energy of the spring is
         * released (removed from U) and accounted; no energy is injected. */
        if (kSpring > 0) { acc.events -= PE.Forces.bondPotential(br2, bonds.rest[s2], kSpring); }
        bonds.brokenByCause[cause]++;
        bonds.remove(bonds.key(a2, b2), cfg.cooldown);
      }
    }

    /* --- flow field (own phase in the state), noise, damping (Cycle 011: the
     *     accounts are mass-aware; the noise/damping increments themselves stay
     *     per-unit-mass "acceleration" operators — a declared modelling choice,
     *     documented, so heavy and light particles get the same kick) --- */
    var sq = Math.sqrt(DT);
    for (i = 0; i < n; i++) {
      var vx0, vy0, dvx, dvy, mi = mass[i];
      /* noise (indexed by the saved tick, not step) */
      var amp = p.noise * this.noiseE[i];
      if (flags.localNoise) { amp *= (1 + 1.0 * this.stress[i] * this.susc[i]); }
      if (amp > 0) {
        vx0 = vx[i]; vy0 = vy[i];
        dvx = amp * sq * PE.Rng.gauss(cfg.seed, this.tick, i, CHAN_NOISE_X);
        dvy = amp * sq * PE.Rng.gauss(cfg.seed, this.tick, i, CHAN_NOISE_Y);
        acc.noise += accelWork(mi, vx0, vy0, dvx, dvy);
        vx[i] = vx0 + dvx; vy[i] = vy0 + dvy;
      }
      /* explicit flow field (a declared stage direction) */
      if (p.flow > 0) {
        var fl = PE.Forces.flow(x[i], y[i], this.flowPhase, cfg.fieldW, cfg.fieldH);
        vx0 = vx[i]; vy0 = vy[i];
        dvx = p.flow * (fl[0] - vx0) * DT;
        dvy = p.flow * (fl[1] - vy0) * DT;
        acc.flow += accelWork(mi, vx0, vy0, dvx, dvy);
        vx[i] = vx0 + dvx; vy[i] = vy0 + dvy;
      }
      /* soft walls (conservative, part of the pair/bond/wall potential) */
      var wm = cfg.wallMargin;
      if (wm > 0 && cfg.wallK > 0) {
        if (x[i] < wm) { ax[i] += cfg.wallK * (wm - x[i]) / wm; }
        else if (x[i] > cfg.fieldW - wm) { ax[i] -= cfg.wallK * (x[i] - (cfg.fieldW - wm)) / wm; }
        if (y[i] < wm) { ay[i] += cfg.wallK * (wm - y[i]) / wm; }
        else if (y[i] > cfg.fieldH - wm) { ay[i] -= cfg.wallK * (y[i] - (cfg.fieldH - wm)) / wm; }
      }
      /* conservative force + damping, applied as one step (damping measured apart).
       * ax is a FORCE: the increment is F/m·dt (legacy m=1 -> identical). */
      var vb_x = vx[i], vb_y = vy[i];
      var dmp = p.damping * this.dampE[i];
      var dvdx = -dmp * vb_x * DT, dvdy = -dmp * vb_y * DT;
      acc.damping += accelWork(mi, vb_x, vb_y, dvdx, dvdy);
      vx[i] = vb_x + (ax[i] * DT) / mi + dvdx;
      vy[i] = vb_y + (ay[i] * DT) / mi + dvdy;
      /* safety clamps, counted (and their energy change measured) */
      var amag = Math.hypot(ax[i], ay[i]);
      if (amag > AMAX) { this.safety.amax++; }
      var vmag = Math.hypot(vx[i], vy[i]);
      if (vmag > VMAX) {
        vx0 = vx[i]; vy0 = vy[i];
        vx[i] *= VMAX / vmag; vy[i] *= VMAX / vmag;
        acc.clamps += accelWork(mi, vx0, vy0, vx[i] - vx0, vy[i] - vy0);
        this.safety.vmax++;
      }
      x[i] += vx[i] * DT; y[i] += vy[i] * DT;
      if (x[i] < 0) { vx0 = vx[i]; x[i] = 0; vx[i] = Math.abs(vx[i]) * 0.5; acc.clamps += accelWork(mi, vx0, vy[i], vx[i] - vx0, 0); this.safety.boundary++; }
      else if (x[i] > cfg.fieldW) { vx0 = vx[i]; x[i] = cfg.fieldW; vx[i] = -Math.abs(vx[i]) * 0.5; acc.clamps += accelWork(mi, vx0, vy[i], vx[i] - vx0, 0); this.safety.boundary++; }
      if (y[i] < 0) { vy0 = vy[i]; y[i] = 0; vy[i] = Math.abs(vy[i]) * 0.5; acc.clamps += accelWork(mi, vx[i], vy0, 0, vy[i] - vy0); this.safety.boundary++; }
      else if (y[i] > cfg.fieldH) { vy0 = vy[i]; y[i] = cfg.fieldH; vy[i] = -Math.abs(vy[i]) * 0.5; acc.clamps += accelWork(mi, vx[i], vy0, 0, vy[i] - vy0); this.safety.boundary++; }
      /* internal energy (S1) */
      if (flags.localStress) {
        var st = this.stress[i];
        var rate = p.stressRate * this.stressE[i], dec = p.stressDecay;
        st += (rate - dec * st) * DT;
        this.stress[i] = st < 0 ? 0 : (st > 1 ? 1 : st);
      }
    }

    /* --- bond formation (M0-03: unordered pair key + tick; visit-order independent) --- */
    if (p.bondForm > 0) {
      for (gy = 0; gy < ny; gy++) {
        for (gx = 0; gx < nx; gx++) {
          for (i = head[gx + nx * gy]; i !== -1; i = next[i]) {
            for (ox = 0; ox <= 1; ox++) {
              for (oy = (ox === 0 ? 0 : -1); oy <= 1; oy++) {
                cx = gx + ox; cy = gy + oy;
                if (cx < 0 || cy < 0 || cx >= nx || cy >= ny) { continue; }
                for (j = head[cx + nx * cy]; j !== -1; j = next[j]) {
                  if (j === i) { continue; }
                  if (ox === 0 && oy === 0 && j < i) { continue; }
                  var fdx = x[j] - x[i], fdy = y[j] - y[i];
                  if (fdx * fdx + fdy * fdy >= rForm * rForm) { continue; }
                  var rvx = vx[i] - vx[j], rvy = vy[i] - vy[j];
                  if (rvx * rvx + rvy * rvy > 4) { continue; }
                  if (!bonds.canAdd(i, j, maxDeg)) { continue; }
                  var pk = bonds.key(i, j);
                  /* Cycle 011 (M2): per-pair formation propensity sqrt(bondPM_i·bondPM_j)
                   * (legacy = 1 -> identical). */
                  if (PE.Rng.unit(cfg.seed, this.tick, pk, CHAN_FORM) < p.bondForm * DT * this.bondPS[i] * this.bondPS[j] * this.formS[i] * this.formS[j]) {
                    var lo = i < j ? i : j, hi = i < j ? j : i;
                    /* the rest length is the pair's preferred distance (per-pair in dist) */
                    PE.Forces.pairCoeffs(pc, this, lo, hi, p);
                    var restF = pc[2];
                    if (kSpring > 0) { var rr = Math.hypot(x[hi] - x[lo], y[hi] - y[lo]); acc.events += PE.Forces.bondPotential(rr, restF, kSpring); }
                    bonds.add(lo, hi, restF);
                  }
                }
              }
            }
          }
        }
      }
    }

    this.t += DT; this.step++; this.tick++; this.flowPhase += DT * 0.5;
    this.prevGlobals = p;
    /* Cycle 012: keep the previous effective buffers for the next refresh's ΔU. */
    if (this.planets && this._planetaryChanged) {
      for (i = 0; i < this.n; i++) { this.repEP[i] = this.repE[i]; this.rhoEP[i] = this.rhoE[i]; this.attSP[i] = this.attS[i]; }
    }
    /* fail-fast (M0-05) */
    var nf = this.firstNonFinite();
    this.nan = nf ? nf.index : false; this.nanField = nf ? nf.field : null;
    return ph;
  };

  /* M0-05: first non-finite state value, named. No 0/null substitution anywhere. */
  Engine.prototype.firstNonFinite = function () {
    var names = PE.Registry.engineState.concat(['ax', 'ay']), i, a;
    for (var f = 0; f < names.length; f++) {
      a = this[names[f]];
      for (i = 0; i < this.n; i++) { if (!Number.isFinite(a[i])) { return { field: names[f], index: i }; } }
    }
    var b = this.bonds, bf = ['age', 'rest', 'strain', 'fatigue', 'strength'];
    for (f = 0; f < bf.length; f++) {
      a = b[bf[f]];
      for (i = 0; i < b.n; i++) { if (!Number.isFinite(a[i])) { return { field: 'bond.' + bf[f], index: i }; } }
    }
    for (i = 0; i < this.n; i++) {
      var u = b.cdUntil[i];
      for (var k = 0; k < b.cdSlots; k++) { if (!Number.isFinite(u[k])) { return { field: 'bond.cdUntil', index: i }; } }
    }
    /* Cycle 012: planetary per-particle state (sens/eps/phi) + global knobs. */
    if (this.planets) {
      var P = PE.Planets.PLANETS;
      for (var pq = 0; pq < P.length; pq++) {
        var nm = P[pq], arrs = [this.planets.sens[nm], this.planets.eps[nm], this.planets.phi[nm]];
        for (var ai = 0; ai < 3; ai++) { var aa = arrs[ai]; for (i = 0; i < this.n; i++) { if (!Number.isFinite(aa[i])) { return { field: 'planets.' + nm + '.a' + ai, index: i }; } } }
      }
      if (!Number.isFinite(this.kM + this.kT)) { return { field: 'planetary.kMT', index: -1 }; }
    }
    if (!Number.isFinite(this.t + this.flowPhase)) { return { field: 'time', index: -1 }; }
    return null;
  };

  Engine.prototype.advance = function (realDt) {
    this.accumulator += realDt;
    var steps = 0, ph = null;
    var cap = Math.max(1, Math.round(CAP_SECONDS / DT));
    while (this.accumulator >= DT && steps < cap) {
      ph = this.substep(this.t);
      this.accumulator -= DT; steps++;
      if (this.nan !== false) { this.accumulator = 0; break; }
    }
    if (this.accumulator >= DT) { this.safety.lostTime += this.accumulator; this.accumulator = 0; }
    return { steps: steps, phase: ph };
  };

  Engine.prototype.metrics = function () {
    var m = PE.Metrics.compute(this, this.bonds);
    m.formedPerSec = 0; m.brokenPerSec = 0;
    m.time = this.t;
    return m;
  };

  Engine.prototype.snapshot = function () { return PE.Snapshot.take(this, this.bonds); };

  /* --- M0-01/02: full-state hash, bit-exact over the registry --- */
  function foldU32(h, buffer, byteOffset, wordLen) {
    var u = new Uint32Array(buffer, byteOffset, wordLen);
    for (var i = 0; i < wordLen; i++) { h = PE.Rng.mix((h ^ u[i]) | 0); }
    return h;
  }
  Engine.hash = function (eng) {
    var nf = eng.firstNonFinite();
    if (nf) { throw new Error('Engine.hash: non-finite value in ' + nf.field + '[' + nf.index + ']'); }
    var h = 0x811c9dc5 >>> 0;
    /* scalar time values, exact bits */
    var tarr = [eng.t, eng.flowPhase];
    for (var s = 0; s < tarr.length; s++) { h = foldU32(h, new Float64Array([tarr[s]]).buffer, 0, 2); }
    h = PE.Rng.mix((h ^ (eng.step | 0)) | 0);
    h = PE.Rng.mix((h ^ (eng.tick | 0)) | 0);
    /* every registered state array, at its live length */
    var segs = PE.Registry.segments(eng);
    for (var g = 0; g < segs.length; g++) {
      var seg = segs[g];
      if (seg.nested) {
        for (var i = 0; i < seg.len; i++) { h = foldU32(h, seg.nested[i].buffer, 0, seg.nested[i].length); }
      } else {
        h = foldU32(h, seg.array.buffer, seg.array.byteOffset, seg.len * (seg.array.BYTES_PER_ELEMENT / 4));
      }
    }
    /* bond set: sorted pair keys */
    var keys = [];
    for (var b = 0; b < eng.bonds.n; b++) { keys.push(eng.bonds.key(eng.bonds.a[b], eng.bonds.b[b])); }
    keys.sort(function (a, b) { return a - b; });
    for (var k = 0; k < keys.length; k++) { h = PE.Rng.mix((h ^ keys[k]) | 0); }
    return h.toString(16);
  };

  PE.Engine = Engine;
  /* M0-06: allow the fixed step to be changed for the convergence test
   * (residual at dt and dt/2 must scale like the integrator order). The default
   * is 1/240 since cycle 010 (V0.4); the page and the suites read it via getDt(). */
  PE.Engine.setDt = function (v) { DT = v; return DT; };
  PE.Engine.getDt = function () { return DT; };
})();