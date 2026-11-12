/** Test setup for the AI connector: an in-memory D1 and a signed-in vault like the app stores it. */
import { createHash, randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

export const BASE = 'https://loginscout.com';
export const SECRET = 'test-session-secret';
export const USER = 'player@example.com';

export const b64url = (buf) => buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export function pkcePair() {
  const verifier = b64url(randomBytes(32));
  return { verifier, challenge: b64url(createHash('sha256').update(verifier).digest()) };
}

/** Minimal D1 over node:sqlite: prepare/bind/first/all/run and transactional batch. */
function d1(db) {
  const statement = (sql, args = []) => ({
    bind: (...next) => statement(sql, next),
    async first() {
      return db.prepare(sql).get(...args) ?? null;
    },
    async all() {
      return { results: db.prepare(sql).all(...args) };
    },
    async run() {
      const info = db.prepare(sql).run(...args);
      return { meta: { changes: Number(info.changes) } };
    }
  });
  return {
    prepare: (sql) => statement(sql),
    async batch(statements) {
      db.exec('BEGIN');
      try {
        const results = [];
        for (const item of statements) results.push(await item.run());
        db.exec('COMMIT');
        return results;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
  };
}

export function makeEnv() {
  const raw = new DatabaseSync(':memory:');
  const DB = d1(raw);
  DB.raw = raw;
  raw.exec(`
    CREATE TABLE IF NOT EXISTS vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL, vault_json TEXT NOT NULL, created_at TEXT, updated_at TEXT);
    CREATE TABLE IF NOT EXISTS vault_google_keys (user_id TEXT PRIMARY KEY, key_b64 TEXT NOT NULL, created_at TEXT, updated_at TEXT);
  `);
  return { DB, SESSION_SECRET: SECRET };
}

const b64 = (bytes) => Buffer.from(bytes).toString('base64');

/** A signed-in vault exactly as the app stores it: random key in D1, AES-GCM blob in vault_users. */
export async function seedVault(env, accounts, user = USER) {
  const keyBytes = randomBytes(32);
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  const iv = randomBytes(12);
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(JSON.stringify({ accounts, profile: { displayName: '', avatarUrl: '' } }))
  );
  const vault = {
    version: 1,
    keyMode: 'google',
    kdf: 'SERVER-MANAGED-RANDOM-KEY',
    cipher: 'AES-GCM-256',
    salt: b64(randomBytes(16)),
    iv: b64(iv),
    ciphertext: b64(new Uint8Array(ciphertext)),
    updatedAt: new Date().toISOString()
  };
  env.DB.raw.prepare('INSERT INTO vault_google_keys VALUES (?, ?, ?, ?)').run(user, b64(keyBytes), 'now', 'now');
  env.DB.raw.prepare('INSERT INTO vault_users VALUES (?, ?, ?, ?, ?)').run(user, '', JSON.stringify(vault), 'now', 'rev-1');
  return key;
}

/** Decrypts a user's stored vault with the key in vault_google_keys, the way the app does. */
export async function readVault(env, user = USER) {
  const keyRow = env.DB.raw.prepare('SELECT key_b64 FROM vault_google_keys WHERE user_id = ?').get(user);
  const key = await crypto.subtle.importKey('raw', Buffer.from(keyRow.key_b64, 'base64'), { name: 'AES-GCM' }, false, [
    'decrypt'
  ]);
  const row = env.DB.raw.prepare('SELECT vault_json FROM vault_users WHERE username = ?').get(user);
  const stored = JSON.parse(row.vault_json);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: Buffer.from(stored.iv, 'base64') },
    key,
    Buffer.from(stored.ciphertext, 'base64')
  );
  return { stored, payload: JSON.parse(new TextDecoder().decode(plain)) };
}
