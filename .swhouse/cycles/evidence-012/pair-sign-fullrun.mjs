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
console.log('=== ' + (flip ? 'SIGN FLIPPED (scratch)' : 'AS IS') + ' | default config, N=500, seed 1, default Regista timeline ===');
const cfg = PE.Params.validate(PE.Params.defaults()).config;
const eng = new PE.Engine(cfg); eng.reset(1, cfg.count);
const DT = PE.Engine.getDt(); const per = Math.round(2 / DT);
const rows = [];
for (let k = 1; k <= Math.round(46 / DT); k++) {
  eng.substep(eng.t);
  if (k % per === 0) { const m = eng.metrics(); rows.push('t=' + eng.t.toFixed(0).padStart(2) + ' ' + eng.phase.at(eng.t).name.padEnd(5) + ' rgRatio=' + m.rgRatio.toFixed(2) + ' meanNN=' + m.meanNN.toFixed(2) + ' overlap=' + (m.overlap * 100).toFixed(0).padStart(2) + '% bonds=' + String(m.bonds).padStart(4) + ' KE=' + m.meanKE.toFixed(2) + ' vmaxClamps=' + eng.safety.vmax); }
}
console.log(rows.filter((_, i) => i % 2 === 0 || i < 5).join('\n'));
