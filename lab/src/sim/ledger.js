/* Particle Elements — energy & momentum ledger (pure).
 *
 * M0-06 / V0.4: an energy balance whose accounts have INDEPENDENT formulas and
 * are not defined as "the difference with the residual" (the tautology the
 * Destroyer warned about, F-902/D-812). The window residual is
 *
 *     residual = ΔE_mechanical − Σ(measured accounts)
 *
 * where ΔE_mechanical is recomputed from the full state at the window edges, and
 * each measured account is an exact kinematic/algebraic quantity accumulated at
 * the moment the operator acts:
 *   - noise    : m·v·dv + ½m·|dv|² per kick
 *   - damping  : m·v·dv + ½m·|dv|² for dv = −γ·v·dt
 *   - flow     : the drag toward the flow field, same formula
 *   - clamps   : ½m·(|v_after|² − |v_before|²) for VMAX / boundary reversal
 *   - events   : ΔU released/absorbed by bond formation, rupture and the actuator
 * The residual is therefore, by construction, the integration error of the
 * conservative forces plus any UNDECLARED source (an injected kick shows up here).
 *
 * Denominator of the relative residual: the mean mechanical energy of the window,
 * with an absolute floor for nearly-static states (F-903/F-811). The accounts are
 * reported separately, never folded into the denominator (no hidden tolerance).
 *
 * Momentum (V0.5): pair and bond forces are internal and equal/opposite, so the
 * total momentum is conserved in isolation; the ledger reports it.
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  /* Cycle 011: mass-aware. Legacy population -> m=1 -> the pre-cycle-011 values. */
  function kinetic(eng) {
    var s = 0, vx = eng.vx, vy = eng.vy, m = eng.mass, n = eng.n;
    for (var i = 0; i < n; i++) { s += m[i] * 0.5 * (vx[i] * vx[i] + vy[i] * vy[i]); }
    return s;
  }

  function momentum(eng) {
    var px = 0, py = 0, vx = eng.vx, vy = eng.vy, m = eng.mass;
    for (var i = 0; i < eng.n; i++) { px += m[i] * vx[i]; py += m[i] * vy[i]; }
    return [px, py];
  }

  /* Potential energy of conservative interactions, from the full state.
   * Cycle 011: the pair coefficients come from the SAME single source as the
   * force loop (PE.Forces.pairCoeffs), so the account cannot diverge from the
   * force (Critic F7). */
  function potential(eng) {
    var cfg = eng.config, rc = cfg.rc, rc2 = rc * rc, x = eng.x, y = eng.y, n = eng.n;
    var U = 0, i, j;
    var p = eng.currentGlobals, pc = [0, 0, 0, 0, 0];
    for (i = 0; i < n; i++) {
      for (j = i + 1; j < n; j++) {
        var dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy;
        if (d2 >= rc2 || d2 === 0) { continue; }
        var d = Math.sqrt(d2);
        PE.Forces.pairCoeffs(pc, eng, i, j, p);
        if (d >= pc[3]) { continue; }
        U += PE.Forces.pairPotential(d, pc[2], pc[3], pc[0], pc[1], pc[5]);
      }
    }
    /* bond springs (only when the spring is active) */
    var bonds = eng.bonds, k = eng.currentGlobals.bondK;
    if (k > 0) {
      for (var s = 0; s < bonds.n; s++) {
        var a = bonds.a[s], b = bonds.b[s];
        var r = Math.hypot(x[a] - x[b], y[a] - y[b]);
        U += PE.Forces.bondPotential(r, bonds.rest[s], k);
      }
    }
    /* soft walls (conservative restoring force) */
    var wm = cfg.wallMargin, wk = cfg.wallK;
    if (wm > 0 && wk > 0) {
      var kw = wk / wm;
      for (i = 0; i < n; i++) {
        if (x[i] < wm) { U += 0.5 * kw * (wm - x[i]) * (wm - x[i]); }
        else if (x[i] > cfg.fieldW - wm) { var dxw = x[i] - (cfg.fieldW - wm); U += 0.5 * kw * dxw * dxw; }
        if (y[i] < wm) { U += 0.5 * kw * (wm - y[i]) * (wm - y[i]); }
        else if (y[i] > cfg.fieldH - wm) { var dyw = y[i] - (cfg.fieldH - wm); U += 0.5 * kw * dyw * dyw; }
      }
    }
    return U;
  }

  function energy(eng) { return kinetic(eng) + potential(eng); }

  /* A fresh, zeroed account set. */
  function accounts() { return { noise: 0, damping: 0, damper: 0, flow: 0, clamps: 0, events: 0, actuator: 0, regia: 0, planet: 0, mom: 0, tang: 0, wallForm: 0, wallBreak: 0 }; }
  function zero(a) { for (var k in a) { if (Object.prototype.hasOwnProperty.call(a, k)) { a[k] = 0; } } return a; }

  /* Relative residual of a window: |ΔE − Σaccounts| / max(meanE, floor). */
  function residual(E0, E1, acc, meanE, floor) {
    var measured = acc.noise + acc.damping + acc.damper + acc.flow + acc.clamps + acc.events + acc.actuator + acc.regia + (acc.planet || 0) + (acc.mom || 0) + (acc.tang || 0);
    var denom = Math.max(Math.abs(meanE), floor === undefined ? 1e-9 : floor);
    return { delta: E1 - E0, measured: measured, residual: (E1 - E0) - measured, relative: Math.abs((E1 - E0) - measured) / denom };
  }

  PE.Ledger = { kinetic: kinetic, potential: potential, energy: energy, momentum: momentum, accounts: accounts, zero: zero, residual: residual };
})();