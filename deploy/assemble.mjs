/* deploy/assemble.mjs — builds the directory to publish and a manifest of SHA-256 hashes.
 * It reads deploy/htdocs/ (the presentation page and the static assets) AND the BUILT simulation client
 * lab3d/lab3d.html (produced by lab3d/tools/build.mjs, which the workflow runs first), copies them into
 * dist/ and writes dist/manifest.json. No network, no secrets.
 * Used by .github/workflows/deploy.yml (GitHub is the deploy pipeline only; it never runs the GA).
 *
 * Cycle 032: the HOME of the site is the simulation client itself (the shared run that starts by itself),
 * so the client is published twice — as index.html and as lab3d.html, byte for byte the same file — and the
 * old presentation page became come-funziona.html. The two copies must stay identical: they are compared
 * in deploy/check.mjs, and an accidental second source for index.html is refused here (duplicate destinations). */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'deploy', 'htdocs');
const CLIENT = path.join(ROOT, 'lab3d', 'lab3d.html');   /* the self-contained simulation client */
const CLIENT_DESTS = ['lab3d.html', 'index.html'];        /* public URLs: / and /lab3d.html (identical) */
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

/* One source of truth for what gets published: the static pages + the built client (twice, identical). */
const entries = walk(SRC).map((rel) => ({ rel, src: path.join(SRC, rel) }));
for (const dest of CLIENT_DESTS) { entries.push({ rel: dest, src: CLIENT }); }

/* Two entries must never claim the same destination: the old landing page silently overwritten by the
 * client (or the other way round) is exactly the kind of failure that only shows up on the live site. */
const seen = new Map();
for (const e of entries) {
  if (seen.has(e.rel)) { console.error('assemble: duplicate destination ' + e.rel + ' (' + seen.get(e.rel) + ' and ' + e.src + ')'); process.exit(1); }
  seen.set(e.rel, e.src);
}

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
