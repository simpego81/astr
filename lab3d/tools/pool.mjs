/* Node side of the evaluation pool (cycle 024): K worker_threads, each hosting the pure core, wrapped as pool endpoints
 * (postMessage + onmessage) for src/ga/pool.js. Used by tools/run-ga.mjs --workers K and by the tests.
 *
 *   import { makeNodePool } from './pool.mjs';  const { pool, close } = await makeNodePool(L3, 4);
 *   ... await L3.Evolve.runForAsync(run, gens, pool) ...   await close();
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

export function defaultWorkers() { return Math.max(1, os.availableParallelism() - 2); }

export async function makeNodePool(L3, k) {
  const self = fileURLToPath(import.meta.url);
  const workers = [], endpoints = [];
  for (let i = 0; i < k; i++) {
    const w = new Worker(self, { workerData: { role: 'compute' } });
    const ep = { onmessage: null, onerror: null, postMessage: (m) => w.postMessage(m) };
    w.on('message', (data) => { if (ep.onmessage) { ep.onmessage({ data }); } });
    w.on('error', (err) => { if (ep.onerror) { ep.onerror({ message: String(err && err.message) }); } });
    workers.push(w); endpoints.push(ep);
  }
  const pool = L3.Pool.create(endpoints);
  return { pool, size: k, close: async () => { pool.close(); await Promise.all(workers.map((w) => w.terminate())); } };
}

if (!isMainThread && workerData && workerData.role === 'compute') {
  const { loadL3 } = await import('../tests/load.mjs');
  const L3 = loadL3();
  const ep = { postMessage: (m) => parentPort.postMessage(m), onmessage: null };
  L3.Pool.serve(ep);
  parentPort.on('message', (data) => { if (ep.onmessage) { ep.onmessage({ data }); } });
}
