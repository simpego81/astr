/* Parse a --dump-dom capture of transiti.html and check AC-54/AC-41/AC-55
 * consistency between #wheelHost and #tableHost without a DevTools driver.
 * Run: node tests/browser/parse_dom.mjs <dom-file> */
import fs from 'node:fs';

const file = process.argv[2];
if (!file) { console.error('usage: node parse_dom.mjs <dom-file>'); process.exit(2); }
const dom = fs.readFileSync(file, 'utf8');

function slice(from, to) {
  const a = dom.indexOf(from);
  if (a < 0) { return ''; }
  const b = dom.indexOf(to, a + from.length);
  return dom.slice(a, b < 0 ? dom.length : b);
}
const wheel = slice('id="wheelHost"', 'id="tableHost"');
const table = slice('id="tableHost"', 'id="descpanel"');

function ids(text) {
  const re = /data-transit-id="([^"]+)"/g, out = [];
  let m; while ((m = re.exec(text))) { out.push(m[1]); }
  return out;
}
function orbs(text) {
  const re = /data-transit-id="([^"]+)"[^>]*data-orb="([^"]+)"/g, m = {};
  let x; while ((x = re.exec(text))) { m[x[1]] = x[2]; }
  return m;
}

const wIds = ids(wheel).sort();
const tIds = ids(table).sort();
const wOrb = orbs(wheel), tOrb = orbs(table);

console.log('wheel transit ids : ' + wIds.length + '  ' + (wIds.length ? wIds.slice(0, 4).join(', ') + (wIds.length > 4 ? ' ...' : '') : ''));
console.log('table transit ids : ' + tIds.length);
console.log('id sets identical : ' + (JSON.stringify(wIds) === JSON.stringify(tIds)));

let orbMismatch = 0;
for (const id of Object.keys(tOrb)) { if (wOrb[id] !== tOrb[id]) { orbMismatch++; } }
console.log('orb mismatches    : ' + orbMismatch);

const emptyWheel = /data-empty="true"/.test(wheel);
const emptyTable = /data-empty="true"/.test(table);
console.log('wheel empty-state : ' + emptyWheel + '  table empty-state : ' + emptyTable);
console.log('no-transit text in wheel: ' + /Nessun transito attivo/.test(wheel));
console.log('no-transit text in table: ' + /Nessun transito attivo/.test(table));

const ok = (JSON.stringify(wIds) === JSON.stringify(tIds)) && orbMismatch === 0 &&
           (wIds.length > 0 || (emptyWheel && emptyTable));
console.log(ok ? 'AC-54/AC-55 DOM CHECK: PASS' : 'AC-54/AC-55 DOM CHECK: FAIL');
process.exitCode = ok ? 0 : 1;