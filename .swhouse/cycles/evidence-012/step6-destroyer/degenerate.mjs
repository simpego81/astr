import { PE, cfgOf, constCfg, DT, run } from './common.mjs';
const base = { kRep: 24, kAtt: 0, noise: 2, damping: 1, flow: 0, bondK: 120, bondForm: 0, bondBreak: 0.5, stressRate: 0, stressDecay: 0.5 };
const cases = {
  'A gas noise30 damp0.1 (Fire by heat)': { ...base, noise: 30, damping: 0.1 },
  'B gas noise12 damp12  (cold dense?)': { ...base, noise: 0, damping: 12, kAtt: 12, bondForm: 30, bondBreak: 2, bondK: 200 },
  'C frozen net bondK3600 damp12 noise0': { ...base, noise: 0, damping: 12, kAtt: 12, bondForm: 60, bondBreak: 2, bondK: 3600 },
  'D uniform flow12 damp0 noise0 (Air?)': { ...base, noise: 0, damping: 0.2, flow: 12, kAtt: 0 },
  'E indiscriminate bonds bondForm60': { ...base, noise: 1, damping: 2, kAtt: 12, bondForm: 60, bondBreak: 2, bondK: 100 },
  'F air-ish hand VKEY air': { ...base, kAtt: 5, noise: 1.4, damping: 2.2, flow: 10, bondK: 25, bondForm: 2, bondBreak: 0.2, stressDecay: 0.3 }
};
for (const [name, G] of Object.entries(cases)) {
  const cfg = constCfg(G, 300);
  const eng = new PE.Engine(cfg); eng.reset(21, 300);
  const det = PE.Detector.create();
  const labels = [];
  run(eng, det, 24, 0.25, (e, d) => labels.push(d.label));
  const m = eng.metrics();
  const wall = (() => { let c = 0; for (let i = 0; i < eng.n; i++) { const e = 0.3; if (eng.x[i] < e || eng.x[i] > cfg.fieldW - e || eng.y[i] < e || eng.y[i] > cfg.fieldH - e) c++; } return c / eng.n; })();
  const tail = labels.slice(-24); const cnt = {}; tail.forEach((l) => { cnt[l] = (cnt[l] || 0) + 1; });
  const z = det.last.z;
  console.log(name.padEnd(40), 'labels(last6s)=' + JSON.stringify(cnt), '| meanSpd=' + m.meanSpeed.toFixed(2), 'strainCV=' + m.bondStrainCV.toFixed(3), 'overlap=' + m.overlap.toFixed(2), 'largest=' + m.largestFraction.toFixed(2), 'bounds/part/s=' + (eng.safety.boundary / 300 / 24).toFixed(2), 'wallfrac=' + wall.toFixed(2), 'esc=' + eng.safety.escaped, 'vmax=' + eng.safety.vmax, 'speedCV=' + z.speedCV.toFixed(2), 'keN=' + z.keN.toFixed(2));
}
