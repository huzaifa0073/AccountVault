import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { onRequestPost as stripeWebhook } from '../functions/api/billing/webhook.js';
import { onRequestPost as inbound } from '../functions/api/phone/inbound.js';
import { onRequestPost as lineApi } from '../functions/api/phone/line.js';
import { onRequestPost as maintenance } from '../functions/api/phone/maintenance.js';
import { onRequestGet as phoneStatus } from '../functions/api/phone/status.js';
import { get } from 'svelte/store';
import { loadPrivateNumberFlag, privateNumberEnabled, visibleAppNav } from '../src/lib/private-number-flag.js';
import { getEntitlement } from '../functions/_shared/billing.js';
import {
  getActiveLine,
  getPrivateNumberAccess,
  PRIVATE_NUMBER_GRACE_DAYS,
  reserveLine,
  runPhoneMaintenance,
  upsertPrivateNumberSubscription
} from '../functions/_shared/phone-line.js';
import { buildNewTextEmail } from '../functions/_shared/phone-notify.js';
import {
  formatUsNumber,
  getPhoneProvider,
  normalizeUsNumber,
  parseTelnyxInbound,
  sanitizeAreaCode,
  verifyTelnyxSignature
} from '../functions/_shared/phone-provider.js';

class D1TestDatabase {
  constructor() {
    this.database = new DatabaseSync(':memory:');
  }

  exec(sql) {
    this.database.exec(sql);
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

const USER = 'number-test';
const AUTH_HASH = 'c'.repeat(64);

function testEnv(extra = {}) {
  const DB = new D1TestDatabase();
  DB.exec(
    `CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
     INSERT INTO vault_users (username, auth_hash) VALUES ('${USER}', '${AUTH_HASH}');`
  );
  return { DB, PHONE_PROVIDER: 'mock', ...extra };
}

async function callLine(env, action, payload = {}) {
  const response = await lineApi({
    request: new Request('https://vault.example/api/phone/line', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, username: USER, authHash: AUTH_HASH, ...payload })
    }),
    env
  });
  return { status: response.status, body: await response.json() };
}

function inboundEvent({ id = 'msg-1', to = '+14155551000', from = '+13125550001', text = 'Your code is 482913' } = {}) {
  return JSON.stringify({
    data: {
      event_type: 'message.received',
      id: `evt-${id}`,
      occurred_at: '2026-09-25T10:00:00.000+00:00',
      payload: {
        id,
        from: { phone_number: from },
        to: [{ phone_number: to, status: 'webhook_delivered' }],
        text,
        received_at: '2026-09-25T10:00:00.000+00:00',
        type: 'SMS',
        media: []
      }
    }
  });
}

async function postInbound(env, body, headers = {}) {
  const response = await inbound({
    request: new Request('https://vault.example/api/phone/inbound', { method: 'POST', headers, body }),
    env
  });
  return { status: response.status, body: await response.json() };
}

test('US numbers and area codes are normalized strictly', () => {
  assert.equal(normalizeUsNumber('(415) 555-1000'), '+14155551000');
  assert.equal(normalizeUsNumber('1 415 555 1000'), '+14155551000');
  assert.equal(normalizeUsNumber('+14155551000'), '+14155551000');
  assert.equal(normalizeUsNumber('+44 20 7946 0958'), '');
  assert.equal(normalizeUsNumber('055-555-1000'), '');
  assert.equal(sanitizeAreaCode('415'), '415');
  assert.equal(sanitizeAreaCode('015'), '');
  assert.equal(sanitizeAreaCode('41'), '');
  assert.equal(formatUsNumber('+14155551000'), '(415) 555-1000');
});

test('Telnyx signatures are verified over timestamp|body with the Ed25519 public key', async () => {
  const keys = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
  const publicKey = Buffer.from(await crypto.subtle.exportKey('raw', keys.publicKey)).toString('base64');
  const rawBody = inboundEvent();
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = Buffer.from(
    await crypto.subtle.sign({ name: 'Ed25519' }, keys.privateKey, new TextEncoder().encode(`${timestamp}|${rawBody}`))
  ).toString('base64');

  assert.equal(await verifyTelnyxSignature({ rawBody, signature, timestamp, publicKey }), true);
  assert.equal(await verifyTelnyxSignature({ rawBody: `${rawBody} `, signature, timestamp, publicKey }), false);
  assert.equal(
    await verifyTelnyxSignature({ rawBody, signature, timestamp, publicKey, now: Date.now() + 10 * 60 * 1000 }),
    false,
    'signatures older than five minutes are replays'
  );
  assert.equal(await verifyTelnyxSignature({ rawBody, signature: '', timestamp, publicKey }), false);

  // The real webhook rejects a bad signature before touching the database.
  const env = testEnv({
    PHONE_PROVIDER: 'telnyx',
    TELNYX_API_KEY: 'key',
    TELNYX_MESSAGING_PROFILE_ID: 'profile',
    TELNYX_PUBLIC_KEY: publicKey
  });
  const rejected = await postInbound(env, rawBody, {
    'telnyx-signature-ed25519': Buffer.from('forged').toString('base64'),
    'telnyx-timestamp': timestamp
  });
  assert.equal(rejected.status, 401);
  const accepted = await postInbound(env, rawBody, {
    'telnyx-signature-ed25519': signature,
    'telnyx-timestamp': timestamp
  });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.body.stored, 0, 'texts to numbers we do not hold are dropped');
});

test('only message.received webhooks become messages', () => {
  assert.equal(parseTelnyxInbound('not json').length, 0);
  assert.equal(parseTelnyxInbound(JSON.stringify({ data: { event_type: 'message.finalized', payload: {} } })).length, 0);
  const [message] = parseTelnyxInbound(inboundEvent());
  assert.deepEqual(message.to, ['+14155551000']);
  assert.equal(message.id, 'msg-1');
  assert.equal(message.kind, 'sms');
});

test('the private number is unavailable until the provider is configured', async () => {
  const env = testEnv({ PHONE_PROVIDER: 'telnyx' });
  const profile = await callLine(env, 'profile');
  assert.equal(profile.status, 200);
  assert.equal(profile.body.configured, false);
  assert.equal((await callLine(env, 'search')).status, 503);
  assert.equal((await callLine(env, 'checkout')).status, 503);
});

test('a user without the add-on cannot search or claim numbers', async () => {
  const env = testEnv();
  const profile = await callLine(env, 'profile');
  assert.equal(profile.body.access.entitled, false);
  assert.equal(profile.body.line, null);
  assert.equal((await callLine(env, 'search')).status, 403);
  assert.equal((await callLine(env, 'claim', { phoneNumber: '+14155551000' })).status, 403);
});

test('claiming, receiving texts and releasing a private number', async () => {
  const env = testEnv({ PRIVATE_NUMBER_ALLOWLIST: USER });

  const search = await callLine(env, 'search', { areaCode: '415' });
  assert.equal(search.status, 200);
  assert.ok(search.body.numbers.length > 0);
  const phoneNumber = search.body.numbers[0].phoneNumber;

  const claimed = await callLine(env, 'claim', { phoneNumber });
  assert.equal(claimed.status, 200);
  assert.equal(claimed.body.line.phoneNumber, phoneNumber);
  assert.equal(claimed.body.line.state, 'active');

  const again = await callLine(env, 'claim', { phoneNumber: search.body.numbers[1].phoneNumber });
  assert.equal(again.status, 409, 'one number per user');

  const body = inboundEvent({ to: phoneNumber });
  assert.equal((await postInbound(env, body)).body.stored, 1);
  assert.equal((await postInbound(env, body)).body.stored, 0, 'provider retries are not stored twice');
  await postInbound(env, inboundEvent({ id: 'msg-2', to: phoneNumber, text: 'See you at 6?' }));

  const profile = await callLine(env, 'profile');
  assert.equal(profile.body.unread, 2);

  const inbox = await callLine(env, 'messages', { markRead: true });
  assert.equal(inbox.status, 200);
  assert.equal(inbox.body.messages.length, 2);
  const codeMessage = inbox.body.messages.find((message) => message.id === 'msg-1');
  assert.equal(codeMessage.code, '482913');
  assert.equal(codeMessage.fromDisplay, '(312) 555-0001');
  assert.equal((await callLine(env, 'profile')).body.unread, 0);

  const unconfirmed = await callLine(env, 'release', { confirm: '+14155550000' });
  assert.equal(unconfirmed.status, 400);

  const released = await callLine(env, 'release', { confirm: formatUsNumber(phoneNumber) });
  assert.equal(released.status, 200);
  assert.equal((await callLine(env, 'profile')).body.line, null);
  const leftover = await env.DB.prepare('SELECT COUNT(*) AS total FROM phone_messages').first();
  assert.equal(leftover.total, 0, 'texts are deleted with the number');
  assert.equal((await postInbound(env, inboundEvent({ id: 'msg-3', to: phoneNumber }))).body.stored, 0);
});

test('claims are limited per user and per number', async () => {
  const env = testEnv({ PRIVATE_NUMBER_ALLOWLIST: `${USER},other-user` });
  const first = await reserveLine(env, USER, { phoneNumber: '+14155551000', provider: 'mock' });
  assert.ok(first);
  assert.equal(await reserveLine(env, USER, { phoneNumber: '+14155552000', provider: 'mock' }), null);
  assert.equal(await reserveLine(env, 'other-user', { phoneNumber: '+14155551000', provider: 'mock' }), null);
  assert.ok(await reserveLine(env, 'other-user', { phoneNumber: '+14155553000', provider: 'mock' }));

  // Three claims in 30 days, then the limit applies.
  const fresh = testEnv({ PRIVATE_NUMBER_ALLOWLIST: USER });
  for (let round = 0; round < 3; round += 1) {
    const search = await callLine(fresh, 'search');
    const phoneNumber = search.body.numbers[round].phoneNumber;
    assert.equal((await callLine(fresh, 'claim', { phoneNumber })).status, 200);
    assert.equal((await callLine(fresh, 'release', { confirm: phoneNumber })).status, 200);
  }
  const limited = await callLine(fresh, 'search');
  assert.equal(limited.status, 429);
  assert.equal((await callLine(fresh, 'profile')).body.access.claimsLeft, 0);
});

test('a lapsed number gets a grace period, then is released', async () => {
  const env = testEnv();
  await upsertPrivateNumberSubscription(env, { userId: USER, subscriptionId: 'sub_1', status: 'active' });
  const search = await callLine(env, 'search');
  const phoneNumber = search.body.numbers[0].phoneNumber;
  assert.equal((await callLine(env, 'claim', { phoneNumber })).status, 200);
  await postInbound(env, inboundEvent({ to: phoneNumber }));

  const provider = getPhoneProvider(env);
  const released = [];
  provider.releaseNumber = async (number) => {
    released.push(number);
    return true;
  };

  await upsertPrivateNumberSubscription(env, { userId: USER, subscriptionId: 'sub_1', status: 'canceled' });
  const start = new Date('2026-10-01T00:00:00Z');
  let stats = await runPhoneMaintenance(env, provider, start);
  assert.equal(stats.lapsed, 1);
  const lapsed = await getActiveLine(env, USER);
  assert.ok(lapsed.lapsed_at);

  // Texts still arrive during the grace period.
  assert.equal((await postInbound(env, inboundEvent({ id: 'msg-grace', to: phoneNumber }))).body.stored, 1);

  // Renewing inside the grace period keeps the number.
  await upsertPrivateNumberSubscription(env, { userId: USER, subscriptionId: 'sub_1', status: 'active' });
  stats = await runPhoneMaintenance(env, provider, new Date(start.getTime() + 5 * 86_400_000));
  assert.equal(stats.restored, 1);
  assert.equal((await getActiveLine(env, USER)).lapsed_at, null);

  await upsertPrivateNumberSubscription(env, { userId: USER, subscriptionId: 'sub_1', status: 'canceled' });
  await runPhoneMaintenance(env, provider, start);
  stats = await runPhoneMaintenance(
    env,
    provider,
    new Date(start.getTime() + (PRIVATE_NUMBER_GRACE_DAYS + 1) * 86_400_000)
  );
  assert.equal(stats.released, 1);
  assert.deepEqual(released, [phoneNumber]);
  assert.equal(await getActiveLine(env, USER), null);
});

test('maintenance endpoint requires the shared secret', async () => {
  const env = testEnv({ PHONE_MAINTENANCE_SECRET: 'cron-secret' });
  const call = (authorization) =>
    maintenance({
      request: new Request('https://vault.example/api/phone/maintenance', {
        method: 'POST',
        headers: authorization ? { authorization } : {}
      }),
      env
    });
  assert.equal((await call('')).status, 401);
  assert.equal((await call('Bearer wrong')).status, 401);
  const ok = await call('Bearer cron-secret');
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).ok, true);
});

async function signedStripeEvent(secret, event) {
  const payload = JSON.stringify(event);
  const timestamp = Math.floor(Date.now() / 1000);
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${timestamp}.${payload}`));
  const signature = Buffer.from(digest).toString('hex');
  return new Request('https://vault.example/api/billing/webhook', {
    method: 'POST',
    headers: { 'stripe-signature': `t=${timestamp},v1=${signature}` },
    body: payload
  });
}

test('add-on Stripe events never change the main Premium plan', async () => {
  const secret = 'whsec_test';
  const env = testEnv({ STRIPE_WEBHOOK_SECRET: secret, PHONE_PROVIDER: 'mock' });

  const premium = await stripeWebhook({
    request: await signedStripeEvent(secret, {
      id: 'evt_premium',
      type: 'customer.subscription.updated',
      data: { object: { id: 'sub_premium', customer: 'cus_1', status: 'active', metadata: { user_id: USER, plan: 'premium' }, items: { data: [] } } }
    }),
    env
  });
  assert.equal(premium.status, 200);
  assert.equal((await getEntitlement(env, USER)).plan, 'premium');

  const checkout = await stripeWebhook({
    request: await signedStripeEvent(secret, {
      id: 'evt_addon_checkout',
      type: 'checkout.session.completed',
      data: { object: { customer: 'cus_1', subscription: 'sub_number', payment_status: 'paid', client_reference_id: USER, metadata: { user_id: USER, kind: 'private_number' } } }
    }),
    env
  });
  assert.equal(checkout.status, 200);
  assert.equal((await getPrivateNumberAccess(env, USER)).entitled, true);

  const canceled = await stripeWebhook({
    request: await signedStripeEvent(secret, {
      id: 'evt_addon_deleted',
      type: 'customer.subscription.deleted',
      data: { object: { id: 'sub_number', customer: 'cus_1', status: 'canceled', metadata: { user_id: USER, kind: 'private_number' }, items: { data: [] } } }
    }),
    env
  });
  assert.equal(canceled.status, 200);

  const access = await getPrivateNumberAccess(env, USER);
  assert.equal(access.entitled, false);
  assert.equal(access.status, 'canceled');
  const main = await getEntitlement(env, USER);
  assert.equal(main.plan, 'premium', 'canceling the add-on keeps Premium');
  assert.equal(main.status, 'active');
});

test('add-on Stripe events also match the configured private-number price ID', async () => {
  const secret = 'whsec_price';
  const priceId = 'price_private_number_monthly';
  const env = testEnv({
    STRIPE_WEBHOOK_SECRET: secret,
    STRIPE_PRICE_PRIVATE_NUMBER_MONTHLY: priceId,
    PHONE_PROVIDER: 'mock'
  });

  const premium = await stripeWebhook({
    request: await signedStripeEvent(secret, {
      id: 'evt_premium_price',
      type: 'customer.subscription.updated',
      data: {
        object: {
          id: 'sub_premium_price',
          customer: 'cus_2',
          status: 'active',
          metadata: { user_id: USER, plan: 'premium' },
          items: { data: [{ price: { id: 'price_premium_monthly' } }] }
        }
      }
    }),
    env
  });
  assert.equal(premium.status, 200);
  assert.equal((await getEntitlement(env, USER)).plan, 'premium');
  assert.equal((await getPrivateNumberAccess(env, USER)).entitled, false, 'a Premium price is not the add-on');

  const addon = await stripeWebhook({
    request: await signedStripeEvent(secret, {
      id: 'evt_addon_price',
      type: 'customer.subscription.updated',
      data: {
        object: {
          id: 'sub_number_price',
          customer: 'cus_2',
          status: 'active',
          metadata: { user_id: USER },
          items: { data: [{ price: { id: priceId } }] }
        }
      }
    }),
    env
  });
  assert.equal(addon.status, 200);
  assert.equal((await getPrivateNumberAccess(env, USER)).entitled, true);
  assert.equal((await getEntitlement(env, USER)).plan, 'premium', 'price-matched add-on leaves Premium alone');
});

test('new-text alert emails never include the message', () => {
  const email = buildNewTextEmail({ lineDisplay: '(415) 555-1000', fromNumber: '+13125550001' });
  assert.match(email.text, /ending in 0001/);
  assert.doesNotMatch(email.text, /482913/);
  assert.match(email.html, /\/app\/number/);
});

test('the My number sidebar item is enabled only once TELNYX_API_KEY is set', async () => {
  const enabled = async (env) => (await phoneStatus({ env }).json()).enabled;
  assert.equal(await enabled({}), false);
  assert.equal(await enabled({ TELNYX_API_KEY: '   ' }), false);
  assert.equal(await enabled({ TELNYX_API_KEY: 'KEY123' }), true);
  assert.equal(await enabled({ PHONE_PROVIDER: 'mock' }), true, 'local mock mode shows it');

  const nav = [{ id: 'all' }, { id: 'number' }, { id: 'burner' }];
  assert.deepEqual(visibleAppNav(nav, false).map((item) => item.id), ['all', 'burner']);
  assert.deepEqual(visibleAppNav(nav, true).map((item) => item.id), ['all', 'number', 'burner']);
});

test('the sidebar flag stays hidden when the status check fails', async () => {
  privateNumberEnabled.set(false);
  assert.equal(await loadPrivateNumberFlag(async () => { throw new Error('offline'); }), false);
  assert.equal(get(privateNumberEnabled), false);

  // A failed check is retried; a successful one is cached for the page load.
  let calls = 0;
  const fetchEnabled = async () => {
    calls += 1;
    return new Response(JSON.stringify({ enabled: true }), { status: 200 });
  };
  assert.equal(await loadPrivateNumberFlag(fetchEnabled), true);
  assert.equal(await loadPrivateNumberFlag(fetchEnabled), true);
  assert.equal(calls, 1);
  assert.equal(get(privateNumberEnabled), true);
});
