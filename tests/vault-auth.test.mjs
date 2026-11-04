import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequestPost } from '../functions/api/vault.js';
import { createSessionCookie } from '../functions/_shared/auth.js';

const origin = 'https://vault.example';
const googleVault = {
  version: 1,
  keyMode: 'google',
  kdf: 'SERVER-MANAGED-RANDOM-KEY',
  cipher: 'AES-GCM-256',
  salt: 'c2FsdA==',
  iv: 'aXY=',
  ciphertext: 'Y2lwaGVydGV4dA=='
};

class TestDatabase {
  constructor(users = {}) {
    this.users = new Map(Object.entries(users));
    this.keys = new Map();
  }

  prepare(sql) {
    const database = this;
    return {
      values: [],
      bind(...values) {
        this.values = values;
        return this;
      },
      async first() {
        const userId = this.values[0];
        if (sql.includes('FROM vault_google_keys')) {
          const key = database.keys.get(userId);
          return key ? { key_b64: key } : null;
        }
        if (sql.includes('FROM vault_users')) {
          return database.users.get(userId) ?? null;
        }
        return null;
      },
      async run() {
        if (sql.includes('CREATE TABLE IF NOT EXISTS vault_google_keys')) {
          return { meta: { changes: 0 } };
        }
        if (sql.includes('INSERT OR IGNORE INTO vault_google_keys')) {
          const [userId, key] = this.values;
          if (!database.keys.has(userId)) database.keys.set(userId, key);
          return { meta: { changes: 1 } };
        }
        if (sql.includes('INSERT OR IGNORE INTO vault_users')) {
          const [username, authHash, vaultJson, createdAt, updatedAt] = this.values;
          if (database.users.has(username)) return { meta: { changes: 0 } };
          database.users.set(username, {
            auth_hash: authHash,
            vault_json: vaultJson,
            created_at: createdAt,
            updated_at: updatedAt
          });
          return { meta: { changes: 1 } };
        }
        if (sql.includes('UPDATE vault_users') && sql.includes('auth_hash')) {
          const [authHash, vaultJson, revision, username, expectedRevision] = this.values;
          const current = database.users.get(username);
          if (!current || (expectedRevision && current.updated_at !== expectedRevision)) {
            return { meta: { changes: 0 } };
          }
          database.users.set(username, {
            ...current,
            auth_hash: authHash,
            vault_json: vaultJson,
            updated_at: revision
          });
          return { meta: { changes: 1 } };
        }
        if (sql.includes('UPDATE vault_users SET vault_json')) {
          const [vaultJson, revision, username, expectedRevision] = this.values;
          const current = database.users.get(username);
          if (!current || (expectedRevision && current.updated_at !== expectedRevision)) {
            return { meta: { changes: 0 } };
          }
          database.users.set(username, { ...current, vault_json: vaultJson, updated_at: revision });
          return { meta: { changes: 1 } };
        }
        if (sql.includes('INSERT INTO vault_usage') || sql.includes('UPDATE vault_usage') || sql.includes('INSERT OR REPLACE INTO vault_usage')) {
          return { meta: { changes: 1 } };
        }
        return { meta: { changes: 0 } };
      }
    };
  }

  async batch(statements) {
    return Promise.all(statements.map((statement) => statement.run()));
  }
}

function request(body, { cookie = '', requestOrigin = origin } = {}) {
  const headers = { 'content-type': 'application/json', origin: requestOrigin };
  if (cookie) headers.cookie = `av_session=${encodeURIComponent(cookie)}`;
  return new Request(`${origin}/api/vault`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });
}

async function responseBody(response) {
  return JSON.parse(await response.text());
}

test('Google-only actions reject unauthenticated callers', async () => {
  const response = await onRequestPost({
    request: request({ action: 'googleKey' }),
    env: { DB: new TestDatabase(), SESSION_SECRET: 'test-secret' }
  });
  assert.equal(response.status, 401);
});

test('Google-only actions reject cross-origin requests', async () => {
  const cookie = await createSessionCookie('owner@example.com', 'test-secret');
  const response = await onRequestPost({
    request: request({ action: 'googleKey' }, { cookie, requestOrigin: 'https://attacker.example' }),
    env: { DB: new TestDatabase(), SESSION_SECRET: 'test-secret' }
  });
  assert.equal(response.status, 403);
});

test('The LoginScout browser extension can use the signed-in Google vault', async () => {
  const cookie = await createSessionCookie('owner@example.com', 'test-secret');
  const env = { DB: new TestDatabase(), SESSION_SECRET: 'test-secret' };
  const allowed = await onRequestPost({
    request: request({ action: 'googleKey' }, { cookie, requestOrigin: 'chrome-extension://abcdefghijklmnopabcdefghijklmnop' }),
    env
  });
  assert.equal(allowed.status, 200);
  const lookalike = await onRequestPost({
    request: request({ action: 'googleKey' }, { cookie, requestOrigin: 'https://chrome-extension.attacker.example' }),
    env
  });
  assert.equal(lookalike.status, 403);
});

test('Google key is stable and scoped to the authenticated session email', async () => {
  const database = new TestDatabase();
  const cookie = await createSessionCookie('owner@example.com', 'test-secret');
  const env = { DB: database, SESSION_SECRET: 'test-secret' };
  const first = await onRequestPost({
    request: request({ action: 'googleKey', username: 'attacker@example.com' }, { cookie }),
    env
  });
  const second = await onRequestPost({
    request: request({ action: 'googleKey' }, { cookie }),
    env
  });
  const firstBody = await responseBody(first);
  const secondBody = await responseBody(second);

  assert.equal(first.status, 200);
  assert.equal(firstBody.key, secondBody.key);
  assert.equal(Buffer.from(firstBody.key, 'base64').length, 32);
  assert.equal(database.keys.has('owner@example.com'), true);
  assert.equal(database.keys.has('attacker@example.com'), false);
});

test('Google login uses the session while username login still requires its verifier', async () => {
  const database = new TestDatabase({
    'owner@example.com': {
      auth_hash: 'google-managed',
      vault_json: JSON.stringify(googleVault),
      updated_at: '2026-07-23T12:00:00.000Z'
    },
    alice: {
      auth_hash: 'a'.repeat(64),
      vault_json: JSON.stringify({ ...googleVault, keyMode: 'pin' }),
      updated_at: '2026-07-23T12:00:00.000Z'
    }
  });
  const env = { DB: database, SESSION_SECRET: 'test-secret' };
  const cookie = await createSessionCookie('owner@example.com', 'test-secret');

  const googleResponse = await onRequestPost({
    request: request(
      { action: 'login', username: 'alice', authHash: 'b'.repeat(64) },
      { cookie }
    ),
    env
  });
  const wrongPinResponse = await onRequestPost({
    request: request({ action: 'login', username: 'alice', authHash: 'b'.repeat(64) }),
    env
  });
  const correctPinResponse = await onRequestPost({
    request: request({ action: 'login', username: 'alice', authHash: 'a'.repeat(64) }),
    env
  });

  assert.equal(googleResponse.status, 200);
  assert.equal((await responseBody(googleResponse)).vault.keyMode, 'google');
  assert.equal(wrongPinResponse.status, 401);
  assert.equal(correctPinResponse.status, 200);
});

test('Google register and save use session authorization with revision checks', async () => {
  const database = new TestDatabase();
  const env = { DB: database, SESSION_SECRET: 'test-secret' };
  const cookie = await createSessionCookie('owner@example.com', 'test-secret');

  const registerResponse = await onRequestPost({
    request: request({ action: 'register', vault: googleVault, accountCount: 0 }, { cookie }),
    env
  });
  const registration = await responseBody(registerResponse);
  const saveResponse = await onRequestPost({
    request: request(
      {
        action: 'save',
        vault: { ...googleVault, ciphertext: 'bmV3' },
        accountCount: 0,
        baseRevision: registration.revision
      },
      { cookie }
    ),
    env
  });
  const missingRevisionResponse = await onRequestPost({
    request: request({ action: 'save', vault: googleVault, accountCount: 0 }, { cookie }),
    env
  });

  assert.equal(registerResponse.status, 200);
  assert.equal(saveResponse.status, 200);
  assert.equal(missingRevisionResponse.status, 409);
  assert.equal(database.users.get('owner@example.com').auth_hash, 'google-managed');
});

test('Legacy Google PIN vault can migrate once and rejects a second migration', async () => {
  const pinVault = {
    version: 1,
    salt: 'c2FsdA==',
    iv: 'aXY=',
    ciphertext: 'b2xk'
  };
  const database = new TestDatabase({
    'owner@example.com': {
      auth_hash: 'a'.repeat(64),
      vault_json: JSON.stringify(pinVault),
      updated_at: 'rev-1'
    }
  });
  const env = { DB: database, SESSION_SECRET: 'test-secret' };
  const cookie = await createSessionCookie('owner@example.com', 'test-secret');

  const migrate = await onRequestPost({
    request: request(
      {
        action: 'migrateGoogle',
        vault: googleVault,
        accountCount: 2,
        expectedRevision: 'rev-1'
      },
      { cookie }
    ),
    env
  });
  const again = await onRequestPost({
    request: request(
      {
        action: 'migrateGoogle',
        vault: googleVault,
        accountCount: 2,
        expectedRevision: (await responseBody(migrate)).revision
      },
      { cookie }
    ),
    env
  });

  assert.equal(migrate.status, 200);
  assert.equal(database.users.get('owner@example.com').auth_hash, 'google-managed');
  assert.equal(JSON.parse(database.users.get('owner@example.com').vault_json).keyMode, 'google');
  assert.equal(again.status, 409);
});

test('Forgot-PIN reset requires backup revision and only replaces legacy PIN Google vaults', async () => {
  const pinVault = {
    version: 1,
    salt: 'c2FsdA==',
    iv: 'aXY=',
    ciphertext: 'b2xk'
  };
  const database = new TestDatabase({
    'owner@example.com': {
      auth_hash: 'a'.repeat(64),
      vault_json: JSON.stringify(pinVault),
      updated_at: 'rev-1'
    }
  });
  const env = { DB: database, SESSION_SECRET: 'test-secret' };
  const cookie = await createSessionCookie('owner@example.com', 'test-secret');

  const reset = await onRequestPost({
    request: request(
      {
        action: 'resetGoogle',
        vault: googleVault,
        expectedRevision: 'rev-1',
        confirm: 'RESET_VAULT'
      },
      { cookie }
    ),
    env
  });
  assert.equal(reset.status, 200);
  assert.equal(database.users.get('owner@example.com').auth_hash, 'google-managed');

  const alreadyGoogle = await onRequestPost({
    request: request(
      {
        action: 'resetGoogle',
        vault: googleVault,
        expectedRevision: (await responseBody(reset)).revision,
        confirm: 'RESET_VAULT'
      },
      { cookie }
    ),
    env
  });
  assert.equal(alreadyGoogle.status, 409);
});

test('Username registration still requires a PIN verifier', async () => {
  const response = await onRequestPost({
    request: request({ action: 'register', username: 'alice', vault: googleVault }),
    env: { DB: new TestDatabase(), SESSION_SECRET: 'test-secret' }
  });
  assert.equal(response.status, 400);
});

test('PIN registration rejects email-shaped usernames and accepts plain ones', async () => {
  const pinVault = { salt: 'c2FsdA==', iv: 'aXY=', ciphertext: 'Ym9i' };
  const db = new TestDatabase();
  const env = { DB: db, SESSION_SECRET: 'test-secret' };

  for (const username of ['bob@example.com', 'hatchenberg@gmail.com', 'support@company.co']) {
    const rejected = await onRequestPost({
      request: request({ action: 'register', username, authHash: 'a'.repeat(64), vault: pinVault }),
      env
    });
    assert.equal(rejected.status, 400, username);
    assert.equal((await responseBody(rejected)).code, 'email_username');
    assert.equal(db.users.has(username), false);
  }

  const accepted = await onRequestPost({
    request: request({ action: 'register', username: 'bob', authHash: 'a'.repeat(64), vault: pinVault }),
    env
  });
  assert.equal(accepted.status, 200);
  assert.equal(db.users.has('bob'), true);
});

test('Existing PIN accounts with an email-shaped username can still sign in', async () => {
  const pinHash = 'a'.repeat(64);
  const env = {
    DB: new TestDatabase({
      'old@example.com': {
        auth_hash: pinHash,
        vault_json: JSON.stringify({ salt: 'c2FsdA==', iv: 'aXY=', ciphertext: 'b2xk' }),
        updated_at: 'rev-1'
      }
    }),
    SESSION_SECRET: 'test-secret'
  };
  const ok = await onRequestPost({
    request: request({ action: 'login', username: 'old@example.com', authHash: pinHash }),
    env
  });
  assert.equal(ok.status, 200);
});

test('Username PIN login succeeds for the owner and rejects a wrong PIN', async () => {
  const pinHash = 'a'.repeat(64);
  const pinVault = { salt: 'c2FsdA==', iv: 'aXY=', ciphertext: 'YWxpY2U=' };
  const env = {
    DB: new TestDatabase({
      alice: {
        auth_hash: pinHash,
        vault_json: JSON.stringify(pinVault),
        updated_at: 'rev-1'
      }
    }),
    SESSION_SECRET: 'test-secret'
  };

  const ok = await onRequestPost({
    request: request({ action: 'login', username: 'alice', authHash: pinHash }),
    env
  });
  const bad = await onRequestPost({
    request: request({ action: 'login', username: 'alice', authHash: 'b'.repeat(64) }),
    env
  });

  assert.equal(ok.status, 200);
  assert.equal((await responseBody(ok)).vault.ciphertext, 'YWxpY2U=');
  assert.equal(bad.status, 401);
});

test('Google session cannot load another user vault by spoofing username', async () => {
  const env = {
    DB: new TestDatabase({
      'owner@example.com': {
        auth_hash: 'google-managed',
        vault_json: JSON.stringify(googleVault),
        updated_at: 'rev-owner'
      },
      'victim@example.com': {
        auth_hash: 'google-managed',
        vault_json: JSON.stringify({ ...googleVault, ciphertext: 'dmljdGlt' }),
        updated_at: 'rev-victim'
      }
    }),
    SESSION_SECRET: 'test-secret'
  };
  const cookie = await createSessionCookie('owner@example.com', 'test-secret');
  const response = await onRequestPost({
    request: request({ action: 'login', username: 'victim@example.com' }, { cookie }),
    env
  });
  const body = await responseBody(response);
  assert.equal(response.status, 200);
  assert.equal(body.vault.ciphertext, googleVault.ciphertext);
  assert.notEqual(body.vault.ciphertext, 'dmljdGlt');
});

test('Google session cannot save over another user vault by spoofing username', async () => {
  const env = {
    DB: new TestDatabase({
      'owner@example.com': {
        auth_hash: 'google-managed',
        vault_json: JSON.stringify(googleVault),
        updated_at: 'rev-owner'
      },
      'victim@example.com': {
        auth_hash: 'google-managed',
        vault_json: JSON.stringify({ ...googleVault, ciphertext: 'dmljdGlt' }),
        updated_at: 'rev-victim'
      }
    }),
    SESSION_SECRET: 'test-secret'
  };
  const cookie = await createSessionCookie('owner@example.com', 'test-secret');
  const response = await onRequestPost({
    request: request(
      {
        action: 'save',
        username: 'victim@example.com',
        vault: { ...googleVault, ciphertext: 'YXR0YWNr' },
        accountCount: 1,
        baseRevision: 'rev-victim'
      },
      { cookie }
    ),
    env
  });

  assert.equal(response.status, 409);
  assert.equal(JSON.parse(env.DB.users.get('victim@example.com').vault_json).ciphertext, 'dmljdGlt');
  assert.equal(JSON.parse(env.DB.users.get('owner@example.com').vault_json).ciphertext, googleVault.ciphertext);
});
