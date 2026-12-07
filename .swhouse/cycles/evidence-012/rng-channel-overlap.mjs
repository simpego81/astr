/* Does population.js's CHAN spacing (40..45, step 1) make independent properties correlated?
 * Rng.gauss(chan) = unit(chan)+unit(chan+1)+unit(chan+2) => adjacent channels share 2 of 3 uniforms. */
import { pathToFileURL } from 'node:url';
const { loadSim } = await import(pathToFileURL(process.cwd() + '/lab/tests/loadcore.mjs').href);
const PE = loadSim();
const N = 20000, seed = 1;
const raw = PE.Params.defaults(); raw.count = 100;
const v = PE.Params.validate(raw); const cfg = v.config;
// (a) raw gaussians on the same channels population.js uses, no marginal transform, no declared correlation
const names = PE.Population.ORDER, CH = PE.Population.CHAN;
const g = {}; names.forEach((k) => { g[k] = new Float64Array(N); for (let i = 0; i < N; i++) g[k][i] = PE.Rng.gauss(seed, 0, i, CH[k]); });
const pear = (a, b) => { let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0; for (let i = 0; i < N; i++) { sa += a[i]; sb += b[i]; saa += a[i] * a[i]; sbb += b[i] * b[i]; sab += a[i] * b[i]; } const cov = sab / N - sa / N * sb / N; return cov / Math.sqrt((saa / N - (sa / N) ** 2) * (sbb / N - (sb / N) ** 2)); };
console.log('RAW gaussian Pearson between population channels (expected 0 if independent):');
const rows = [];
for (let a = 0; a < names.length; a++) for (let b = a + 1; b < names.length; b++) rows.push(names[a] + '~' + names[b] + ' (chan ' + CH[names[a]] + ',' + CH[names[b]] + '): ' + pear(g[names[a]], g[names[b]]).toFixed(3));
console.log(rows.join('\n'));
// (b) the REALIZED correlations of the actual population arrays with NO declared correlation
const cfg2 = JSON.parse(JSON.stringify(cfg)); cfg2.population.corr = {}; cfg2.population.mode = 'dist';
const pop = PE.Population.generate(cfg2, N, seed);
console.log('\nREALIZED correlation of generated properties with corr = {} (declared independent):');
const r2 = []; for (let a = 0; a < names.length; a++) for (let b = a + 1; b < names.length; b++) r2.push(names[a] + '~' + names[b] + ': ' + pear(pop[names[a]], pop[names[b]]).toFixed(3));
console.log(r2.join('\n'));
// (c) control: channels spaced by 3
const g3 = {}; names.forEach((k, idx) => { g3[k] = new Float64Array(N); for (let i = 0; i < N; i++) g3[k][i] = PE.Rng.gauss(seed, 0, i, 100 + 3 * idx); });
let mx = 0; for (let a = 0; a < names.length; a++) for (let b = a + 1; b < names.length; b++) mx = Math.max(mx, Math.abs(pear(g3[names[a]], g3[names[b]])));
console.log('\nCONTROL (channels 100,103,106,...): max |Pearson| over all pairs = ' + mx.toFixed(4) + '  (sampling noise ~ ' + (1 / Math.sqrt(N)).toFixed(4) + ')');
