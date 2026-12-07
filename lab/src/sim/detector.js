/* Particle Elements — Emergent Phase Detector (pure observer). Cycle 011, M1.
 *
 * An observer that READS the engine and never writes to it (the engine does not
 * reference this module at all — dependency is one-way; the purity seam and the
 * isolation test V1.3 rely on that). It samples every `sample` seconds of
 * simulated time over a moving `window`, computes the indicator vector z(t)
 * (integration §6.1 / convergence §5.2), scores the four phase signatures,
 * normalises to memberships mu (softmax) and runs the hysteresis state machine
 * (enter mu >= .55 held >= 1 s; exit mu < .40; "transition k->k'" when the top
 * two memberships are within .15 — §7.1 of the convergence document).
 *
 * Normalisations are PHYSICAL (convergence §5.1.2): speeds against the thermal
 * reference of the current parameters vRef = sqrt(noise^2 / (2·damping)) with a
 * declared floor; degree against maxBonds; no min/max of the observed run.
 *
 * Declared deviations from §5.2 (Critic F5/F6, to be ratified by the Owner):
 *  - the attraction/repulsion ratio is the INSTANTANEOUS force-magnitude ratio,
 *    not a work ratio (work accounting would put the observer inside the force
 *    loop); V2.2 measures whether it discriminates;
 *  - the window is 1 s (Owner decision O-3: phases of ~5 s).
 *
 * FREEZING (V2.5): PE.Detector.configHash() hashes the whole CONFIG (weights,
 * hysteresis, normalisation). After validation the hash is recorded append-only;
 * ANY later change to CONFIG invalidates V3–V6 and requires re-validation.
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  var PHASES = ['fire', 'earth', 'air', 'water'];

  /* Signature table. Each entry: feature -> [weight, centre, scale];
   * contribution = weight · sat((feature − centre) · scale), sat(x)=x/(1+|x|).
   * Every phase is supported by at least three features (integration §6.2:
   * no phase may be decided by a single indicator). */
  var CONFIG = {
    sample: 0.25,
    window: 1.0,
    enter: 0.55, exit: 0.40, hold: 1.0, gap: 0.15,
    temp: 1.0,
    vRefFloor: 0.5,
    cell: 4.0,          /* cell size, in r0 units (integration §6.3: ~4·r0) */
    minCell: 3,
    bias: { fire: 0, earth: 0, air: -0.05, water: 0 },
    sig: {
      fire: {
        keN: [1.1, 0.8, 1.5], rgT: [0.8, 0, 6], radV: [0.7, 0.12, 1.5], nbT: [0.5, 0, -6],
        degN: [0.9, 0.25, -4], per: [0.9, 0.25, -3], ar: [0.6, 1, -1], coh: [0.5, 0.15, -2]
      },
      earth: {
        rgT: [0.9, 0, -6], radV: [0.6, 0.05, -1.5], nbT: [0.8, 0, 6], degN: [0.6, 0.35, 5], ar: [0.5, 1, 1],
        per: [0.7, 0.35, 3], churn: [0.5, 0.35, 3], mob: [0.5, 0.35, -2], coh: [0.3, 0.3, -2], keN: [0.3, 0.6, -1.5]
      },
      air: {
        coh: [1.4, 0.42, 3], mob: [1.1, 0.45, 2], churn: [0.9, 0.3, 2],
        ar: [0.6, 1, 1], per: [0.6, 0.8, -2], degN: [0.5, 0.12, 3]
      },
      water: {
        per: [2.6, 0.8, 3.5], degN: [1.4, 0.5, 6], churn: [0.8, 0.3, -3],
        keN: [0.4, 1.4, -1], strainT: [0.6, 0, 3], stressT: [0.8, 0, 4], mob: [0.4, 0.3, -2], coh: [0.3, 0.3, -2]
      }
    },
    /* Reduced signature for the LOCAL map (per-cell features only). */
    localSig: {
      fire: { keN: [1.4, 0.8, 1.5], degN: [1.0, 0.25, -4], coh: [0.5, 0.15, -2] },
      earth: { degN: [0.9, 0.35, 5], keN: [0.4, 0.8, -1.5], coh: [0.3, 0.3, -2] },
      air: { coh: [1.5, 0.5, 2.5], degN: [0.4, 0.15, 3], keN: [0.3, 0.8, 1.5] },
      water: { degN: [1.3, 0.5, 5], keN: [0.7, 0.7, -2], coh: [0.3, 0.3, -2] }
    }
  };

  function sat(x) { return x / (1 + Math.abs(x)); }

  function score(sig, z) {
    var s = 0;
    for (var f in sig) {
      var e = sig[f], v = z[f];
      if (v === undefined || !Number.isFinite(v)) { continue; }
      s += e[0] * sat((v - e[1]) * e[2]);
    }
    return s;
  }

  function softmax(scores, temp) {
    var m = -Infinity, k;
    for (k = 0; k < scores.length; k++) { if (scores[k] > m) { m = scores[k]; } }
    var out = [], sum = 0;
    for (k = 0; k < scores.length; k++) { out[k] = Math.exp((scores[k] - m) / temp); sum += out[k]; }
    for (k = 0; k < out.length; k++) { out[k] /= sum; }
    return out;
  }

  /* Linear slope of a series of (t, v) points; returns dv/dt (0 if <2 points). */
  function slope(pts) {
    if (pts.length < 2) { return 0; }
    var n = pts.length, st = 0, sv = 0, stt = 0, stv = 0, i;
    for (i = 0; i < n; i++) { st += pts[i][0]; sv += pts[i][1]; stt += pts[i][0] * pts[i][0]; stv += pts[i][0] * pts[i][1]; }
    var d = n * stt - st * st;
    return d === 0 ? 0 : (n * stv - st * sv) / d;
  }

  function create(options) {
    return {
      cfg: CONFIG,
      opt: options || {},
      lastT: -1, sampleIdx: 0,
      win: [],            /* [{t, rg, strain, stress}] for the trends */
      prevKeys: null, prevFormed: 0, prevBroken: 0,
      state: null, since: 0, cand: null, candSince: 0,
      last: null, changes: 0
    };
  }

  /* Thermal reference speed of the CURRENT parameters (physical scale, §5.1.2):
   * equilibrium v_rms of the noise/damping pair, with a declared floor so a
   * noiseless phase never divides by zero. */
  function vRefOf(p) {
    var g = Math.max(p.damping, 1e-6);
    var v2 = (p.noise * p.noise) / (2 * g);
    var vr = Math.sqrt(v2);
    return vr < CONFIG.vRefFloor ? CONFIG.vRefFloor : vr;
  }

  /* The indicator vector z of one sample. O(N·k) via the engine grid — the same
   * cadence (4 Hz) the page already uses for Metrics. */
  function computeZ(det, eng) {
    var n = eng.n, x = eng.x, y = eng.y, vx = eng.vx, vy = eng.vy, m = eng.mass, i;
    var p = eng.currentGlobals;
    var vRef = vRefOf(p);

    /* kinetic scale (per unit mass), speed CV */
    var sumM = 0, ke = 0, vMean = 0, vSq = 0;
    for (i = 0; i < n; i++) {
      var v2 = vx[i] * vx[i] + vy[i] * vy[i];
      ke += m[i] * v2; sumM += m[i];
      var sp = Math.sqrt(v2); vMean += sp; vSq += sp * sp;
    }
    var vRms2 = sumM > 0 ? ke / sumM : 0;
    vMean /= n; vSq /= n;
    var vSd = Math.sqrt(Math.max(0, vSq - vMean * vMean));
    var keN = vRms2 / (vRef * vRef);
    var speedCV = vMean > 1e-9 ? vSd / vMean : 0;

    /* centroid, radius of gyration, radial velocity */
    var cx = 0, cy = 0;
    for (i = 0; i < n; i++) { cx += x[i]; cy += y[i]; }
    cx /= n; cy /= n;
    var rg = 0, radV = 0;
    for (i = 0; i < n; i++) {
      var rx = x[i] - cx, ry = y[i] - cy;
      rg += rx * rx + ry * ry;
      radV += (vx[i] * rx + vy[i] * ry) / Math.hypot(rx, ry || 1e-12);
    }
    rg = Math.sqrt(rg / n);
    radV = rg > 1e-9 ? radV / (n * rg) : 0;
    var radVN = radV / vRef;

    /* pair scan (grid): instantaneous attraction/repulsion force ratio, the
     * neighbour coherence of the VELOCITY field (not only bonded pairs) and the
     * mean number of interaction neighbours (LOCAL density — its trend is the
     * Terra signature "densita in aumento", which a global radius of gyration
     * cannot see when clusters condense in place) */
    var eng2 = eng;
    var grid = eng2.grid;
    if (!grid || grid.nx === 0) { grid.build(x, y, n); }
    var head = grid.head, next = grid.next, nx = grid.nx, ny = grid.ny;
    var rc = eng2.config.rc, rc2 = rc * rc;
    var pc = [0, 0, 0, 0, 0];
    var att = 0, rep = 0;
    var cohSum = 0, cohCnt = 0;
    var nb = new Float64Array(n), nbTot = 0;
    var gy, gx, ox, oy, j;
    for (gy = 0; gy < ny; gy++) {
      for (gx = 0; gx < nx; gx++) {
        for (i = head[gx + nx * gy]; i !== -1; i = next[i]) {
          for (ox = 0; ox <= 1; ox++) {
            for (oy = (ox === 0 ? 0 : -1); oy <= 1; oy++) {
              var cxx = gx + ox, cyy = gy + oy;
              if (cxx < 0 || cyy < 0 || cxx >= nx || cyy >= ny) { continue; }
              for (j = head[cxx + nx * cyy]; j !== -1; j = next[j]) {
                if (j === i) { continue; }
                if (ox === 0 && oy === 0 && j < i) { continue; }
                var dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy;
                if (d2 >= rc2 || d2 === 0) { continue; }
                var d = Math.sqrt(d2);
                PE.Forces.pairCoeffs(pc, eng2, i, j, p);
                if (d >= pc[3]) { continue; }
                nb[i]++; nb[j]++; nbTot += 2;
                if (d < pc[2]) {
                  var uu = (pc[2] - d) / pc[2];
                  rep += pc[0] * uu;   /* cycle 014 (D-014-DET): the exclusion core (pc[5]) is NOT part of the a/r ratio - original frozen semantics (core was 0) */
                }
                else {
                  var span = pc[3] - pc[2];
                  var u = span > 0 ? (d - pc[2]) / span : 1;
                  att += pc[1] * (1 - u);
                }
                /* coherence between NEIGHBOURS (mass-free direction alignment) */
                var vi = Math.hypot(vx[i], vy[i]), vj = Math.hypot(vx[j], vy[j]);
                if (vi > 1e-6 && vj > 1e-6) {
                  cohSum += (vx[i] * vx[j] + vy[i] * vy[j]) / (vi * vj);
                  cohCnt++;
                }
              }
            }
          }
        }
      }
    }
    var ar = rep > 1e-12 ? att / rep : (att > 0 ? 1e6 : 1);
    var coh = cohCnt > 0 ? cohSum / cohCnt : 0;

    /* global coherence (order parameter of the motion) */
    var px = 0, py = 0, spSum = 0;
    for (i = 0; i < n; i++) { px += vx[i]; py += vy[i]; spSum += Math.hypot(vx[i], vy[i]); }
    var gcoh = spSum > 1e-9 ? Math.hypot(px, py) / spSum : 0;

    /* bonds: degree, largest component, clusters >= 3 with their mobility,
     * persistence, churn, strain/stress means */
    var bonds = eng2.bonds;
    var degN = (2 * bonds.n / n) / eng2.config.maxBonds;
    var parent = new Int32Array(n);
    for (i = 0; i < n; i++) { parent[i] = i; }
    function find(a) { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; }
    var strainSum = 0, cnt = 0, s;
    for (s = 0; s < bonds.n; s++) {
      var a2 = bonds.a[s], b2 = bonds.b[s];
      var ra = find(a2), rb = find(b2); if (ra !== rb) { parent[ra] = rb; }
      strainSum += Math.abs(bonds.strain[s]); cnt++;
    }
    var meanStrain = cnt ? strainSum / cnt : 0;
    var members = {}, k2;
    for (i = 0; i < n; i++) { var r2 = find(i); (members[r2] || (members[r2] = [])).push(i); }
    var largest = 0, mobSum = 0, mobW = 0;
    var stressSum = 0;
    for (i = 0; i < n; i++) { stressSum += eng2.stress[i]; }
    var meanStress = stressSum / n;
    for (k2 in members) {
      var mem = members[k2], sz = mem.length;
      if (sz > largest) { largest = sz; }
      if (sz >= 3) {
        var mvx = 0, mvy = 0, t;
        for (t = 0; t < sz; t++) { mvx += vx[mem[t]]; mvy += vy[mem[t]]; }
        mvx /= sz; mvy /= sz;
        var internal = 0;
        for (t = 0; t < sz; t++) { internal += Math.hypot(vx[mem[t]] - mvx, vy[mem[t]] - mvy); }
        internal /= sz;
        var mobc = Math.hypot(mvx, mvy) / Math.max(internal, 0.1 * vRef);
        mobSum += mobc * sz; mobW += sz;
      }
    }
    var mob = mobW > 0 ? mobSum / mobW : 0;

    /* persistence: bond-key set overlap with the previous sample */
    var keys = new Set();
    for (s = 0; s < bonds.n; s++) { keys.add(bonds.key(bonds.a[s], bonds.b[s])); }
    var per = 0;
    if (det.prevKeys !== null && det.prevKeys.size > 0) {
      var inter = 0, self = det.prevKeys;
      keys.forEach(function (kk) { if (self.has(kk)) { inter++; } });
      per = inter / det.prevKeys.size;
    }
    det.prevKeys = keys;

    return {
      t: eng2.t, keN: keN, speedCV: speedCV, ar: ar, rg: rg, radVN: radVN, coh: coh, gcoh: gcoh,
      degN: degN, largest: largest / n, per: per, mob: mob, nb: nbTot / n,
      strain: meanStrain, stress: meanStress, bonds: bonds.n,
      formed: bonds.formed, broken: bonds.broken
    };
  }

  /* Local phase map: cells of ~cell·r0, reduced signature, per-cell labels and
   * per-particle labels (-1 = too few particles in the cell: a VISIBLE
   * "no phase", never silent). */
  function computeLocal(det, eng, z) {
    var n = eng.n, x = eng.x, y = eng.y, vx = eng.vx, vy = eng.vy;
    var cs = CONFIG.cell * eng.config.r0;
    var nx = Math.max(1, Math.ceil(eng.w / cs)), ny = Math.max(1, Math.ceil(eng.h / cs));
    var cnt = new Int32Array(nx * ny);
    var keS = new Float64Array(nx * ny), degS = new Int32Array(nx * ny);
    var vxS = new Float64Array(nx * ny), vyS = new Float64Array(nx * ny);
    var cohS = new Float64Array(nx * ny), cohC = new Int32Array(nx * ny);
    var cellOf = new Int32Array(n);
    var adj = eng.bonds.adj, i;
    for (i = 0; i < n; i++) {
      var gx = Math.min(nx - 1, Math.max(0, Math.floor(x[i] / cs)));
      var gy = Math.min(ny - 1, Math.max(0, Math.floor(y[i] / cs)));
      var c = gx + nx * gy;
      cellOf[i] = c; cnt[c]++;
      keS[c] += vx[i] * vx[i] + vy[i] * vy[i];
      vxS[c] += vx[i]; vyS[c] += vy[i];
      degS[c] += adj[i].length;
    }
    /* coherence: alignment of each particle with its cell's mean velocity */
    for (i = 0; i < n; i++) {
      var c2 = cellOf[i], vi = Math.hypot(vx[i], vy[i]);
      var mv = Math.hypot(vxS[c2], vyS[c2]);
      if (vi > 1e-6 && mv > 1e-6 && cnt[c2] > 1) {
        cohS[c2] += (vx[i] * vxS[c2] + vy[i] * vyS[c2]) / (vi * mv); cohC[c2]++;
      }
    }
    var vRef = vRefOf(eng.currentGlobals);
    var labels = new Int8Array(nx * ny).fill(-1);
    var frac = { fire: 0, earth: 0, air: 0, water: 0, none: 0 };
    for (var c3 = 0; c3 < nx * ny; c3++) {
      if (cnt[c3] < CONFIG.minCell) { frac.none += cnt[c3]; continue; }
      var zL = {
        keN: (keS[c3] / cnt[c3]) / (vRef * vRef),
        degN: (degS[c3] / cnt[c3]) / eng.config.maxBonds,
        coh: cohC[c3] > 0 ? cohS[c3] / cohC[c3] : 0
      };
      var best = -1, bestS = -Infinity;
      for (var ph = 0; ph < 4; ph++) {
        var sc = score(CONFIG.localSig[PHASES[ph]], zL);
        if (sc > bestS) { bestS = sc; best = ph; }
      }
      labels[c3] = best;
      frac[PHASES[best]] += cnt[c3];
    }
    for (var f in frac) { frac[f] /= n; }
    var perParticle = new Int8Array(n);
    for (i = 0; i < n; i++) { perParticle[i] = labels[cellOf[i]]; }
    return { nx: nx, ny: ny, labels: labels, perParticle: perParticle, fractions: frac, cellSize: cs };
  }

  /* observe(): call at any cadence; it samples when `sample` simulated seconds
   * have elapsed and otherwise returns the cached result. */
  function observe(det, eng) {
    if (det.last && (eng.t - det.lastT) < CONFIG.sample - 1e-9) { return det.last; }
    var z = computeZ(det, eng);
    det.sampleIdx++;

    /* window history for the trends */
    det.win.push({ t: z.t, rg: z.rg, strain: z.strain, stress: z.stress, nb: z.nb });
    while (det.win.length && (z.t - det.win[0].t) > CONFIG.window + 1e-9) { det.win.shift(); }

    /* churn from the monotonic totals */
    var dtChurn = det.last ? Math.max(1e-9, z.t - det.lastT) : CONFIG.sample;
    var churn = det.last ? Math.max(0, (z.formed - det.prevFormed) + (z.broken - det.prevBroken)) / (eng.n * dtChurn) : 0;
    det.prevFormed = z.formed; det.prevBroken = z.broken;

    /* trends (normalised: relative per second) */
    var rgPts = [], stPts = [], ssPts = [], nbPts = [];
    for (var w = 0; w < det.win.length; w++) {
      rgPts.push([det.win[w].t, det.win[w].rg]);
      stPts.push([det.win[w].t, det.win[w].strain]);
      ssPts.push([det.win[w].t, det.win[w].stress]);
      nbPts.push([det.win[w].t, det.win[w].nb]);
    }
    var rgT = z.rg > 1e-9 ? slope(rgPts) / z.rg : 0;
    var strainT = z.strain > 1e-9 ? slope(stPts) / z.strain : 0;
    var stressT = z.stress > 1e-9 ? slope(ssPts) / z.stress : 0;
    var nbT = z.nb > 1e-9 ? slope(nbPts) / z.nb : 0;

    var zFull = {
      keN: z.keN, speedCV: z.speedCV, ar: z.ar, rgT: rgT, radV: z.radVN, coh: z.coh, gcoh: z.gcoh,
      degN: z.degN, per: z.per, mob: z.mob, churn: churn, strainT: strainT, stressT: stressT, nbT: nbT
    };

    /* optional measurement noise (V2.4): deterministic, per sample index.
     * NOT part of the frozen CONFIG — a validation-time option. */
    if (det.opt.zNoise) {
      var zN = det.opt.zNoise;
      for (var f2 in zFull) {
        var eps = 1 + zN * PE.Rng.gauss(eng.config.seed, 0, det.sampleIdx, 60);
        zFull[f2] = zFull[f2] * eps;
      }
    }

    var scores = [], ph;
    for (ph = 0; ph < 4; ph++) { scores.push(score(CONFIG.sig[PHASES[ph]], zFull) + CONFIG.bias[PHASES[ph]]); }
    var mu = softmax(scores, CONFIG.temp);

    /* hysteresis (§7.1): a candidate must hold mu >= enter for `hold` seconds
     * before it becomes the state; the state is left when mu < exit. */
    var top = 0;
    for (ph = 1; ph < 4; ph++) { if (mu[ph] > mu[top]) { top = ph; } }
    var second = -1, secondV = -1;
    for (ph = 0; ph < 4; ph++) { if (ph !== top && mu[ph] > secondV) { secondV = mu[ph]; second = ph; } }
    if (det.cand !== top) { det.cand = top; det.candSince = z.t; }
    var candReady = mu[det.cand] >= CONFIG.enter && (z.t - det.candSince) >= CONFIG.hold - 1e-9;
    var entered = false;
    if (det.state === null) {
      if (candReady) { det.state = det.cand; entered = true; }
    } else if (det.state !== det.cand && candReady) {
      det.state = det.cand; entered = true;
    } else if (mu[det.state] < CONFIG.exit) {
      det.state = candReady ? det.cand : null;
      entered = true;
    }
    if (entered) { det.changes++; det.since = z.t; }

    var transition = null;
    if (det.state !== null && second >= 0 && (mu[det.state] - mu[second]) < CONFIG.gap) {
      transition = PHASES[second];
    }

    var local = computeLocal(det, eng, zFull);
    det.lastT = z.t;
    det.last = {
      t: z.t, z: zFull, mu: { fire: mu[0], earth: mu[1], air: mu[2], water: mu[3] },
      scores: { fire: scores[0], earth: scores[1], air: scores[2], water: scores[3] },
      label: det.state === null ? null : PHASES[det.state],
      entering: entered, transition: transition,
      changes: det.changes, local: local
    };
    return det.last;
  }

  /* V2.5: the freeze hash — the whole CONFIG, folded deterministically. */
  function configHash() {
    var s = JSON.stringify(CONFIG);
    var h = 0x811c9dc5 >>> 0;
    for (var i = 0; i < s.length; i++) { h = PE.Rng.mix((h ^ s.charCodeAt(i)) | 0); }
    return h.toString(16);
  }

  PE.Detector = { create: create, observe: observe, configHash: configHash, CONFIG: CONFIG, PHASES: PHASES, vRefOf: vRefOf, score: score, softmax: softmax };
})();
