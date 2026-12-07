/* ============================================================================
 * auth.mjs — OAuth2 (cycle 004). Google Authorization Code + PKCE (S256) with
 * RS256/JWKS id_token verification (AC-205); local demo provider implementing
 * the same code flow with an HS256 id_token, enabled ONLY by DEMO_AUTH=1 and
 * refused in production (AC-208, C2, D8).
 *
 * A pre-auth cookie (state, HMAC-signed) binds the callback to the browser
 * that started the flow (login-CSRF guard, Destroyer D2).
 * ========================================================================== */
import crypto from 'node:crypto';

export const GOOGLE = {
  authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
  token: 'https://oauth2.googleapis.com/token',
  jwks: 'https://www.googleapis.com/oauth2/v3/certs',
  issuers: ['https://accounts.google.com', 'accounts.google.com'],
  scope: 'openid email profile'
};
export const DEMO = {
  issuer: 'https://demo.invalid',
  clientId: 'demo-client',
  defaultEmail: 'demo@astr.local'
};

const randHex = (n) => Array.from(crypto.randomBytes(n), (x) => x.toString(16).padStart(2, '0')).join('');
const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

export function s256(verifier) {
  return b64url(crypto.createHash('sha256').update(verifier).digest());
}
export function signPreAuth(state, secret) {
  return state + '.' + b64url(crypto.createHmac('sha256', secret).update(state).digest());
}
export function verifyPreAuth(cookie, secret) {
  if (typeof cookie !== 'string') { return null; }
  const i = cookie.lastIndexOf('.');
  if (i < 1) { return null; }
  const state = cookie.slice(0, i), mac = cookie.slice(i + 1);
  const want = b64url(crypto.createHmac('sha256', secret).update(state).digest());
  const a = Buffer.from(mac), b = Buffer.from(want);
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? state : null;
}

/* ---- start --------------------------------------------------------------- */
export function startGoogleAuth(config, baseUrl, store) {
  const state = randHex(32);
  const verifier = randHex(48);
  const nonce = randHex(16);
  const redirectUri = baseUrl + '/auth/callback?provider=google';
  const url = GOOGLE.authorize + '?' + new URLSearchParams({
    client_id: config.googleClientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: GOOGLE.scope,
    state, nonce,
    code_challenge: s256(verifier),
    code_challenge_method: 'S256',
    prompt: 'select_account'
  }).toString();
  store.putAuthReq(state, 'google', verifier, nonce);
  return { url, redirectUri, state, preAuthCookie: signPreAuth(state, config.secret) };
}
export function startDemoAuth(baseUrl, store) {
  const state = randHex(32);
  const verifier = randHex(48);
  const nonce = randHex(16);
  const redirectUri = baseUrl + '/auth/callback?provider=demo';
  const url = baseUrl + '/demo/authorize?' + new URLSearchParams({
    client_id: DEMO.clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state, nonce,
    code_challenge: s256(verifier),
    code_challenge_method: 'S256'
  }).toString();
  store.putAuthReq(state, 'demo', verifier, nonce);
  return { url, redirectUri, state, preAuthCookie: signPreAuth(state, store.__secret) };
}

/* ---- id_token verification ---------------------------------------------- */
let jwksCache = { keys: null, at: 0 };
async function googleJwks() {
  if (jwksCache.keys && Date.now() - jwksCache.at < 3600e3) { return jwksCache.keys; }
  const r = await fetch(GOOGLE.jwks, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) { throw new Error('JWKS non disponibile (' + r.status + ')'); }
  const j = await r.json();
  jwksCache = { keys: j.keys, at: Date.now() };
  return j.keys;
}

export async function verifyGoogleIdToken(idToken, clientId, nonce) {
  const parts = String(idToken).split('.');
  if (parts.length !== 3) { throw new Error('id_token malformato'); }
  const header = JSON.parse(fromB64url(parts[0]).toString('utf8'));
  const payload = JSON.parse(fromB64url(parts[1]).toString('utf8'));
  const sig = fromB64url(parts[2]);
  if (header.alg !== 'RS256' || !header.kid) { throw new Error('algoritmo id_token non accettabile'); }
  const keys = await googleJwks();
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) { throw new Error('chiave JWKS non trovata per kid ' + header.kid); }
  const key = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const okSig = crypto.verify('sha256', Buffer.from(parts[0] + '.' + parts[1]), key, sig);
  if (!okSig) { throw new Error('firma id_token non valida'); }
  if (!GOOGLE.issuers.includes(payload.iss)) { throw new Error('iss non valido'); }
  if (payload.aud !== clientId) { throw new Error('aud non valido'); }
  if (typeof payload.exp !== 'number' || payload.exp * 1000 < Date.now()) { throw new Error('id_token scaduto'); }
  if (nonce && payload.nonce !== nonce) { throw new Error('nonce non corrispondente'); }
  if (payload.email_verified === false) { throw new Error('email non verificata dal provider'); }
  return { sub: payload.sub, email: payload.email, name: payload.name || payload.email };
}

function demoSign(payload, secret) {
  const h = b64url(JSON.stringify({ alg: 'HS256', kid: 'demo', typ: 'JWT' }));
  const p = b64url(JSON.stringify(payload));
  const s = b64url(crypto.createHmac('sha256', secret).update(h + '.' + p).digest());
  return h + '.' + p + '.' + s;
}
export function verifyDemoIdToken(idToken, secret, nonce) {
  const parts = String(idToken).split('.');
  if (parts.length !== 3) { throw new Error('id_token demo malformato'); }
  const header = JSON.parse(fromB64url(parts[0]).toString('utf8'));
  const payload = JSON.parse(fromB64url(parts[1]).toString('utf8'));
  const want = b64url(crypto.createHmac('sha256', secret).update(parts[0] + '.' + parts[1]).digest());
  const a = Buffer.from(parts[2]), b = Buffer.from(want);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) { throw new Error('firma id_token demo non valida'); }
  if (header.alg !== 'HS256') { throw new Error('algoritmo demo non accettabile'); }
  if (payload.iss !== DEMO.issuer) { throw new Error('iss demo non valido'); }
  if (payload.aud !== DEMO.clientId) { throw new Error('aud demo non valido'); }
  if (typeof payload.exp !== 'number' || payload.exp * 1000 < Date.now()) { throw new Error('id_token demo scaduto'); }
  if (nonce && payload.nonce !== nonce) { throw new Error('nonce demo non corrispondente'); }
  return { sub: payload.sub, email: payload.email, name: payload.name };
}

/* ---- demo provider (authorize / token) ---------------------------------- */
export function demoAuthorize(params, expectedRedirect, store) {
  if (params.client_id !== DEMO.clientId) { return { ok: false, error: 'client_id demo non valido' }; }
  if (params.redirect_uri !== expectedRedirect) { return { ok: false, error: 'redirect_uri demo non valido' }; }
  if (params.response_type !== 'code') { return { ok: false, error: 'response_type non supportato' }; }
  if (!params.code_challenge || params.code_challenge_method !== 'S256') {
    return { ok: false, error: 'PKCE richiesto' };
  }
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(params.email || '')) ? String(params.email) : null;
  const code = randHex(24);
  store.putDemoCode(code, params.state, params.nonce || '', email || DEMO.defaultEmail, params.code_challenge);
  return { ok: true, code, state: params.state, email: email || DEMO.defaultEmail };
}

export function demoToken(params, secret, store) {
  if (params.grant_type !== 'authorization_code') { return { ok: false, error: 'grant_type non supportato' }; }
  if (params.client_id !== DEMO.clientId) { return { ok: false, error: 'client_id demo non valido' }; }
  const row = store.takeDemoCode(params.code);
  if (!row) { return { ok: false, error: 'code demo non valido o scaduto' }; }
  if (s256(params.code_verifier || '') !== row.challenge) { return { ok: false, error: 'PKCE verifier non corrispondente' }; }
  const sub = 'demo-' + crypto.createHash('sha256').update(row.email).digest('hex').slice(0, 16);
  const idToken = demoSign({
    iss: DEMO.issuer, aud: DEMO.clientId, sub,
    email: row.email, name: row.email.split('@')[0],
    nonce: row.nonce,
    iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 600
  }, secret);
  return { ok: true, id_token: idToken };
}

/* ---- code exchange + user resolution ------------------------------------ */
export async function completeLogin(provider, code, state, preAuthCookie, store, config, baseUrl) {
  const req = store.takeAuthReq(state);
  if (!req || req.provider !== provider) { return { ok: false, error: 'state non valido o scaduto' }; }
  const boundState = verifyPreAuth(preAuthCookie, config.secret);
  if (boundState !== state) { return { ok: false, error: 'state non legato a questo browser (possibile CSRF login)' }; }
  const redirectUri = baseUrl + '/auth/callback?provider=' + encodeURIComponent(provider);
  let claims;
  if (provider === 'google') {
    const r = await fetch(GOOGLE.token, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code, client_id: config.googleClientId, client_secret: config.googleClientSecret,
        code_verifier: req.verifier, redirect_uri: redirectUri
      }).toString(),
      signal: AbortSignal.timeout(10000)
    });
    if (!r.ok) { return { ok: false, error: 'scambio code fallito (' + r.status + ')' }; }
    const tok = await r.json();
    try {
      claims = await verifyGoogleIdToken(tok.id_token, config.googleClientId, req.nonce);
    } catch (e) {
      return { ok: false, error: 'id_token rifiutato: ' + e.message };
    }
  } else if (provider === 'demo') {
    const tok = demoToken({ grant_type: 'authorization_code', code, client_id: DEMO.clientId, code_verifier: req.verifier }, config.secret, store);
    if (!tok.ok) { return { ok: false, error: 'token demo rifiutato: ' + tok.error }; }
    try {
      claims = verifyDemoIdToken(tok.id_token, config.secret, req.nonce);
    } catch (e) {
      return { ok: false, error: 'id_token demo rifiutato: ' + e.message };
    }
  } else {
    return { ok: false, error: 'provider sconosciuto' };
  }
  const user = store.upsertUser(provider, claims.sub, claims.email, claims.name);
  return { ok: true, user };
}
