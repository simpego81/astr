/* Particle Elements — force laws (pure).
 * Pair force f(r): positive = repulsion, negative = attraction.
 *   r <  r0            -> repulsion, kRep * (r0 - r)/r0      (soft core; stiff near 0)
 *   r0 <= r < rc       -> attraction, -kAtt * (1 - u),  u = (r-r0)/(rc-r0)
 *   r >= rc            -> 0
 * The equilibrium spacing is where repulsion balances attraction: r* = r0*(1 - kAtt/kRep)
 * for kAtt < kRep. This is the whole anti-collapse mechanism (D-608): with kAtt < 0.6*kRep
 * no pair settles below ~0.4*r0, so "collapsed" pairs are impossible by construction.
 * Bond force is signed the same way (r > rest -> attraction, r < rest -> repulsion).
 *
 * Cycle 011 (M2), integration §4.2 — SHORT-RANGE EXCLUSION (dist mode only):
 * with heterogeneous repulsion, weak-rep pairs (Q_ij ~ 0.6·kRep) can be squeezed
 * to the same point by the bond network tension (reproduced: coincident
 * strangers at saturated degree, overlap 28% in Air). The declared exclusion is
 * a stiff quadratic core scaled by the BASE kRep (independent of the individual
 * multipliers, so it never vanishes for weak-rep pairs):
 *   F_excl = exclK * u^2,  u = (r0 - r)/r0,  exclK = EXCL_CORE * kRep
 *   U_excl = exclK * r0 * u^3 / 3            (F = -dU/dr; enters the ledger)
 * Legacy mode passes exclK = 0 -> bit-identical to the pre-cycle-011 engine.
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  var EXCL_CORE = 10;   /* declared stiffness of the exclusion core (dist mode).
                        * ADOPTED in cycle 014 (C1 of cycle 013) TOGETHER WITH a
                        * reduced cohesion: kAtt x0.25 in earth/air/water. The two
                        * cycle-011 rejections below were measured with the INVERTED
                        * pair-force sign (corrected in cycle 013, D-012-SIGN) and
                        * with kAtt UNCHANGED; re-measured with the correct sign and
                        * kAtt x0.25 the three sim metrics stay in threshold on seeds
                        * 1,7,42,3,5 (selection) and 101,202,303 (reserved):
                        * meanNN 0.67-0.69, overlap max 10.8-17.0%, pinning 0%.
                        * Historical cycle-011 evidence (kept for the record): a stiff
                        * core passed through at fire speeds; a moderate core (2*kRep)
                        * was unstable in the network-free rattle (vmax 822, amax 1.2e5)
                        * with overlap unchanged (89% at 12 s in Air). Legacy mode still
                        * passes exclK = 0 -> bit-identical to the pre-cycle-011 engine. */

  function pairForce(r, r0, rc, kRep, kAtt, exclK) {
    if (r < r0) {
      var u = (r0 - r) / r0;
      return kRep * u + (exclK || 0) * u * u;
    }
    var span = rc - r0;
    var u2 = (r - r0) / span;
    if (u2 >= 1) { return 0; }
    return -kAtt * (1 - u2);
  }

  /* Pair potential U(r) with F_rep = -dU/dr (f>0 = repulsion) and U(rc) = 0; the attraction well is NEGATIVE (cycle 013).
   *  Used by the ledger (M0-06):
   * the SAME kk (clamped) the force loop uses must be passed, so the account is
   * independent of, but consistent with, the force. */
  function pairPotential(r, r0, rc, kRep, kAtt, exclK) {
    if (r >= rc) { return 0; }
    var span = rc - r0;
    if (r >= r0) {
      var u = (r - r0) / span;
      return -kAtt * span * (1 - u) * (1 - u) / 2;
    }
    var ur0 = -kAtt * span / 2;
    var u2b = (r0 - r) / r0;
    var uEx = (exclK || 0) * r0 * u2b * u2b * u2b / 3;
    return ur0 + kRep * (r0 - r) * (r0 - r) / (2 * r0) + uEx;
  }

  /* Bond spring potential (F = -dU/dr). */
  function bondPotential(r, rest, k) { var d = r - rest; return 0.5 * k * d * d; }

  /* Divergence-free-ish double-cosine flow (used by the Air regime and as an explicit,
   * declared field - a "stage direction" the spec allows in 2.2, not an emergent force).
   * Returns [fx, fy] with zero mean; phase advances with sim time. */
  function flow(x, y, t, w, h) {
    var kx = 6.283185307179586 * 2 / w;
    var ky = 6.283185307179586 * 1.5 / h;
    var c = Math.cos(kx * x + t), s = Math.sin(ky * y);
    var sc = Math.sin(kx * x + t), cc = Math.cos(ky * y);
    return [2 * c * s, -2 * (kx / ky) * sc * cc];
  }

  /* Cycle 011 (M2): the SINGLE source of the effective pair coefficients.
   * The force loop, the energy ledger and the regia account all read the pair
   * through this function, so the account can never diverge from the force
   * (Critic F7). Writes into `out` (reused, no allocation):
   *   out[0]=Q_ij  out[1]=K_ij  out[2]=r0_ij  out[3]=rc_ij  out[4]=clamped(0/1)
   * - dist mode:  Q = kRep·(repM_i+repM_j)/2, K = kAtt·sqrt(attM_i·attM_j)
   *   (geometric mean -> selective attraction, integration §4.1/§5.3),
   *   radii scaled by min(rhoM_i,rhoM_j); anti-collapse clamp K <= 0.6·Q by
   *   construction, signalled (not silently applied) via out[4].
   * - legacy mode: unit multipliers + the historical susc rule -> the exact
   *   pre-cycle-011 coefficients.
   * `p` is the parameter set (current or previous globals). */
  function pairCoeffs(out, eng, i, j, p, old) {
    var r0 = eng.config.r0, rc = eng.config.rc;
    if (eng.popMode === 'dist') {
      /* Cycle 012: read the EFFECTIVE multipliers (planetary) when present.
       * In legacy mode repE===repM, rhoE===rhoM and attS===sqrt(attM), so the
       * result is bit-identical to the pre-cycle-012 code (AC-1202). `old`
       * selects the PREVIOUS refresh buffers for the modulation ΔU account. */
      var rep = old ? eng.repEP : eng.repE;
      var rho = old ? eng.rhoEP : eng.rhoE;
      var att = old ? eng.attSP : eng.attS;
      var rm = rho[i] < rho[j] ? rho[i] : rho[j];
      var q = p.kRep * (rep[i] + rep[j]) * 0.5;
      var k = p.kAtt * att[i] * att[j];
      var c = 0.6 * q;
      var clamped = 0;
      if (k > c) { k = c; clamped = 1; }
      out[0] = q; out[1] = k; out[2] = r0; out[3] = rc * rm; out[4] = clamped;
      out[5] = EXCL_CORE * p.kRep;   /* exclusion core (§4.2), base-scaled */
    } else {
      var kk = p.kAtt, cl = 0;
      if (eng.flags.densityAttr) {
        kk *= 1 + 0.3 * (eng.susc[i] + eng.susc[j]);
        if (kk > 0.6 * p.kRep) { kk = 0.6 * p.kRep; cl = 1; }
      }
      out[0] = p.kRep; out[1] = kk; out[2] = r0; out[3] = rc; out[4] = cl; out[5] = 0;
    }
    return out;
  }

  PE.Forces = { pairForce: pairForce, pairPotential: pairPotential, bondPotential: bondPotential, flow: flow, pairCoeffs: pairCoeffs, EXCL_CORE: EXCL_CORE };
})();