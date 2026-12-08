/* deploy/check.mjs — gate on the artifact ABOUT TO BE PUBLISHED (no network, no secrets).
 *
 * Runs in CI after assemble.mjs and before publish.sh. It fails (exit != 0) if the client was forgotten,
 * is stale, is not the home page, or the presentation page does not link it — so "we published a
 * placeholder again" is a RED deploy, never a silent one.
 *
 *   node deploy/check.mjs
 *
 * Cycle 032: the HOME of the site is the client (the shared run that starts by itself), so index.html and
 * lab3d.html must be the SAME file, byte for byte; the presentation page is come-funziona.html and the new
 * population page must be published with its script. The deny guard inside the runtime data directory and
 * the shared read path of the store are gated here too: they are the fix for the state file being readable
 * from the live site (measured: 525.817 B served to an anonymous GET).
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const ENGINE = 'lab3d-engine/2';   /* must match lab3d/src/sim/engine.js (ENGINE_VERSION) — exact-v1 */

const fails = [];
const ok = (cond, msg) => { console.log((cond ? 'PASS  ' : 'FAIL  ') + msg); if (!cond) { fails.push(msg); } };

const manifestPath = path.join(DIST, 'manifest.json');
ok(fs.existsSync(manifestPath), 'dist/manifest.json exists');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { files: [] };
const byPath = new Map(manifest.files.map((f) => [f.path, f]));

ok(byPath.has('index.html'), 'manifest lists index.html (the home = the shared run)');
ok(byPath.has('lab3d.html'), 'manifest lists lab3d.html (the simulation client)');
ok(byPath.has('come-funziona.html'), 'manifest lists come-funziona.html (the presentation page)');
ok(byPath.has('corsa.html'), 'manifest lists corsa.html (the shared-run dashboard)');
ok(byPath.has('corsa.js'), 'manifest lists corsa.js');
ok(byPath.has('popolazione.html'), 'manifest lists popolazione.html (the population page)');
ok(byPath.has('popolazione.js'), 'manifest lists popolazione.js');
ok(byPath.has('api/api.php'), 'manifest lists api/api.php (the shared-run endpoint)');
ok(byPath.has('src/coordinator.php'), 'manifest lists src/coordinator.php (required by api/)');
ok(byPath.has('src/store.php'), 'manifest lists src/store.php (required by api/)');
ok(byPath.has('src/ga.php'), 'manifest lists the PHP GA core');
ok(!byPath.has('api/config.php'), 'the host config (config.php) is never published');
ok(![...byPath.keys()].some((p) => p.startsWith('api/data/')), 'the runtime data directory is never published');
ok(![...byPath.keys()].some((p) => p.includes('.lab3d-data')), 'the runtime data directory (outside the site root) is never published');

for (const f of manifest.files) {
  const p = path.join(DIST, f.path);
  if (!fs.existsSync(p)) { ok(false, 'file listed in the manifest is missing on disk: ' + f.path); continue; }
  const buf = fs.readFileSync(p);
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  ok(buf.length === f.bytes && sha === f.sha256, 'size+hash match the manifest: ' + f.path);
}

/* ONE source of truth for the home page: the client, published twice and therefore identical. */
const read = (p) => (byPath.has(p) ? fs.readFileSync(path.join(DIST, p), 'utf8') : '');
const index = read('index.html'), client = read('lab3d.html');
ok(!!index && !!client && index === client, 'index.html IS the client (identical bytes to lab3d.html)');
ok(client.includes(ENGINE), 'lab3d.html carries the expected engine marker (' + ENGINE + ')');
ok(client.includes('id="selftest"'), 'lab3d.html carries the self-test hook (#selftest)');
ok(client.includes('contribuisci'), 'lab3d.html carries the contributor hash alias (#contribuisci)');
ok(client.includes('popolazione.html'), 'lab3d.html links the population page');
ok(client.includes('Corsa condivisa'), 'lab3d.html carries the shared-run panel (the home mode)');

const pres = read('come-funziona.html');
ok(/href\s*=\s*["']\.?\/?["']/.test(pres) || /href\s*=\s*["']lab3d\.html["']/.test(pres),
  'come-funziona.html links the home (the shared run)');
ok(pres.includes('popolazione.html'), 'come-funziona.html links the population page');
ok(pres.includes('lab3d.html#locale'), 'come-funziona.html offers the local laboratory (no contribution)');

const pop = read('popolazione.html'), popJs = read('popolazione.js');
ok(pop.includes('popolazione.js'), 'popolazione.html loads its own script (CSP-friendly)');
ok(popJs.includes('op=population'), 'popolazione.js reads op=population');
ok(/viewport/.test(pop), 'popolazione.html declares the viewport (mobile)');

const apiPhp = read('api/api.php');
ok(apiPhp.includes('Coordinator'), 'api/api.php wires the shared-run Coordinator');
ok(apiPhp.includes('LAB3D_DATA_DIR'), 'api/api.php supports the data-dir override');
ok(apiPhp.includes("'population'"), 'api/api.php exposes op=population');
ok(apiPhp.includes('usable_dir') && apiPhp.includes('dirname($apiDir, 2)'),
  'api/api.php prefers a data directory OUTSIDE the served tree');

const store = read('src/store.php');
ok(store.includes('Require all denied') && store.includes('Deny from all'),
  'store.php writes the HTTP deny guard inside the data directory');
ok(store.includes('state.lock'), 'store.php keeps the lock in a stable file (the document is replaced)');
ok(store.includes('rename('), 'store.php replaces the document atomically (temp + rename)');
ok(store.includes('.bak'), 'store.php keeps the previous good copy (a damaged file is not silently replaced)');

const co = read('src/coordinator.php');
ok(co.includes('population('), 'coordinator.php implements population()');
ok(co.includes('workState('), 'coordinator.php answers work requests with the slim state');
ok(co.includes('advance('), 'coordinator.php continues the run instead of replaying it twice in submit');

if (fails.length) { console.error('check: FAIL (' + fails.length + ')'); process.exit(1); }
console.log('check: OK');
