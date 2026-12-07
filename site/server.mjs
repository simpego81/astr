/* ============================================================================
 * server.mjs — the astr site server (cycle 004). Node built-ins only (AC-219).
 *   node site/server.mjs
 *
 * Env: PORT (8123) · HOST (127.0.0.1) · NODE_ENV · SERVER_SECRET (required in
 * production) · GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET · PUBLIC_BASE_URL ·
 * DEMO_AUTH=1 (dev-only demo OAuth2 provider) · DB_PATH (site/data/astr.db).
 *
 * Production guards (C2/C3/D8): NODE_ENV=production refuses to start without
 * SERVER_SECRET >= 32 chars, without Google credentials, or with DEMO_AUTH=1.
 * ========================================================================== */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openStore } from './store.mjs';
import { startGoogleAuth, startDemoAuth, completeLogin, demoAuthorize, demoToken } from './auth.mjs';
import { validateBirth, computeSnapshot } from './natalcompute.mjs';

const SITE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const PUBLIC_DIR = path.join(SITE_ROOT, 'public');

export const FIXTURE_BIRTH = { y: 1990, m: 6, d: 15, h: 14, mi: 30, lat: 41.9028, lon: 12.4964, tz: 'Europe/Rome', place: 'Roma' };

export function readConfig(env = process.env) {
  const production = env.NODE_ENV === 'production';
  const secret = env.SERVER_SECRET && env.SERVER_SECRET.length >= 32 ? env.SERVER_SECRET
    : (production ? null : crypto.randomBytes(32).toString('hex'));
  const googleClientId = env.GOOGLE_CLIENT_ID || null;
  const googleClientSecret = env.GOOGLE_CLIENT_SECRET || null;
  const demoAuth = env.DEMO_AUTH === '1';
  const port = Number(env.PORT || 8123);
  const host = env.HOST || '127.0.0.1';
  if (production) {
    if (!env.SERVER_SECRET || env.SERVER_SECRET.length < 32) {
      throw new Error('PRODUZIONE: SERVER_SECRET mancante o troppo corto (>= 32 caratteri richiesti).');
    }
    if (!googleClientId || !googleClientSecret) {
      throw new Error('PRODUZIONE: GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET sono richiesti.');
    }
    if (demoAuth) {
      throw new Error('PRODUZIONE: DEMO_AUTH=1 non e\' consentito (provider demo = bypass auth).');
    }
  }
  return {
    production, secret, secretGenerated: !env.SERVER_SECRET,
    googleClientId, googleClientSecret, demoAuth,
    port, host,
    baseUrl: (env.PUBLIC_BASE_URL || 'http://' + (env.HOST || '127.0.0.1') + ':' + (env.PORT || 8123)).replace(/\/$/, ''),
    dbPath: env.DB_PATH || path.join(SITE_ROOT, 'data', 'astr.db'),
    publicDir: PUBLIC_DIR
  };
}

const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon'
};

function parseCookies(req) {
  const out = {};
  const h = req.headers.cookie;
  if (!h) { return out; }
  for (const part of h.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) { out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); }
  }
  return out;
}
function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(body), 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  res.end(body);
}
function readBody(req, limit = 8192) {
  return new Promise((resolve, reject) => {
    let size = 0, over = false; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { over = true; chunks.length = 0; return; }  /* keep draining, no RST */
      chunks.push(c);
    });
    req.on('end', () => {
      if (over) { reject(Object.assign(new Error('body troppo grande'), { code: 413 })); return; }
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); }
      catch (e) { reject(Object.assign(new Error('JSON non valido'), { code: 400 })); }
    });
    req.on('error', reject);
  });
}
function staticFile(config, pathname) {
  const clean = pathname.replace(/\\/g, '/').split('?')[0];
  if (clean.includes('\0')) { return null; }
  let rel = decodeURIComponent(clean);
  if (rel === '/') { rel = '/index.html'; }
  rel = rel.replace(/\/+$/, '') || '/index.html';
  const abs = path.resolve(config.publicDir, '.' + rel);
  const root = path.resolve(config.publicDir);
  if (abs !== root && !abs.startsWith(root + path.sep)) { return null; }
  if (path.basename(abs).startsWith('.')) { return null; }
  if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) { return null; }
  return abs;
}
function serveFile(res, abs, extra = {}) {
  const ext = path.extname(abs).toLowerCase();
  const body = fs.readFileSync(abs);
  res.writeHead(200, Object.assign({
    'content-type': TYPES[ext] || 'application/octet-stream',
    'content-length': body.length,
    'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'content-security-policy': CSP
  }, extra));
  res.end(body);
}
function redirect(res, to, cookies = []) {
  res.writeHead(302, Object.assign({ location: to }, cookies.length ? { 'set-cookie': cookies } : {}));
  res.end();
}
const withQuery = (uri, qs) => uri + (uri.includes('?') ? '&' : '?') + qs;
const sessionCookie = (sid, maxAgeSec) => 'sid=' + sid + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + maxAgeSec;

/* ---- request handler ----------------------------------------------------- */
export function createServer(config) {
  const store = openStore(config.dbPath);
  store.__secret = config.secret;

  const server = http.createServer(async (req, res) => {
    try {
      if (process.env.ASTR_DEBUG) { console.log('REQ:', req.method, req.url, 'cl=', req.headers['content-length']); }
      const u = new URL(req.url, config.baseUrl);
      const p = u.pathname;
      const cookies = parseCookies(req);
      const user = cookies.sid ? store.sessionUser(cookies.sid) : null;

      /* ---- auth ---- */
      if (p === '/auth/start' && req.method === 'GET') {
        const provider = u.searchParams.get('provider');
        let r;
        if (provider === 'google') {
          if (!config.googleClientId) { res.writeHead(503, { 'content-type': 'text/plain; charset=utf-8' }); res.end('Login Google non configurato su questa istanza.'); return; }
          r = startGoogleAuth(config, config.baseUrl, store);
        } else if (provider === 'demo') {
          if (!config.demoAuth) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('non trovato'); return; }
          r = startDemoAuth(config.baseUrl, store);
          /* dev-only passthrough: auto-consent and email for headless tests */
          if (u.searchParams.get('auto') === '1') {
            r.url += '&auto=1';
            const em = u.searchParams.get('email');
            if (em && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { r.url += '&email=' + encodeURIComponent(em); }
          }
        } else {
          res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' }); res.end('provider non valido'); return;
        }
        redirect(res, r.url, ['preauth=' + r.preAuthCookie + '; Path=/auth; HttpOnly; SameSite=Lax; Max-Age=600']);
        return;
      }
      if (p === '/auth/callback' && req.method === 'GET') {
        const provider = u.searchParams.get('provider');
        const code = u.searchParams.get('code');
        const state = u.searchParams.get('state');
        let out;
        try {
          out = await completeLogin(provider, code, state, cookies.preauth, store, config, config.baseUrl);
        } catch (e) {
          out = { ok: false, error: 'errore di autenticazione' };
        }
        if (out.ok) {
          const sid = store.createSession(out.user.id, 30 * 24 * 3600e3);
          redirect(res, '/app', [sessionCookie(sid, 30 * 24 * 3600),
            'preauth=; Path=/auth; HttpOnly; SameSite=Lax; Max-Age=0']);
        } else {
          redirect(res, '/?errore=' + encodeURIComponent(out.error || 'login non riuscito'));
        }
        return;
      }

      /* ---- demo provider (ONLY with DEMO_AUTH=1; 404 otherwise) ---- */
      if (p.startsWith('/demo/') && !config.demoAuth) {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('non trovato');
        return;
      }
      if (config.demoAuth && p === '/demo/authorize' && req.method === 'GET') {
        const params = Object.fromEntries(u.searchParams.entries());
        const expected = config.baseUrl + '/auth/callback?provider=demo';
        const r = demoAuthorize(params, expected, store);
        if (!r.ok) { res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' }); res.end(r.error); return; }
        if (params.auto === '1') {
          redirect(res, withQuery(params.redirect_uri, 'code=' + r.code + '&state=' + encodeURIComponent(params.state)));
        } else {
          const f = staticFile(config, '/demo-consent.html');
          if (!f) { res.writeHead(500); res.end(); return; }
          serveFile(res, f, config.demoAuth ? { 'cache-control': 'no-store' } : {});
        }
        return;
      }
      if (config.demoAuth && p === '/demo/consent' && req.method === 'POST') {
        const body = await readBodyForm(req);
        const expected = config.baseUrl + '/auth/callback?provider=demo';
        const r = demoAuthorize(Object.assign({ email: body.email }, body), expected, store);
        if (!r.ok) { res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' }); res.end(r.error); return; }
        redirect(res, withQuery(body.redirect_uri, 'code=' + r.code + '&state=' + encodeURIComponent(body.state)));
        return;
      }
      if (config.demoAuth && p === '/demo/token' && (req.method === 'POST' || req.method === 'GET')) {
        const params = req.method === 'GET' ? Object.fromEntries(u.searchParams.entries()) : await readBodyForm(req);
        const r = demoToken(params, config.secret, store);
        if (!r.ok) { json(res, 400, { error: r.error }); } else { json(res, 200, { id_token: r.id_token, token_type: 'Bearer' }); }
        return;
      }
      if (config.demoAuth && p === '/demo/seed' && req.method === 'GET') {
        /* dev-only: seed the fixture chart for the CURRENT session user, then go to /app */
        if (!user) { redirect(res, '/'); return; }
        store.putChart(user.id, FIXTURE_BIRTH);
        redirect(res, '/app');
        return;
      }

      /* ---- app page (server-side gate, AC-207) ---- */
      if (p === '/app' && req.method === 'GET') {
        if (!user) { redirect(res, '/'); return; }
        const f = staticFile(config, '/app.html');
        if (!f) { res.writeHead(500); res.end(); return; }
        serveFile(res, f, config.demoAuth ? { 'cache-control': 'no-store' } : {});
        return;
      }

      /* ---- API ---- */
      if (p.startsWith('/api/')) {
        const mutating = req.method !== 'GET';
        let body = {};
        if (mutating) {
          /* drain the body BEFORE any early rejection: an unread body on a
           * keep-alive connection corrupts the next request on that socket. */
          try { body = await readBody(req); if (process.env.ASTR_DEBUG) { console.log('  readBody ->', JSON.stringify(body).slice(0, 100)); } }
          catch (e) {
            json(res, e.code === 413 ? 413 : 400, { error: e.code === 413 ? 'body troppo grande' : 'richiesta non valida' });
            return;
          }
          const origin = req.headers.origin;
          if (origin && origin !== config.baseUrl) { json(res, 403, { error: 'origine non ammessa' }); return; }
          if (req.headers['x-requested-with'] !== 'astr') { json(res, 403, { error: 'richiesta non ammessa' }); return; }
        }
        if (p === '/api/me' && req.method === 'GET') {
          if (!user) { json(res, 401, { authenticated: false }); return; }
          json(res, 200, { authenticated: true, user: { email: user.email, name: user.name, provider: user.provider } });
          return;
        }
        if (!user) { json(res, 401, { authenticated: false, error: 'sessione richiesta' }); return; }
        if (p === '/api/chart' && req.method === 'GET') {
          const chart = store.getChart(user.id);
          if (!chart) { json(res, 404, { chart: null }); return; }
          json(res, 200, { chart });
          return;
        }
        if (p === '/api/chart' && req.method === 'PUT') {
          const rec = body && body.chart ? body.chart : body;
          if (process.env.ASTR_DEBUG) { console.log('PUT body:', JSON.stringify(body).slice(0, 200), 'rec.y =', rec && rec.y); }
          const v = validateBirth(rec);
          if (!v.ok) { json(res, 400, { error: v.error }); return; }
          store.putChart(user.id, rec);
          json(res, 200, { ok: true, warnings: v.warnings || [] });
          return;
        }
        if (p === '/api/snapshot' && req.method === 'GET') {
          const chart = store.getChart(user.id);
          if (!chart) { json(res, 404, { error: 'nessuna carta salvata' }); return; }
          const snap = computeSnapshot(chart);
          if (snap.status !== 'ok') { json(res, 400, { error: snap.reason }); return; }
          json(res, 200, { chart, snapshot: snap, warnings: chart.__warnings || [] });
          return;
        }
        if (p === '/api/logout' && req.method === 'POST') {
          store.deleteSession(cookies.sid);
          json(res, 200, { ok: true });
          return;
        }
        if (p === '/api/account/delete' && req.method === 'POST') {
          if (body.confirm !== 'ELIMINA') { json(res, 400, { error: 'conferma richiesta: digita ELIMINA' }); return; }
          store.deleteAccount(user.id);
          json(res, 200, { ok: true });
          return;
        }
        json(res, 404, { error: 'api sconosciuta' });
        return;
      }

      /* ---- static ---- */
      if (req.method === 'GET') {
        if (p === '/favicon.ico') { res.writeHead(204); res.end(); return; }
        /* development convenience: only when DEMO_AUTH is on, offer the demo
           login on the landing page so a local reviewer does not need the URL. */
        if (p === '/' && config.demoAuth) {
          const idx = staticFile(config, '/index.html');
          if (idx) {
            const html = fs.readFileSync(idx, 'utf8').replace(
              '<p><a class="login" href="/auth/start?provider=google">Accedi con Google</a></p>',
              '<p><a class="login" href="/auth/start?provider=google">Accedi con Google</a></p>\n'
              + '    <p><a class="login demo" href="/auth/start?provider=demo&amp;auto=1">Entra come utente demo (solo sviluppo)</a></p>'
            );
            const body = Buffer.from(html, 'utf8');
            res.writeHead(200, {
              'content-type': 'text/html; charset=utf-8',
              'content-length': body.length,
              'cache-control': 'no-cache',
              'x-content-type-options': 'nosniff',
              'referrer-policy': 'no-referrer',
              'content-security-policy': CSP
            });
            res.end(body);
            return;
          }
        }
        const f = staticFile(config, p);
        if (!f) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8', 'content-security-policy': CSP }); res.end('non trovato'); return; }
        serveFile(res, f, config.demoAuth ? { 'cache-control': 'no-store' } : {});
        return;
      }
      res.writeHead(405); res.end();
    } catch (e) {
      if (e && e.code === 413) { try { json(res, 413, { error: 'body troppo grande' }); } catch (_) {} return; }
      try { json(res, 500, { error: 'errore interno' }); } catch (_) { /* socket gone */ }
    }
  });

  const purgeTimer = setInterval(() => { try { store.purge(); } catch (_) {} }, 15 * 60e3);
  purgeTimer.unref();
  return { server, store, config };
}

function readBodyForm(req, limit = 8192) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new Error('body troppo grande')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      const out = {};
      try {
        for (const [k, v] of new URLSearchParams(Buffer.concat(chunks).toString('utf8'))) { out[k] = v; }
      } catch (e) { /* fallthrough */ }
      resolve(out);
    });
    req.on('error', reject);
  });
}

export function startServer(config) {
  const { server } = createServer(config);
  return new Promise((resolve) => {
    server.listen(config.port, config.host, () => {
      console.log('─── astr site ─────────────────────────────────────────');
      console.log('  in ascolto su   : ' + config.baseUrl);
      console.log('  database        : ' + config.dbPath);
      console.log('  provider google : ' + (config.googleClientId ? 'CONFIGURATO' : 'non configurato'));
      console.log('  provider demo   : ' + (config.demoAuth ? 'ATTIVO (SOLO SVILUPPO)' : 'disattivo'));
      console.log('  ambiente        : ' + (config.production ? 'PRODUZIONE' : 'sviluppo'));
      if (config.secretGenerated && !config.production) {
        console.log('  AVVISO: SERVER_SECRET generato a caso in questo processo —');
        console.log('  le sessioni non sopravvivono al riavvio. In produzione imposta SERVER_SECRET.');
      }
      console.log('─────────────────────────────────────────────────────────');
      resolve(server);
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer(readConfig(process.env));
}
