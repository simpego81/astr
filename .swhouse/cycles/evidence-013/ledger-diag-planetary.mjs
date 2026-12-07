import { pathToFileURL } from 'node:url';
const { loadSim } = await import(pathToFileURL(process.cwd() + '/lab/tests/loadcore.mjs').href);
const PE = loadSim(); const DT = PE.Engine.getDt(); const N = 300;
function run(label, planets) {
  const raw = PE.Params.defaults(); raw.count = N; raw.seed = 7; raw.population = { mode: 'dist' }; raw.planets = planets;
  const v = PE.Params.validate(raw); if (!v.ok) { console.log(label, 'INVALID', v.errors.join(';')); return; }
  const eng = new PE.Engine(v.config); eng.reset(7, N); PE.Ledger.zero(eng.ledger); const E0 = PE.Ledger.energy(eng);
  for (let k = 0; k < Math.round(15 / DT); k++) eng.substep(eng.t);
  const E1 = PE.Ledger.energy(eng); const r = PE.Ledger.residual(E0, E1, eng.ledger, Math.max(1, Math.abs(E0 + E1) / 2));
  console.log(label.padEnd(28), 'rel=' + r.relative.toFixed(3), 'resid=' + r.residual.toFixed(0), 'delta=' + r.delta.toFixed(0), 'planet=' + eng.ledger.planet.toFixed(0), 'clamps=' + eng.ledger.clamps.toFixed(0));
}
const off = (names) => { const o = {}; for (const n of names) o[n] = { A: 0 }; return { planets: o }; };
run('all planets', {});
run('jupiter off (rho)', off(['jupiter']));
run('jupiter+mars+saturn off (R,A,rho)', off(['jupiter','mars','saturn']));
run('only venus on (A,Bf)', off(['jupiter','mars','saturn','sun','mercury','moon']));
run('only moon on (D,E)', off(['jupiter','mars','saturn','sun','mercury','venus']));
