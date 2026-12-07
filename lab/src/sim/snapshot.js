/* Particle Elements — immutable render snapshot (pure).
 * The renderer never touches live state: the engine copies to a fresh object
 * once per frame, plus the list of bond edges to draw. Same idea as the
 * project's "one immutable snapshot -> views" pattern.
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  function snapshot(state, bonds) {
    var n = state.n;
    var edges = new Int32Array(bonds.n * 2);
    for (var s = 0, e = 0; s < bonds.n; s++) { edges[e++] = bonds.a[s]; edges[e++] = bonds.b[s]; }
    return {
      n: n, w: state.w, h: state.h, frame: state.step, time: state.t,
      x: state.x.slice(0, n), y: state.y.slice(0, n),
      vx: state.vx.slice(0, n), vy: state.vy.slice(0, n),
      stress: state.stress.slice(0, n), energy: state.energy.slice(0, n),
      edges: edges, bonds: bonds.n,
      clusterId: null
    };
  }

  PE.Snapshot = { take: snapshot };
})();