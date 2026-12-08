/* Cycle 032 — the runtime data directory is inside the SERVED tree: can anyone read it?
 *
 * Starts `php -S ... -t dist` with the DEFAULT data dir (no LAB3D_DATA_DIR override), asks for one job
 * so that the store actually creates `api/data/state.json`, then tries to fetch it over HTTP like any
 * visitor (or any `curl`) would.
 *
 *   node .swhouse/cycles/evidence-032/data-exposure.mjs [--tag before]
 *
 * Expected BEFORE the fix: the state JSON (with the whole oracle) is served to an anonymous request.
 * Expected AFTER: the directory is not servable (403/404) or contains no state.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const DIST = path.join(ROOT, 'dist');
const TAG = String(process.argv.includes('--tag') ? process.argv[process.argv.indexOf('--tag') + 1] : 'before');
const PORT = Number(process.env.PORT || 8798);
const BASE = 'http://127.0.0.1:' + PORT;

function phpBin() {
  if (process.env.PHP) { return process.env.PHP; }
  const p = path.join(process.env.TEMP || process.env.TMP || '', 'opencode', 'php83', 'bin', 'php.exe');
  return fs.existsSync(p) ? p : 'php';
}

/* Nothing may be pre-created: the point is what the SERVER creates at runtime under the served root. */
const DATA_IN_TREE = path.join(DIST, 'api', 'data');
if (fs.existsSync(DATA_IN_TREE)) { fs.rmSync(DATA_IN_TREE, { recursive: true, force: true }); }

const child = spawn(phpBin(), ['-S', '127.0.0.1:' + PORT, '-t', DIST],
  { env: { ...process.env, LAB3D_DATA_DIR: '' }, stdio: ['ignore', 'ignore', 'ignore'] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const lines = [];
let fail = 0;
const say = (s) => { lines.push(s); console.log(s); };
const check = (ok, msg) => { say((ok ? 'PASS  ' : 'FAIL  ') + msg); if (!ok) { fail++; } };

try {
  let up = false;
  for (let i = 0; i < 60 && !up; i++) { try { up = (await (await fetch(BASE + '/api/api.php?op=health')).json()).ok === true; } catch (e) { /* wait */ } if (!up) { await wait(200); } }
  if (!up) { throw new Error('php server did not start'); }

  const job = await (await fetch(BASE + '/api/api.php?op=job')).json();
  check(!!job && job.ok === true, 'op=job answers (the store created its data directory)');
  const onDisk = fs.existsSync(path.join(DATA_IN_TREE, 'state.json'));
  say('INFO  state.json created inside the served tree: ' + onDisk + '  (' + path.join('dist', 'api', 'data') + ')');

  const r = await fetch(BASE + '/api/data/state.json');
  const body = await r.text();
  const looksLikeState = /"oracle"/.test(body) && body.length > 100;
  say('INFO  GET /api/data/state.json -> ' + r.status + ' ' + r.headers.get('content-type') + ' ' + body.length + ' B');
  check(!(r.status === 200 && looksLikeState),
    'the shared-run state is NOT readable by an anonymous HTTP GET (status=' + r.status + ', bytes=' + body.length + ')');

  for (const extra of ['api/data/run.cache', 'api/data/']) {
    const rr = await fetch(BASE + '/' + extra);
    const bb = await rr.text();
    say('INFO  GET /' + extra + ' -> ' + rr.status + ' ' + bb.length + ' B' + (/index of/i.test(bb) ? ' (directory listing!)' : ''));
    check(!(rr.status === 200 && /"oracle"|index of/i.test(bb)), 'no exposure through /' + extra);
  }
} finally {
  child.kill();
  try { fs.rmSync(DATA_IN_TREE, { recursive: true, force: true }); } catch (e) { /* ignore */ }
}
fs.writeFileSync(path.join(HERE, 'data-exposure-' + TAG + '.out.txt'), lines.join('\n') + '\n');
fs.writeFileSync(path.join(HERE, 'data-exposure-' + TAG + '.json'), JSON.stringify({ tag: TAG, pass: lines.filter((l) => l.startsWith('PASS')).length, fail, lines }, null, 1) + '\n');
console.log('--- data exposure: ' + lines.filter((l) => l.startsWith('PASS')).length + ' PASS / ' + fail + ' FAIL ---');
process.exit(fail ? 1 : 0);
