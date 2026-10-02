import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { pollBillingStatus, startBillingRefresh } from '../src/app/boot.js';
import {
  getEntitlement,
  hasRealStripeSubscription,
  isEndedEventForOtherSubscription,
  statusFromCheckoutPayment
} from '../functions/_shared/billing.js';
import { checkoutSessionParams } from '../functions/api/billing/checkout.js';
import { onRequestPost as stripeWebhook } from '../functions/api/billing/webhook.js';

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

const USER = 'trial-user';
const PERIOD_END = 1_893_456_000;

function testEnv(extra = {}) {
  return { DB: new D1TestDatabase(), ...extra };
}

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

async function postWebhook(env, secret, event) {
  return stripeWebhook({ request: await signedStripeEvent(secret, event), env });
}

function subscriptionRow(env, userId = USER) {
  return env.DB.database.prepare('SELECT * FROM vault_subscriptions WHERE user_id = ?').get(userId);
}

test('trial checkout payment_status maps to trialing, not incomplete', () => {
  assert.equal(statusFromCheckoutPayment('paid'), 'active');
  assert.equal(statusFromCheckoutPayment('no_payment_required'), 'trialing');
  assert.equal(statusFromCheckoutPayment('unpaid'), 'incomplete');
  assert.equal(statusFromCheckoutPayment(''), 'incomplete');
});

test('a real Stripe subscription is distinct from a complimentary comp: row', () => {
  assert.equal(hasRealStripeSubscription({ stripe_subscription_id: 'sub_123' }), true);
  assert.equal(hasRealStripeSubscription({ stripe_subscription_id: 'comp:scout' }), false);
  assert.equal(hasRealStripeSubscription({ stripe_subscription_id: '' }), false);
  assert.equal(hasRealStripeSubscription(null), false);
});

test('ended events for a different subscription id do not match an entitled row', () => {
  const live = { stripe_subscription_id: 'sub_idswap', status: 'trialing' };
  assert.equal(isEndedEventForOtherSubscription(live, 'sub_OTHER', 'canceled'), true);
  assert.equal(isEndedEventForOtherSubscription(live, 'sub_idswap', 'canceled'), false);
  assert.equal(isEndedEventForOtherSubscription(live, 'sub_OTHER', 'trialing'), false);
  assert.equal(isEndedEventForOtherSubscription(null, 'sub_OTHER', 'canceled'), false);
});

test('a trial Checkout Session entitles Premium even when payment_status is no_payment_required', async () => {
  const secret = 'whsec_trial';
  const env = testEnv({ STRIPE_WEBHOOK_SECRET: secret });
  const response = await postWebhook(env, secret, {
    id: 'evt_trial_checkout',
    type: 'checkout.session.completed',
    data: {
      object: {
        payment_status: 'no_payment_required',
        customer: 'cus_trial',
        subscription: 'sub_trial',
        metadata: { user_id: USER, plan: 'premium', trial_days: '3' }
      }
    }
  });
  assert.equal(response.status, 200);
  const entitlement = await getEntitlement(env, USER);
  assert.equal(entitlement.plan, 'premium');
  assert.equal(entitlement.status, 'trialing');
  assert.equal(subscriptionRow(env).stripe_subscription_id, 'sub_trial');
});

test('checkout.session.completed after customer.subscription.created keeps trialing and the period end', async () => {
  const secret = 'whsec_order';
  const env = testEnv({ STRIPE_WEBHOOK_SECRET: secret });

  const created = await postWebhook(env, secret, {
    id: 'evt_sub_created',
    type: 'customer.subscription.created',
    data: {
      object: {
        id: 'sub_trial',
        customer: 'cus_trial',
        status: 'trialing',
        current_period_end: PERIOD_END,
        cancel_at_period_end: false,
        metadata: { user_id: USER, plan: 'premium' },
        items: { data: [] }
      }
    }
  });
  assert.equal(created.status, 200);
  assert.equal((await getEntitlement(env, USER)).plan, 'premium');
  assert.equal(subscriptionRow(env).current_period_end, PERIOD_END);

  const checkout = await postWebhook(env, secret, {
    id: 'evt_checkout_late',
    type: 'checkout.session.completed',
    data: {
      object: {
        payment_status: 'no_payment_required',
        customer: 'cus_trial',
        subscription: 'sub_trial',
        metadata: { user_id: USER, plan: 'premium' }
      }
    }
  });
  assert.equal(checkout.status, 200);
  const row = subscriptionRow(env);
  assert.equal(row.status, 'trialing');
  assert.equal(row.current_period_end, PERIOD_END, 'checkout must not wipe the subscription period');
  assert.equal((await getEntitlement(env, USER)).plan, 'premium');
});

test('an incomplete checkout cannot downgrade a live trial if it arrives last', async () => {
  const secret = 'whsec_clobber';
  const env = testEnv({ STRIPE_WEBHOOK_SECRET: secret });
  await postWebhook(env, secret, {
    id: 'evt_live_trial',
    type: 'customer.subscription.created',
    data: {
      object: {
        id: 'sub_live',
        customer: 'cus_live',
        status: 'trialing',
        current_period_end: PERIOD_END,
        metadata: { user_id: USER, plan: 'premium' },
        items: { data: [] }
      }
    }
  });
  await postWebhook(env, secret, {
    id: 'evt_unpaid_checkout',
    type: 'checkout.session.completed',
    data: {
      object: {
        payment_status: 'unpaid',
        customer: 'cus_live',
        subscription: 'sub_live',
        metadata: { user_id: USER, plan: 'premium' }
      }
    }
  });
  const entitlement = await getEntitlement(env, USER);
  assert.equal(entitlement.plan, 'premium');
  assert.equal(entitlement.status, 'trialing');
  assert.equal(subscriptionRow(env).current_period_end, PERIOD_END);
});

test('a second unpaid checkout does not replace the live trial subscription id', async () => {
  const secret = 'whsec_idswap';
  const env = testEnv({ STRIPE_WEBHOOK_SECRET: secret });
  await postWebhook(env, secret, {
    id: 'evt_idswap_created',
    type: 'customer.subscription.created',
    data: {
      object: {
        id: 'sub_idswap',
        customer: 'cus_idswap',
        status: 'trialing',
        current_period_end: PERIOD_END,
        metadata: { user_id: USER, plan: 'premium' },
        items: { data: [] }
      }
    }
  });
  await postWebhook(env, secret, {
    id: 'evt_idswap_other_checkout',
    type: 'checkout.session.completed',
    data: {
      object: {
        payment_status: 'unpaid',
        customer: 'cus_OTHER',
        subscription: 'sub_OTHER',
        metadata: { user_id: USER, plan: 'premium' }
      }
    }
  });
  const afterCheckout = subscriptionRow(env);
  assert.equal(afterCheckout.status, 'trialing');
  assert.equal(afterCheckout.stripe_subscription_id, 'sub_idswap');
  assert.equal(afterCheckout.stripe_customer_id, 'cus_idswap');
  assert.equal(afterCheckout.current_period_end, PERIOD_END);
  assert.equal((await getEntitlement(env, USER)).plan, 'premium');

  await postWebhook(env, secret, {
    id: 'evt_idswap_other_deleted',
    type: 'customer.subscription.deleted',
    data: {
      object: {
        id: 'sub_OTHER',
        customer: 'cus_OTHER',
        status: 'canceled',
        metadata: { user_id: USER, plan: 'premium' },
        items: { data: [] }
      }
    }
  });
  const afterDeleted = subscriptionRow(env);
  assert.equal(afterDeleted.stripe_subscription_id, 'sub_idswap', 'canceled other sub must not become the tracked id');
  assert.equal(afterDeleted.status, 'trialing', 'live trial must survive a cancel for a different subscription');
  assert.equal((await getEntitlement(env, USER)).plan, 'premium');
});

test('canceling the live trial subscription still drops Premium', async () => {
  const secret = 'whsec_live_cancel';
  const env = testEnv({ STRIPE_WEBHOOK_SECRET: secret });
  await postWebhook(env, secret, {
    id: 'evt_live_cancel_created',
    type: 'customer.subscription.created',
    data: {
      object: {
        id: 'sub_idswap',
        customer: 'cus_idswap',
        status: 'trialing',
        current_period_end: PERIOD_END,
        metadata: { user_id: USER, plan: 'premium' },
        items: { data: [] }
      }
    }
  });
  await postWebhook(env, secret, {
    id: 'evt_live_cancel_deleted',
    type: 'customer.subscription.deleted',
    data: {
      object: {
        id: 'sub_idswap',
        customer: 'cus_idswap',
        status: 'canceled',
        metadata: { user_id: USER, plan: 'premium' },
        items: { data: [] }
      }
    }
  });
  const row = subscriptionRow(env);
  assert.equal(row.stripe_subscription_id, 'sub_idswap');
  assert.equal(row.status, 'canceled');
  assert.equal((await getEntitlement(env, USER)).plan, 'free');
});

test('unpaid checkout without a prior subscription stays incomplete (Free)', async () => {
  const secret = 'whsec_unpaid';
  const env = testEnv({ STRIPE_WEBHOOK_SECRET: secret });
  await postWebhook(env, secret, {
    id: 'evt_unpaid_only',
    type: 'checkout.session.completed',
    data: {
      object: {
        payment_status: 'unpaid',
        customer: 'cus_unpaid',
        metadata: { user_id: USER, plan: 'premium' }
      }
    }
  });
  const entitlement = await getEntitlement(env, USER);
  assert.equal(entitlement.plan, 'free');
  assert.equal(entitlement.status, 'incomplete');
});

function yearlyPremiumParams(current) {
  return checkoutSessionParams({
    plan: 'premium',
    interval: 'yearly',
    priceId: 'price_premium_year',
    origin: 'https://loginscout.com',
    user: { userId: USER, email: `${USER}@example.com` },
    current,
    returnToOnboarding: false
  });
}

test('new yearly Premium checkouts still include the 3-day trial', () => {
  const params = yearlyPremiumParams(null);
  assert.equal(params['subscription_data[trial_period_days]'], '3');
  assert.equal(params['metadata[trial_days]'], '3');
});

test('a complimentary comp: row still gets the yearly trial', () => {
  const params = yearlyPremiumParams({
    stripe_customer_id: 'cus_comp',
    stripe_subscription_id: `comp:${USER}`
  });
  assert.equal(params['subscription_data[trial_period_days]'], '3');
  assert.equal(params.customer, 'cus_comp');
});

test('a customer who already has a real Stripe subscription does not get another trial', () => {
  const params = yearlyPremiumParams({
    stripe_customer_id: 'cus_real',
    stripe_subscription_id: 'sub_already_had_trial'
  });
  assert.equal(params['subscription_data[trial_period_days]'], undefined);
  assert.equal(params['metadata[trial_days]'], undefined);
  assert.equal(params.customer, 'cus_real');
});

test('pollBillingStatus stops once the plan is paid and stays bounded when it is not', async () => {
  const waits = [];
  let calls = 0;
  const paidOnThird = async () => {
    calls += 1;
    return { plan: calls >= 3 ? 'premium' : 'free', status: calls >= 3 ? 'trialing' : 'inactive' };
  };
  const paid = await pollBillingStatus(paidOnThird, {
    attempts: 5,
    delayMs: 10,
    wait: async (ms) => {
      waits.push(ms);
    }
  });
  assert.equal(calls, 3);
  assert.equal(waits.length, 2);
  assert.equal(paid.plan, 'premium');

  calls = 0;
  const stillFree = await pollBillingStatus(async () => {
    calls += 1;
    return { plan: 'free', status: 'inactive' };
  }, { attempts: 4, delayMs: 7, wait: async () => {} });
  assert.equal(calls, 4);
  assert.equal(stillFree.plan, 'free');
});

test('startBillingRefresh only polls after a successful Stripe return', async () => {
  let calls = 0;
  const load = async () => {
    calls += 1;
    return { plan: 'free' };
  };
  await startBillingRefresh(load, 'cancelled');
  assert.equal(calls, 1);
  calls = 0;
  await startBillingRefresh(load, 'success', { wait: async () => {}, attempts: 5 });
  assert.equal(calls, 5);
});

test('beginCheckout reports success only after Stripe returns a checkout URL', () => {
  const source = readFileSync(new URL('../src/app/session/billing.js', import.meta.url), 'utf8');
  assert.match(source, /if \(!checkout\?\.url\)/);
  assert.match(source, /return true;/);
  assert.match(source, /return false;/);
});

test('checkout ID upserts keep the stored value when one is already present', () => {
  const source = readFileSync(new URL('../functions/_shared/billing.js', import.meta.url), 'utf8');
  assert.match(
    source,
    /stripe_customer_id = COALESCE\(NULLIF\(stripe_customer_id, ''\), \?\)/
  );
  assert.match(
    source,
    /stripe_subscription_id = COALESCE\(NULLIF\(stripe_subscription_id, ''\), \?\)/
  );
  assert.doesNotMatch(
    source,
    /stripe_subscription_id = COALESCE\(\?, stripe_subscription_id\)/
  );
});
