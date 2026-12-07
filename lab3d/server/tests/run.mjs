/* Lab3D server — run the whole conformance suite in one command.
 *
 *   node lab3d/server/tests/run.mjs
 *
 * 1. tools/gen-vectors.mjs runs the frozen JavaScript reference and writes tests/golden.json.
 * 2. tests/conformance.php runs the PHP port against those vectors.
 *
 * PHP is taken from the PHP environment variable, else `php` on PATH.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PHP = process.env.PHP || 'php';
const GEN = path.join(HERE, '..', 'tools', 'gen-vectors.mjs');
const CONFORMANCE = path.join(HERE, 'conformance.php');
const GOLDEN = path.join(HERE, 'golden.json');

let r = spawnSync(process.execPath, [GEN, GOLDEN], { stdio: 'inherit' });
if (r.error) { console.error('cannot run node:', r.error.message); process.exit(1); }
if ((r.status ?? 1) !== 0) { process.exit(r.status ?? 1); }

r = spawnSync(PHP, [CONFORMANCE, GOLDEN], { stdio: 'inherit', env: process.env });
if (r.error && r.error.code === 'ENOENT') {
  console.error(`cannot run PHP ('${PHP}'). Set the PHP environment variable to a php executable.`);
  process.exit(1);
}
process.exit(r.status ?? 1);
