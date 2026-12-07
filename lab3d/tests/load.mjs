/* Loads the pure Lab3D core into this Node context as classic scripts sharing globalThis.L3
 * (the same files the page will load). */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/* SIM_ORDER is a historical name (A-10, cycle 019): it loads the pure modules the Node tests need.
 * src/ui/live-view.js is DOM-free pure code, so it belongs here even if the folder says ui/. */
export const SIM_ORDER = ['lab3d/src/sim/rng.js', 'lab3d/src/sim/genome.js', 'lab3d/src/sim/engine.js',
  'lab3d/src/sim/observer.js', 'lab3d/src/ga/fitness.js', 'lab3d/src/ga/evolve.js', 'lab3d/src/ga/pool.js', 'lab3d/src/render/palette.js',
  'lab3d/src/ui/live-view.js'];

let loaded = false;
export function loadL3() {
  if (loaded) { return globalThis.L3; }
  for (const rel of SIM_ORDER) { vm.runInThisContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), { filename: rel }); }
  loaded = true;
  return globalThis.L3;
}

/* Frozen reference engine (copy of the cycle-022 engine.js), in its own context so that it never
 * replaces L3.Engine. Used by the exactness suite and the bench (cycle 023). */
export function loadEngineFrom(rel, transform) {
  const L3 = loadL3();
  /* NOT vm.createContext: global lookups (Math.*) in a contextified global are ~4x slower and would
   * bias every timing. The file is run in the main context with `globalThis` shadowed by a private object. */
  const fake = { L3: { Rng: L3.Rng, Genome: L3.Genome } };
  let src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  if (transform) { const out = transform(src); if (out === src) { throw new Error('mutation did not change the source'); } src = out; }
  const fn = vm.runInThisContext('(function (globalThis) {' + src + '\n})', { filename: rel });
  fn(fake);
  return fake.L3.Engine;
}
export function loadRefEngine() { return loadEngineFrom('lab3d/tests/ref/engine-ref.js'); }
export function loadCurEngine(transform) { return loadEngineFrom('lab3d/src/sim/engine.js', transform); }

export function makeSuite(name) {
  const results = [];
  const ok = (label, cond, detail) => results.push({ label, pass: !!cond, detail: detail === undefined ? '' : String(detail) });
  function report() {
    let pass = 0, fail = 0;
    for (const r of results) { if (r.pass) { pass++; } else { fail++; } console.log((r.pass ? 'PASS' : 'FAIL') + '  ' + r.label + (r.detail ? '   [' + r.detail + ']' : '')); }
    console.log('--- ' + name + ': ' + pass + ' PASS / ' + fail + ' FAIL ---');
    return fail;
  }
  return { ok, report };
}

