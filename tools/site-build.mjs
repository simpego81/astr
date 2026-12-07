/* Build step for the SITE deliverable (cycle 004). Run: node tools/site-build.mjs
 *
 * Copies the pure client-side core from src/ (single source of truth — the
 * site never edits its own copies) into site/public/core/:
 *   data.js, format.js, timeres.js            (NO ephemeris/engine: AC-211 —
 *                                               the vendor blob and the engine
 *                                               stay server-side, AC-201/216)
 * and writes site/public/core/manifest.json with size + sha256 per file.
 *
 * Guards (fail the build):
 *  - copied files must not reference `Astronomy.` (C2 seam, reused from the
 *    PoC build guard — none of the three is the ephemeris adapter).
 *  - a copied file must be byte-identical to its src/ origin.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILES = ['src/data.js', 'src/format.js', 'src/timeres.js'];
const DEST = path.join(ROOT, 'site', 'public', 'core');

let failures = 0;
fs.mkdirSync(DEST, { recursive: true });
const manifest = { built_at: new Date().toISOString(), files: {} };
let total = 0;

for (const rel of FILES) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  if (rel !== 'src/ephemeris.js' && src.includes('Astronomy.')) {
    console.error('BUILD FAILED: `Astronomy.` found in ' + rel + ' (C2 seam violation).');
    failures++;
  }
  const base = path.basename(rel);
  fs.writeFileSync(path.join(DEST, base), src, 'utf8');
  const hash = crypto.createHash('sha256').update(src).digest('hex').toUpperCase();
  const bytes = Buffer.byteLength(src, 'utf8');
  manifest.files[base] = { bytes, sha256: hash, origin: rel };
  total += bytes;
  console.log('core/' + base + '  ' + bytes + ' B  sha256 ' + hash.slice(0, 16) + '…');
}

/* verify byte-identity (copy is faithful) */
for (const rel of FILES) {
  const a = fs.readFileSync(path.join(ROOT, rel));
  const b = fs.readFileSync(path.join(DEST, path.basename(rel)));
  if (!a.equals(b)) {
    console.error('BUILD FAILED: site/public/core/' + path.basename(rel) + ' differs from ' + rel);
    failures++;
  }
}

fs.writeFileSync(path.join(DEST, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
if (failures) { process.exit(1); }
console.log('manifest: site/public/core/manifest.json  (core total ' + total + ' B)');
console.log('seam OK: nessun riferimento `Astronomy.` nei file copiati; copie byte-identiche a src/');
