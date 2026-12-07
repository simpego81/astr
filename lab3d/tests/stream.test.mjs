/* Lab3D — per-simulation stream test (cycle 021). Covers: the passive onEval hook (the run is byte-identical
 * with and without it), what is and is not reported (no cache hits, no elites), the worker's `individual` +
 * `tag` protocol, the pure queue helpers, and the REAL ga-panel.js driven with a fake DOM and a fake Worker
 * (epoch discard of late replies, immediate stop, back-pressure, autostart).
 * Run: node lab3d/tests/stream.test.mjs */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { loadL3, makeSuite, ROOT } from './load.mjs';

const L3 = loadL3();
const { ok, report } = makeSuite('lab3d stream');
const CFG = { seed: 5, popSize: 4, fidelity: { n: 60, t: 8, seeds: [11], minCycle: 1 },
  validation: { n: 60, t: 8, seeds: [11, 22], minCycle: 1 } };

/* --- 1. the hook is passive: same run, byte for byte --- */
const a = L3.Evolve.create(CFG), b = L3.Evolve.create(CFG), items = [];
L3.Evolve.runFor(a, 3);
L3.Evolve.runFor(b, 3, null, (it) => items.push(it));
ok('stream: the run with the hook is byte-identical to the run without it (C-4)', L3.Evolve.exportRun(a) === L3.Evolve.exportRun(b));

/* --- 2. what is reported: every simulation really executed, nothing else (C-3) --- */
const simCount = items.reduce((s, it) => s + it.fid.seeds.length, 0);
ok('stream: reported simulations == run.evaluations (no cache hit, no elite re-evaluated)', simCount === b.evaluations, simCount + ' vs ' + b.evaluations);
const g0 = items.filter((i) => i.gen === 0 && i.kind === 'screen'), g1 = items.filter((i) => i.gen === 1 && i.kind === 'screen');
ok('stream: gen 0 screens the whole population', g0.length === 4, g0.length);
ok('stream: gen 1 does NOT re-screen the 2 elites', g1.length === 4 - 2, g1.length);
ok('stream: validations are reported with their fidelity (2 seeds)', items.some((i) => i.kind === 'validate' && i.fid.seeds.length === 2));
ok('stream: an item carries genes, score, cycles, level, fidelity',
  items.every((i) => i.genes && typeof i.score === 'number' && typeof i.cycles === 'number' && i.level >= 1 && i.fid.n === 60));
const k0 = JSON.stringify(items[0].genes);
b.pop[0].genes.kBond = 0.5;
ok('stream: the item genes are a deep copy', JSON.stringify(items[0].genes) === k0);

/* --- 3. pure queue helpers --- */
const segs = L3.LiveView.segments(items.find((i) => i.kind === 'validate'));
ok('stream: a validation yields one segment per seed, same N/t', segs.length === 2 && segs[0].seed === 11 && segs[1].seed === 22 && segs[0].t === 8 && segs[0].n === 60);
ok('stream: segments are numbered', segs[1].segIndex === 2 && segs[1].segCount === 2);
ok('stream: back-pressure keeps pumping while the backlog is within one population', L3.LiveView.shouldPump(0, 16) && L3.LiveView.shouldPump(16, 16));
ok('stream: back-pressure pauses the search when the view lags', !L3.LiveView.shouldPump(17, 16));

/* --- 4. worker protocol: individual + tag echo, nothing new without stream --- */
const seen = [];
const sandbox = { L3, self: { postMessage: (m) => seen.push(m), onmessage: null }, console };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'lab3d/src/ga/worker.js'), 'utf8'), sandbox, { filename: 'worker.js' });
const wm = sandbox.self.onmessage;
wm({ data: { cmd: 'start', config: CFG, tag: 7 } });
ok('worker: replies echo the command tag', seen[0].type === 'started' && seen[0].tag === 7);
wm({ data: { cmd: 'step', gens: 1, stream: true, tag: 7 } });
const types = seen.slice(1).map((m) => m.type);
ok('worker: stream emits individuals, then progress, then done', types[0] === 'individual' && types.slice(-2).join(',') === 'progress,done', types.join(','));
ok('worker: every streamed reply carries the tag', seen.every((m) => m.tag === 7));
ok('worker: the streamed individuals are the ones of that generation', seen.filter((m) => m.type === 'individual').every((m) => m.item.gen === 0));
const n0 = seen.length;
wm({ data: { cmd: 'step', gens: 1 } });
ok('worker: without stream no individual is posted and no tag is invented',
  seen.slice(n0).every((m) => m.type !== 'individual' && m.tag === undefined));

/* --- 5. the REAL ga-panel.js with a fake DOM and a fake Worker --- */
function fakeEl(tag) {
  const e = { tag, children: [], listeners: {}, style: {}, className: '', textContent: '', value: '', checked: false, disabled: false,
    appendChild(c) { this.children.push(c); return c; }, removeChild(c) { this.children = this.children.filter((x) => x !== c); },
    get firstChild() { return this.children[0] || null; },
    addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); },
    fire(t) { (this.listeners[t] || []).forEach((f) => f({})); },
    getContext() { return new Proxy({}, { get: () => () => {}, set: () => true }); } };
  return e;
}
const posted = [];
class FakeWorker {
  constructor() { this.listeners = []; FakeWorker.last = this; }
  postMessage(m) { posted.push(m); }
  addEventListener(t, f) { this.listeners.push(f); }
}
globalThis.Worker = FakeWorker;
const doc = { createElement: fakeEl, getElementById: (id) => (id === 'ga-src' ? { textContent: '/* worker */' } : null) };
vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'lab3d/src/ui/ga-panel.js'), 'utf8'), { filename: 'ga-panel.js' });

let backlog = 0; const log = [];
const host = fakeEl('aside');
const gp = L3.GaPanel.build(doc, host, {
  onApplyGenes() {}, onComparison() {}, onRunText() {}, onMessage() {},
  onLiveToggle: (on) => log.push('toggle:' + on), onGeneration: () => log.push('gen'),
  onItem: (it) => log.push('item:' + it.gen), getBacklog: () => backlog, onRunStop: (r) => log.push('stop:' + r)
});
const W = FakeWorker.last;
const reply = (m) => W.onmessage({ data: m });
const SUM = { gen: 0, evaluations: 0, level: 1, popSize: 4, best: null, bestEver: null, history: [], archive: [], stopped: null, reinjected: 0 };

ok('panel: autostart arms the view and starts the run with no click', gp.autostart() === true && log[0] === 'toggle:true');
ok('panel: the start command carries a tag', posted[0].cmd === 'start' && posted[0].tag === 1, JSON.stringify(posted[0]));
reply({ type: 'started', summary: SUM, tag: 1 });
ok('panel: after "started" the page asks for ONE streamed generation', posted[1].cmd === 'step' && posted[1].gens === 1 && posted[1].stream === true && posted[1].tag === 1);
reply({ type: 'individual', item: { gen: 0 }, tag: 1 });
ok('panel: a current-epoch individual is forwarded to the view', log.includes('item:0'));
reply({ type: 'individual', item: { gen: 99 }, tag: 0 });
ok('panel: a reply of an abandoned run (old tag) is discarded (C-7)', !log.includes('item:99'));

backlog = 100;
reply({ type: 'done', summary: Object.assign({}, SUM, { gen: 1 }), tag: 1 });
ok('panel: back-pressure holds the search while the view lags (queue stays bounded)', posted.length === 2, posted.length);
backlog = 0; gp.pump();
ok('panel: when the view catches up pump() resumes the search', posted.length === 3 && posted[2].cmd === 'step');
gp.pump();
ok('panel: never two steps in flight', posted.length === 3);

const stopBtn = host.children[0].children.flatMap((c) => c.children || []).find((c) => c.textContent === 'Interrompi');
stopBtn.fire('click');
ok('panel: Interrompi acts at once on the view (onRunStop before any worker reply)', log.includes('stop:richiesta'));
ok('panel: the stop command uses a NEW epoch', posted[posted.length - 1].cmd === 'stop' && posted[posted.length - 1].tag === 2);
const nBefore = log.length;
reply({ type: 'individual', item: { gen: 1 }, tag: 1 });
reply({ type: 'done', summary: Object.assign({}, SUM, { gen: 2 }), tag: 1 });
ok('panel: late replies of the stopped run change nothing', log.length === nBefore);
gp.pump();
ok('panel: after a stop the search does not restart by itself', posted[posted.length - 1].cmd === 'stop');

/* --- 6. END TO END with the REAL worker.js behind the REAL ga-panel.js (async replies, like a Worker) ---
 * Only the browser transport is faked: the run, the stream, the tags, the pump loop and the stop are real. */
const wbox = { L3, self: { postMessage: null, onmessage: null }, console };
wbox.globalThis = wbox; vm.createContext(wbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'lab3d/src/ga/worker.js'), 'utf8'), wbox, { filename: 'worker.js' });
class RealishWorker {
  constructor() { RealishWorker.last = this; this.cmds = []; wbox.self.postMessage = (m) => setImmediate(() => this.onmessage && this.onmessage({ data: JSON.parse(JSON.stringify(m)) })); }
  postMessage(m) { this.cmds.push(m); setImmediate(() => wbox.self.onmessage({ data: m })); } /* queued: the worker is busy until it gets to it */
  addEventListener() {}
}
globalThis.Worker = RealishWorker;
const tick = () => new Promise((r) => setImmediate(r));
async function until(cond, max = 4000) { for (let i = 0; i < max && !cond(); i++) { await tick(); } return cond(); }
const segCount = (it) => L3.LiveView.segments(it).length;

let queued = 0, drained = 0; const got = [], lg = [];
const host2 = fakeEl('aside');
const gp2 = L3.GaPanel.build(doc, host2, {
  onApplyGenes() {}, onComparison() {}, onRunText() {}, onMessage() {}, onLiveToggle() {}, onGeneration() {},
  onItem: (it) => { got.push(it); queued += segCount(it); }, getBacklog: () => queued - drained, onRunStop: (r) => lg.push(r)
});
(function setInputs(e) { (e.children || []).forEach((c) => { if (c.type === 'number') { c.value = ({ 16: '4' })[c.value] || c.value; } setInputs(c); }); })(host2);
const nums = []; (function walk(e) { (e.children || []).forEach((c) => { if (c.type === 'number') { nums.push(c); } walk(c); }); })(host2);
nums[0].value = '4'; nums[2].value = '60'; nums[3].value = '8'; /* Pop, N, t (Passi=nums[1] untouched) */
const RW = RealishWorker.last;
gp2.autostart();
await until(() => got.length >= 8 + 0 && RW.cmds.filter((c) => c.cmd === 'step').length >= 1);
ok('e2e: the real worker streams the individuals of generation 0 through the real panel', got.length > 0 && got.every((i) => i.gen === 0), got.length + ' items');
await until(() => false, 600); /* let any extra step happen if back-pressure were broken */
const steps1 = RW.cmds.filter((c) => c.cmd === 'step').length;
ok('e2e: with the view lagging (backlog > one population) the search holds after ONE generation', steps1 === 1 && queued - drained > 4, 'steps=' + steps1 + ' backlog=' + (queued - drained));
drained = queued; gp2.pump();
await until(() => RW.cmds.filter((c) => c.cmd === 'step').length === 2 && got.some((i) => i.gen === 1));
ok('e2e: once the view catches up the next generation is streamed', got.some((i) => i.gen === 1));
const gen1 = got.filter((i) => i.gen === 1 && i.kind === 'screen').length;
ok('e2e: generation 1 reports only the new individuals (elites not re-simulated)', gen1 === 2, 'screens=' + gen1);
/* stop while the worker is busy with the next generation */
drained = queued; gp2.pump();
const itemsAtStop = got.length, stepsAtStop = RW.cmds.filter((c) => c.cmd === 'step').length;
const stopB = host2.children[0].children.flatMap((c) => c.children || []).find((c) => c.textContent === 'Interrompi');
stopB.fire('click');
await until(() => false, 1500);
ok('e2e: Interrompi acts at once and the busy worker\'s late individuals never reach the view', lg.includes('richiesta') && got.length === itemsAtStop, 'extra=' + (got.length - itemsAtStop));
ok('e2e: no further step is requested after a stop (last command is the stop)', RW.cmds.filter((c) => c.cmd === 'step').length === stepsAtStop && RW.cmds[RW.cmds.length - 1].cmd === 'stop', RW.cmds.map((c) => c.cmd + ':' + c.tag).join(' '));

process.exit(report() ? 1 : 0);
