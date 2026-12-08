/* deploy/assemble.mjs — builds the directory to publish and a manifest of SHA-256 hashes.
 * It reads deploy/htdocs/ (the landing page and any static asset) AND the BUILT simulation client
 * lab3d/lab3d.html (produced by lab3d/tools/build.mjs, which the workflow runs first), copies them into
 * dist/ and writes dist/manifest.json. No network, no secrets.
 * Used by .github/workflows/deploy.yml (GitHub is the deploy pipeline only; it never runs the GA). */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'deploy', 'htdocs');
const CLIENT = path.join(ROOT, 'lab3d', 'lab3d.html');   /* the self-contained simulation client */
const CLIENT_DEST = 'lab3d.html';                         /* public URL: https://<site>/lab3d.html */
const API_SRC = path.join(ROOT, 'lab3d', 'server', 'api'); /* PHP endpoint of the shared run (cycle 031) */
const LIB_SRC = path.join(ROOT, 'lab3d', 'server', 'src'); /* pure GA core + store/coordinator (required by api/) */
const OUT = path.join(ROOT, 'dist');

function walk(dir, base = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? base + '/' + e.name : e.name;
    if (e.isDirectory()) { out.push(...walk(path.join(dir, e.name), rel)); }
    else { out.push(rel); }
  }
  return out;
}

if (!fs.existsSync(SRC)) { console.error('assemble: missing ' + SRC); process.exit(1); }
if (!fs.existsSync(CLIENT)) {
  console.error('assemble: missing ' + CLIENT + ' — build it first with: node lab3d/tools/build.mjs');
  process.exit(1);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

/* One source of truth for what gets published: the landing page(s) + the built client. */
const entries = walk(SRC).map((rel) => ({ rel, src: path.join(SRC, rel) }));
entries.push({ rel: CLIENT_DEST, src: CLIENT });

/* The shared-run server (PHP) is published under api/. Runtime data and the host config are NEVER
 * published: the deploy must not touch data/ or config.php (docs/lab3d/architettura-server.md, F6). */
if (fs.existsSync(API_SRC)) {
  const skip = (rel) => rel === 'config.php' || rel.startsWith('data/') || rel.endsWith('.md');
  for (const rel of walk(API_SRC)) {
    if (skip(rel)) { continue; }
    entries.push({ rel: 'api/' + rel, src: path.join(API_SRC, rel) });
  }
}
if (fs.existsSync(LIB_SRC)) {
  for (const rel of walk(LIB_SRC)) {
    entries.push({ rel: 'src/' + rel, src: path.join(LIB_SRC, rel) });
  }
}

const manifest = { generated: new Date().toISOString(), files: [] };
for (const { rel, src } of entries) {
  const buf = fs.readFileSync(src);
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  const dest = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  manifest.files.push({ path: rel, bytes: buf.length, sha256: sha });
  console.log('  ' + rel + '  ' + buf.length + ' B  ' + sha);
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log('assemble: ' + manifest.files.length + ' file(s) in dist/ (+ manifest.json)');
