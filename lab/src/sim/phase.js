/* Particle Elements — Phase Controller (pure).
 * Timeline mode (mandatory, section 8-A): durations + smoothstep transitions.
 * M0-08: the broken `adaptive` mode (never called by the engine) is REMOVED.
 * The controller only produces PARAMETERS. It holds no particle state and
 * cannot write it (AC-609).
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  var smooth = function (x) { x = x < 0 ? 0 : (x > 1 ? 1 : x); return x * x * (3 - 2 * x); };

  function blend(prev, cur, f, ids) {
    var out = {};
    for (var k = 0; k < ids.length; k++) { var id = ids[k]; out[id] = prev[id] + (cur[id] - prev[id]) * f; }
    return out;
  }

  function phaseIndexAt(order, duration, t) {
    var cycle = 0, i;
    for (i = 0; i < order.length; i++) { cycle += duration[order[i]]; }
    var tc = ((t % cycle) + cycle) % cycle, acc = 0;
    for (i = 0; i < order.length; i++) {
      var d = duration[order[i]];
      if (tc < acc + d - 1e-9) { return { i: i, tc: tc, local: tc - acc, cycle: cycle }; }
      acc += d;
    }
    return { i: order.length - 1, tc: tc, local: 0, cycle: cycle };
  }

  function Controller(config) {
    this.order = config.schedule.order;
    this.duration = config.schedule.duration;
    this.transition = config.schedule.transition;
    this.mode = config.schedule.mode;
    this.phases = config.phases;
    this.ids = PE.Params.PHASE_IDS;
  }

  /* Return {name, i, local, cycle, params, blending} for sim time t. */
  Controller.prototype.at = function (t) {
    var r = phaseIndexAt(this.order, this.duration, t);
    var name = this.order[r.i];
    var cur = this.phases[name];
    if (r.local < this.transition) {
      var prev = this.phases[this.order[(r.i + this.order.length - 1) % this.order.length]];
      var f = smooth(r.local / this.transition);
      return { name: name, i: r.i, local: r.local, cycle: r.cycle, params: blend(prev, cur, f, this.ids), blending: true, from: this.order[(r.i + this.order.length - 1) % this.order.length] };
    }
    return { name: name, i: r.i, local: r.local, cycle: r.cycle, params: cur, blending: false };
  };

  PE.Phase = { Controller: Controller, smooth: smooth };
})();