/* ============================================================================
 * store.mjs — node:sqlite persistence (cycle 004, D2). Prepared statements
 * only (AC-218). WAL + serialized writes (C11). All timestamps are ms epoch.
 * ========================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function openStore(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider TEXT NOT NULL,
      subject TEXT NOT NULL,
      email TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      UNIQUE(provider, subject)
    );
    CREATE TABLE IF NOT EXISTS charts (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      y INTEGER NOT NULL, m INTEGER NOT NULL, d INTEGER NOT NULL,
      h INTEGER, mi INTEGER NOT NULL,
      lat REAL NOT NULL, lon REAL NOT NULL, tz TEXT NOT NULL,
      place TEXT,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      sid TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS auth_reqs (
      state TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      verifier TEXT NOT NULL,
      nonce TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS demo_codes (
      code TEXT PRIMARY KEY,
      state TEXT NOT NULL,
      nonce TEXT NOT NULL,
      email TEXT NOT NULL,
      challenge TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );
  `);

  const now = () => Date.now();

  const stmts = {
    upsertUser: db.prepare(`INSERT INTO users (provider, subject, email, name, created_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(provider, subject) DO UPDATE SET email = excluded.email, name = excluded.name
      RETURNING id, provider, subject, email, name, created_at`),
    getUser: db.prepare('SELECT id, provider, subject, email, name, created_at FROM users WHERE id = ?'),
    putChart: db.prepare(`INSERT INTO charts (user_id, y, m, d, h, mi, lat, lon, tz, place, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET y = excluded.y, m = excluded.m, d = excluded.d,
        h = excluded.h, mi = excluded.mi, lat = excluded.lat, lon = excluded.lon,
        tz = excluded.tz, place = excluded.place, updated_at = excluded.updated_at`),
    getChart: db.prepare('SELECT user_id, y, m, d, h, mi, lat, lon, tz, place, updated_at FROM charts WHERE user_id = ?'),
    delUser: db.prepare('DELETE FROM users WHERE id = ?'),
    insSession: db.prepare('INSERT INTO sessions (sid, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'),
    getSession: db.prepare('SELECT sid, user_id, expires_at FROM sessions WHERE sid = ?'),
    delSession: db.prepare('DELETE FROM sessions WHERE sid = ?'),
    purgeSessions: db.prepare('DELETE FROM sessions WHERE expires_at < ?'),
    insAuthReq: db.prepare('INSERT INTO auth_reqs (state, provider, verifier, nonce, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)'),
    getAuthReq: db.prepare('SELECT state, provider, verifier, nonce, expires_at FROM auth_reqs WHERE state = ?'),
    delAuthReq: db.prepare('DELETE FROM auth_reqs WHERE state = ?'),
    purgeAuthReqs: db.prepare('DELETE FROM auth_reqs WHERE expires_at < ?'),
    insDemoCode: db.prepare('INSERT INTO demo_codes (code, state, nonce, email, challenge, expires_at) VALUES (?, ?, ?, ?, ?, ?)'),
    getDemoCode: db.prepare('SELECT code, state, nonce, email, challenge, expires_at FROM demo_codes WHERE code = ?'),
    delDemoCode: db.prepare('DELETE FROM demo_codes WHERE code = ?'),
    purgeDemoCodes: db.prepare('DELETE FROM demo_codes WHERE expires_at < ?')
  };

  return {
    close() { db.close(); },
    upsertUser(provider, subject, email, name) {
      return stmts.upsertUser.get(provider, subject, String(email).slice(0, 190), String(name).slice(0, 190), now());
    },
    getUser(id) { const u = stmts.getUser.get(id); return u || null; },
    putChart(userId, rec) {
      stmts.putChart.run(userId, rec.y, rec.m, rec.d, rec.h === null || rec.h === undefined ? null : rec.h,
        rec.mi || 0, rec.lat, rec.lon, rec.tz, rec.place || null, now());
    },
    getChart(userId) {
      const c = stmts.getChart.get(userId);
      if (!c) { return null; }
      return { y: c.y, m: c.m, d: c.d, h: c.h, mi: c.mi, lat: c.lat, lon: c.lon, tz: c.tz, place: c.place || undefined };
    },
    deleteAccount(userId) { stmts.delUser.run(userId); },  /* ON DELETE CASCADE removes charts+sessions */
    createSession(userId, ttlMs) {
      const sid = cryptoSid();
      stmts.insSession.run(sid, userId, now(), now() + ttlMs);
      return sid;
    },
    sessionUser(sid) {
      if (typeof sid !== 'string' || sid.length > 128) { return null; }
      const s = stmts.getSession.get(sid);
      if (!s || s.expires_at < now()) { return null; }
      const u = stmts.getUser.get(s.user_id);
      return u || null;
    },
    deleteSession(sid) { stmts.delSession.run(sid); },
    putAuthReq(state, provider, verifier, nonce) {
      stmts.delAuthReq.run(state);
      stmts.insAuthReq.run(state, provider, verifier, nonce, now(), now() + 10 * 60 * 1000);
    },
    takeAuthReq(state) {
      const r = stmts.getAuthReq.get(state);
      if (r) { stmts.delAuthReq.run(state); }
      return (r && r.expires_at >= now()) ? r : null;
    },
    putDemoCode(code, state, nonce, email, challenge) {
      stmts.insDemoCode.run(code, state, nonce, email, challenge, now() + 60 * 1000);
    },
    takeDemoCode(code) {
      const r = stmts.getDemoCode.get(code);
      if (r) { stmts.delDemoCode.run(code); }
      return (r && r.expires_at >= now()) ? r : null;
    },
    purge() {
      stmts.purgeSessions.run(now());
      stmts.purgeAuthReqs.run(now());
      stmts.purgeDemoCodes.run(now());
    }
  };
}

function cryptoSid() {
  const b = new Uint8Array(48);
  globalThis.crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}
