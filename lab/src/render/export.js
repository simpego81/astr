/* Particle Elements — headless export seam (pure: no DOM).
 * runHeadless(config, opts, onFrame) steps the engine by SIMULATED time (one frame
 * per 1/fps seconds of sim time), independent of the browser frame rate. The caller
 * receives the frame index and the immutable snapshot; encoding/transport is the
 * caller's concern (PNG, WebM, or the frame sink in the tools). This is the AC-629
 * seam; the full production pipeline is cycle 008.
 */
(function () {
  'use strict';
  var PE = (globalThis.PE = globalThis.PE || {});

  function runHeadless(config, opts, onFrame) {
    opts = opts || {};
    var fps = opts.fps || 30;
    var frames = opts.frames || 300;
    var v = PE.Params.validate(config);
    if (!v.ok) { return { ok: false, errors: v.errors }; }
    var eng = new PE.Engine(v.config);
    eng.reset(v.config.seed, v.config.count);
    var meta = { seed: v.config.seed, engineVersion: v.config.engineVersion, fps: fps, frames: frames, model: v.config.model, rupture: v.config.rupture };
    var dt = 1 / fps;
    var frameHashes = [];
    for (var f = 0; f < frames; f++) {
      eng.advance(dt);
      if (eng.nan !== false) { return { ok: false, errors: ['NaN alla particella ' + eng.nan + ' al frame ' + f], meta: meta }; }
      if (onFrame) { onFrame(f, eng.snapshot(), eng.metrics(), eng.phase.at(eng.t).name); }
      frameHashes.push(PE.Engine.hash(eng));
    }
    meta.hash = _fnv(frameHashes.join(''));
    return { ok: true, meta: meta };
  }
  function _fnv(s) { var h = 2166136261 >>> 0; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); }

  PE.Export = { runHeadless: runHeadless };
})();