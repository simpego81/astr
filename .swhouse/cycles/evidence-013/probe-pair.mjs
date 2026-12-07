import { pathToFileURL } from 'node:url';
const { loadSim } = await import(pathToFileURL(process.argv[2] + '/lab/tests/loadcore.mjs').href);
const PE = loadSim(); const DT = PE.Engine.getDt();

function pair(d0, kAtt, kRep, steps, exclOn) {
  const raw = PE.Params.defaults(); raw.model = 'A'; raw.count = 50; raw.seed = 1; raw.population = { mode: 'legacy' };
  for (const nm of ['fire', 'earth', 'air', 'water']) { Object.assign(raw.phases[nm], { noise: 0, damping: 0, flow: 0, bondForm: 0, bondK: 0, kRep, kAtt }); }
  const v = PE.Params.validate(raw); if (!v.ok) throw new Error(v.errors.join(';'));
  const eng = new PE.Engine(v.config); eng.reset(1, 50);
  const cx = 24, cy = 13.5; eng.x[0] = cx; eng.y[0] = cy; eng.x[1] = cx + d0; eng.y[1] = cy;
  let q = 2; for (let gy = 0; gy < 7 && q < 50; gy++) for (let gx = 0; gx < 12 && q < 50; gx++) { const px = 2 + gx * 4, py = 2 + gy * 4; if (Math.hypot(px - cx, py - cy) < 8) continue; eng.x[q] = px; eng.y[q] = py; q++; }
  for (let i = 0; i < eng.n; i++) { eng.vx[i] = 0; eng.vy[i] = 0; }
  return eng;
}
// AC-1301 direction
let e = pair(0.8, 0, 24); for (let k = 0; k < 60; k++) e.substep(e.t); const sepIn = e.x[1] - e.x[0];
e = pair(2.0, 6, 24); for (let k = 0; k < 60; k++) e.substep(e.t); const sepOut = e.x[1] - e.x[0];
console.log('AC-1301 inside r0 (start 0.8):', sepIn.toFixed(3), sepIn > 0.8 ? 'OPENS ok' : 'CLOSES BAD', '| outside (start 2.0, kAtt=6):', sepOut.toFixed(3), sepOut < 2.0 ? 'CLOSES ok' : 'OPENS BAD');

// AC-1302 : engine acceleration vs -dU/dr from Ledger.potential (finite differences)
const r0 = 1.2, rc = 3.2; let maxRel = 0; const rows = [];
for (const kAtt of [6]) for (const d of [0.5, 0.8, 1.0, 1.4, 2.0, 2.8]) {
  const eng = pair(d, kAtt, 24); eng.substep(eng.t);
  // one substep: a_x(1) = (vx1)/DT at first step (velocities started at 0, no damping/noise)
  const a1 = eng.vx[1] / DT; // radial accel on particle 1 (x direction)
  const h = 1e-4;
  const U = (r) => { const e2 = pair(r, kAtt, 24); return PE.Ledger.potential(e2); };
  const F = -(U(d + h) - U(d - h)) / (2 * h);   // force on particle 1 along +x = -dU/dr
  const rel = Math.abs(a1 - F) / Math.max(1e-9, Math.abs(F)); maxRel = Math.max(maxRel, rel);
  rows.push(`d=${d}: engine=${a1.toFixed(4)} -dU/dr=${F.toFixed(4)} rel=${rel.toExponential(2)}`);
}
console.log('AC-1302 rows:\n  ' + rows.join('\n  ')); console.log('AC-1302 max rel =', maxRel.toExponential(2), maxRel < 0.01 ? 'PASS' : 'FAIL');

// AC-1303 isolated energy drift 2 s
for (const [d0, kA] of [[0.8, 0], [2.0, 6], [1.0, 6]]) {
  const eng = pair(d0, kA, 24); const E0 = PE.Ledger.energy(eng); let Emax = 0, Emin = 1e9;
  for (let k = 0; k < 480; k++) { eng.substep(eng.t); if (k % 20 === 0) { const E = PE.Ledger.energy(eng); Emax = Math.max(Emax, E); Emin = Math.min(Emin, E); } }
  const E1 = PE.Ledger.energy(eng); const scale = Math.max(Math.abs(E0), 1);
  console.log('AC-1303 d0=' + d0 + ' kAtt=' + kA + ': E0=' + E0.toFixed(4) + ' E1=' + E1.toFixed(4) + ' drift=' + (100 * Math.abs(E1 - E0) / scale).toFixed(2) + '% (max swing ' + (100 * (Emax - Emin) / scale).toFixed(2) + '%)');
}
