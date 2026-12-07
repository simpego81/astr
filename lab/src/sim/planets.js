/* Particle Elements — Planetary Force Engine (pure). Cycle 012, G-M1b.
 *
 * Seven planetary channels, each a signed weight vector over a small set of
 * force components, with a periodic modulation. NO element depends on the
 * recognized phase: the channels run continuously (spec §1, §3.1, §5.5, §11).
 *
 * Design (ratified decisions G-D1…G-D3 in docs/particle-elements/gen-algo-g-m0.md):
 *   z_i,c(t) = Σ_p W[p][c] · A_p · S_i,p · g_i,p(t)
 *   m_i,c(t) = exp( clamp( z_i,c(t), −L, +L ) )        (log-linear, bounded)
 *   g_i,p(t) = (1−κ)·w_p(2π t/T_p + φ_p) + κ·w_p(2π t/(T_p(1+ε_i,p)) + φ_p + φ_i,p)
 * where w_p ∈ [−1,1] is the waveform, φ_p is the PLANET's initial phase drawn
 * from the evaluation seed (NOT a genome, G-D3.1), and ε_i,p, φ_i,p are the
 * INDIVIDUAL cycle dispersion and phase (§4.2).
 *
 * Components map onto the engine's existing multiplier slots + two new base
 * strengths (M momentum exchange, T tangential); see COMP and apply().
 *
 * RNG: sensitivities and individual cycles are drawn on channels spaced by 3
 * (AC-1217): PE.Rng.gauss/unit consume chan, chan+1, chan+2, so consecutive
 * channels are NOT independent (cycle-012 error: rng-channel-overlap). Base
 * channel 200; stride 3 → 210, 213, … are unused by other modules.
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  var PLANETS = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'];
  var SHAPES = ['sine', 'asym', 'pulse', 'plateau', 'harmonic'];

  /* The components a planet can weight. Each maps to a concrete engine effect
   * (see apply()). M and T are NEW (spec §2.2): M = momentum exchange between
   * neighbours (conserves momentum), T = tangential (non-conservative). */
  var COMP = ['R', 'A', 'rho', 'Bf', 'Bs', 'D', 'H', 'E', 'M', 'T'];

  /* G-D2 initial assignment, signed. Magnitude 1 unless noted.
   * Deviation (declared): Moon.D = −1 (reduces damping → fluidity, §2.1
   * "oscillazione, adattamento"); G-M0 wrote "D±". Mercury.Bf = +0.5 (weaker
   * bond formation). These signs are research hypotheses (stage 2 makes them genes). */
  var W = {
    saturn:  { Bs: +1, D: +1, R: +1 },
    jupiter: { rho: +1, A: +1, M: +1 },
    mars:    { R: +1, H: +1, Bs: -1 },
    sun:     { M: +1, E: +1, T: +1 },
    venus:   { A: +1, Bf: +1 },
    mercury: { M: +1, Bf: +0.5, E: +1 },
    moon:    { D: -1, E: +1 }
  };

  /* Default cycle per planet (stage 1 hypothesis): period in seconds, shape,
   * amplitude. Durations of the four reference phases are ~5–8 s (O-3), so the
   * periods are the "clock" that lets a modulation traverse the regime space. */
  var DEF = {
    saturn:  { T: 64, shape: 'plateau', A: 1.0 },
    jupiter: { T: 52, shape: 'asym', A: 0.9 },
    mars:    { T: 24, shape: 'pulse', A: 1.2 },
    sun:     { T: 40, shape: 'sine', A: 1.0 },
    venus:   { T: 30, shape: 'harmonic', A: 0.8 },
    mercury: { T: 16, shape: 'asym', A: 1.0 },
    moon:    { T: 12, shape: 'sine', A: 1.1 }
  };

  var CHAN_BASE = 200;   /* RNG base channel; each planet uses +3 per property */
  var TAU = 6.283185307179586;

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  /* Bounded waveform w(θ) ∈ [−1, 1]. Not a single sinusoid (spec §3.1). */
  function wave(shape, th) {
    switch (shape) {
      case 'asym': return (Math.sin(th) + 0.35 * Math.sin(2 * th)) / 1.35;
      case 'pulse': { var c = (1 + Math.cos(th)) * 0.5; var c4 = c * c * c * c; return 2 * c4 - 1; }
      case 'plateau': return Math.tanh(3 * Math.sin(th)) / Math.tanh(3);
      case 'harmonic': return 0.7 * Math.sin(th) + 0.3 * Math.sin(2 * th + 0.8);
      default: return Math.sin(th);
    }
  }

  /* Per-particle phase offsets of the individual cycle (AC-1206: reported). */
  function gaussTrunc(seed, id, chan, mean, sd, lo, hi) {
    return clamp(mean + sd * PE.Rng.gauss(seed, 0, id, chan), lo, hi);
  }

  /* Create the planetary state for n particles. config.planets (optional):
   *   { L, kappa, refresh, sens:{sd,min,max}, kM, kT,
   *     planets:{ <name>:{T,shape,A,sign?} } }  (all optional, validated upstream) */
  function create(cfg, n, seed) {
    var p = cfg.planets || {};
    var L = Number.isFinite(p.L) ? p.L : 1.0;
    var kappa = Number.isFinite(p.kappa) ? p.kappa : 0.25;
    var refresh = Number.isFinite(p.refresh) ? Math.max(1, Math.round(p.refresh)) : 8;
    var sspec = p.sens || {};
    var sSd = Number.isFinite(sspec.sd) ? sspec.sd : 0.3;
    var sMin = Number.isFinite(sspec.min) ? sspec.min : 0.1;
    var sMax = Number.isFinite(sspec.max) ? sspec.max : 2.5;

    var plan = {};
    for (var q = 0; q < PLANETS.length; q++) {
      var name = PLANETS[q], def = DEF[name], ov = (p.planets && p.planets[name]) || {};
      plan[name] = {
        T: Number.isFinite(ov.T) ? ov.T : def.T,
        shape: SHAPES.indexOf(ov.shape) >= 0 ? ov.shape : def.shape,
        A: Number.isFinite(ov.A) ? ov.A : def.A,
        phi: PE.Rng.unit(seed, 0, q, CHAN_BASE + 2) * TAU   /* planet phase from seed, NOT a genome */
      };
    }

    var sens = {}, eps = {}, phi = {};
    for (q = 0; q < PLANETS.length; q++) {
      name = PLANETS[q];
      var cS = CHAN_BASE + 3 * q, cE = CHAN_BASE + 3 * q + 60, cP = CHAN_BASE + 3 * q + 90;
      sens[name] = new Float64Array(n); eps[name] = new Float64Array(n); phi[name] = new Float64Array(n);
      for (var i = 0; i < n; i++) {
        sens[name][i] = gaussTrunc(seed, i, cS, 1, sSd, sMin, sMax);
        eps[name][i] = gaussTrunc(seed, i, cE, 0, 0.05, -0.3, 0.3);
        phi[name][i] = PE.Rng.unit(seed, 0, i, cP) * TAU;
      }
    }
    return { L: L, kappa: kappa, refresh: refresh, plan: plan, sens: sens, eps: eps, phi: phi, tRef: -1, meanS: null };
  }

  /* g_i,p(t): common cycle + individual cycle (κ coupling, §4.2). */
  function gi(pl, name, i, t) {
    var P = pl.plan[name], shape = P.shape;
    var common = wave(shape, TAU * t / P.T + P.phi);
    var ind = wave(shape, TAU * t / (P.T * (1 + pl.eps[name][i])) + P.phi + pl.phi[name][i]);
    return (1 - pl.kappa) * common + pl.kappa * ind;
  }

  /* Signed weights of one component over the seven planets, given the
   * per-planet terms wv[q] = A_p·S_i,p·g_i,p. */
  function weightSum(comp, wv) {
    var s = 0;
    for (var q = 0; q < PLANETS.length; q++) {
      var w = W[PLANETS[q]][comp];
      if (w) { s += w * wv[q]; }
    }
    return s;
  }

  /* Fill the engine's effective per-particle arrays and global strengths at
   * time t. Refresh cadence: every `refresh` substeps (the caller decides).
   * The per-planet term A_p·S_i,p·g_i,p is built once per particle; each
   * component then sums its signed weights over that. */
  function apply(pl, eng, t) {
    var n = eng.n, L = pl.L, i, q, name;
    var wv = new Array(PLANETS.length);          /* reused per particle */
    /* A_p·S_i,p·g_i,p computed ONCE per (planet, particle): feeds both the global
     * mean (M, T) and the per-particle components (Optimizer step, cycle 012). */
    var term = pl._term;
    if (!term || term[0].length !== n) {
      term = pl._term = [];
      for (q = 0; q < PLANETS.length; q++) { term.push(new Float64Array(n)); }
    }
    var gS = new Array(PLANETS.length), s, a;
    for (q = 0; q < PLANETS.length; q++) {
      name = PLANETS[q]; a = pl.sens[name]; s = 0;
      var Aq = pl.plan[name].A, tq = term[q];
      for (i = 0; i < n; i++) { tq[i] = Aq * a[i] * gi(pl, name, i, t); s += tq[i]; }
      gS[q] = s / n;
    }
    for (i = 0; i < n; i++) {
      for (q = 0; q < PLANETS.length; q++) { wv[q] = term[q][i]; }
      var z;
      z = clamp(weightSum('R', wv), -L, L); eng.repE[i] = eng.repM[i] * Math.exp(z);
      z = clamp(weightSum('A', wv), -L, L); eng.attS[i] = Math.sqrt(eng.attM[i] * Math.exp(z));
      z = clamp(weightSum('rho', wv), -L, L); eng.rhoE[i] = eng.rhoM[i] * Math.exp(z);
      z = clamp(weightSum('Bf', wv), -L, L); eng.formE[i] = Math.exp(z); eng.formS[i] = Math.sqrt(eng.formE[i]);
      z = clamp(weightSum('Bs', wv), -L, L); eng.breakE[i] = Math.exp(z);
      z = clamp(weightSum('D', wv), -L, L); eng.dampE[i] = Math.exp(z);
      z = clamp(weightSum('H', wv), -L, L); eng.noiseE[i] = Math.exp(z);
      z = clamp(weightSum('E', wv), -L, L); eng.stressE[i] = Math.exp(z);
    }
    eng.kM = (eng.config.planets && Number.isFinite(eng.config.planets.kM) ? eng.config.planets.kM : 0) * Math.exp(clamp(weightSum('M', gS), -L, L));
    eng.kT = (eng.config.planets && Number.isFinite(eng.config.planets.kT) ? eng.config.planets.kT : 0) * Math.exp(clamp(weightSum('T', gS), -L, L));
    pl.tRef = t;
    return pl;
  }

  /* AC-1210 (§8.3 tension, made measurable): given a base vector b_c and a set
   * of target points v_{point,c} for component c, the minimal symmetric log
   * clamp L that lets ONE base + exp envelope reach every point:
   *   L_req(c) = max over points of |ln(v/b)|.  Feasible iff L_req <= L_used. */
  function requiredL(base, points) {
    var out = {}, c, k, mx;
    var comps = Object.keys(base);
    for (k = 0; k < comps.length; k++) {
      c = comps[k]; mx = 0;
      for (var pi = 0; pi < points.length; pi++) {
        var v = points[pi][c];
        if (!Number.isFinite(v) || v <= 0 || !Number.isFinite(base[c]) || base[c] <= 0) { mx = Infinity; continue; }
        var z = Math.abs(Math.log(v / base[c]));
        if (z > mx) { mx = z; }
      }
      out[c] = mx;
    }
    return out;
  }

  PE.Planets = {
    PLANETS: PLANETS, COMP: COMP, SHAPES: SHAPES, W: W, DEF: DEF,
    create: create, apply: apply, wave: wave, gi: gi,
    requiredL: requiredL, CHAN_BASE: CHAN_BASE
  };
})();