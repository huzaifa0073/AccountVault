import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { grantNumberCredits } from '../functions/_shared/admin-ops.js';
import {
  consumeBurnerBuy,
  consumeBurnerPurchase,
  getOwnedBurnerOrder,
  getBurnerAccess,
  reconcileBurnerOrder
} from '../functions/_shared/burner-quota.js';
import { extractCodeFromText, publicOrderView } from '../functions/_shared/fivesim.js';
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
      async all() {
        return { results: database.prepare(sql).all(...values) };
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

async function quota(env, userId = 'burner-test') {
  return getBurnerAccess(env, userId);
}

async function grantCredits(env, credits, userId = 'burner-test') {
  await getBurnerAccess(env, userId);
  return grantNumberCredits(env, userId, credits);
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
  assert.deepEqual(second, { tracked: true, refunded: false });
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

test('extra credits keep purchases available after monthly quota is used', async () => {
  const env = testEnv();
  await consumeBurnerBuy(env, 'burner-test', {
    orderId: '2001',
    product: 'google',
    country: 'usa',
    limit: 1
  });
  await grantCredits(env, 2);

  const access = await quota(env);
  assert.equal(access.remaining, 0);
  assert.equal(access.used, 1);
  assert.equal(access.extraCredits, 2);
  assert.equal(access.canBuy, true);
  assert.equal(access.reason, '');
});

test('burner purchases spend monthly quota before extra credits', async () => {
  const env = testEnv();
  await grantCredits(env, 2);

  const first = await consumeBurnerPurchase(env, 'burner-test', {
    orderId: '2101',
    product: 'google',
    country: 'usa',
    limit: 1
  });
  assert.deepEqual(first, { consumed: true, source: 'quota' });
  let access = await quota(env);
  assert.equal(access.remaining, 0);
  assert.equal(access.used, 1);
  assert.equal(access.extraCredits, 2);
  assert.equal(access.canBuy, true);

  const second = await consumeBurnerPurchase(env, 'burner-test', {
    orderId: '2102',
    product: 'telegram',
    country: 'usa',
    limit: 1
  });
  assert.deepEqual(second, { consumed: true, source: 'credit' });
  access = await quota(env);
  assert.equal(access.remaining, 0);
  assert.equal(access.used, 1);
  assert.equal(access.extraCredits, 1);
  assert.equal(access.canBuy, true);

  const third = await consumeBurnerPurchase(env, 'burner-test', {
    orderId: '2103',
    product: 'discord',
    country: 'usa',
    limit: 1
  });
  assert.deepEqual(third, { consumed: true, source: 'credit' });
  access = await quota(env);
  assert.equal(access.extraCredits, 0);
  assert.equal(access.canBuy, false);

  const fourth = await consumeBurnerPurchase(env, 'burner-test', {
    orderId: '2104',
    product: 'whatsapp',
    country: 'usa',
    limit: 1
  });
  assert.deepEqual(fourth, { consumed: false, source: '' });
});

test('unused cancel of an extra-credit order refunds the credit once and leaves monthly quota unchanged', async () => {
  const env = testEnv();
  await consumeBurnerBuy(env, 'burner-test', {
    orderId: '2201',
    product: 'google',
    country: 'usa',
    limit: 1
  });
  await grantCredits(env, 2);
  const purchase = await consumeBurnerPurchase(env, 'burner-test', {
    orderId: '2202',
    product: 'telegram',
    country: 'usa',
    limit: 1
  });
  assert.equal(purchase.source, 'credit');

  const first = await reconcileBurnerOrder(
    env,
    'burner-test',
    { id: '2202', status: 'CANCELED', sms: [] },
    { trustedPurchase: true, spendSource: 'credit' }
  );
  const second = await reconcileBurnerOrder(env, 'burner-test', {
    id: '2202',
    status: 'CANCELED',
    sms: []
  });
  const access = await quota(env);

  assert.deepEqual(first, { tracked: true, refunded: true });
  assert.deepEqual(second, { tracked: true, refunded: false });
  assert.equal(access.remaining, 0);
  assert.equal(access.used, 1);
  assert.equal(access.extraCredits, 2);
});

test('a received SMS permanently prevents an extra-credit refund', async () => {
  const env = testEnv();
  await consumeBurnerBuy(env, 'burner-test', {
    orderId: '2301',
    product: 'google',
    country: 'usa',
    limit: 1
  });
  await grantCredits(env, 1);
  await consumeBurnerPurchase(env, 'burner-test', {
    orderId: '2302',
    product: 'telegram',
    country: 'usa',
    limit: 1
  });
  await reconcileBurnerOrder(
    env,
    'burner-test',
    {
      id: '2302',
      status: 'RECEIVED',
      sms: [{ text: 'Your verification code is 654321' }],
      latestCode: '654321'
    },
    { trustedPurchase: true, spendSource: 'credit' }
  );

  const canceled = await reconcileBurnerOrder(env, 'burner-test', {
    id: '2302',
    status: 'CANCELED',
    sms: []
  });
  const access = await quota(env);

  assert.deepEqual(canceled, { tracked: true, refunded: false });
  assert.equal(access.remaining, 0);
  assert.equal(access.used, 1);
  assert.equal(access.extraCredits, 0);
});

test('admin-granted number credits are the same balance the user burner page reads', async () => {
  const env = {
    ...testEnv(),
    FREE_PREMIUM_ALLOWLIST: 'burner-test,loginscout3@gmail.com'
  };
  await getBurnerAccess(env, 'loginscout3@gmail.com');
  const grant = await grantNumberCredits(env, 'LoginScout3@gmail.com', 2);

  const access = await getBurnerAccess(env, 'loginscout3@gmail.com');
  assert.equal(grant.userId, 'loginscout3@gmail.com');
  assert.equal(grant.balance, 2);
  assert.equal(access.extraCredits, 2);
  assert.equal(access.remaining, 1);
  assert.equal(access.canBuy, true);
});

test('the cancellation API refunds extra credits after the provider confirms cancellation', async () => {
  const env = { ...testEnv(), FIVESIM_API_KEY: 'test-key' };
  const username = 'burner-test';
  const authHash = 'a'.repeat(64);
  env.DB.database.exec(
    `CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
     INSERT INTO vault_users (username, auth_hash) VALUES ('${username}', '${authHash}');`
  );
  await consumeBurnerBuy(env, username, {
    orderId: '2401',
    product: 'google',
    country: 'usa',
    limit: 1
  });
  await grantCredits(env, 2);
  const purchase = await consumeBurnerPurchase(env, username, {
    orderId: '2402',
    product: 'telegram',
    country: 'usa',
    limit: 1
  });
  await reconcileBurnerOrder(
    env,
    username,
    { id: '2402', status: 'PENDING', sms: [] },
    { trustedPurchase: true, spendSource: purchase.source }
  );

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const path = new URL(url).pathname;
    if (path.endsWith('/check/2402') || path.endsWith('/cancel/2402')) {
      return Response.json({ id: 2402, status: 'CANCELED', sms: [] });
    }
    throw new Error(`Unexpected provider request: ${path}`);
  };

  try {
    const canceled = await onRequestPost({
      request: new Request('https://vault.example/api/phone/burner', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'cancel', id: '2402', username, authHash })
      }),
      env
    });
    const body = await canceled.json();
    const access = await quota(env);

    assert.equal(canceled.status, 200);
    assert.equal(body.order.status, 'CANCELED');
    assert.equal(body.quota.remaining, 0);
    assert.equal(body.quota.extraCredits, 2);
    assert.equal(access.used, 1);
    assert.equal(access.extraCredits, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('5sim responses preserve message text and normalize current and alternate SMS fields', () => {
  const standard = publicOrderView({
    id: 3001,
    status: 'RECEIVED',
    sms: [{ sender: 'Instagram', text: 'Your Instagram code is 482913' }]
  });
  assert.equal(standard.sms[0].text, 'Your Instagram code is 482913');
  assert.equal(standard.latestCode, '482913');
  assert.equal(standard.messagePending, false);

  const alternate = publicOrderView({
    order: {
      id: 3002,
      status: 'RECEIVED',
      messages: [{ from: 'Steam', body: 'Use AB12CD to verify your Steam account.' }]
    }
  });
  assert.equal(alternate.sms[0].sender, 'Steam');
  assert.equal(alternate.sms[0].text, 'Use AB12CD to verify your Steam account.');
  assert.equal(alternate.latestCode, 'AB12CD');

  const direct = publicOrderView({ id: 3003, status: 'RECEIVED', smsCode: '829134' });
  assert.equal(direct.sms[0].text, '829134');
  assert.equal(direct.latestCode, '829134');
  assert.equal(extractCodeFromText('Verification code: 1234'), '1234');
});

test('a payload-free provider status stays waiting until an SMS exists', () => {
  const order = publicOrderView({ id: 3101, status: 'RECEIVED', sms: [] });
  assert.deepEqual(order.sms, []);
  assert.equal(order.latestCode, '');
  assert.equal(order.providerStatus, 'RECEIVED');
  assert.equal(order.status, 'WAITING');
  assert.equal(order.messagePending, false);

  const pending = publicOrderView({ id: 3102, status: 'PENDING', sms: [] });
  assert.equal(pending.status, 'WAITING');
});

test('received SMS content persists and survives a later empty provider snapshot', async () => {
  const env = testEnv();
  await consumeBurnerBuy(env, 'burner-test', {
    orderId: '3201',
    product: 'instagram',
    country: 'usa',
    limit: 1
  });
  await reconcileBurnerOrder(env, 'burner-test', {
    id: '3201',
    status: 'RECEIVED',
    sms: [{ sender: 'Instagram', text: 'Code 456789', code: '456789' }],
    latestCode: '456789'
  });
  await reconcileBurnerOrder(env, 'burner-test', {
    id: '3201',
    status: 'RECEIVED',
    sms: []
  });

  const stored = await getOwnedBurnerOrder(env, 'burner-test', '3201');
  assert.equal(stored.smsReceived, true);
  assert.equal(stored.sms[0].text, 'Code 456789');
  assert.equal(stored.latestCode, '456789');
});

test('check API returns persisted SMS when a later 5sim response is received-but-empty', async () => {
  const env = { ...testEnv(), FIVESIM_API_KEY: 'test-key' };
  const username = 'burner-test';
  const authHash = 'b'.repeat(64);
  env.DB.database.exec(
    `CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
     INSERT INTO vault_users (username, auth_hash) VALUES ('${username}', '${authHash}');`
  );
  await consumeBurnerBuy(env, username, {
    orderId: '3301',
    product: 'instagram',
    country: 'usa',
    limit: 1
  });
  await reconcileBurnerOrder(env, username, {
    id: '3301',
    status: 'RECEIVED',
    sms: [{ text: 'Instagram verification code 778899', code: '778899' }],
    latestCode: '778899'
  });

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const path = new URL(url).pathname;
    if (path.endsWith('/check/3301')) {
      return Response.json({ id: 3301, status: 'RECEIVED', sms: [] });
    }
    throw new Error(`Unexpected provider request: ${path}`);
  };

  try {
    const response = await onRequestPost({
      request: new Request('https://vault.example/api/phone/burner', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'check', id: '3301', username, authHash })
      }),
      env
    });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.order.sms[0].text, 'Instagram verification code 778899');
    assert.equal(body.order.latestCode, '778899');
    assert.equal(body.order.messagePending, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('check API recovers an exact received SMS from 5sim activation history', async () => {
  const env = { ...testEnv(), FIVESIM_API_KEY: 'test-key' };
  const username = 'burner-test';
  const authHash = 'd'.repeat(64);
  env.DB.database.exec(
    `CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
     INSERT INTO vault_users (username, auth_hash) VALUES ('${username}', '${authHash}');`
  );
  await consumeBurnerBuy(env, username, {
    orderId: '1093351339',
    product: 'telegram',
    country: 'usa',
    limit: 1
  });

  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    const parsed = new URL(url);
    requests.push({ parsed, init });
    if (parsed.pathname.endsWith('/check/1093351339')) {
      return Response.json({ id: 1093351339, status: 'RECEIVED', sms: [] });
    }
    if (parsed.pathname.endsWith('/user/orders')) {
      return Response.json({
        Data: [
          { id: 1093351338, status: 'RECEIVED', sms: [{ text: 'Wrong code 111111' }] },
          {
            id: 1093351339,
            status: 'RECEIVED',
            sms: [{ sender: 'Telegram', text: 'Telegram code: 628194', code: '628194' }]
          }
        ]
      });
    }
    throw new Error(`Unexpected provider request: ${parsed.pathname}`);
  };

  try {
    const response = await onRequestPost({
      request: new Request('https://vault.example/api/phone/burner', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'check',
          id: '1093351339',
          username,
          authHash
        })
      }),
      env
    });
    const body = await response.json();
    const stored = await getOwnedBurnerOrder(env, username, '1093351339');

    assert.equal(response.status, 200);
    assert.equal(body.order.sms[0].text, 'Telegram code: 628194');
    assert.equal(body.order.latestCode, '628194');
    assert.equal(body.order.messagePending, false);
    assert.equal(stored.smsReceived, true);
    assert.equal(stored.latestCode, '628194');
    assert.equal(requests.some(({ parsed }) => parsed.pathname.endsWith('/user/orders')), true);
    assert.equal(requests.every(({ init }) => init.cf?.cacheTtl === 0 && !('cache' in init)), true);
    assert.equal(
      requests.every(({ init }) => init.headers['Cache-Control'] === 'no-cache, no-store'),
      true
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('check API never substitutes SMS from a different activation history order', async () => {
  const env = { ...testEnv(), FIVESIM_API_KEY: 'test-key' };
  const username = 'burner-test';
  const authHash = 'e'.repeat(64);
  env.DB.database.exec(
    `CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
     INSERT INTO vault_users (username, auth_hash) VALUES ('${username}', '${authHash}');`
  );
  await consumeBurnerBuy(env, username, {
    orderId: '3601',
    product: 'telegram',
    country: 'usa',
    limit: 1
  });

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const path = new URL(url).pathname;
    if (path.endsWith('/check/3601')) {
      return Response.json({ id: 3601, status: 'RECEIVED', sms: [] });
    }
    if (path.endsWith('/user/orders')) {
      return Response.json({
        data: [{ id: 3602, status: 'RECEIVED', sms: [{ text: 'Do not expose 445566' }] }]
      });
    }
    throw new Error(`Unexpected provider request: ${path}`);
  };

  try {
    const response = await onRequestPost({
      request: new Request('https://vault.example/api/phone/burner', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'check', id: '3601', username, authHash })
      }),
      env
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body.order.sms, []);
    assert.equal(body.order.latestCode, '');
    assert.equal(body.order.status, 'WAITING');
    assert.equal(body.order.messagePending, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('buy API maps a payload-free provider RECEIVED response to waiting', async () => {
  const env = { ...testEnv(), FIVESIM_API_KEY: 'test-key' };
  const username = 'burner-test';
  const authHash = 'd'.repeat(64);
  env.DB.database.exec(
    `CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
     INSERT INTO vault_users (username, auth_hash) VALUES ('${username}', '${authHash}');`
  );

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const path = new URL(url).pathname;
    if (path.endsWith('/buy/activation/canada/any/discord')) {
      return Response.json({
        id: 3801,
        phone: '+15485809381',
        product: 'discord',
        country: 'canada',
        price: 0.07,
        status: 'RECEIVED',
        expires: '2099-01-01T00:00:00.000Z',
        sms: []
      });
    }
    throw new Error(`Unexpected provider request: ${path}`);
  };

  try {
    const response = await onRequestPost({
      request: new Request('https://vault.example/api/phone/burner', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'buy',
          country: 'canada',
          operator: 'any',
          product: 'discord',
          username,
          authHash
        })
      }),
      env
    });
    const body = await response.json();
    const stored = await getOwnedBurnerOrder(env, username, '3801');

    assert.equal(response.status, 200);
    assert.equal(body.order.status, 'WAITING');
    assert.equal(body.order.providerStatus, 'RECEIVED');
    assert.equal(body.order.sms.length, 0);
    assert.equal(stored.status, 'WAITING');
    assert.equal((await quota(env, username)).remaining, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('concurrent buys make only one provider purchase request', async () => {
  const env = { ...testEnv(), FIVESIM_API_KEY: 'test-key' };
  const username = 'burner-test';
  const authHash = 'e'.repeat(64);
  env.DB.database.exec(
    `CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
     INSERT INTO vault_users (username, auth_hash) VALUES ('${username}', '${authHash}');`
  );

  const originalFetch = globalThis.fetch;
  let buyCalls = 0;
  let resolveBuy;
  globalThis.fetch = async (url) => {
    const path = new URL(url).pathname;
    if (!path.endsWith('/buy/activation/usa/any/telegram')) {
      throw new Error(`Unexpected provider request: ${path}`);
    }
    buyCalls += 1;
    return new Promise((resolve) => {
      resolveBuy = () =>
        resolve(
          Response.json({
            id: 3901,
            phone: '+15015550100',
            product: 'telegram',
            country: 'usa',
            status: 'PENDING',
            sms: []
          })
        );
    });
  };

  const request = () =>
    new Request('https://vault.example/api/phone/burner', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'buy', country: 'usa', operator: 'any', product: 'telegram', username, authHash })
    });

  try {
    const first = onRequestPost({ request: request(), env });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const second = await onRequestPost({ request: request(), env });
    const secondBody = await second.json();
    resolveBuy();
    const firstResponse = await first;

    assert.equal(firstResponse.status, 200);
    assert.equal(second.status, 409);
    assert.equal(secondBody.code, 'purchase_in_progress');
    assert.equal(buyCalls, 1);
    assert.equal((await quota(env, username)).remaining, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('check API recovers SMS after a received activation later becomes timeout', async () => {
  const env = { ...testEnv(), FIVESIM_API_KEY: 'test-key' };
  const username = 'burner-test';
  const authHash = 'f'.repeat(64);
  env.DB.database.exec(
    `CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
     INSERT INTO vault_users (username, auth_hash) VALUES ('${username}', '${authHash}');`
  );
  await consumeBurnerBuy(env, username, {
    orderId: '3701',
    product: 'telegram',
    country: 'usa',
    limit: 1
  });

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const path = new URL(url).pathname;
    if (path.endsWith('/check/3701')) {
      return Response.json({ id: 3701, status: 'TIMEOUT', sms: [] });
    }
    if (path.endsWith('/user/orders')) {
      return Response.json({
        Data: [
          {
            id: 3701,
            status: 'TIMEOUT',
            sms: [{ sender: 'Telegram', text: 'Your login code is 903177' }]
          }
        ]
      });
    }
    throw new Error(`Unexpected provider request: ${path}`);
  };

  try {
    const response = await onRequestPost({
      request: new Request('https://vault.example/api/phone/burner', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'check', id: '3701', username, authHash })
      }),
      env
    });
    const body = await response.json();
    const stored = await getOwnedBurnerOrder(env, username, '3701');

    assert.equal(response.status, 200);
    assert.equal(body.order.status, 'TIMEOUT');
    assert.equal(body.order.latestCode, '903177');
    assert.equal(body.order.sms[0].text, 'Your login code is 903177');
    assert.equal(stored.smsReceived, true);
    assert.equal(stored.latestCode, '903177');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('check API rejects another user order before contacting 5sim', async () => {
  const env = {
    ...testEnv(),
    FIVESIM_API_KEY: 'test-key',
    FREE_PREMIUM_ALLOWLIST: 'burner-owner,burner-other'
  };
  const authHash = 'c'.repeat(64);
  env.DB.database.exec(
    `CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
     INSERT INTO vault_users (username, auth_hash) VALUES
       ('burner-owner', '${authHash}'),
       ('burner-other', '${authHash}');`
  );
  await consumeBurnerBuy(env, 'burner-owner', {
    orderId: '3401',
    product: 'steam',
    country: 'usa',
    limit: 1
  });
  await reconcileBurnerOrder(
    env,
    'burner-owner',
    { id: '3401', status: 'PENDING', sms: [] },
    { trustedPurchase: true }
  );

  const originalFetch = globalThis.fetch;
  let providerCalled = false;
  globalThis.fetch = async () => {
    providerCalled = true;
    throw new Error('Provider must not be called');
  };

  try {
    const response = await onRequestPost({
      request: new Request('https://vault.example/api/phone/burner', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'check',
          id: '3401',
          username: 'burner-other',
          authHash
        })
      }),
      env
    });
    const body = await response.json();
    assert.equal(response.status, 404);
    assert.equal(body.error, 'We couldn’t find this number on your account.');
    assert.equal(providerCalled, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('burner check requires authentication', async () => {
  const env = { ...testEnv(), FIVESIM_API_KEY: 'test-key' };
  const response = await onRequestPost({
    request: new Request('https://vault.example/api/phone/burner', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'check', id: '3501' })
    }),
    env
  });
  assert.equal(response.status, 401);
});

test('SMS checks ignore failed inventory and preserve balances on provider failure', async () => {
  const env = { ...testEnv(), FIVESIM_API_KEY: 'test-key' };
  const authHash = 'c'.repeat(64);
  env.DB.database.exec(`CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
    INSERT INTO vault_users VALUES ('burner-test', '${authHash}');`);
  await consumeBurnerBuy(env, 'burner-test', {orderId:'98765', limit:1});
  await reconcileBurnerOrder(env, 'burner-test', {id:'98765',status:'WAITING',sms:[]});
  await grantCredits(env, 1);
  const before = await quota(env);
  const originalFetch = globalThis.fetch;
  const paths = [];
  let failSms = false;
  globalThis.fetch = async (url) => {
    const path = new URL(url).pathname;
    paths.push(path);
    if (path.includes('/guest/')) return new Response('unavailable', {status:503});
    if (failSms) throw new Error('Provider timeout');
    if (path.endsWith('/user/orders')) return Response.json({Data:[]});
    if (path.includes('/user/sms/inbox/')) return new Response('not an activation inbox', { status: 400 });
    assert.equal(path, '/v1/user/check/98765');
    return Response.json({id:98765,status:'PENDING',sms:[]});
  };
  const call = async (action) => onRequestPost({env,request:new Request('https://local.test/api/phone/burner',{
    method:'POST', body:JSON.stringify({action,id:'98765',country:'usa',username:'burner-test',authHash})
  })});
  try {
    assert.equal((await call('products')).status,503);
    paths.length = 0;
    const checked = await call('check');
    assert.equal(checked.status,200);
    assert.equal((await checked.json()).order.status,'WAITING');
    assert.deepEqual(paths, ['/v1/user/check/98765','/v1/user/orders','/v1/user/sms/inbox/98765']);
    failSms = true;
    const failed = await call('check');
    assert.equal(failed.status,502);
    assert.match((await failed.json()).error,/check for a code/);
    const after = await quota(env);
    assert.equal(after.extraCredits,before.extraCredits);
    assert.equal(after.used,before.used);
    assert.equal((await getOwnedBurnerOrder(env,'burner-test','98765')).status,'WAITING');
  } finally { globalThis.fetch = originalFetch; }
});

async function burnerCall(env, action, payload = {}) {
  const response = await onRequestPost({
    request: new Request('https://vault.example/api/phone/burner', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, username: 'burner-test', authHash: 'a'.repeat(64), ...payload })
    }),
    env
  });
  return { status: response.status, body: await response.json() };
}

function signedInEnv() {
  const env = { ...testEnv(), FIVESIM_API_KEY: 'test-key' };
  env.DB.database.exec(
    `CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
     INSERT INTO vault_users (username, auth_hash) VALUES ('burner-test', '${'a'.repeat(64)}');`
  );
  return env;
}

async function withProvider(routes, run) {
  const originalFetch = globalThis.fetch;
  const paths = [];
  globalThis.fetch = async (url) => {
    const path = new URL(url).pathname;
    paths.push(path);
    for (const [suffix, reply] of routes) if (path.endsWith(suffix)) return reply();
    return Response.json([]);
  };
  try {
    return await run(paths);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test('canceling after a code arrived explains it and returns the code instead of an error', async () => {
  const env = signedInEnv();
  await consumeBurnerBuy(env, 'burner-test', { orderId: '5001', product: 'manus', country: 'usa', limit: 1 });
  await withProvider(
    [['/check/5001', () => Response.json({ id: 5001, status: 'RECEIVED', sms: [{ text: 'Your Manus verification code is: 922780.', code: '922780' }] })]],
    async (paths) => {
      const { status, body } = await burnerCall(env, 'cancel', { id: '5001' });
      assert.equal(status, 409);
      assert.equal(body.code, 'order_has_sms');
      assert.equal(body.error, 'This number already got a code, so it can’t be canceled.');
      assert.equal(body.order.latestCode, '922780');
      assert.ok(!paths.some((path) => path.includes('/cancel/')), 'no cancel request is sent to 5sim');
    }
  );
  assert.equal((await getBurnerAccess(env, 'burner-test')).remaining, 0, 'a used number is not refunded');
});

test('5sim’s raw cancel error is translated when a code lands mid-cancel', async () => {
  const env = signedInEnv();
  await consumeBurnerBuy(env, 'burner-test', { orderId: '5002', product: 'discord', country: 'usa', limit: 1 });
  await withProvider(
    [
      ['/check/5002', () => Response.json({ id: 5002, status: 'PENDING', sms: [] })],
      ['/cancel/5002', () => new Response('order has sms', { status: 400 })]
    ],
    async () => {
      const { status, body } = await burnerCall(env, 'cancel', { id: '5002' });
      assert.equal(status, 409);
      assert.equal(body.code, 'order_has_sms');
      assert.doesNotMatch(body.error, /order has sms/);
    }
  );
});

test('a successful cancel says what was refunded', async () => {
  const env = signedInEnv();
  await consumeBurnerBuy(env, 'burner-test', { orderId: '5003', product: 'discord', country: 'usa', limit: 1 });
  await withProvider(
    [
      ['/check/5003', () => Response.json({ id: 5003, status: 'PENDING', sms: [] })],
      ['/cancel/5003', () => Response.json({ id: 5003, status: 'CANCELED', sms: [] })]
    ],
    async () => {
      const { status, body } = await burnerCall(env, 'cancel', { id: '5003' });
      assert.equal(status, 200);
      assert.deepEqual(body.refund, { refunded: true, source: 'quota', pending: false });
      assert.equal(body.quota.remaining, 1);
    }
  );
});

test('buy and finish failures use plain-language messages, never 5sim’s wording', async () => {
  const env = signedInEnv();
  const cases = [
    ['no free phones', 409, 'no_numbers', /No numbers are available/],
    ['not enough user balance', 503, 'provider_unavailable', /temporarily unavailable/],
    ['bad country', 400, 'bad_selection', /isn’t offered in that country/],
    ['something new from 5sim', 502, 'buy_failed', /temporarily unavailable/]
  ];
  for (const [providerText, expectedStatus, expectedCode, expectedMessage] of cases) {
    await withProvider([['/buy/activation/usa/any/discord', () => new Response(providerText, { status: 400 })]], async () => {
      const { status, body } = await burnerCall(env, 'buy', { country: 'usa', operator: 'any', product: 'discord' });
      assert.equal(status, expectedStatus, providerText);
      assert.equal(body.code, expectedCode, providerText);
      assert.match(body.error, expectedMessage, providerText);
      assert.ok(!body.error.includes(providerText), `raw 5sim text leaked: ${providerText}`);
    });
  }
  assert.equal((await getBurnerAccess(env, 'burner-test')).used, 0, 'failed buys never use the monthly number');

  await consumeBurnerBuy(env, 'burner-test', { orderId: '5004', product: 'discord', country: 'usa', limit: 1 });
  await withProvider([['/finish/5004', () => new Response('order no sms', { status: 400 })]], async () => {
    const { status, body } = await burnerCall(env, 'finish', { id: '5004' });
    assert.equal(status, 409);
    assert.equal(body.code, 'order_no_sms');
    assert.match(body.error, /Cancel the number instead/);
  });
});

test('bought and checked numbers say how they were paid for, so Cancel can explain the refund', async () => {
  const env = signedInEnv();
  const activation = { id: 6001, phone: '+12526815278', product: 'discord', country: 'usa', status: 'PENDING', price: 0.15, expires: new Date(Date.now() + 15 * 60e3).toISOString(), sms: [] };
  await withProvider(
    [
      ['/buy/activation/usa/any/discord', () => Response.json(activation)],
      ['/check/6001', () => Response.json(activation)]
    ],
    async () => {
      const bought = await burnerCall(env, 'buy', { country: 'usa', operator: 'any', product: 'discord' });
      assert.equal(bought.status, 200);
      assert.equal(bought.body.order.spendSource, 'quota');
      const checked = await burnerCall(env, 'check', { id: '6001' });
      assert.equal(checked.status, 200);
      assert.equal(checked.body.order.spendSource, 'quota');
    }
  );
});

test('a number that times out without a code refunds the monthly number once', async () => {
  const env = signedInEnv();
  await consumeBurnerBuy(env, 'burner-test', { orderId: '7001', product: 'discord', country: 'usa', limit: 1 });
  await reconcileBurnerOrder(env, 'burner-test', { id: '7001', status: 'WAITING', sms: [] });
  assert.equal((await getBurnerAccess(env, 'burner-test')).remaining, 0);

  await withProvider([['/check/7001', () => Response.json({ id: 7001, status: 'TIMEOUT', sms: [] })]], async () => {
    const first = await burnerCall(env, 'check', { id: '7001' });
    assert.equal(first.status, 200);
    assert.equal(first.body.order.status, 'TIMEOUT');
    assert.deepEqual(first.body.refund, { refunded: true, source: 'quota' });
    assert.equal(first.body.quota.remaining, 1);

    const again = await burnerCall(env, 'check', { id: '7001' });
    assert.equal(again.body.refund, undefined, 'checking again never refunds twice');
    assert.equal(again.body.quota.remaining, 1);
  });
});

test('a timed-out number bought with a credit returns the credit', async () => {
  const env = signedInEnv();
  await getBurnerAccess(env, 'burner-test');
  await grantNumberCredits(env, 'burner-test', 1);
  const purchase = await consumeBurnerPurchase(env, 'burner-test', { orderId: '7002', product: 'discord', country: 'usa', limit: 0 });
  assert.equal(purchase.source, 'credit');
  await reconcileBurnerOrder(env, 'burner-test', { id: '7002', status: 'WAITING', sms: [] }, { trustedPurchase: true, spendSource: 'credit' });
  assert.equal((await getBurnerAccess(env, 'burner-test')).extraCredits, 0);

  const outcome = await reconcileBurnerOrder(env, 'burner-test', { id: '7002', status: 'TIMEOUT', sms: [] });
  assert.equal(outcome.refunded, true);
  assert.equal((await getBurnerAccess(env, 'burner-test')).extraCredits, 1);
});

test('a timed-out number whose code shows up in 5sim history is not refunded', async () => {
  const env = signedInEnv();
  await consumeBurnerBuy(env, 'burner-test', { orderId: '7003', product: 'telegram', country: 'usa', limit: 1 });
  await reconcileBurnerOrder(env, 'burner-test', { id: '7003', status: 'WAITING', sms: [] });
  await withProvider(
    [
      ['/check/7003', () => Response.json({ id: 7003, status: 'TIMEOUT', sms: [] })],
      ['/user/orders', () => Response.json({ Data: [{ id: 7003, status: 'TIMEOUT', sms: [{ sender: 'Telegram', text: 'Your login code is 903177' }] }] })]
    ],
    async () => {
      const { status, body } = await burnerCall(env, 'check', { id: '7003' });
      assert.equal(status, 200);
      assert.equal(body.order.latestCode, '903177');
      assert.equal(body.refund, undefined);
    }
  );
  assert.equal((await getBurnerAccess(env, 'burner-test')).remaining, 0);
});

test('opening the page refunds numbers that closed without a code while nobody was watching', async () => {
  const env = signedInEnv();
  await consumeBurnerBuy(env, 'burner-test', { orderId: '7004', product: 'discord', country: 'usa', limit: 1 });
  await reconcileBurnerOrder(env, 'burner-test', { id: '7004', status: 'WAITING', sms: [] });
  // Bought 40 minutes ago: 5sim numbers last at most 20.
  const longAgo = new Date(Date.now() - 40 * 60_000).toISOString();
  env.DB.database.prepare('UPDATE burner_orders SET created_at = ? WHERE order_id = ?').run(longAgo, '7004');

  await withProvider([['/check/7004', () => Response.json({ id: 7004, status: 'TIMEOUT', sms: [] })]], async (paths) => {
    const { status, body } = await burnerCall(env, 'bootstrap', { country: 'usa', operator: 'any' });
    assert.equal(status, 200);
    assert.deepEqual(body.refunds, [{ orderId: '7004', source: 'quota' }]);
    assert.equal(body.quota.remaining, 1);
    assert.ok(paths.includes('/v1/user/check/7004'));

    const reopened = await burnerCall(env, 'bootstrap', { country: 'usa', operator: 'any' });
    assert.equal(reopened.body.refunds, undefined, 'a refunded number is not looked up again');
  });
});

test('numbers still inside their 20 minutes are not looked up on page load', async () => {
  const env = signedInEnv();
  await consumeBurnerBuy(env, 'burner-test', { orderId: '7005', product: 'discord', country: 'usa', limit: 1 });
  await reconcileBurnerOrder(env, 'burner-test', { id: '7005', status: 'WAITING', sms: [] });
  await withProvider([], async (paths) => {
    const { body } = await burnerCall(env, 'bootstrap', { country: 'usa', operator: 'any' });
    assert.equal(body.refunds, undefined);
    assert.ok(!paths.some((path) => path.includes('/user/check/')));
  });
});
