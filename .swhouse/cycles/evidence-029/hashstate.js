/* Cross-engine state fingerprint for Lab3D (cycle 029, evidence-029).
 * Pure integer mixing (Math.imul, >>>, ^, +, *) — fixed by ECMAScript, so identical on V8 / SpiderMonkey /
 * JavaScriptCore. Loaded BOTH by the browser probes (via <script>) and by the Node runner (via vm), so the
 * two sides cannot disagree on HOW they hash. Returns 16 hex chars.
 * Covers everything that determines the trajectory: x,y,z,vx,vy,vz,q,lastDis, deg, sorted adjacency,
 * bond ages, counters, rng draws, step, events. */
globalThis.l3HashState = function l3HashState(e) {
  var a1 = 0x811c9dc5 >>> 0, a2 = 0x9e3779b9 >>> 0;
  function mixByte(b) { a1 = Math.imul(a1 ^ (b & 0xff), 0x01000193) >>> 0; a2 = (Math.imul(a2, 0x85ebca6b) + (b & 0xff)) >>> 0; }
  function mixBytes(arr) {
    var u = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
    for (var i = 0; i < u.length; i++) { mixByte(u[i]); }
  }
  function mixStr(s) { for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); mixByte(c); mixByte(c >> 8); } }
  mixBytes(e.x); mixBytes(e.y); mixBytes(e.z);
  mixBytes(e.vx); mixBytes(e.vy); mixBytes(e.vz);
  mixBytes(e.q); mixBytes(e.lastDis); mixBytes(e.deg);
  mixStr(JSON.stringify(e.adj.map(function (l) { return l.slice().sort(function (x, y) { return x - y; }); })));
  mixStr(JSON.stringify(Array.prototype.slice.call(e.bondAge.entries()).sort(function (x, y) { return x[0] - y[0]; })));
  mixStr(JSON.stringify([e.counters, e.draws, e.step, e.events]));
  var h1 = ('00000000' + a1.toString(16)).slice(-8), h2 = ('00000000' + a2.toString(16)).slice(-8);
  return h1 + h2;
};

/* Digest of a Float64Array with the same integer mixing (for the math-function channel control). */
globalThis.l3DigestF64 = function l3DigestF64(arr) {
  var a1 = 0x811c9dc5 >>> 0, a2 = 0x9e3779b9 >>> 0;
  var u = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
  for (var i = 0; i < u.length; i++) { a1 = Math.imul(a1 ^ u[i], 0x01000193) >>> 0; a2 = (Math.imul(a2, 0x85ebca6b) + u[i]) >>> 0; }
  return ('00000000' + a1.toString(16)).slice(-8) + ('00000000' + a2.toString(16)).slice(-8);
};
