import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import {
  buyAdminNumber,
  cancelAdminNumber,
  checkAdminNumber,
  ensureAdminOpsTables,
  getNumberCreditBalance,
  grantNumberCredits
} from '../functions/_shared/admin-ops.js';
import { loadActivationOrder, publicOrderView } from '../functions/_shared/fivesim.js';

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

function env() {
  return { DB: new D1TestDatabase(), FIVESIM_API_KEY: 'test-key' };
}

test('verification codes stay strings, including leading zeros', () => {
  const order = publicOrderView({
    id: 555,
    status: 'RECEIVED',
    phone: '+12368710389',
    sms: [{ sender: 'Google', text: 'Your verification code is 081631.', code: 81631 }]
  });
  assert.equal(order.status, 'RECEIVED');
  assert.equal(order.latestCode, '081631');
  assert.equal(order.sms[0].text, 'Your verification code is 081631.');

  const wrapped = publicOrderView({
    id: 556,
    status: 'PENDING',
    sms: { Data: [{ text: 'Use AB12CD to continue' }] }
  });
  assert.equal(wrapped.latestCode, 'AB12CD');
  assert.equal(wrapped.status, 'RECEIVED');

  const indexed = publicOrderView({
    id: 557,
    status: 'PENDING',
    sms: { 0: { text: 'OTP 99881' } }
  });
  assert.equal(indexed.sms[0].text, 'OTP 99881');
  assert.equal(indexed.latestCode, '99881');
});

test('an empty 5sim check still recovers the SMS from activation history', async () => {
  const originalFetch = globalThis.fetch;
  const paths = [];
  globalThis.fetch = async (url) => {
    const path = new URL(url).pathname;
    paths.push(path);
    if (path.endsWith('/user/check/555')) {
      return Response.json({
        id: 555,
        phone: '+12368710389',
        product: 'google',
        country: 'canada',
        status: 'PENDING',
        sms: null
      });
    }
    if (path.endsWith('/user/orders')) {
      return Response.json({
        Data: [
          {
            id: 555,
            phone: '+12368710389',
            product: 'google',
            country: 'canada',
            status: 'RECEIVED',
            sms: [{ sender: 'Google', text: 'Your verification code is 081631.', code: 81631 }]
          }
        ]
      });
    }
    return new Response('unused', { status: 404 });
  };
  try {
    const order = await loadActivationOrder(env(), '555');
    assert.equal(order.status, 'RECEIVED');
    assert.equal(order.latestCode, '081631');
    assert.deepEqual(paths, ['/v1/user/check/555', '/v1/user/orders']);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('admin check stores the recovered SMS and cancel refunds a spent credit once', async () => {
  const database = env();
  await ensureAdminOpsTables(database);
  await grantNumberCredits(database, 'loginscout3@gmail.com', 1);
  const originalFetch = globalThis.fetch;
  let checks = 0;
  globalThis.fetch = async (url) => {
    const path = new URL(url).pathname;
    if (path.includes('/user/buy/activation/')) {
      return Response.json({
        id: 9001,
        phone: '+12368710389',
        product: 'google',
        country: 'canada',
        operator: 'any',
        status: 'PENDING',
        expires: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
        sms: []
      });
    }
    if (path.endsWith('/user/check/9001')) {
      checks += 1;
      if (checks === 1) {
        return Response.json({ id: 9001, phone: '+12368710389', status: 'PENDING', sms: [] });
      }
      return Response.json({
        id: 9001,
        phone: '+12368710389',
        status: 'RECEIVED',
        sms: [{ sender: 'Google', text: 'Your verification code is 081631.', code: 81631 }]
      });
    }
    if (path.endsWith('/user/orders')) return Response.json({ Data: [] });
    if (path.includes('/user/sms/inbox/')) return new Response('activation', { status: 400 });
    if (path.endsWith('/user/cancel/9001')) {
      return Response.json({ id: 9001, phone: '+12368710389', status: 'CANCELED', sms: [] });
    }
    return new Response('unexpected', { status: 500 });
  };
  try {
    const bought = await buyAdminNumber(database, {
      userId: 'loginscout3@gmail.com',
      country: 'canada',
      operator: 'any',
      product: 'google'
    });
    assert.equal(bought.order.status, 'WAITING');
    assert.equal(bought.order.creditSpent, true);
    assert.equal(await getNumberCreditBalance(database, 'loginscout3@gmail.com'), 0);

    const waiting = await checkAdminNumber(database, { id: '9001', userId: 'loginscout3@gmail.com' });
    assert.equal(waiting.order.status, 'WAITING');
    assert.equal(waiting.order.sms.length, 0);

    const received = await checkAdminNumber(database, { id: '9001', userId: 'loginscout3@gmail.com' });
    assert.equal(received.order.status, 'RECEIVED');
    assert.equal(received.order.latestCode, '081631');
    assert.equal(received.order.sms[0].text.includes('081631'), true);

    const again = await checkAdminNumber(database, { id: '9001', userId: 'other@gmail.com' });
    assert.equal(again.order.userId, 'loginscout3@gmail.com');
    assert.equal(again.order.latestCode, '081631');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('cancelling a waiting admin number refunds one credit and a second cancel does not', async () => {
  const database = env();
  await ensureAdminOpsTables(database);
  await grantNumberCredits(database, 'loginscout3@gmail.com', 2);
  const originalFetch = globalThis.fetch;
  let cancels = 0;
  globalThis.fetch = async (url) => {
    const path = new URL(url).pathname;
    if (path.includes('/user/buy/activation/')) {
      return Response.json({ id: 9002, phone: '+15551212', product: 'google', country: 'canada', status: 'PENDING', sms: [] });
    }
    if (path.endsWith('/user/cancel/9002')) {
      cancels += 1;
      if (cancels > 1) return new Response('order already canceled', { status: 400 });
      return Response.json({ id: 9002, phone: '+15551212', status: 'CANCELED' });
    }
    return new Response('unexpected', { status: 500 });
  };
  try {
    await buyAdminNumber(database, {
      userId: 'loginscout3@gmail.com',
      country: 'canada',
      operator: 'any',
      product: 'google'
    });
    assert.equal(await getNumberCreditBalance(database, 'loginscout3@gmail.com'), 1);
    const first = await cancelAdminNumber(database, { id: '9002', userId: 'loginscout3@gmail.com' });
    assert.equal(first.order.status, 'CANCELED');
    assert.equal(first.credit.refunded, true);
    assert.equal(await getNumberCreditBalance(database, 'loginscout3@gmail.com'), 2);
    const second = await cancelAdminNumber(database, { id: '9002', userId: 'loginscout3@gmail.com' });
    assert.equal(second.credit, null);
    assert.equal(await getNumberCreditBalance(database, 'loginscout3@gmail.com'), 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('owner bypass purchases are not refunded on cancel', async () => {
  const database = env();
  await ensureAdminOpsTables(database);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const path = new URL(url).pathname;
    if (path.includes('/user/buy/activation/')) {
      return Response.json({ id: 9003, phone: '+15550000', status: 'PENDING', sms: [] });
    }
    if (path.endsWith('/user/cancel/9003')) {
      return Response.json({ id: 9003, status: 'CANCELED' });
    }
    return new Response('unexpected', { status: 500 });
  };
  try {
    await buyAdminNumber(database, {
      userId: 'owner@gmail.com',
      country: 'canada',
      operator: 'any',
      product: 'google',
      ownerBypass: true
    });
    const cancelled = await cancelAdminNumber(database, { id: '9003', userId: 'owner@gmail.com' });
    assert.equal(cancelled.credit, null);
    assert.equal(await getNumberCreditBalance(database, 'owner@gmail.com'), 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
