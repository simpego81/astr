/* Particle Elements — indicators (pure), section 9.
 * All read-only. Clusters via union-find over the bond set. A nearest-neighbour
 * pass (grid-agnostic, O(N^2) but only invoked when metrics are sampled, not
 * every step) gives spacing and a collapse indicator (AC-603).
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  function Metrics(state, bonds) {
    var n = state.n, i, j;
    var meanKE = 0, meanSpeed = 0, slow = 0, slowThr = 0.05;
    for (i = 0; i < n; i++) {
      var v2 = state.vx[i] * state.vx[i] + state.vy[i] * state.vy[i];
      meanKE += 0.5 * v2; meanSpeed += Math.sqrt(v2);
      if (v2 < slowThr * slowThr) { slow++; }
    }
    meanKE /= n; meanSpeed /= n;

    /* nearest neighbour + collapse fraction (fraction with a neighbour < 0.3*r0) */
    var r0 = state.r0, collapseR2 = (0.3 * r0) * (0.3 * r0), nnSum = 0, collapse = 0, minDist = Infinity;
    for (i = 0; i < n; i++) {
      var best = Infinity;
      for (j = 0; j < n; j++) {
        if (i === j) { continue; }
        var dx = state.x[i] - state.x[j], dy = state.y[i] - state.y[j];
        var d2 = dx * dx + dy * dy;
        if (d2 < best) { best = d2; }
      }
      var d = Math.sqrt(best);
      nnSum += d; if (d < minDist) { minDist = d; }
      if (best < collapseR2) { collapse++; }
    }

    /* bonds: degree, stress, strain spread, clusters */
    var m = bonds.n, degree = 2 * m / n, meanStrain = 0, meanStress = 0, fatigueSum = 0;
    var parent = new Int32Array(n);
    for (i = 0; i < n; i++) { parent[i] = i; }
    function find(a) { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; }
    var strainSum = 0, strainSq = 0, cnt = 0;
    for (var s = 0; s < m; s++) {
      var a = bonds.a[s], b = bonds.b[s];
      var ra = find(a), rb = find(b); if (ra !== rb) { parent[ra] = rb; }
      var dr = Math.hypot(state.x[a] - state.x[b], state.y[a] - state.y[b]);
      var st = Math.abs(dr - bonds.rest[s]) / bonds.rest[s];
      strainSum += st; strainSq += st * st; cnt++;
      meanStress += state.stress[a] + state.stress[b];
      fatigueSum += bonds.fatigue[s];
    }
    meanStrain = cnt ? strainSum / cnt : 0;
    var strainSD = cnt ? Math.sqrt(Math.max(0, strainSq / cnt - meanStrain * meanStrain)) : 0;
    var strainCV = meanStrain > 1e-9 ? strainSD / meanStrain : 0;
    meanStress = cnt ? meanStress / (2 * cnt) : 0;

    var sizes = {}, largest = 0, clustersGte3 = 0;
    for (i = 0; i < n; i++) { var r = find(i); sizes[r] = (sizes[r] || 0) + 1; }
    Object.keys(sizes).forEach(function (k) { var v = sizes[k]; if (v > largest) { largest = v; } if (v >= 3) { clustersGte3++; } });

    var meanInternalEnergy = 0;
    for (i = 0; i < n; i++) { meanInternalEnergy += state.stress[i]; }
    meanInternalEnergy /= n;

    /* Cycle 011 (M2 / V1.5): realized population statistics — the CV of the
     * effective multipliers (base coefficient is a common factor, so the CV of
     * a_i(t) equals the CV of attM). Computed only when the arrays exist so the
     * hand-built fixtures of the other suites keep working. */
    var pop = null;
    if (state.attM) {
      pop = {};
      ['mass', 'attM', 'repM', 'rhoM', 'bondPM', 'breakTM'].forEach(function (name) {
        var a = state[name], mean = 0, k;
        for (k = 0; k < n; k++) { mean += a[k]; }
        mean /= n;
        var v = 0;
        for (k = 0; k < n; k++) { var dd = a[k] - mean; v += dd * dd; }
        v /= n;
        var sd = Math.sqrt(v);
        pop[name] = { mean: mean, sd: sd, cv: mean > 1e-12 ? sd / mean : 0 };
      });
    }

    /* radius of gyration: a point-collapse would shrink it toward zero */
    var cx = 0, cy = 0;
    for (i = 0; i < n; i++) { cx += state.x[i]; cy += state.y[i]; }
    cx /= n; cy /= n;
    var rg = 0;
    for (i = 0; i < n; i++) { rg += (state.x[i] - cx) * (state.x[i] - cx) + (state.y[i] - cy) * (state.y[i] - cy); }
    rg = Math.sqrt(rg / n);
    var rgUniform = Math.sqrt((state.w * state.w + state.h * state.h) / 12);

    return {
      meanKE: meanKE, meanSpeed: meanSpeed, density: n / (state.w * state.h),
      meanNN: nnSum / n, minNN: minDist, overlap: collapse / n, rg: rg, rgUniform: rgUniform, rgRatio: rg / rgUniform,
      bonds: m, meanDegree: degree, clustersGte3: clustersGte3, largestFraction: largest / n,
      meanBondStrain: meanStrain, bondStrainCV: strainCV, meanStress: meanStress,
      meanFatigue: cnt ? fatigueSum / cnt : 0, meanInternalEnergy: meanInternalEnergy,
      fractionSlow: slow / n, speedProp: 0, fps: 0, pop: pop,
      formedTotal: bonds.formed, brokenTotal: bonds.broken
    };
  }

  PE.Metrics = { compute: Metrics };
})();