/* Probe body (cycle 029, evidence-029). Runs the engine that the page loaded and prints one JSON line.
 * Params (query string): m=new|old  n=<int>  seed=<int>  steps=<int>. */
(function () {
  var q = {};
  (location.search || '').replace(/^\?/, '').split('&').forEach(function (kv) {
    if (!kv) { return; }
    var p = kv.split('=');
    q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
  });
  var mode = q.m === 'old' ? 'old' : 'new';
  var n = Number(q.n || 200), seed = Number(q.seed || 11), steps = Number(q.steps || 9600);
  var G = L3.Genome.PRESETS.C15B;
  var box = (mode === 'old') ? 12 * Math.cbrt(n / 200) : L3.boxFor(n);
  var e = new L3.Engine(G, { seed: seed, n: n, box: box });
  for (var s = 0; s < steps; s++) { e.substep(); }
  /* Math-function channel control: the SAME tables hashed by every engine. */
  var NE = 20000, expN = new Float64Array(NE), expE = L3.MathExact ? new Float64Array(NE) : null;
  for (var i = 0; i < NE; i++) { var x = -(i * 10 / NE) / 240; expN[i] = Math.exp(x); if (expE) { expE[i] = L3.MathExact.exp(x); } }
  var NC = 6000, cbN = new Float64Array(NC), cbE = L3.MathExact ? new Float64Array(NC) : null;
  for (var j = 0; j < NC; j++) { var t = (j + 1) / 200; cbN[j] = Math.cbrt(t); if (cbE) { cbE[j] = L3.MathExact.cbrt(t); } }
  var math = {
    nativeExp: globalThis.l3DigestF64(expN), nativeCbrt: globalThis.l3DigestF64(cbN),
    exactExp: expE ? globalThis.l3DigestF64(expE) : null, exactCbrt: cbE ? globalThis.l3DigestF64(cbE) : null
  };
  var out = {
    mode: mode, n: n, seed: seed, steps: steps,
    engine: L3.ENGINE_VERSION,
    profile: (L3.MathExact && L3.MathExact.PROFILE) || null,
    box: box,
    formed: e.counters.formed, broken: e.counters.broken, discharges: e.counters.discharges,
    hash: globalThis.l3HashState(e),
    math: math
  };
  document.getElementById('o').textContent = JSON.stringify(out);
})();
