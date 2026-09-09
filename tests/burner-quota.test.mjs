import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import {
  consumeBurnerBuy,
  getBurnerAccess,
  reconcileBurnerOrder
} from '../functions/_shared/burner-quota.js';
import { onRequestPost } from '../functions/api/phone/burner.js';

class D1TestDatabase {
  constructor() {
    this.database = new DatabaseSync(':memory:');
  }

  prepare(sql) {
    const database = this.database;
    let values = [];
    return {
      bind(...nextValues) {
        values = nextValues;
        return this;
      },
      async first() {
        return database.prepare(sql).get(...values) || null;
      },
      async run() {
        const result = database.prepare(sql).run(...values);
        return { meta: { changes: Number(result.changes || 0) } };
      }
    };
  }

  async batch(statements) {
    this.database.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      this.database.exec('COMMIT');
      return results;
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }
}

function testEnv() {
  return { DB: new D1TestDatabase(), FREE_PREMIUM_ALLOWLIST: 'burner-test' };
}

async function quota(env) {
  return getBurnerAccess(env, 'burner-test');
}

test('an unused canceled burner order refunds one monthly credit exactly once', async () => {
  const env = testEnv();
  const bought = await consumeBurnerBuy(env, 'burner-test', {
    orderId: '1001',
    product: 'google',
    country: 'usa',
    limit: 1
  });

  assert.equal(bought, true);
  assert.equal((await quota(env)).remaining, 0);

  // This deliberately has no prior tracked order: it models an existing user
  // whose old usage row needs to be reconciled after this fix is released.
  const first = await reconcileBurnerOrder(env, 'burner-test', {
    id: '1001',
    status: 'CANCELED',
    sms: []
  });
  const second = await reconcileBurnerOrder(env, 'burner-test', {
    id: '1001',
    status: 'CANCELED',
    sms: []
  });

  assert.deepEqual(first, { tracked: true, refunded: true });
  assert.deepEqual(second, { tracked: false, refunded: false });
  assert.equal((await quota(env)).remaining, 1);
  assert.equal((await quota(env)).used, 0);
});

test('a received SMS permanently prevents an unused-cancellation refund', async () => {
  const env = testEnv();
  await consumeBurnerBuy(env, 'burner-test', {
    orderId: '1002',
    product: 'discord',
    country: 'usa',
    limit: 1
  });
  await reconcileBurnerOrder(
    env,
    'burner-test',
    {
      id: '1002',
      status: 'RECEIVED',
      sms: [{ text: 'Your verification code is 123456' }],
      latestCode: '123456'
    },
    { trustedPurchase: true }
  );

  const canceled = await reconcileBurnerOrder(env, 'burner-test', {
    id: '1002',
    status: 'CANCELED',
    sms: []
  });

  assert.deepEqual(canceled, { tracked: true, refunded: false });
  assert.equal((await quota(env)).remaining, 0);
  assert.equal((await quota(env)).used, 1);
});

test('the cancellation API refunds only after the provider confirms cancellation', async () => {
  const env = { ...testEnv(), FIVESIM_API_KEY: 'test-key' };
  const username = 'burner-test';
  const authHash = 'a'.repeat(64);
  env.DB.database.exec(
    `CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
     INSERT INTO vault_users (username, auth_hash) VALUES ('${username}', '${authHash}');`
  );
  await consumeBurnerBuy(env, username, {
    orderId: '1003',
    product: 'google',
    country: 'usa',
    limit: 1
  });

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const path = new URL(url).pathname;
    if (path.endsWith('/check/1003')) {
      return Response.json({ id: 1003, status: 'PENDING', sms: [] });
    }
    if (path.endsWith('/cancel/1003')) {
      return Response.json({ message: 'Provider cancellation failed' }, { status: 502 });
    }
    throw new Error(`Unexpected provider request: ${path}`);
  };

  try {
    const failed = await onRequestPost({
      request: new Request('https://vault.example/api/phone/burner', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'cancel', id: '1003', username, authHash })
      }),
      env
    });

    assert.equal(failed.status, 502);
    assert.equal((await quota(env)).remaining, 0);

    globalThis.fetch = async (url) => {
      const path = new URL(url).pathname;
      if (path.endsWith('/check/1003')) {
        return Response.json({ id: 1003, status: 'PENDING', sms: [] });
      }
      if (path.endsWith('/cancel/1003')) {
        return Response.json({ id: 1003, status: 'CANCELED', sms: [] });
      }
      throw new Error(`Unexpected provider request: ${path}`);
    };

    const canceled = await onRequestPost({
      request: new Request('https://vault.example/api/phone/burner', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'cancel', id: '1003', username, authHash })
      }),
      env
    });
    const body = await canceled.json();

    assert.equal(canceled.status, 200);
    assert.equal(body.order.status, 'CANCELED');
    assert.equal(body.quota.remaining, 1);
    assert.equal((await quota(env)).remaining, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
