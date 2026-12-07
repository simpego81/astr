/* tests/site.test.mjs — cycle 004 server integration tests (real HTTP on an
 * ephemeral local port, real demo OAuth2 code flow with cookies, AC-205..219). */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readConfig, createServer } from '../site/server.mjs';
import { verifyDemoIdToken } from '../site/auth.mjs';
import { makeSuite } from './harness.mjs';

const suite = makeSuite('site');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* ---- cookie jar ---- */
class Jar {
  constructor() { this.c = {}; }
  absorb(res) {
    const sc = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const line of sc) {
      const [pair] = line.split(';');
      const i = pair.indexOf('=');
      if (i > 0) {
        const name = pair.slice(0, i).trim(), val = pair.slice(i + 1).trim();
        if (val === '') { delete this.c[name]; } else { this.c[name] = val; }
      }
    }
  }
  header() { return Object.entries(this.c).map(([k, v]) => k + '=' + v).join('; '); }
}

const PORT = 20000 + Math.floor(Math.random() * 9000);
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'astr-site-'));
const envA = {
  PORT: String(PORT), HOST: '127.0.0.1', NODE_ENV: 'development',
  DEMO_AUTH: '1', DB_PATH: path.join(tmpDir, 'a.db'),
  PUBLIC_BASE_URL: 'http://127.0.0.1:' + PORT, SERVER_SECRET: 'test-secret-0123456789abcdef0123456789abcdef'
};
const base = envA.PUBLIC_BASE_URL;
const configA = readConfig(envA);
const { server, store } = createServer(configA);
await new Promise((res) => server.listen(PORT, '127.0.0.1', res));

const f = (p, opts = {}) => fetch(p.startsWith('http') ? p : base + p, opts);

/* ---- static + CSP ---- */
{
  const r = await f('/');
  const html = await r.text();
  suite.ok('GET / 200 html', r.status === 200 && r.headers.get('content-type').includes('text/html'));
  const csp = r.headers.get('content-security-policy') || '';
  suite.ok('CSP stretta (script-src self, no inline allowed)', csp.includes("script-src 'self'") && csp.includes("default-src 'none'"));
  suite.ok('nessun <script> inline nel markup servito', !/<script(?![^>]*\ssrc=)[^>]*>/.test(html));
  suite.ok('nessuna risorsa da domini terzi nella landing', !/(https?:)?\/\/[a-z0-9.-]+\.(com|net|org|io|dev)/i.test(html.replace(/accounts\.google\.com/g, '')));
  const rj = await f('/js/natal-app.js');
  suite.ok('static js: 200 + CSP + nosniff', rj.status === 200 && !!rj.headers.get('content-security-policy') && rj.headers.get('x-content-type-options') === 'nosniff');
  const trav = await f('/..%2fserver.mjs');
  const trav2 = await f('/%2e%2e/server.mjs');
  suite.ok('path traversal bloccato (404)', trav.status === 404 && trav2.status === 404);
  const core = await f('/core/data.js');
  suite.ok('core servito (build fatto)', core.status === 200);
}

/* ---- gates ---- */
{
  const r = await f('/app', { redirect: 'manual' });
  suite.ok('GET /app senza sessione -> 302 /', r.status === 302 && r.headers.get('location') === '/');
  const me = await f('/api/me');
  suite.ok('GET /api/me senza sessione -> 401', me.status === 401);
  const g = await f('/auth/start?provider=google', { redirect: 'manual' });
  suite.ok('login Google non configurato -> 503 (no fallback demo silenzioso)', g.status === 503);
}

/* ---- demo OAuth2 full flow ---- */
async function demoLogin(extra = '') {
  const jar = new Jar();
  let r = await f('/auth/start?provider=demo' + extra, { redirect: 'manual' });
  jar.absorb(r);
  suite.ok('auth/start 302 al provider demo', r.status === 302 && r.headers.get('location').includes('/demo/authorize?'));
  const loc1 = r.headers.get('location');
  r = await f(loc1, { redirect: 'manual', headers: { cookie: jar.header() } });
  jar.absorb(r);
  const authorizeUrl = new URL(loc1);
  suite.ok('demo/authorize (auto) 302 con code e state', r.status === 302);
  const cb = new URL(r.headers.get('location'), authorizeUrl);
  suite.ok('redirect verso /auth/callback', cb.pathname === '/auth/callback');
  suite.ok('PKCE S256 presente nel flusso', authorizeUrl.searchParams.get('code_challenge_method') === 'S256' && !!authorizeUrl.searchParams.get('code_challenge'));
  r = await f(cb.pathname + cb.search, { redirect: 'manual', headers: { cookie: jar.header() } });
  jar.absorb(r);
  suite.ok('callback 302 /app con cookie di sessione', r.status === 302 && r.headers.get('location') === '/app' && !!jar.c.sid);
  return { jar, sid: jar.c.sid };
}

const A = await demoLogin('&auto=1');
{
  const me = await f('/api/me', { headers: { cookie: A.jar.header() } });
  const j = await me.json();
  suite.ok('login demo: /api/me 200 con email demo', me.status === 200 && j.user.email === 'demo@astr.local' && j.user.provider === 'demo');
  const app = await f('/app', { headers: { cookie: A.jar.header() } });
  suite.ok('GET /app con sessione -> 200', app.status === 200);
}

/* ---- login CSRF: state without pre-auth cookie ---- */
{
  let r = await f('/auth/start?provider=demo&auto=1', { redirect: 'manual' });
  const loc1 = r.headers.get('location');
  r = await f(loc1, { redirect: 'manual' });
  const cb = new URL(r.headers.get('location'), base);
  const noCookie = await f(cb.pathname + cb.search, { redirect: 'manual' });  /* nessun cookie preauth */
  const loc = noCookie.headers.get('location') || '';
  suite.ok('callback senza cookie preauth rifiutato (CSRF login)', noCookie.status === 302 && loc.includes('errore='));
}
/* ---- replay: state riusato rifiutato ---- */
{
  const jar = new Jar();
  let r = await f('/auth/start?provider=demo&auto=1', { redirect: 'manual' });
  jar.absorb(r);
  r = await f(r.headers.get('location'), { redirect: 'manual', headers: { cookie: jar.header() } });
  const cb = r.headers.get('location');
  await f(cb, { redirect: 'manual', headers: { cookie: jar.header() } });
  const replay = await f(cb, { redirect: 'manual', headers: { cookie: jar.header() } });
  suite.ok('state monouso: replay rifiutato', replay.status === 302 && (replay.headers.get('location') || '').includes('errore='));
}

/* ---- chart CRUD + validation ---- */
const ROMA = { chart: { y: 1990, m: 6, d: 15, h: 14, mi: 30, lat: 41.9028, lon: 12.4964, tz: 'Europe/Rome', place: 'Roma' } };
const H = { 'x-requested-with': 'astr', 'content-type': 'application/json', cookie: '' };
{
  const noX = await f('/api/chart', { method: 'PUT', headers: { 'content-type': 'application/json', cookie: A.jar.header() }, body: JSON.stringify(ROMA) });
  suite.ok('PUT senza X-Requested-With -> 403', noX.status === 403);
  const badOrigin = await f('/api/chart', { method: 'PUT', headers: { ...H, cookie: A.jar.header(), origin: 'https://evil.example' }, body: JSON.stringify(ROMA) });
  suite.ok('PUT con Origin esterna -> 403', badOrigin.status === 403);

  H.cookie = A.jar.header();
  const put = await f('/api/chart', { method: 'PUT', headers: H, body: JSON.stringify(ROMA) });
  suite.ok('PUT chart valido -> 200', put.status === 200);
  const got = await (await f('/api/chart', { headers: { cookie: A.jar.header() } })).json();
  const rt = got.chart;
  suite.ok('round-trip identico (AC-203)', ['y', 'm', 'd', 'h', 'mi', 'lat', 'lon', 'tz', 'place'].every((k) => ROMA.chart[k] === rt[k]));
  const snap = await (await f('/api/snapshot', { headers: { cookie: A.jar.header() } })).json();
  suite.ok('snapshot 200 ok, 12 punti, case presenti (AC-201)',
    snap.snapshot.status === 'ok' && snap.snapshot.points.length === 12 && !!snap.snapshot.houses.cusps[12]);
  suite.ok('snapshot: nessun codice transiti nel client (nessun campo transiting)', !('transiting' in snap.snapshot) && !('transits' in snap.snapshot));

  const bad = [
    ['lat 999', { ...ROMA.chart, lat: 999 }],
    ['anno 1800', { ...ROMA.chart, y: 1800 }],
    ['tz inesistente', { ...ROMA.chart, tz: 'Bad/Zone' }],
    ['gap 2026-03-29 02:30', { ...ROMA.chart, y: 2026, m: 3, d: 29, h: 2, mi: 30 }]
  ];
  for (const [name, rec] of bad) {
    const r = await f('/api/chart', { method: 'PUT', headers: H, body: JSON.stringify({ chart: rec }) });
    suite.ok('PUT ' + name + ' -> 400 (mai 500)', r.status === 400, 'status=' + r.status);
  }
  /* SQL payload in place: stored as INERT TEXT by prepared statements — the
   * proof is the round-trip (identical string, no injection, DB sane). */
  const sqlPlace = { ...ROMA.chart, place: "x' OR 1=1--" };
  const sqlPut = await f('/api/chart', { method: 'PUT', headers: H, body: JSON.stringify({ chart: sqlPlace }) });
  const sqlGot = await (await f('/api/chart', { headers: { cookie: A.jar.header() } })).json();
  const sqlSnap = await f('/api/snapshot', { headers: { cookie: A.jar.header() } });
  suite.ok('payload SQL nel place: inerte (200, round-trip identico, DB e snapshot sani, mai 500)',
    sqlPut.status === 200 && sqlGot.chart.place === sqlPlace.place && sqlSnap.status === 200,
    'put=' + sqlPut.status + ' place=' + JSON.stringify(sqlGot.chart && sqlGot.chart.place) + ' snap=' + sqlSnap.status);
  const amb = await f('/api/chart', { method: 'PUT', headers: H, body: JSON.stringify({ chart: { ...ROMA.chart, y: 2026, m: 10, d: 25, h: 2, mi: 30 } }) });
  const ambj = await amb.json();
  suite.ok('ora ambigua -> 200 con warning visibile', amb.status === 200 && ambj.warnings.some((w) => /ambigua/i.test(w)));
  const ambSnap = await (await f('/api/snapshot', { headers: { cookie: A.jar.header() } })).json();
  suite.ok('snapshot riporta la nota ambigua', !!ambSnap.snapshot.note && /ambigua/i.test(ambSnap.snapshot.note));
  await f('/api/chart', { method: 'PUT', headers: H, body: JSON.stringify(ROMA) });

  const big = await f('/api/chart', { method: 'PUT', headers: H, body: JSON.stringify({ chart: { ...ROMA.chart, place: 'x'.repeat(100000) } }) }).catch((e) => ({ status: 0, err: String(e) }));
  suite.ok('body oltre 8 KB -> 413/400', big.status === 413 || big.status === 400, 'status=' + big.status);
}

/* ---- user isolation (Destroyer D10) ---- */
{
  const B = await demoLogin('&auto=1&email=altra@astr.local');
  const put = await f('/api/chart', { method: 'PUT', headers: { ...H, cookie: B.jar.header() }, body: JSON.stringify({ chart: { y: 2000, m: 1, d: 1, h: 6, mi: 0, lat: 45.4642, lon: 9.19, tz: 'Europe/Rome', place: 'Milano' } }) });
  suite.ok('utente B salva la propria carta', put.status === 200);
  const aChart = await (await f('/api/chart', { headers: { cookie: A.jar.header() } })).json();
  suite.ok('utente A non vede la carta di B', aChart.chart.y === 1990 && aChart.chart.tz === 'Europe/Rome');
  const meB = await (await f('/api/me', { headers: { cookie: B.jar.header() } })).json();
  suite.ok('utente B ha la propria email', meB.user.email === 'altra@astr.local');
}

/* ---- demo token endpoint + verification (AC-205 parity) ---- */
{
  const jar = new Jar();
  let r = await f('/auth/start?provider=demo', { redirect: 'manual' });
  jar.absorb(r);
  const authUrl = new URL(r.headers.get('location'));
  /* manual authorize (no auto): the consent page is served (correct behavior) */
  const q = Object.fromEntries(authUrl.searchParams.entries());
  const consent = await f('/demo/authorize?client_id=' + q.client_id + '&redirect_uri=' + encodeURIComponent(q.redirect_uri) +
    '&response_type=code&state=' + encodeURIComponent(q.state) + '&nonce=' + encodeURIComponent(q.nonce) +
    '&code_challenge=' + q.code_challenge + '&code_challenge_method=S256&email=tok@astr.local', { redirect: 'manual' });
  const consentBody = await consent.text();
  suite.ok('demo/authorize senza auto: pagina di consenso (form POST /demo/consent)',
    consent.status === 200 && /demo\/consent/.test(consentBody) && /name="code_challenge"/.test(consentBody));
  /* direct authorize with OUR verifier: challenge = S256('V') */
  const { s256 } = await import('../site/auth.mjs');
  const myChallenge = s256('V');
  const ar = await f('/demo/authorize?client_id=demo-client&redirect_uri=' + encodeURIComponent(q.redirect_uri) +
    '&response_type=code&state=mystate&nonce=mynonce&code_challenge=' + myChallenge +
    '&code_challenge_method=S256&auto=1&email=tok@astr.local', { redirect: 'manual' });
  suite.ok('demo/authorize con challenge propria emette code', ar.status === 302 && (ar.headers.get('location') || '').includes('code='));
  if (ar.status !== 302) { console.log('direct authorize:', ar.status, (await ar.text()).slice(0, 200)); }
  const code = new URL(ar.headers.get('location')).searchParams.get('code');
  const wrong = await f('/demo/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=authorization_code&client_id=demo-client&code=' + code + '&code_verifier=WRONG' });
  suite.ok('demo/token: verifier errato -> 400 (PKCE, su HTTP)', wrong.status === 400);
  /* code was consumed by the failed attempt (single-use): a second attempt fails too */
  const wrong2 = await f('/demo/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=authorization_code&client_id=demo-client&code=' + code + '&code_verifier=V' });
  suite.ok('demo/token: code monouso (riuso rifiutato anche col verifier giusto)', wrong2.status === 400);
  /* fresh code with the right verifier -> valid id_token */
  const ar2 = await f('/demo/authorize?client_id=demo-client&redirect_uri=' + encodeURIComponent(q.redirect_uri) +
    '&response_type=code&state=mystate2&nonce=mynonce&code_challenge=' + myChallenge +
    '&code_challenge_method=S256&auto=1&email=tok@astr.local', { redirect: 'manual' });
  const code2 = new URL(ar2.headers.get('location')).searchParams.get('code');
  const okTok = await f('/demo/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=authorization_code&client_id=demo-client&code=' + code2 + '&code_verifier=V' });
  const tokj = await okTok.json();
  let claimsOk = false;
  try {
    const claims = verifyDemoIdToken(tokj.id_token, envA.SERVER_SECRET, 'mynonce');
    claimsOk = claims.email === 'tok@astr.local' && claims.sub.startsWith('demo-');
  } catch (e) { /* verified below */ }
  suite.ok('demo/token: verifier corretto -> id_token verificabile (firma, nonce, claims)',
    okTok.status === 200 && claimsOk, 'status=' + okTok.status);
}

/* ---- session tamper + logout ---- */
{
  const tampered = await f('/api/me', { headers: { cookie: 'sid=' + 'ab'.repeat(48) } });
  suite.ok('cookie manomesso -> 401', tampered.status === 401);
  const out = await f('/api/logout', { method: 'POST', headers: { ...H, cookie: A.jar.header() } });
  suite.ok('logout 200', out.status === 200);
  const after = await f('/api/me', { headers: { cookie: A.jar.header() } });
  suite.ok('sessione invalidata server-side', after.status === 401);
}

/* ---- account deletion (GDPR, AC-209) ---- */
{
  const C = await demoLogin('&auto=1&email=del@astr.local');
  await f('/api/chart', { method: 'PUT', headers: { ...H, cookie: C.jar.header() }, body: JSON.stringify(ROMA) });
  const noConf = await f('/api/account/delete', { method: 'POST', headers: { ...H, cookie: C.jar.header() }, body: '{"confirm":"no"}' });
  suite.ok('delete senza conferma -> 400', noConf.status === 400);
  const del = await f('/api/account/delete', { method: 'POST', headers: { ...H, cookie: C.jar.header() }, body: '{"confirm":"ELIMINA"}' });
  suite.ok('delete con ELIMINA -> 200', del.status === 200);
  const gone = await f('/api/me', { headers: { cookie: C.jar.header() } });
  suite.ok('dopo delete: sessione morta', gone.status === 401);
  const C2 = await demoLogin('&auto=1&email=del@astr.local');
  const chart2 = await f('/api/chart', { headers: { cookie: C2.jar.header() } });
  suite.ok('re-login: carta cancellata (stato vuoto)', chart2.status === 404);
}

/* ---- demo provider disabled / production guards (C2/D8) ---- */
{
  const envB = { ...envA, DEMO_AUTH: undefined, DB_PATH: path.join(tmpDir, 'b.db') };
  const cfgB = readConfig(envB);
  const b = createServer(cfgB);
  const { server: sB } = b;
  await new Promise((res) => sB.listen(0, '127.0.0.1', res));
  const portB = sB.address().port;
  const rB = await fetch('http://127.0.0.1:' + portB + '/demo/authorize?client_id=demo-client&redirect_uri=x&response_type=code&state=s&code_challenge=c&code_challenge_method=S256').catch(() => null);
  suite.ok('senza DEMO_AUTH: rotte demo 404 anche se indovinate', rB && rB.status === 404);
  sB.close();
  b.store.close();

  let threw = 0;
  try { readConfig({ ...envA, NODE_ENV: 'production', DEMO_AUTH: '1' }); } catch (e) { threw++; }
  suite.ok('produzione + DEMO_AUTH=1: avvio rifiutato', threw === 1);
  threw = 0;
  try { readConfig({ ...envA, NODE_ENV: 'production', SERVER_SECRET: undefined, DEMO_AUTH: undefined, GOOGLE_CLIENT_ID: 'x', GOOGLE_CLIENT_SECRET: 'y' }); } catch (e) { threw++; }
  suite.ok('produzione senza SERVER_SECRET: avvio rifiutato', threw === 1);
}

/* ---- id_token demo: firma verificata dal modulo (unit, AC-205) ---- */
{
  /* build a token via the store-free path: sign + verify roundtrip through auth.mjs */
  const { demoToken, DEMO } = await import('../site/auth.mjs');
  const fakeStore = {
    takeDemoCode(code) { return code === 'GOOD' ? { state: 's', nonce: 'n', email: 'x@y.z', challenge: 'CH', expires_at: Date.now() + 60000 } : null; }
  };
  const tok = demoToken({ grant_type: 'authorization_code', client_id: DEMO.clientId, code: 'GOOD', code_verifier: 'V' }, 'S', fakeStore);
  suite.ok('demoToken con challenge sbagliata rifiutato', tok.ok === false);
  const ch = (await import('../site/auth.mjs')).s256('V');
  const fakeStore2 = {
    takeDemoCode() { return { state: 's', nonce: 'n', email: 'x@y.z', challenge: ch, expires_at: Date.now() + 60000 }; }
  };
  const tok2 = demoToken({ grant_type: 'authorization_code', client_id: DEMO.clientId, code: 'G', code_verifier: 'V' }, 'S', fakeStore2);
  suite.ok('demoToken con verifier corretto emette id_token', tok2.ok === true && tok2.id_token.split('.').length === 3);
  const claims = verifyDemoIdToken(tok2.id_token, 'S', 'n');
  suite.ok('verifyDemoIdToken: claims coerenti', claims.email === 'x@y.z' && claims.sub.startsWith('demo-'));
  let bad = 0;
  try { verifyDemoIdToken(tok2.id_token, 'ALTRO-SEGRETO', 'n'); } catch (e) { bad++; }
  try { verifyDemoIdToken(tok2.id_token, 'S', 'altro-nonce'); } catch (e) { bad++; }
  suite.ok('verifyDemoIdToken: segreto/nonce sbagliati rifiutati', bad === 2);
}

server.close();
store.close();
try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (e) { /* Windows: handles may linger; temp dir is OS-cleaned */ }
process.exit(suite.report());
