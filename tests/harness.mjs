/* Test harness: load the vendor blob and the pure core into this context,
 * exactly as the built page loads them (plain scripts sharing globalThis.Astr).
 * Node's vm.runInThisContext is used so the same source files, unmodified, are
 * exercised (T1/T2/T3 headless). */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const ORDER = [
  'vendor/astronomy.browser.min.js',
  'src/data.js',
  'src/ephemeris.js',
  'src/houses.js',
  'src/timeres.js',
  'src/format.js',
  'src/describe.js',
  'src/engine.js'
];

let loaded = false;
export function loadCore() {
  if (loaded) { return globalThis.Astr; }
  for (const rel of ORDER) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInThisContext(code, { filename: rel });
  }
  loaded = true;
  return globalThis.Astr;
}

/* Tiny assertion counter. */
export function makeSuite(name) {
  const results = [];
  function ok(label, cond, detail) {
    results.push({ label, pass: !!cond, detail: detail === undefined ? '' : String(detail) });
  }
  function eq(label, actual, expected) {
    ok(label, actual === expected, 'actual=' + JSON.stringify(actual) + ' expected=' + JSON.stringify(expected));
  }
  function report() {
    let pass = 0, fail = 0;
    for (const r of results) {
      if (r.pass) { pass++; } else { fail++; }
      console.log((r.pass ? 'PASS' : 'FAIL') + '  ' + r.label + (r.detail ? '   [' + r.detail + ']' : ''));
    }
    console.log('--- ' + name + ': ' + pass + ' PASS / ' + fail + ' FAIL ---');
    return fail;
  }
  return { ok, eq, report };
}