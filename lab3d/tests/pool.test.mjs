/* Lab3D parallel-evaluation suite (cycle 024, T7/T9 of D-022-SCALE).
 * The GA evaluated by a pool must give the SAME run, byte for byte, as the serial GA (exportRun, cache order
 * included), whatever the number of endpoints and the order in which they finish; a failing pool must degrade to the
 * identical serial result; the worker protocol must keep its guarantees (stop at once, tag echo, no lost command).
 * Run: node lab3d/tests/pool.test.mjs */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { loadL3, makeSuite, ROOT } from './load.mjs';
import { makeNodePool } from '../tools/pool.mjs';
const L3 = loadL3();
const { ok, report } = makeSuite('lab3d pool');
const sha = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);
const CFG = { seed: 7, popSize: 8, fidelity: { n: 60, t: 8, seeds: [11], minCycle: 1 }, validation: { n: 80, t: 10, seeds: [11, 22], minCycle: 1 } };
const H = (r) => sha(L3.Evolve.exportRun(r));

/* a deterministic in-process endpoint: answers in a controllable ORDER (delay by a function of the job), no threads */
function fakeEndpoints(k, opts) {
  opts = opts || {};
  const eps = [];
  for (let i = 0; i < k; i++) {
    const ep = { onmessage: null, onerror: null, count: 0,
      postMessage(m) {
        if (m.cmd !== 'job') { return; }
        ep.count++;
        const delay = opts.delay ? opts.delay(m, i) : 0;
        const reply = () => {
          if (opts.failJob && opts.failJob(m)) { ep.onmessage({ data: { type: 'joberror', id: m.id, message: 'boom' } }); return; }
          const result = opts.wrong ? opts.wrong(L3.Fitness.runSeed(m.genes, m.cfg, m.seed), m) : L3.Fitness.runSeed(m.genes, m.cfg, m.seed);
          ep.onmessage({ data: { type: 'jobdone', id: m.id, result } });
        };
        if (delay > 0) { setTimeout(reply, delay); } else { Promise.resolve().then(reply); }
      } };
    eps.push(ep);
  }
  return eps;
}

const serial = L3.Evolve.create(CFG); L3.Evolve.runFor(serial, 3);
const base = H(serial);
ok('baseline: the serial run advanced 3 generations and evaluated simulations', serial.gen === 3 && serial.evaluations > 20, serial.evaluations);

/* 1. byte identity for several pool sizes and several completion orders */
for (const [label, k, opts] of [
  ['1 endpoint', 1, {}],
  ['3 endpoints, in order', 3, {}],
  ['5 endpoints, REVERSED completion (later jobs finish first)', 5, { delay: (m) => Math.max(0, 40 - m.id * 3) }],
  ['4 endpoints, pseudo-random completion order', 4, { delay: (m) => (m.id * 7919) % 17 }],
  ['64 endpoints (more endpoints than jobs)', 64, {}]
]) {
  const pool = L3.Pool.create(fakeEndpoints(k, opts));
  const r = L3.Evolve.create(CFG);
  await L3.Evolve.runForAsync(r, 3, pool);
  ok('T7 identical exportRun: ' + label, H(r) === base, H(r) + ' vs ' + base);
}
{
  const pool = L3.Pool.create(fakeEndpoints(4, {}));
  const r = L3.Evolve.create(CFG); await L3.Evolve.runForAsync(r, 3, pool);
  ok('T7 the pool really did the work (all 4 endpoints used)', pool.size === 4);
  ok('T7 run.pre does not leak into the exported run', !('pre' in r) && !L3.Evolve.exportRun(r).includes('"pre"'));
}
{
  const eps = fakeEndpoints(4, {}); const pool = L3.Pool.create(eps);
  const r = L3.Evolve.create(CFG); await L3.Evolve.runForAsync(r, 3, pool);
  ok('T7 the endpoints received the jobs (' + eps.map((e) => e.count).join('/') + ')', eps.reduce((a, e) => a + e.count, 0) > 20 && eps.every((e) => e.count > 0));
}

/* 2. the same with REAL worker_threads */
for (const K of [2, 5]) {
  const { pool, close } = await makeNodePool(L3, K);
  const r = L3.Evolve.create(CFG); await L3.Evolve.runForAsync(r, 3, pool);
  ok('T7 identical exportRun with ' + K + ' real worker_threads', H(r) === base);
  await close();
}

/* 3. callbacks: onEval items and onGen summaries equal the serial ones, in the same order */
{
  const itemsS = [], itemsP = [], gensS = [], gensP = [];
  const s = L3.Evolve.create(CFG); L3.Evolve.runFor(s, 2, (x) => gensS.push(JSON.stringify(x)), (it) => itemsS.push(JSON.stringify(it)));
  const p = L3.Evolve.create(CFG);
  await L3.Evolve.runForAsync(p, 2, L3.Pool.create(fakeEndpoints(3, { delay: (m) => (m.id * 13) % 9 })), (x) => gensP.push(JSON.stringify(x)), (it) => itemsP.push(JSON.stringify(it)));
  ok('T7 the streamed items (onEval) are identical and in the same order (' + itemsS.length + ')', itemsS.length > 10 && itemsS.join('|') === itemsP.join('|'));
  ok('T7 the generation summaries are identical', gensS.join('|') === gensP.join('|'));
}

/* 4. compare() on held-out seeds */
{
  const HO = { n: 60, t: 8, seeds: [909, 1111, 1313], minCycle: 1 };
  const a = JSON.stringify(L3.Evolve.compare(serial, HO));
  const b = JSON.stringify(await L3.Evolve.compareAsync(serial, HO, L3.Pool.create(fakeEndpoints(3, { delay: (m) => (m.id * 5) % 7 }))));
  ok('T7 compareAsync equals compare()', a === b);
}

/* 5. failure and degradation: identical to serial, never a hang */
{
  const r = L3.Evolve.create(CFG);
  const pool = L3.Pool.create(fakeEndpoints(3, { failJob: (m) => m.id === 4 }));
  await L3.Evolve.runForAsync(r, 3, pool);
  ok('failure: a job error mid-run degrades to the serial computation with an IDENTICAL result', H(r) === base);
  ok('failure: the pool reports itself failed afterwards', !!pool.failed());
  const r2 = L3.Evolve.create(CFG); await L3.Evolve.runForAsync(r2, 3, pool);
  ok('failure: a dead pool still gives the identical result (serial path)', H(r2) === base);
  const r3 = L3.Evolve.create(CFG); await L3.Evolve.runForAsync(r3, 3, null);
  ok('degradation: no pool at all -> identical result', H(r3) === base);
  const eps = fakeEndpoints(2, {}); const p4 = L3.Pool.create(eps);
  const r4 = L3.Evolve.create(CFG); const prom = L3.Evolve.runForAsync(r4, 3, p4); eps[0].onerror({ message: 'crash' });
  await prom;
  ok('failure: an endpoint crash while jobs are in flight does not hang and the result is identical', H(r4) === base);
  const p5 = L3.Pool.create(fakeEndpoints(2, {})); p5.close();
  let rej = false; try { await p5.run([{ genes: L3.Genome.PRESETS.C15B, cfg: { n: 60, t: 8, minCycle: 1 }, seed: 1 }]); } catch (e) { rej = true; }
  ok('failure: a closed pool rejects (no silent drop)', rej);
  /* Critic F1: a pool with NO endpoints must reject, never hang */
  {
    const empty = L3.Pool.create([]);
    let rej2 = false;
    try { await empty.run([{ genes: L3.Genome.PRESETS.C15B, cfg: { n: 60, t: 8, minCycle: 1 }, seed: 1 }]); } catch (e) { rej2 = true; }
    ok('failure: a pool with no endpoints rejects instead of hanging (Critic F1)', rej2);
    const r = L3.Evolve.create(CFG); await L3.Evolve.runForAsync(r, 3, empty);
    ok('failure: an empty pool degrades to the identical serial result', H(r) === base);
  }
}

/* 6. budget and stop semantics are those of the serial run */
{
  const c2 = { ...CFG, budget: 30 };
  const a = L3.Evolve.create(c2); L3.Evolve.runFor(a, 10);
  const b = L3.Evolve.create(c2); await L3.Evolve.runForAsync(b, 10, L3.Pool.create(fakeEndpoints(3, {})));
  ok('budget: the run stops at the same generation with the same state (' + a.stopped + ' at gen ' + a.gen + ')', a.stopped === 'budget' && H(a) === H(b));
  const c = L3.Evolve.create(CFG); c.stopped = 'richiesta';
  const gen0 = c.gen; await L3.Evolve.runForAsync(c, 3, L3.Pool.create(fakeEndpoints(2, {})));
  ok('stop: a stopped run does not advance', c.gen === gen0);
}

/* 7. resume: a run imported from a parallel export continues identically */
{
  const mid = L3.Evolve.create(CFG); await L3.Evolve.runForAsync(mid, 2, L3.Pool.create(fakeEndpoints(3, {})));
  const resumedS = L3.Evolve.importRun(L3.Evolve.exportRun(mid)); L3.Evolve.runFor(resumedS, 1);
  const resumedP = L3.Evolve.importRun(L3.Evolve.exportRun(mid)); await L3.Evolve.runForAsync(resumedP, 1, L3.Pool.create(fakeEndpoints(3, {})));
  ok('resume: export -> import -> 1 more generation is identical serial vs parallel, and equals the straight 3-generation run',
    H(resumedS) === H(resumedP) && H(resumedP) === base);
}

/* 8. T9 mutants: the identity check must catch a wrong pool */
{
  const mut = [
    ['a result delivered to the wrong slot (replies of jobs 5 and 6 exchanged)', () => {
      const eps = fakeEndpoints(3, {}); const held = {};
      eps.forEach((ep) => {
        const deliver = ep.postMessage;
        ep.postMessage = function (m) {
          if (m.cmd === 'job' && (m.id === 5 || m.id === 6)) {
            const real = ep.onmessage;
            const r = L3.Fitness.runSeed(m.genes, m.cfg, m.seed);
            held[m.id] = { ep, r };
            if (held[5] && held[6]) { Promise.resolve().then(() => { held[5].ep.onmessage({ data: { type: 'jobdone', id: 5, result: held[6].r } }); held[6].ep.onmessage({ data: { type: 'jobdone', id: 6, result: held[5].r } }); }); }
            return;
          }
          deliver.call(ep, m);
        };
      });
      return eps;
    }],    ['a result with a perturbed score', () => fakeEndpoints(3, { wrong: (r, m) => (m.id === 3 ? { ...r, score: r.score + 1e-6 } : r) })],
    ['a result computed with another seed', () => fakeEndpoints(3, { wrong: (r, m) => (m.id === 2 ? L3.Fitness.runSeed(m.genes, m.cfg, m.seed + 1) : r) })]
  ];
  for (const [label, mk] of mut) {
    const pool = L3.Pool.create(mk()); const r = L3.Evolve.create(CFG);
    let caught = false;
    try { await L3.Evolve.runForAsync(r, 3, pool); caught = H(r) !== base; } catch (e) { caught = true; }
    ok('T9 mutant caught: ' + label, caught);
  }
  /* mutant of the engine side: combine in completion order instead of job order */
  const src = fs.readFileSync(path.join(ROOT, 'lab3d/src/ga/pool.js'), 'utf8');
  const bad = src.replace('f.run.results[f.index] = m.result;', 'f.run.results[f.run.results.length - f.run.left] = m.result;');
  const sb = { L3: Object.assign({}, L3), globalThis: null }; sb.globalThis = sb; vm.createContext(sb); /* a COPY of L3: the mutant must not overwrite the real L3.Pool */
  if (bad === src) { ok('T9 mutant of pool.js applied', false); } else {
    vm.runInContext(bad, sb); const badPool = sb.L3.Pool;
    const r = L3.Evolve.create(CFG);
    await L3.Evolve.runForAsync(r, 3, badPool.create(fakeEndpoints(5, { delay: (m) => Math.max(0, 40 - m.id * 3) })));
    ok('T9 mutant caught: pool.js stores results in completion order, not job order', H(r) !== base);
    ok('T9 hygiene: the real L3.Pool was not replaced by the mutant', L3.Pool.create.toString().includes('f.index'));
  }
}

/* 9. worker.js protocol with a pool (fake self, fake ports) */
{
  const seen = [];
  const sandbox = { L3, self: { postMessage: (m) => seen.push(m), onmessage: null }, console, Promise, setTimeout };
  sandbox.globalThis = sandbox; vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'lab3d/src/ga/worker.js'), 'utf8'), sandbox, { filename: 'worker.js' });
  const wm = sandbox.self.onmessage;
  const wait = async (cond) => { for (let i = 0; i < 4000 && !cond(); i++) { await new Promise((r) => setTimeout(r, 5)); } };
  wm({ data: { cmd: 'pool', ports: fakeEndpoints(3, { delay: (m) => (m.id * 3) % 11 }) } });
  wm({ data: { cmd: 'start', config: CFG, tag: 1 } });
  ok('worker+pool: start replies with the pool size', seen[0].type === 'started' && seen[0].pool === 3 && seen[0].tag === 1);
  wm({ data: { cmd: 'step', gens: 3, stream: true, tag: 1 } });
  wm({ data: { cmd: 'export', tag: 1 } });          /* arrives while the step is in flight: must wait its turn, not be lost */
  await wait(() => seen.some((m) => m.type === 'exported'));
  const types = seen.map((m) => m.type);
  ok('worker+pool: individuals, 3 progress, then done, and the queued export answered AFTER done',
    types.indexOf('exported') > types.indexOf('done') && types.filter((t) => t === 'progress').length === 3 && types.filter((t) => t === 'individual').length > 10, types.filter((t) => t !== 'individual').join(','));
  ok('worker+pool: every reply carries the tag', seen.slice(1).every((m) => m.tag === 1));
  const exported = seen.find((m) => m.type === 'exported').text;
  ok('worker+pool: the exported run equals the serial run byte for byte', sha(exported) === base);
  /* stop acts at once while a step is in flight */
  seen.length = 0;
  wm({ data: { cmd: 'start', config: CFG, tag: 2 } });
  wm({ data: { cmd: 'step', gens: 50, tag: 2 } });
  wm({ data: { cmd: 'stop', tag: 3 } });
  ok('worker+pool: stop is answered immediately (not queued behind the step)', seen.some((m) => m.type === 'done' && m.tag === 3 && m.summary.stopped === 'richiesta'));
  await wait(() => seen.some((m) => m.type === 'done' && m.tag === 2));
  const g = seen.filter((m) => m.type === 'progress' && m.tag === 2).length;
  ok('worker+pool: after stop the run ends at a generation boundary, far before the 50 asked (' + g + ')', g < 5);
  /* a dead pool: the same worker keeps working serially */
  seen.length = 0;
  wm({ data: { cmd: 'pool', ports: fakeEndpoints(2, { failJob: () => true }) } });
  wm({ data: { cmd: 'start', config: CFG, tag: 4 } });
  wm({ data: { cmd: 'step', gens: 3, tag: 4 } });
  await wait(() => seen.some((m) => m.type === 'done' && m.tag === 4));
  wm({ data: { cmd: 'export', tag: 4 } });
  await wait(() => seen.some((m) => m.type === 'exported'));
  ok('worker+pool: a failing pool is invisible to the user: same exported run, no error message',
    !seen.some((m) => m.type === 'error') && sha(seen.find((m) => m.type === 'exported').text) === base);
  /* Critic F2: after the pool died, started/import must report 0, not the old size */
  wm({ data: { cmd: 'start', config: CFG, tag: 5 } });
  ok('worker+pool: after a dead pool, started reports pool 0 (the note must not lie, Critic F2)',
    seen.some((m) => m.type === 'started' && m.tag === 5 && m.pool === 0));
  /* serve: the compute role answers jobs */
  const out = []; const port = { postMessage: (m) => out.push(m), onmessage: null };
  wm({ data: { cmd: 'serve', port } });
  port.onmessage({ data: { cmd: 'job', id: 9, genes: L3.Genome.PRESETS.C15B, cfg: { n: 60, t: 8, minCycle: 1 }, seed: 11 } });
  ok('worker serve: a compute worker answers a job with the runSeed result',
    out.length === 1 && out[0].type === 'jobdone' && out[0].id === 9 &&
    JSON.stringify(out[0].result) === JSON.stringify(L3.Fitness.runSeed(L3.Genome.PRESETS.C15B, { n: 60, t: 8, minCycle: 1 }, 11)));
}

/* 10. combine() is exactly the tail of evaluate() */
{
  const cfg = { n: 60, t: 8, seeds: [11, 22, 33], minCycle: 1 };
  const g = L3.Genome.PRESETS.C15B;
  ok('fitness: evaluate() equals combine(runSeed...)',
    JSON.stringify(L3.Fitness.evaluate(g, cfg)) === JSON.stringify(L3.Fitness.combine(cfg.seeds.map((s) => L3.Fitness.runSeed(g, cfg, s)), cfg)));
}
process.exit(report() ? 1 : 0);
