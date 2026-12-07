/* Loads the pure simulation core into this Node context, exactly as the built
 * page loads it (classic scripts sharing globalThis.PE). Same technique as the
 * project's tests/harness.mjs (vm.runInThisContext), so the same source files
 * are exercised unmodified. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SIM_ORDER = [
  'lab/src/sim/rng.js', 'lab/src/sim/population.js', 'lab/src/sim/planets.js', 'lab/src/sim/registry.js', 'lab/src/sim/params.js',
  'lab/src/sim/grid.js', 'lab/src/sim/forces.js', 'lab/src/sim/bonds.js', 'lab/src/sim/ledger.js',
  'lab/src/sim/phase.js', 'lab/src/sim/metrics.js', 'lab/src/sim/snapshot.js', 'lab/src/sim/engine.js',
  'lab/src/sim/detector.js', 'lab/src/render/export.js'
];

let loaded = false;
export function loadSim() {
  if (loaded) { return globalThis.PE; }
  for (const rel of SIM_ORDER) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInThisContext(code, { filename: rel });
  }
  loaded = true;
  return globalThis.PE;
}

export function makeSuite(name) {
  const results = [];
  const ok = (label, cond, detail) => results.push({ label, pass: !!cond, detail: detail === undefined ? '' : String(detail) });
  const eq = (label, a, b) => ok(label, a === b, 'a=' + JSON.stringify(a) + ' b=' + JSON.stringify(b));
  function report() {
    let pass = 0, fail = 0;
    for (const r of results) { if (r.pass) { pass++; } else { fail++; } console.log((r.pass ? 'PASS' : 'FAIL') + '  ' + r.label + (r.detail ? '   [' + r.detail + ']' : '')); }
    console.log('--- ' + name + ': ' + pass + ' PASS / ' + fail + ' FAIL ---');
    return fail;
  }
  return { ok, eq, report };
}