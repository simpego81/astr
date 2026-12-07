/* Lab3D — frozen observer (pure). Reads ONLY the state (velocities, degrees, discharge events),
 * never the genome. CONFIG is frozen before tuning (cycle 015); its hash is recorded in the cycle.
 *
 * Per particle: fast = |v| > vT ; bonded = degree >= 1.
 * Quadrants: F = fast & free, T = slow & free, A = fast & bonded, W = slow & bonded.
 * Sample label = the quadrant holding > majority of the particles, else '-'.
 * Dwells: consecutive equal labels lasting >= minDwell seconds ('-' and short runs are dropped,
 * then equal neighbours are merged). A full cycle is the consecutive pattern F,T,A,W,F in the dwell
 * sequence; the closing F opens the next cycle.
 */
(function () {
  'use strict';
  var L3 = (globalThis.L3 = globalThis.L3 || {});

  var CONFIG = Object.freeze({ vT: 1.0, majority: 0.5, sampleEvery: 0.1, minDwell: 0.3, cascadeWindow: 0.2 });
  var ORDER = 'FTAW';

  function configHash() {
    var s = JSON.stringify(CONFIG), h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; }
    return ('00000000' + h.toString(16)).slice(-8);
  }

  /* Fractions of the four quadrants for one engine state. */
  function sample(e) {
    var n = e.n, c = { F: 0, T: 0, A: 0, W: 0 }, vT2 = CONFIG.vT * CONFIG.vT, ke = 0;
    for (var i = 0; i < n; i++) {
      var s2 = e.vx[i] * e.vx[i] + e.vy[i] * e.vy[i] + e.vz[i] * e.vz[i];
      ke += 0.5 * s2;
      var fast = s2 > vT2, bonded = e.deg[i] > 0;
      c[fast ? (bonded ? 'A' : 'F') : (bonded ? 'W' : 'T')]++;
    }
    var label = '-';
    for (var k = 0; k < 4; k++) { if (c[ORDER[k]] / n > CONFIG.majority) { label = ORDER[k]; } }
    return { F: c.F / n, T: c.T / n, A: c.A / n, W: c.W / n, label: label, ke: ke / n, bonds: e.bondCount() };
  }

  /* labels: array of single-char labels sampled every CONFIG.sampleEvery seconds. */
  function dwells(labels) {
    var minRun = Math.round(CONFIG.minDwell / CONFIG.sampleEvery), runs = [], i = 0;
    while (i < labels.length) {
      var j = i;
      while (j < labels.length && labels[j] === labels[i]) { j++; }
      if (labels[i] !== '-' && j - i >= minRun) {
        if (runs.length && runs[runs.length - 1].label === labels[i]) { runs[runs.length - 1].len += j - i; }
        else { runs.push({ label: labels[i], start: i, len: j - i }); }
      }
      i = j;
    }
    return runs;
  }

  /* Counts full cycles and the longest correct chain (continuous progress signal for a GA). */
  function cycles(runs) {
    var seq = runs.map(function (r) { return r.label; }).join('');
    var count = 0, chain = 0, best = 0, k;
    for (k = 1; k < seq.length; k++) {
      var a = ORDER.indexOf(seq[k - 1]), b = ORDER.indexOf(seq[k]);
      if ((a + 1) % 4 === b) { chain++; if (chain > best) { best = chain; } }
      else { chain = 0; }
    }
    /* strict: a cycle starts at F (Earth must follow Fire); overlapping FTAWFTAWF counts 2 */
    for (k = 0; k + 5 <= seq.length; k++) { if (seq.substr(k, 5) === 'FTAWF') { count++; } }
    return { full: count, bestChain: best, seq: seq };
  }

  /* Fraction of discharges preceded (within the window) by a bonded neighbour's discharge. */
  function cascade(events) {
    if (!events.length) { return { n: 0, frac: 0 }; }
    var c = 0;
    for (var i = 0; i < events.length; i++) { if (events[i].dtNb <= CONFIG.cascadeWindow) { c++; } }
    return { n: events.length, frac: c / events.length };
  }

  /* Runs an engine for `seconds`, returns the full report. */
  function observe(engine, seconds) {
    var labels = [], frames = [];
    engine.run(seconds, CONFIG.sampleEvery, function (e) { var s = sample(e); labels.push(s.label); frames.push(s); });
    var runs = dwells(labels), cyc = cycles(runs);
    return { labels: labels.join(''), frames: frames, runs: runs, cycles: cyc, cascade: cascade(engine.events),
      counters: Object.assign({}, engine.counters), configHash: configHash() };
  }

  L3.Observer = { CONFIG: CONFIG, configHash: configHash, sample: sample, dwells: dwells, cycles: cycles,
    cascade: cascade, observe: observe };
})();
