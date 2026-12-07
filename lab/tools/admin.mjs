/* Particle Elements — append-only evidence writer (M0-11; Node-only, NOT part of
 * the pure sim seam and NOT bundled into the page).
 *
 * The rule (D-805): a validation report is written ONCE, under a unique name
 * derived from the date and a content hash. Writing again with the same name is
 * REFUSED — so a reserved-seed run cannot be silently overwritten after the
 * detector is retuned. The reserved-run index records, per run, the seed set and
 * the config/detector hash used, so a second reserved run with a different hash
 * is visible.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const DATE = () => new Date().toISOString().slice(0, 10);

export function shortHash(s) { return crypto.createHash('sha256').update(s).digest('hex').slice(0, 12).toUpperCase(); }

/* Write `content` to <dir>/<name>. Returns {path, refused}. Refuses if the file
 * exists and opts.overwrite is not set. */
export function writeReport(dir, name, content, opts) {
  opts = opts || {};
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, name);
  if (fs.existsSync(dest) && !opts.overwrite) {
    return { path: dest, refused: true, reason: 'append-only: ' + name + ' already exists' };
  }
  fs.writeFileSync(dest, content, 'utf8');
  return { path: dest, refused: false };
}

/* Append a line to the reserved-run index (never overwrites; grows). */
export function appendReservedIndex(dir, entry) {
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, 'index.jsonl');
  fs.appendFileSync(dest, JSON.stringify(entry) + '\n', 'utf8');
  return dest;
}

/* Reports already present for this dir (names only), to detect a second run. */
export function listReports(dir) {
  try { return fs.readdirSync(dir); } catch (e) { return []; }
}