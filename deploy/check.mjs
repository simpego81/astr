/* deploy/check.mjs — gate on the artifact ABOUT TO BE PUBLISHED (no network, no secrets).
 *
 * Runs in CI after assemble.mjs and before publish.sh. It fails (exit != 0) if the client was forgotten,
 * is stale, or the landing page does not link it — so "we published a placeholder again" is a RED deploy,
 * never a silent one.
 *
 *   node deploy/check.mjs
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

ok(byPath.has('index.html'), 'manifest lists index.html (the landing page)');
ok(byPath.has('lab3d.html'), 'manifest lists lab3d.html (the simulation client)');

for (const f of manifest.files) {
  const p = path.join(DIST, f.path);
  if (!fs.existsSync(p)) { ok(false, 'file listed in the manifest is missing on disk: ' + f.path); continue; }
  const buf = fs.readFileSync(p);
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  ok(buf.length === f.bytes && sha === f.sha256, 'size+hash match the manifest: ' + f.path);
}

const index = byPath.has('index.html') ? fs.readFileSync(path.join(DIST, 'index.html'), 'utf8') : '';
ok(/href\s*=\s*["']\.?\/?lab3d\.html["']/.test(index), 'index.html links to lab3d.html');

const client = byPath.has('lab3d.html') ? fs.readFileSync(path.join(DIST, 'lab3d.html'), 'utf8') : '';
ok(client.includes(ENGINE), 'lab3d.html carries the expected engine marker (' + ENGINE + ')');
ok(client.includes('id="selftest"'), 'lab3d.html carries the self-test hook (#selftest)');

if (fails.length) { console.error('check: FAIL (' + fails.length + ')'); process.exit(1); }
console.log('check: OK');
