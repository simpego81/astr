/* Cycle 014 - where does the collapse arise? Time series of meanNN / overlap / bonds per 2 s on the default
 * timeline, with optional ablations. Same engine, same population. Read-only on lab/.
 * usage: node collapse-diag.mjs --root <root> --seed 1 --bondk 1 --form 1 --katt 1 --label x */
import { pathToFileURL } from 'node:url';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i >= 0 ? process.argv[i + 1] : d; };
const ROOT = arg('root', process.cwd()), SEED = Number(arg('seed', 1)), LABEL = arg('label', '');
const BK = Number(arg('bondk', 1)), BF = Number(arg('form', 1)), KA = Number(arg('katt', 1)), NOISE = Number(arg('noise', 1));
const { loadSim } = await import(pathToFileURL(ROOT + '/lab/tests/loadcore.mjs').href);
const PE = loadSim(); const SPS = 1 / PE.Engine.getDt();
const raw = PE.Params.defaults(); raw.seed = SEED;
for (const nm of ['fire', 'earth', 'air', 'water']) { const p = raw.phases[nm]; p.bondK *= BK; p.bondForm *= BF; p.kAtt *= KA; p.noise *= NOISE; }
const v = PE.Params.validate(raw); if (!v.ok) { console.log('INVALID', v.errors.join('; ')); process.exit(1); }
const eng = new PE.Engine(v.config); eng.reset(v.config.seed, v.config.count);
const rows = [];
for (let i = 0; i <= Math.round(46 * SPS); i++) {
  if (i % Math.round(SPS * 4) === 0) { const m = eng.metrics(); const ph = eng.phase.at(eng.t).name; rows.push(`t=${eng.t.toFixed(0).padStart(2)} ${ph.padEnd(5)} nn=${m.meanNN.toFixed(2)} ov=${(100 * m.overlap).toFixed(0).padStart(2)}% bonds=${String(m.bonds).padStart(4)} spd=${m.meanSpeed.toFixed(2)}`); }
  eng.substep(eng.t);
}
console.log((LABEL || 'run') + ' seed ' + SEED + ' bondK x' + BK + ' form x' + BF + ' kAtt x' + KA + ' noise x' + NOISE); rows.forEach((r) => console.log('  ' + r));
