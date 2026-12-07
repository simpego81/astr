import { PE, cfgOf } from './common.mjs';
const cfg = cfgOf((r) => { r.count = 100; });
const eng = new PE.Engine(cfg); eng.reset(5, 100);
for (let k = 0; k < 40; k++) eng.substep(eng.t);
// emulate Architect's "campo largo 7*n" registered as engine state
eng.S = new Float64Array(7 * eng.n);
for (let i = 0; i < eng.S.length; i++) eng.S[i] = 1 + 0.001 * i;
PE.Registry.engineState.push('S');
const h0 = PE.Engine.hash(eng);
const dv = new DataView(new ArrayBuffer(8));
const nextUp = (x) => { dv.setFloat64(0, x); let hi = dv.getUint32(0), lo = dv.getUint32(4); if (lo === 0xffffffff) { lo = 0; hi++; } else lo++; dv.setUint32(0, hi); dv.setUint32(4, lo); return dv.getFloat64(0); };
const res = {};
for (const idx of [0, 99, 100, 350, 699]) { const o = eng.S[idx]; eng.S[idx] = nextUp(o); res['S['+idx+'] 1ulp changes hash'] = PE.Engine.hash(eng) !== h0; eng.S[idx] = o; }
console.log(JSON.stringify(res, null, 1));
// firstNonFinite on wide array
eng.S[500] = NaN;
console.log('NaN planted in S[500]: eng.firstNonFinite() =', JSON.stringify(eng.firstNonFinite()));
let threw = null; try { PE.Engine.hash(eng); } catch (e) { threw = e.message; }
console.log('hash throws?', threw);
eng.S[50] = NaN;
console.log('NaN planted in S[50]: firstNonFinite =', JSON.stringify(eng.firstNonFinite()));
