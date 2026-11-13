import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { getEntitlement } from '../functions/_shared/billing.js';
import { BURNER_MONTHLY_LIMITS } from '../functions/_shared/burner-quota.js';
import { onRequestPost as tempMailPost } from '../functions/api/mail/temp.js';
import { onRequestPost as burnerPost } from '../functions/api/phone/burner.js';
import { get } from 'svelte/store';
import { visibleAppNav } from '../src/lib/private-number-flag.js';
import { createBillingController } from '../src/app/session/billing.js';
import {
  BURNER_PREVIEW,
  BURNER_PREVIEW_SAMPLE,
  PREMIUM_BURNER_MONTHLY,
  billingNoticeTone,
  PREMIUM_PREVIEW_CTA,
  PREMIUM_PREVIEW_LOCK_LABEL,
  TEMP_MAIL_PREVIEW,
  TEMP_MAIL_PREVIEW_SAMPLE,
  isPaidVaultPlan,
  premiumFeatureGateMode,
  premiumPreviewFinePrint,
  premiumPreviewFor
} from '../src/lib/redesign/premium-preview.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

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

const AUTH_HASH = 'a'.repeat(64);

function testEnv(extra = {}) {
  return { DB: new D1TestDatabase(), FIVESIM_API_KEY: 'test-key', ...extra };
}

function createUser(env, username) {
  const id = String(username).trim().toLowerCase();
  env.DB.database.exec(
    `CREATE TABLE IF NOT EXISTS vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
     INSERT OR REPLACE INTO vault_users (username, auth_hash) VALUES ('${id}', '${AUTH_HASH}');`
  );
  return id;
}

async function grantPremium(env, userId) {
  await getEntitlement(env, userId);
  const periodEnd = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30;
  const updatedAt = new Date().toISOString();
  env.DB.database
    .prepare(
      `INSERT INTO vault_subscriptions (
        user_id, stripe_customer_id, stripe_subscription_id, plan, status,
        current_period_end, cancel_at_period_end, updated_at
      ) VALUES (?, ?, ?, 'premium', 'active', ?, 0, ?)`
    )
    .run(userId, `cus_${userId}`, `sub_${userId}`, periodEnd, updatedAt);
}

async function postJson(handler, env, path, body) {
  const response = await handler({
    request: new Request(`https://vault.example${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body)
    }),
    env
  });
  return { status: response.status, body: await response.json() };
}

test('app nav always includes Temp mail and Burner number for Free and Premium', () => {
  const navSource = read('../src/lib/redesign/nav.js');
  const appNavFn = navSource.slice(navSource.indexOf('export function appNav'), navSource.indexOf('export function categoryGroups'));
  assert.match(appNavFn, /id: 'temp-mail'/);
  assert.match(appNavFn, /href: '\/app\/temp-mail'/);
  assert.match(appNavFn, /id: 'burner'/);
  assert.match(appNavFn, /href: '\/app\/burner'/);
  assert.doesNotMatch(appNavFn, /paidPlan|isPaidVaultPlan|billing\.plan/);

  const shown = visibleAppNav(
    [
      { id: 'temp-mail', href: '/app/temp-mail' },
      { id: 'number', href: '/app/number' },
      { id: 'burner', href: '/app/burner' }
    ],
    false
  ).map((item) => item.id);
  assert.ok(shown.includes('temp-mail'));
  assert.ok(shown.includes('burner'));
  assert.ok(!shown.includes('number'));

  const sidebar = read('../src/lib/redesign/components/Sidebar.svelte');
  assert.match(sidebar, /\$: shownNav = visibleAppNav\(nav, \$privateNumberEnabled\);/);
  assert.doesNotMatch(sidebar, /paidPlan[\s\S]{0,80}temp-mail|temp-mail[\s\S]{0,80}paidPlan/);
  const menu = read('../src/lib/redesign/components/AccountMenu.svelte');
  assert.doesNotMatch(menu, /paidPlan[\s\S]{0,80}temp-mail|temp-mail[\s\S]{0,80}paidPlan/);
  assert.match(menu, /href: '\/app\/temp-mail'/);
  assert.match(menu, /href: '\/app\/burner'/);
});

test('preview copy matches BURNER_MONTHLY_LIMITS and names the yearly trial honestly', () => {
  assert.equal(isPaidVaultPlan('free'), false);
  assert.equal(isPaidVaultPlan('premium'), true);
  assert.equal(isPaidVaultPlan('pro'), true);
  assert.equal(BURNER_MONTHLY_LIMITS.free, 0);
  assert.equal(BURNER_MONTHLY_LIMITS.premium, PREMIUM_BURNER_MONTHLY);
  assert.equal(BURNER_MONTHLY_LIMITS.pro, PREMIUM_BURNER_MONTHLY);
  assert.equal(PREMIUM_PREVIEW_CTA, 'Start 3-day free trial');
  // The burner allowance shown in the copy is the real monthly quota.
  assert.match(TEMP_MAIL_PREVIEW.alsoIncluded, new RegExp(`${BURNER_MONTHLY_LIMITS.premium} burner number a month`));
  assert.equal(BURNER_PREVIEW.features[0].title, `${BURNER_MONTHLY_LIMITS.premium} number every month`);
  // The trial terms are said plainly: yearly plan, a card at checkout, the price after.
  const print = premiumPreviewFinePrint();
  assert.match(print, /3-day free trial on the yearly plan/i);
  assert.match(print, /asks for a card/i);
  assert.match(print, /then \$49\/year/);
  assert.equal(premiumPreviewFor('temp-mail'), TEMP_MAIL_PREVIEW);
  assert.equal(premiumPreviewFor('burner'), BURNER_PREVIEW);
  for (const copy of [TEMP_MAIL_PREVIEW, BURNER_PREVIEW]) {
    assert.equal(copy.features.length, 3);
    assert.match(copy.exampleCaption, /^Example only\./);
    const text = [copy.headline, copy.body, copy.alsoIncluded, ...copy.features.flatMap((f) => [f.title, f.text])].join('\n');
    assert.doesNotMatch(text, /—/);
  }
  // A closed checkout is news; a failed one is a problem.
  assert.equal(billingNoticeTone('Checkout was closed. Your current plan has not changed.'), 'info');
  assert.equal(billingNoticeTone('Checkout could not start. Try again.'), 'error');
  assert.doesNotMatch(TEMP_MAIL_PREVIEW_SAMPLE.reader.body, /—/);
  assert.equal(TEMP_MAIL_PREVIEW_SAMPLE.exampleLabel, 'Example');
  assert.equal(TEMP_MAIL_PREVIEW_SAMPLE.address, 'inbox@example.com');
  assert.equal(TEMP_MAIL_PREVIEW_SAMPLE.domain, '@example.com');
  assert.doesNotMatch(TEMP_MAIL_PREVIEW_SAMPLE.address, /loginscout\.com/);
  assert.equal(BURNER_PREVIEW_SAMPLE.exampleLabel, 'Example');
  assert.equal(BURNER_PREVIEW_SAMPLE.monthlyLimit, BURNER_MONTHLY_LIMITS.premium);
  assert.equal(PREMIUM_PREVIEW_LOCK_LABEL, 'Locked: Premium feature');
});

test('the gate waits for billingReady and never previews a trial on status failure', () => {
  assert.equal(premiumFeatureGateMode({}), 'loading');
  assert.equal(premiumFeatureGateMode({ billingReady: false, plan: 'free' }), 'loading');
  assert.equal(premiumFeatureGateMode({ billingReady: false, plan: 'premium' }), 'loading');
  assert.equal(
    premiumFeatureGateMode({ billingReady: true, billingLoading: true, plan: 'premium' }),
    'loading'
  );
  assert.equal(
    premiumFeatureGateMode({
      billingReady: false,
      billingStatusError: 'Could not refresh your plan. Try again shortly.',
      plan: 'free'
    }),
    'error'
  );
  assert.equal(
    premiumFeatureGateMode({
      billingReady: false,
      billingLoading: true,
      billingStatusError: 'Could not refresh your plan. Try again shortly.',
      plan: 'premium'
    }),
    'error'
  );
  assert.equal(
    premiumFeatureGateMode({
      billingReady: true,
      billingStatusError: 'Could not refresh your plan. Try again shortly.',
      plan: 'free'
    }),
    'error'
  );
  assert.equal(
    premiumFeatureGateMode({
      billingReady: true,
      billingStatusError: 'Could not refresh your plan. Try again shortly.',
      plan: 'premium'
    }),
    'error'
  );
  assert.equal(premiumFeatureGateMode({ billingReady: true, plan: 'premium' }), 'live');
  assert.equal(premiumFeatureGateMode({ billingReady: true, plan: 'pro' }), 'live');
  assert.equal(premiumFeatureGateMode({ billingReady: true, plan: 'free' }), 'preview');

  const gateFn = read('../src/lib/redesign/premium-preview.js');
  const modeFn = gateFn.slice(
    gateFn.indexOf('export function premiumFeatureGateMode'),
    gateFn.indexOf('export function premiumPreviewFinePrint')
  );
  const errorCheckAt = modeFn.indexOf("String(billingStatusError || '').trim()");
  const readyCheckAt = modeFn.indexOf('!billingReady');
  assert.ok(
    errorCheckAt >= 0 && errorCheckAt < readyCheckAt,
    'billingStatusError must be checked before !billingReady so a failed load shows Retry'
  );
});

test('Free users see the locked preview and never mount the live temp-mail or burner screens', () => {
  const gate = read('../src/lib/redesign/components/PremiumFeatureGate.svelte');
  const overlay = read('../src/lib/redesign/components/PremiumLockedPreview.svelte');
  const previewJs = read('../src/lib/redesign/premium-preview.js');
  const tempRoute = read('../src/routes/app/temp-mail/+page.svelte');
  const burnerRoute = read('../src/routes/app/burner/+page.svelte');
  const tempScreen = read('../src/lib/redesign/screens/TempMailScreen.svelte');
  const burnerScreen = read('../src/lib/redesign/screens/BurnerNumberScreen.svelte');

  assert.match(tempRoute, /PremiumFeatureGate feature="temp-mail"/);
  assert.match(tempRoute, /<TempMailScreen \/>/);
  assert.match(burnerRoute, /PremiumFeatureGate feature="burner"/);
  assert.match(burnerRoute, /<BurnerNumberScreen \/>/);

  assert.match(gate, /mode = premiumFeatureGateMode\(/);
  assert.match(gate, /\{#if mode === 'live'\}[\s\S]*?<slot \/>[\s\S]*?\{:else\}/);
  assert.match(gate, /beginCheckout\('premium', 'yearly'\)/);
  assert.match(gate, /on:checkout=\{\(e\) => vault\.beginCheckout\('premium', e\.detail\)\}/);
  assert.match(gate, /\{#if mode === 'preview'\}[\s\S]*?<PaywallDialog/);
  assert.doesNotMatch(gate, /\/api\/mail\/temp|\/api\/phone\/burner|\/api\/mail\/free/);
  assert.doesNotMatch(gate, /tempMailApi|burnerApi|action: 'create'|action: 'claim'|action: 'buy'|action: 'bootstrap'|action: 'products'/);
  assert.doesNotMatch(overlay, /\/api\/mail\/temp|\/api\/phone\/burner|fetch\(/);
  assert.doesNotMatch(previewJs, /fetch\(|\/api\/mail\/temp|\/api\/phone\/burner/);

  assert.match(overlay, /PREMIUM_PREVIEW_CTA/);
  assert.match(overlay, /: ctaLabel\}/);
  // The sample screen is clearly an example: captioned, hidden from screen readers, not interactive.
  assert.match(overlay, /class="pp-example-frame" aria-hidden="true" inert/);
  assert.match(overlay, /\{exampleCaption\}/);
  assert.doesNotMatch(overlay, /—/);
  assert.match(overlay, /seePlans/);
  assert.match(overlay, /aria-label=\{PREMIUM_PREVIEW_LOCK_LABEL\}/);
  assert.match(overlay, /premiumPreviewFinePrint/);
  assert.match(overlay, /\{finePrint\}/);
  assert.match(gate, /\{mailSample\.exampleLabel\}/);
  assert.match(gate, /\{mailSample\.local\}/);
  assert.match(gate, /\{burnerSample\.phone\}/);
  assert.match(previewJs, /inbox@example\.com/);
  assert.doesNotMatch(previewJs, /scout-demo@loginscout\.com|@loginscout\.com/);
  assert.match(previewJs, /\+1 \(555\) 010-0199/);

  const loadingBlock = gate.slice(
    gate.indexOf("mode === 'loading'"),
    gate.indexOf("{:else if mode === 'error'}")
  );
  const errorBlock = gate.slice(
    gate.indexOf("{:else if mode === 'error'}"),
    gate.indexOf('<PremiumLockedPreview')
  );
  assert.match(loadingBlock, /data-premium-preview-loading/);
  assert.match(loadingBlock, /Checking your plan/);
  assert.doesNotMatch(loadingBlock, /PaywallDialog|startYearlyTrial|Retry|Start 3-day/);
  assert.match(errorBlock, /data-premium-preview-error/);
  assert.match(errorBlock, /retryBilling/);
  assert.match(errorBlock, />\s*Retry\s*</);
  assert.doesNotMatch(errorBlock, /PaywallDialog|startYearlyTrial|Start 3-day|beginCheckout/);
  assert.match(gate, /function retryBilling\(\) \{\s*void vault\.loadBillingStatus\(\);/);
  assert.match(gate, /if \(mode !== 'preview'\) return;\s*void vault\.beginCheckout\('premium', 'yearly'\)/);
  assert.match(gate, /prefers-reduced-motion: reduce/);

  assert.match(tempScreen, /async function startSession\(\) \{\s*if \(!paidPlan\) return;/);
  assert.match(tempScreen, /if \(!paidPlan\) return;\s*if \(!canCallVaultTempMail\(snap\)\) return;/);
  assert.match(tempScreen, /if \(!paidPlan\) return;\s*if \(!canCallVaultTempMail\(snap\)\) return;\s*if \(mailView === 'sent'\)/);
  assert.doesNotMatch(burnerScreen, /PremiumFeatureGate|PremiumLockedPreview|isPaidVaultPlan/);
  assert.match(burnerScreen, /burnerApi\('bootstrap'/);
});

test('Premium still loads the real Temp mail and Burner screens from the same routes', () => {
  const tempRoute = read('../src/routes/app/temp-mail/+page.svelte');
  const burnerRoute = read('../src/routes/app/burner/+page.svelte');
  const gate = read('../src/lib/redesign/components/PremiumFeatureGate.svelte');
  const tempScreen = read('../src/lib/redesign/screens/TempMailScreen.svelte');
  const burnerScreen = read('../src/lib/redesign/screens/BurnerNumberScreen.svelte');

  assert.match(gate, /\{#if mode === 'live'\}\s*<slot \/>/);
  assert.match(tempRoute, /<PremiumFeatureGate feature="temp-mail">\s*<TempMailScreen \/>\s*<\/PremiumFeatureGate>/);
  assert.match(burnerRoute, /<PremiumFeatureGate feature="burner">\s*<BurnerNumberScreen \/>\s*<\/PremiumFeatureGate>/);
  assert.match(tempScreen, /tempMailApi\('create'/);
  assert.match(tempScreen, /tempMailApi\('inbox'/);
  assert.match(burnerScreen, /async function startSession/);
  assert.match(burnerScreen, /burnerApi\('buy'/);
  assert.match(burnerScreen, /burnerApi\('products'/);
});

test('server-side temp-mail create/claim hard gates for Free are unchanged', async () => {
  const api = read('../functions/api/mail/temp.js');
  assert.match(api, /if \(action === 'create'\) \{\s*if \(!paid\) return premiumRequiredResponse\(entitlement\);/);
  assert.match(api, /if \(!paid\) \{\s*return \{ \.\.\.premiumRequiredPayload\(\), status: 403 \};/);

  const env = testEnv();
  const username = createUser(env, 'preview-free-mail');
  await getEntitlement(env, username);

  const created = await postJson(tempMailPost, env, '/api/mail/temp', {
    action: 'create',
    username,
    authHash: AUTH_HASH,
    displayName: 'Free User'
  });
  assert.equal(created.status, 403);
  assert.equal(created.body.code, 'premium_required');
  assert.equal(created.body.premiumRequired, true);
  assert.equal(
    env.DB.database.prepare('SELECT COUNT(*) AS n FROM temp_mailboxes WHERE user_id = ?').get(username)?.n || 0,
    0
  );

  const claimed = await postJson(tempMailPost, env, '/api/mail/temp', {
    action: 'claim',
    username,
    authHash: AUTH_HASH,
    address: 'previewfreemailxyz@privatesolution.org'
  });
  assert.equal(claimed.status, 403);
  assert.equal(claimed.body.code, 'premium_required');

  const premiumName = createUser(env, 'preview-premium-mail');
  await grantPremium(env, premiumName);
  const premiumCreated = await postJson(tempMailPost, env, '/api/mail/temp', {
    action: 'create',
    username: premiumName,
    authHash: AUTH_HASH,
    displayName: 'Premium User'
  });
  assert.equal(premiumCreated.status, 200);
  assert.equal(premiumCreated.body.premiumRequired, false);
  assert.ok(premiumCreated.body.mailbox?.address);
});

test('server-side burner 403 for Free is unchanged and does not browse or buy numbers', async () => {
  const api = read('../functions/api/phone/burner.js');
  assert.match(api, /if \(!access\.paid\) \{\s*return premiumRequired\(access\);/);

  const env = testEnv();
  const username = createUser(env, 'preview-free-burner');
  await getEntitlement(env, username);

  const originalFetch = globalThis.fetch;
  const providerPaths = [];
  globalThis.fetch = async (url) => {
    providerPaths.push(new URL(url).pathname);
    throw new Error(`Free preview must not call 5sim: ${url}`);
  };

  try {
    for (const action of ['bootstrap', 'buy', 'products', 'countries']) {
      const result = await postJson(burnerPost, env, '/api/phone/burner', {
        action,
        username,
        authHash: AUTH_HASH,
        country: 'usa',
        operator: 'any',
        product: 'telegram'
      });
      assert.equal(result.status, 403, action);
      assert.equal(result.body.code, 'premium_required', action);
    }
    assert.deepEqual(providerPaths, []);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('a failed billing status load records an error and does not invent a paid plan', async () => {
  const originalFetch = globalThis.fetch;
  const controller = createBillingController({
    getCredentials: () => ({ username: 'preview-user', authHash: AUTH_HASH })
  });
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ error: 'status unavailable' }), {
      status: 500,
      headers: { 'content-type': 'application/json' }
    });
  try {
    assert.equal(get(controller.billingReady), false);
    assert.equal(get(controller.billingStatusError), '');
    assert.equal(get(controller.billing).plan, 'free');
    await controller.loadBillingStatus();
    assert.equal(get(controller.billingReady), false);
    assert.equal(get(controller.billingLoading), false);
    assert.equal(get(controller.billing).plan, 'free');
    assert.match(get(controller.billingStatusError), /Could not refresh your plan/);
    assert.equal(
      premiumFeatureGateMode({
        billingReady: get(controller.billingReady),
        billingLoading: get(controller.billingLoading),
        billingStatusError: get(controller.billingStatusError),
        plan: get(controller.billing).plan
      }),
      'error'
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Retry can recover from a billing status failure without opening checkout', async () => {
  const originalFetch = globalThis.fetch;
  const controller = createBillingController({
    getCredentials: () => ({ username: 'preview-user', authHash: AUTH_HASH })
  });
  let calls = 0;
  globalThis.fetch = async (url) => {
    calls += 1;
    assert.match(String(url), /\/api\/billing\/status$/);
    if (calls === 1) {
      return new Response(JSON.stringify({ error: 'status unavailable' }), {
        status: 500,
        headers: { 'content-type': 'application/json' }
      });
    }
    return Response.json({
      plan: 'premium',
      status: 'trialing',
      limit: 100,
      usage: 0,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      hasBillingAccount: true
    });
  };
  try {
    await controller.loadBillingStatus();
    assert.equal(
      premiumFeatureGateMode({
        billingReady: get(controller.billingReady),
        billingStatusError: get(controller.billingStatusError),
        plan: get(controller.billing).plan
      }),
      'error'
    );
    await controller.loadBillingStatus();
    assert.equal(get(controller.billingStatusError), '');
    assert.equal(get(controller.billing).plan, 'premium');
    assert.equal(
      premiumFeatureGateMode({
        billingReady: get(controller.billingReady),
        billingLoading: get(controller.billingLoading),
        billingStatusError: get(controller.billingStatusError),
        plan: get(controller.billing).plan
      }),
      'live'
    );
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('the locked preview does not import checkout, auth, Stripe, or vault crypto', () => {
  const gate = read('../src/lib/redesign/components/PremiumFeatureGate.svelte');
  const overlay = read('../src/lib/redesign/components/PremiumLockedPreview.svelte');
  const previewJs = read('../src/lib/redesign/premium-preview.js');
  const billing = read('../src/app/session/billing.js');
  for (const source of [gate, overlay, previewJs, billing]) {
    assert.doesNotMatch(source, /functions\/api\/billing\/checkout|vault crypto|from '\.\/crypto|Stripe\(/);
  }
  assert.match(billing, /billingStatusError\.set\(/);
  assert.match(billing, /billingStatusError\.set\(''\)/);
  assert.match(billing, /billingReady\.set\(true\)/);
  assert.doesNotMatch(
    billing,
    /finally \{[\s\S]*billingReady\.set\(true\)/,
    'billingReady is set only after a successful status load'
  );
});

test('Free and unknown billing never call POST /api/mail/temp from the client', () => {
  const sidebar = read('../src/lib/redesign/components/Sidebar.svelte');
  const provider = read('../src/lib/VaultAppProvider.svelte');
  const form = read('../src/lib/redesign/panels/AccountFormPanel.svelte');
  const helper = read('../src/components/TempMailHelper.svelte');
  const page = read('../src/components/TempMailPage.svelte');
  const keep = provider.slice(
    provider.indexOf('onTempMailKeep:'),
    provider.indexOf('onOpenAddPanel:')
  );

  assert.match(sidebar, /canCallVaultTempMail\(snap\)/);
  assert.match(sidebar, /if \(!canCallVaultTempMail\(snap\)\) \{\s*tempMailUnread\.set\(0\);\s*return;/);
  assert.match(keep, /canCallVaultTempMail\(/);
  assert.match(keep, /return;/);
  assert.ok(keep.indexOf('canCallVaultTempMail') < keep.indexOf("fetch('/api/mail/temp'"));
  assert.match(form, /assistantPlanAccess\(\$state/);
  assert.match(form, /paidPlan = mailAccess\.canMint/);
  assert.match(form, /if \(!paidPlan\) \{\s*const nextError = new Error/);
  assert.match(helper, /async function startSession\(\) \{\s*if \(!canCreate\) return;/);
  assert.match(page, /async function startSession\(\) \{\s*if \(!paidPlan\) return;/);
  assert.match(page, /if \(!paidPlan\) return;\s*if \(!silent\)/);
});
