/* G-M1b baseline: legacy + dist full-state hashes AFTER the cycle-014 core redesign (AC-1409). */
import { pathToFileURL } from 'node:url';
const { loadSim } = await import(pathToFileURL(process.cwd() + '/lab/tests/loadcore.mjs').href);
const PE = loadSim();
const out = { detectorConfigHash: PE.Detector.configHash(), runs: [] };
for (const mode of ['legacy', 'dist']) for (const seed of [1, 7, 42]) {
  const raw = PE.Params.defaults(); raw.count = 150; raw.seed = seed; raw.population = { mode };
  const v = PE.Params.validate(raw); if (!v.ok) throw new Error(v.errors.join(';'));
  const eng = new PE.Engine(v.config); eng.reset(seed, 150);
  const steps = Math.round(20 / PE.Engine.getDt()); for (let k = 0; k < steps; k++) eng.substep(eng.t);
  out.runs.push({ mode, seed, hash: PE.Engine.hash(eng), bonds: eng.bonds.n });
}
console.log(JSON.stringify(out, null, 1));


