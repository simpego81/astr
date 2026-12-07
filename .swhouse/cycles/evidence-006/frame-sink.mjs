/* Cycle 006 — spike of the automated export path ("frame sink"). NOT product code.
 * A page running in headless Edge POSTs one PNG per simulated frame; this server writes them to disk.
 * Hardening already applied (Destroyer): 127.0.0.1 only, random token in the URL, frame index must be an integer,
 * body size cap, directory fixed at start (the client cannot choose a path).
 * Run: node frame-sink.mjs <outDir> <port> <token>
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const [outDir, portArg, token] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const MAX = 8 * 1024 * 1024;
let got = 0, bytes = 0;
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS', 'Access-Control-Allow-Headers': 'content-type' };
const srv = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
  const m = /^\/f\/([0-9a-f]+)\/(\d{1,6})$/.exec(req.url || '');
  if (req.method === 'POST' && m && m[1] === token) {
    const chunks = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > MAX) { res.writeHead(413, cors); res.end(); req.destroy(); return; } chunks.push(c); });
    req.on('end', () => {
      const buf = Buffer.concat(chunks);
      if (buf.length < 8 || buf.readUInt32BE(0) !== 0x89504e47) { res.writeHead(400, cors); res.end('not png'); return; }
      fs.writeFileSync(path.join(outDir, 'f' + String(Number(m[2])).padStart(6, '0') + '.png'), buf);
      got++; bytes += buf.length; res.writeHead(200, cors); res.end('ok');
    });
    return;
  }
  if (req.method === 'GET' && req.url === '/stats/' + token) { res.writeHead(200, cors); res.end(JSON.stringify({ got, bytes })); return; }
  res.writeHead(404, cors); res.end();
});
srv.listen(Number(portArg), '127.0.0.1', () => console.log('frame-sink listening 127.0.0.1:' + portArg + ' -> ' + outDir));
setTimeout(() => { console.log('frame-sink timeout; frames=' + got + ' bytes=' + bytes); process.exit(0); }, 150000).unref();
process.on('SIGTERM', () => { console.log('frame-sink end; frames=' + got + ' bytes=' + bytes); process.exit(0); });
