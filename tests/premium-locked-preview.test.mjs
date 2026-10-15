import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { getEntitlement } from '../functions/_shared/billing.js';
import { BURNER_MONTHLY_LIMITS } from '../functions/_shared/burner-quota.js';
import { onRequestPost as tempMailPost } from '../functions/api/mail/temp.js';
import { onRequestPost as burnerPost } from '../functions/api/phone/burner.js';
import { visibleAppNav } from '../src/lib/private-number-flag.js';
import {
  BURNER_PREVIEW,
  BURNER_PREVIEW_SAMPLE,
  PREMIUM_BURNER_MONTHLY,
  PREMIUM_PREVIEW_BENEFITS,
  PREMIUM_PREVIEW_CTA,
  TEMP_MAIL_PREVIEW,
  TEMP_MAIL_PREVIEW_SAMPLE,
  isPaidVaultPlan,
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
  assert.match(sidebar, /href="\/app\/temp-mail"/);
  assert.match(sidebar, /href="\/app\/burner"/);
});

test('preview copy matches BURNER_MONTHLY_LIMITS and names the yearly trial honestly', () => {
  assert.equal(isPaidVaultPlan('free'), false);
  assert.equal(isPaidVaultPlan('premium'), true);
  assert.equal(isPaidVaultPlan('pro'), true);
  assert.equal(BURNER_MONTHLY_LIMITS.free, 0);
  assert.equal(BURNER_MONTHLY_LIMITS.premium, PREMIUM_BURNER_MONTHLY);
  assert.equal(BURNER_MONTHLY_LIMITS.pro, PREMIUM_BURNER_MONTHLY);
  assert.equal(PREMIUM_PREVIEW_CTA, 'Start 3-day free trial');
  assert.match(PREMIUM_PREVIEW_BENEFITS.join(' '), /private temp inbox/i);
  assert.match(
    PREMIUM_PREVIEW_BENEFITS.join(' '),
    new RegExp(`${BURNER_MONTHLY_LIMITS.premium} burner number each month`)
  );
  const print = premiumPreviewFinePrint();
  assert.match(print, /Yearly Premium only/i);
  assert.match(print, /asks for a card/i);
  assert.match(TEMP_MAIL_PREVIEW.body, /does not include a LoginScout-issued inbox/i);
  assert.match(BURNER_PREVIEW.body, new RegExp(`${BURNER_MONTHLY_LIMITS.premium} burner number per month`));
  assert.match(BURNER_PREVIEW.body, /cannot buy or browse/i);
  assert.equal(premiumPreviewFor('temp-mail'), TEMP_MAIL_PREVIEW);
  assert.equal(premiumPreviewFor('burner'), BURNER_PREVIEW);
  assert.equal(TEMP_MAIL_PREVIEW_SAMPLE.exampleLabel, 'Example');
  assert.equal(BURNER_PREVIEW_SAMPLE.exampleLabel, 'Example');
  assert.equal(BURNER_PREVIEW_SAMPLE.monthlyLimit, BURNER_MONTHLY_LIMITS.premium);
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

  assert.match(gate, /paidPlan = isPaidVaultPlan\(snap\.billing\?\.plan\)/);
  assert.match(gate, /\{#if paidPlan\}[\s\S]*?<slot \/>[\s\S]*?\{:else\}/);
  assert.match(gate, /beginCheckout\('premium', 'yearly'\)/);
  assert.match(gate, /on:checkout=\{\(e\) => vault\.beginCheckout\('premium', e\.detail\)\}/);
  assert.doesNotMatch(gate, /\/api\/mail\/temp|\/api\/phone\/burner|\/api\/mail\/free/);
  assert.doesNotMatch(gate, /tempMailApi|burnerApi|action: 'create'|action: 'claim'|action: 'buy'|action: 'bootstrap'|action: 'products'/);
  assert.doesNotMatch(overlay, /\/api\/mail\/temp|\/api\/phone\/burner|fetch\(/);
  assert.doesNotMatch(previewJs, /fetch\(|\/api\/mail\/temp|\/api\/phone\/burner/);

  assert.match(overlay, /PREMIUM_PREVIEW_CTA/);
  assert.match(overlay, /: ctaLabel\}/);
  assert.match(overlay, /Example preview — not a real inbox or number/);
  assert.match(overlay, /filter: blur/);
  assert.match(overlay, /premiumPreviewFinePrint/);
  assert.match(overlay, /\{finePrint\}/);
  assert.match(gate, /\{mailSample\.exampleLabel\}/);
  assert.match(gate, /\{mailSample\.local\}/);
  assert.match(gate, /\{burnerSample\.phone\}/);
  assert.match(previewJs, /scout-demo@loginscout\.com/);
  assert.match(previewJs, /\+1 \(555\) 010-0199/);

  assert.match(tempScreen, /async function startSession\(\) \{\s*if \(!paidPlan\) return;/);
  assert.match(tempScreen, /if \(!paidPlan\) return;\s*if \(mailView === 'sent'\)/);
  assert.doesNotMatch(burnerScreen, /PremiumFeatureGate|PremiumLockedPreview|isPaidVaultPlan/);
  assert.match(burnerScreen, /burnerApi\('bootstrap'/);
});

test('Premium still loads the real Temp mail and Burner screens from the same routes', () => {
  const tempRoute = read('../src/routes/app/temp-mail/+page.svelte');
  const burnerRoute = read('../src/routes/app/burner/+page.svelte');
  const gate = read('../src/lib/redesign/components/PremiumFeatureGate.svelte');
  const tempScreen = read('../src/lib/redesign/screens/TempMailScreen.svelte');
  const burnerScreen = read('../src/lib/redesign/screens/BurnerNumberScreen.svelte');

  assert.match(gate, /\{#if paidPlan\}\s*<slot \/>/);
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
