import fs from 'node:fs'; import vm from 'node:vm'; import { pathToFileURL } from 'node:url';
const { SIM_ORDER, ROOT } = await import(pathToFileURL('C:/projects/astr/lab/tests/loadcore.mjs').href);
const flip = process.argv[2] === 'flip';
for (const rel of SIM_ORDER) {
  let code = fs.readFileSync(ROOT + '/' + rel, 'utf8');
  if (flip && rel.endsWith('engine.js')) {
    const a = 'ax[i] += dx * inv; ay[i] += dy * inv;\n                ax[j] -= dx * inv; ay[j] -= dy * inv;';
    if (!code.includes(a)) throw new Error('pattern not found');
    code = code.replace(a, 'ax[i] -= dx * inv; ay[i] -= dy * inv;\n                ax[j] += dx * inv; ay[j] += dy * inv;');
  }
  vm.runInThisContext(code, { filename: rel });
}
const PE = globalThis.PE;
function mk(d0, kAtt) {
  const raw = PE.Params.defaults(); raw.count = 50; raw.population = { mode: 'legacy' }; raw.model = 'A';
  const v = PE.Params.validate(raw); const cfg = v.config;
  for (const k of Object.keys(cfg.phases)) Object.assign(cfg.phases[k], { noise: 0, damping: 0, flow: 0, bondForm: 0, bondK: 0, kRep: 24, kAtt });
  const eng = new PE.Engine(cfg); eng.reset(1, 50);
  const cx = 24, cy = 13.5; eng.x[0] = cx; eng.y[0] = cy; eng.x[1] = cx + d0; eng.y[1] = cy;
  let s = 2;
  for (let gy = 0; gy < 7 && s < 50; gy++) for (let gx = 0; gx < 12 && s < 50; gx++) { const px = 2 + gx * 4, py = 2 + gy * 4; if (Math.hypot(px - cx, py - cy) < 8) continue; eng.x[s] = px; eng.y[s] = py; s++; }
  for (let i = 0; i < eng.n; i++) { eng.vx[i] = 0; eng.vy[i] = 0; }
  eng.currentGlobals = cfg.phases.fire; return { eng, cfg };
}
console.log('=== engine variant: ' + (flip ? 'SIGN FLIPPED (scratch copy, lab/ untouched)' : 'AS IS') + ' ===');
console.log('force vs ledger -dU/dr (positive = pushes the pair apart):');
for (const d of [0.4, 0.8, 1.0, 1.4, 1.8, 2.4]) {
  const h = 1e-4; const a = mk(d, 6); a.eng.substep(a.eng.t); const Fe = -a.eng.ax[0];
  const u = (dd) => { const m = mk(dd, 6); return PE.Ledger.potential(m.eng); };
  const Fu = -(u(d + h) - u(d - h)) / (2 * h);
  console.log('  d=' + d.toFixed(1) + ' engine=' + Fe.toFixed(3).padStart(8) + ' ledger=' + Fu.toFixed(3).padStart(8) + (Math.abs(Fe - Fu) < 1e-3 ? '  consistent' : '  INCONSISTENT'));
}
for (const [d0, kAtt, lab] of [[0.8, 0, 'kAtt=0, start d=0.8<r0'], [2.0, 6, 'kAtt=6 kRep=24, start d=2.0 (r*=0.9)']]) {
  const { eng } = mk(d0, kAtt); const tr = [];
  for (let k = 0; k < 120; k++) { eng.substep(eng.t); if (k % 20 === 19) tr.push((eng.x[1] - eng.x[0]).toFixed(2)); }
  console.log('  ' + lab + ': ' + tr.join(' '));
}
// energy conservation, isolated pair, no dissipation
{ const { eng } = mk(2.0, 6); const E0 = PE.Ledger.energy(eng); let mx = 0;
  for (let k = 0; k < 480; k++) { eng.substep(eng.t); if (k % 8 === 7) mx = Math.max(mx, Math.abs(PE.Ledger.energy(eng) - E0)); }
  console.log('  isolated pair 2 s: max |E-E0| = ' + mx.toFixed(4) + '  E0=' + E0.toFixed(3) + '  rel=' + (mx / E0 * 100).toFixed(3) + '%'); }
