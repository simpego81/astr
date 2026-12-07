/* Particle Elements — heterogeneous population generator (pure). Cycle 011, M2.
 *
 * Generates the per-particle property MULTIPLIERS from declared distributions
 * with a deterministic, visit-order-independent RNG (counter-based, indexed by
 * particle id — same discipline as the rest of the core).
 *
 * Properties (multipliers on the phase base parameters, integration §2.1 / §3):
 *   mass   — particle mass (log-normal by default, always > 0)
 *   attM   — attraction multiplier (K_ij = kAtt·sqrt(attM_i·attM_j): selective)
 *   repM   — repulsion multiplier (Q_ij = kRep·(repM_i+repM_j)/2)
 *   rhoM   — interaction-radius multiplier (rho_ij = min(rhoM_i,rhoM_j)·rc)
 *   bondPM — bond-formation propensity (p = bondForm·sqrt(bondPM_i·bondPM_j)·dt)
 *   breakTM— bond-break threshold multiplier (sigma_ij = bondBreak·mean)
 *
 * Distributions: normal TRUNCATED BY CLAMPING (declared: the realized moments
 * differ from the declared ones when the tail is cut — the panel and the tools
 * report the REALIZED stats, and V1.5 gates on the realized CV), uniform,
 * bimodal (two modes at mean±sd with gaussian jitter), lognormal (median=mean,
 * sd is the log-space spread).
 *
 * Correlations (integration §3.2): declared pairwise, Gaussian-couplet mixing —
 * g_B = rho·g_A + sqrt(1-rho²)·g_B,own — applied at the gaussian level, then
 * transformed to each marginal. Parametric, declared, measurable (F3: pairs
 * only, not a full multivariate copula).
 *
 * mode 'legacy': every multiplier is exactly 1 and mass is 1 — the engine is
 * bit-identical to the pre-cycle-011 behaviour (non-regression by construction).
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  /* One dedicated RNG channel per property (40..45), drawn per particle id. */
  var CHAN = { mass: 40, attM: 41, repM: 42, rhoM: 43, bondPM: 44, breakTM: 45 };
  var ORDER = ['mass', 'attM', 'repM', 'rhoM', 'bondPM', 'breakTM'];

  var DEFAULT_PROPERTIES = {
    mass: { shape: 'lognormal', mean: 1, sd: 0.18, min: 0.5, max: 2.5 },
    attM: { shape: 'normal', mean: 1, sd: 0.28, min: 0.2, max: 1.8 },
    repM: { shape: 'normal', mean: 1, sd: 0.20, min: 0.8, max: 1.5 },
    rhoM: { shape: 'normal', mean: 0.9, sd: 0.16, min: 0.6, max: 1.0 },
    bondPM: { shape: 'lognormal', mean: 1, sd: 0.35, min: 0.1, max: 4 },
    breakTM: { shape: 'normal', mean: 1, sd: 0.25, min: 0.4, max: 2.0 }
  };
  var DEFAULT_CORR = { 'attM-bondPM': 0.4, 'repM-breakTM': -0.4 };
  var SHAPES = ['normal', 'uniform', 'bimodal', 'lognormal'];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  /* Transform a standard gaussian into the declared marginal. */
  function marginal(spec, g) {
    switch (spec.shape) {
      case 'uniform': return clamp(spec.min + (spec.max - spec.min) * (0.5 * (1 + Math.tanh(0.7978845608 * g))), spec.min, spec.max);
      case 'bimodal': return clamp(spec.mean + spec.sd * (g >= 0 ? 1 : -1) + 0.25 * spec.sd * g, spec.min, spec.max);
      case 'lognormal': return clamp(Math.exp(Math.log(spec.mean) + spec.sd * g), spec.min, spec.max);
      default: return clamp(spec.mean + spec.sd * g, spec.min, spec.max);
    }
  }

  /* Generate the population arrays for n particles. config: the validated
   * engine config (population sub-object + seed). Deterministic: same config,
   * same seed, same arrays. */
  function generate(config, n, seedOverride) {
    var pop = config.population || { mode: 'legacy', properties: DEFAULT_PROPERTIES, corr: {} };
    var out = {};
    var i, k;
    for (k = 0; k < ORDER.length; k++) { out[ORDER[k]] = new Float64Array(n); }
    if (pop.mode !== 'dist') {
      for (k = 0; k < ORDER.length; k++) { out[ORDER[k]].fill(1); }
      return out;
    }
    var seed = (pop.seed !== undefined && Number.isFinite(pop.seed)) ? pop.seed : (seedOverride !== undefined ? seedOverride : config.seed);
    var g = {};
    for (i = 0; i < n; i++) {
      for (k = 0; k < ORDER.length; k++) {
        var name = ORDER[k];
        var rho = 0, src = null;
        /* a declared correlation with an EARLIER property mixes its gaussian */
        for (var earlier = 0; earlier < k; earlier++) {
          var key = ORDER[earlier] + '-' + name;
          if (pop.corr && Number.isFinite(pop.corr[key])) { rho = Math.max(-0.9, Math.min(0.9, pop.corr[key])); src = ORDER[earlier]; break; }
        }
        var own = PE.Rng.gauss(seed, 0, i, CHAN[name]);
        var gv = src !== null ? rho * g[src] + Math.sqrt(1 - rho * rho) * own : own;
        g[name] = gv;
        out[name][i] = marginal(pop.properties[name], gv);
      }
    }
    return out;
  }

  /* Realized statistics (what the population ACTUALLY is — V1.5 and the panel
   * gate on these, not on the declared parameters). */
  function stats(arrays, n) {
    var out = {};
    for (var k = 0; k < ORDER.length; k++) {
      var name = ORDER[k], a = arrays[name], mean = 0, mn = Infinity, mx = -Infinity, i;
      for (i = 0; i < n; i++) { mean += a[i]; if (a[i] < mn) { mn = a[i]; } if (a[i] > mx) { mx = a[i]; } }
      mean /= n;
      var v = 0;
      for (i = 0; i < n; i++) { var d = a[i] - mean; v += d * d; }
      v /= n;
      var sd = Math.sqrt(v);
      out[name] = { mean: mean, sd: sd, cv: mean > 1e-12 ? sd / mean : 0, min: mn, max: mx };
    }
    /* realized rank-free correlation for the declared pairs (Pearson) */
    out.corr = {};
    var pairs = [['attM', 'bondPM'], ['repM', 'breakTM']];
    for (var p = 0; p < pairs.length; p++) {
      var A = arrays[pairs[p][0]], B = arrays[pairs[p][1]], sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
      for (i = 0; i < n; i++) { sa += A[i]; sb += B[i]; saa += A[i] * A[i]; sbb += B[i] * B[i]; sab += A[i] * B[i]; }
      var cov = sab / n - (sa / n) * (sb / n);
      var va = saa / n - (sa / n) * (sa / n), vb = sbb / n - (sb / n) * (sb / n);
      out.corr[pairs[p][0] + '-' + pairs[p][1]] = (va > 1e-18 && vb > 1e-18) ? cov / Math.sqrt(va * vb) : 0;
    }
    return out;
  }

  PE.Population = { generate: generate, stats: stats, ORDER: ORDER, CHAN: CHAN, SHAPES: SHAPES, DEFAULT_PROPERTIES: DEFAULT_PROPERTIES, DEFAULT_CORR: DEFAULT_CORR };
})();
