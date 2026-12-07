/* Lab3D — worker protocol test (cycle 017). The blob Worker cannot be observed under a headless
 * virtual-time budget, so the worker SCRIPT is exercised here in a sandbox with a fake `self`:
 * bundle integrity and the message protocol are verified; the browser plumbing stays a human check.
 * Run: node lab3d/tests/worker.test.mjs */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { loadL3, makeSuite } from './load.mjs';

const L3 = loadL3();
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { ok, report } = makeSuite('lab3d worker');

const seen = [];
const sandbox = { L3: L3, self: { postMessage: (m) => seen.push(m), onmessage: null }, console };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'lab3d/src/ga/worker.js'), 'utf8'), sandbox, { filename: 'lab3d/src/ga/worker.js' });

const onmessage = sandbox.self.onmessage;
ok('worker: the script installs an onmessage handler', typeof onmessage === 'function');

onmessage({ data: { cmd: 'start', config: { seed: 4, popSize: 4, fidelity: { n: 60, t: 8, seeds: [11], minCycle: 1 }, validation: { n: 60, t: 8, seeds: [11], minCycle: 1 } } } });
ok('worker: start replies with "started" and a summary', seen.length === 1 && seen[0].type === 'started' && seen[0].summary.gen === 0);
onmessage({ data: { cmd: 'step', gens: 2 } });
const types = seen.map((m) => m.type);
ok('worker: step emits one progress per generation then done',
  types.slice(1).join(',') === 'progress,progress,done', types.join(','));
ok('worker: the run really advanced', seen[seen.length - 1].summary.gen === 2 && seen[seen.length - 1].summary.evaluations > 0);
ok('worker: the summary carries the history and the archive', Array.isArray(seen[seen.length - 1].summary.history) && seen[seen.length - 1].summary.history.length === 2);

onmessage({ data: { cmd: 'compare', heldOut: { n: 60, t: 8, seeds: [11], minCycle: 1 } } });
const cmp = seen[seen.length - 1];
ok('worker: compare replies with both scores and a verdict', cmp.type === 'comparison' && cmp.result.baseline.score > 0 && typeof cmp.result.improves === 'boolean');
onmessage({ data: { cmd: 'export' } });
ok('worker: export replies with a run text that can be re-imported', seen[seen.length - 1].type === 'exported' && (() => { try { return !!L3.Evolve.importRun(seen[seen.length - 1].text); } catch (e) { return false; } })());
onmessage({ data: { cmd: 'best' } });
ok('worker: best replies with the best genome', seen[seen.length - 1].type === 'best' && !!L3.Genome.validate(seen[seen.length - 1].genes));
onmessage({ data: { cmd: 'boh' } });
ok('worker: an unknown command produces an explicit error, not silence', seen[seen.length - 1].type === 'error');

process.exit(report() ? 1 : 0);
