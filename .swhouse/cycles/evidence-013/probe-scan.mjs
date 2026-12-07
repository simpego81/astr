import { pathToFileURL } from 'node:url';
const root = process.argv[2], scales = process.argv[3].split(',').map(Number), mode = process.argv[4] || 'dist';
const { loadSim } = await import(pathToFileURL(root + '/lab/tests/loadcore.mjs').href);
const PE = loadSim(); const DT = PE.Engine.getDt(); const N = 300, SEED = 7, SEC = 46;
for (const s of scales) {
  const raw = PE.Params.defaults(); raw.count = N; raw.seed = SEED; raw.population = { mode };
  for (const nm of ['fire', 'earth', 'air', 'water']) { raw.phases[nm].kAtt *= s; }
  const v = PE.Params.validate(raw); if (!v.ok) { console.log('scale', s, 'INVALID', v.errors.join(';')); continue; }
  const eng = new PE.Engine(v.config); eng.reset(SEED, N); const det = PE.Detector.create(); const per = Math.round(0.25 / DT);
  const win = {}; const m = {};
  for (let k = 1; k <= Math.round(SEC / DT); k++) {
    eng.substep(eng.t);
    if (k % per === 0) {
      const d = PE.Detector.observe(det, eng); const ph = eng.phase.at(eng.t).name; const w = (win[ph] = win[ph] || {}); w[d.label === null ? 'null' : d.label] = (w[d.label === null ? 'null' : d.label] || 0) + 1;
      const mm = eng.metrics(); const q = (m[ph] = m[ph] || { ov: [], nn: [] }); q.ov.push(mm.overlap); q.nn.push(mm.meanNN);
    }
  }
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const top = (w) => { let b = '-', bv = 0, t = 0; for (const k in w) { t += w[k]; if (w[k] > bv) { bv = w[k]; b = k; } } return b + ' ' + Math.round(100 * bv / t) + '%'; };
  console.log('kAtt x' + s, mode, Object.keys(win).map((p) => p + ': ' + top(win[p]) + ' ov=' + avg(m[p].ov).toFixed(2) + ' nn=' + avg(m[p].nn).toFixed(2)).join(' | '), '| vmaxClamps', eng.safety.vmaxClamps);
}
