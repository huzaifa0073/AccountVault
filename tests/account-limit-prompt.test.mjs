import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { get } from 'svelte/store';
import { PLAN_DETAILS } from '../src/app/constants.js';
import {
  ACCOUNT_LIMIT_CHECKOUT_INTERVAL,
  ACCOUNT_LIMIT_CHECKOUT_PLAN,
  ACCOUNT_LIMIT_CODE,
  ACCOUNT_LIMIT_UPGRADE_REASON,
  accountLimitPromptCopy,
  canOpenAccountLimitPrompt,
  isAccountLimitError,
  isConfirmedFreeAtLimit,
  isPaidOrTrialingPlan
} from '../src/app/session/account-limit.js';
import { createBillingController } from '../src/app/session/billing.js';
import { PLAN_LIMITS } from '../functions/_shared/billing.js';
import { PREMIUM_YEARLY_PRICE, PREMIUM_YEARLY_TRIAL_DAYS } from '../src/lib/redesign/pricing.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

function mockBillingFetch(handler) {
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => handler(String(url), init);
  return () => {
    globalThis.fetch = original;
  };
}

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body
  };
}

test('PLAN_LIMITS is 5 on Free and 100 on Premium, matching PLAN_DETAILS', () => {
  assert.equal(PLAN_LIMITS.free, 5);
  assert.equal(PLAN_LIMITS.premium, 100);
  assert.equal(PLAN_LIMITS.pro, null);
  assert.equal(PLAN_DETAILS.free.limit, PLAN_LIMITS.free);
  assert.equal(PLAN_DETAILS.premium.limit, PLAN_LIMITS.premium);
  assert.equal(PLAN_DETAILS.pro.limit, PLAN_LIMITS.pro);
});

test('isAccountLimitError requires code account_limit, not a bare 402', () => {
  assert.equal(isAccountLimitError({ code: ACCOUNT_LIMIT_CODE, status: 402 }), true);
  assert.equal(isAccountLimitError({ code: ACCOUNT_LIMIT_CODE }), true);
  assert.equal(isAccountLimitError({ status: 402 }), false);
  assert.equal(isAccountLimitError({ status: 400, code: 'invalid_username' }), false);
  assert.equal(isAccountLimitError({ status: 409, code: 'vault_conflict' }), false);
  assert.equal(isAccountLimitError(new Error('Could not save this account.')), false);
  assert.equal(isAccountLimitError(null), false);
});

test('paid and trialing plans never count as the Free cap', () => {
  assert.equal(isPaidOrTrialingPlan({ plan: 'free' }), false);
  assert.equal(isPaidOrTrialingPlan({ plan: 'premium' }), true);
  assert.equal(isPaidOrTrialingPlan({ plan: 'pro' }), true);
  assert.equal(isPaidOrTrialingPlan({ plan: 'free', status: 'trialing' }), true);
  assert.equal(isPaidOrTrialingPlan({ plan: 'premium', status: 'trialing' }), true);
  assert.equal(canOpenAccountLimitPrompt(false, { plan: 'free' }), false);
  assert.equal(canOpenAccountLimitPrompt(true, { plan: 'free' }), true);
  assert.equal(canOpenAccountLimitPrompt(true, { plan: 'premium', status: 'trialing' }), false);
  assert.equal(canOpenAccountLimitPrompt(true, { plan: 'pro' }), false);
  assert.equal(
    isConfirmedFreeAtLimit({
      billingReady: false,
      plan: 'free',
      limit: 5,
      accountCount: 5
    }),
    false,
    'defaults while loading are not a confirmed Free cap'
  );
  assert.equal(
    isConfirmedFreeAtLimit({ billingReady: true, plan: 'free', limit: 5, accountCount: 5 }),
    true
  );
  assert.equal(
    isConfirmedFreeAtLimit({
      billingReady: true,
      plan: 'premium',
      status: 'trialing',
      limit: 100,
      accountCount: 8
    }),
    false
  );
  assert.equal(
    isConfirmedFreeAtLimit({ billingReady: true, plan: 'pro', limit: null, accountCount: 20 }),
    false
  );
});

test('the out-of-room prompt is honest about the yearly trial, a card, and Premium room', () => {
  const copy = accountLimitPromptCopy();
  assert.equal(copy.headline, "You're out of room");
  assert.equal(copy.cta, `Try Premium free for ${PREMIUM_YEARLY_TRIAL_DAYS} days`);
  assert.equal(copy.dismiss, 'Not now');
  assert.match(copy.body, new RegExp(`Free plan holds ${PLAN_LIMITS.free} accounts`));
  assert.match(copy.body, new RegExp(`Premium holds ${PLAN_LIMITS.premium}`));
  assert.match(copy.finePrint, new RegExp(`${PREMIUM_YEARLY_TRIAL_DAYS}-day trial is on the yearly plan`));
  assert.match(copy.finePrint, /asks for a card/);
  assert.match(copy.finePrint, new RegExp(`\\$${PREMIUM_YEARLY_PRICE}\\/year`));
  assert.equal(ACCOUNT_LIMIT_CHECKOUT_PLAN, 'premium');
  assert.equal(ACCOUNT_LIMIT_CHECKOUT_INTERVAL, 'yearly');
});

test('openUpgrade(account_limit) stays closed until billing confirms Free', () => {
  const billing = createBillingController({
    getCredentials: () => ({ username: 'player', authHash: 'hash' })
  });
  assert.equal(get(billing.billingReady), false);
  assert.equal(get(billing.billing).plan, 'free');
  assert.equal(get(billing.billing).limit, 5);
  assert.equal(billing.openUpgrade(ACCOUNT_LIMIT_UPGRADE_REASON), false);
  assert.equal(get(billing.accountLimitPromptOpen), false);
  assert.equal(get(billing.upgradeOpen), false);
});

test('a paid or trialing vault never opens the Free account-limit prompt', async () => {
  const restore = mockBillingFetch(() =>
    jsonResponse({
      plan: 'premium',
      status: 'trialing',
      limit: 100,
      usage: 8,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      hasBillingAccount: true
    })
  );
  try {
    const billing = createBillingController({
      getCredentials: () => ({ username: 'plus', authHash: 'hash' })
    });
    await billing.loadBillingStatus();
    assert.equal(get(billing.billingReady), true);
    assert.equal(get(billing.billing).plan, 'premium');
    assert.equal(billing.openUpgrade(ACCOUNT_LIMIT_UPGRADE_REASON), false);
    assert.equal(get(billing.accountLimitPromptOpen), false);
  } finally {
    restore();
  }
});

test('billing status failure does not mark ready or open the limit prompt', async () => {
  const restore = mockBillingFetch(() => jsonResponse({ error: 'down' }, 500));
  try {
    const billing = createBillingController({
      getCredentials: () => ({ username: 'player', authHash: 'hash' })
    });
    await billing.loadBillingStatus();
    assert.equal(get(billing.billingReady), false);
    assert.equal(get(billing.billing).plan, 'free');
    assert.match(get(billing.billingStatusError), /Could not refresh your plan/);
    assert.doesNotMatch(get(billing.billingStatusError), /paywall|upgrade|Premium/i);
    assert.equal(billing.openUpgrade(ACCOUNT_LIMIT_UPGRADE_REASON), false);
    assert.equal(get(billing.accountLimitPromptOpen), false);
  } finally {
    restore();
  }
});

test('a confirmed Free vault can open the account-limit prompt', async () => {
  const restore = mockBillingFetch(() =>
    jsonResponse({
      plan: 'free',
      status: 'inactive',
      limit: 5,
      usage: 5,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      hasBillingAccount: false
    })
  );
  try {
    const billing = createBillingController({
      getCredentials: () => ({ username: 'player', authHash: 'hash' })
    });
    await billing.loadBillingStatus();
    assert.equal(get(billing.billingReady), true);
    assert.equal(billing.openUpgrade(ACCOUNT_LIMIT_UPGRADE_REASON), true);
    assert.equal(get(billing.accountLimitPromptOpen), true);
    assert.equal(get(billing.upgradeOpen), false);

    billing.closeUpgrade();
    assert.equal(get(billing.accountLimitPromptOpen), false);

    billing.openUpgrade();
    assert.equal(get(billing.upgradeOpen), true);
    assert.equal(get(billing.accountLimitPromptOpen), false);
  } finally {
    restore();
  }
});

test('the unlocked vault hosts the prompt and starts yearly Premium checkout', () => {
  const provider = read('../src/lib/VaultAppProvider.svelte');
  const dialog = read('../src/lib/redesign/panels/AccountLimitDialog.svelte');
  const library = read('../src/lib/redesign/screens/LibraryScreen.svelte');
  const settings = read('../src/lib/redesign/screens/SettingsScreen.svelte');
  assert.match(provider, /AccountLimitDialog/);
  assert.match(provider, /accountLimitPromptOpen/);
  assert.match(provider, /isConfirmedFreeAtLimit/);
  assert.match(
    provider,
    /beginCheckout\(ACCOUNT_LIMIT_CHECKOUT_PLAN, ACCOUNT_LIMIT_CHECKOUT_INTERVAL\)/
  );
  assert.match(provider, /billingReady && Number\.isFinite\(accountLimit\)/);
  assert.match(dialog, /accountLimitPromptCopy/);
  assert.match(dialog, /copy\.headline/);
  assert.match(dialog, /copy\.cta/);
  assert.match(dialog, /copy\.dismiss/);
  assert.match(dialog, /copy\.finePrint/);
  assert.match(dialog, /dispatch\('checkout', 'yearly'\)/);
  assert.match(dialog, /ctaWrap\?\.querySelector\?\.\('button'\)\?\.focus\(\)/);
  assert.match(library, /snap\.billingStatusError/);
  assert.match(library, />\s*Retry\s*</);
  assert.match(library, /vault\.loadBillingStatus\(\)/);
  assert.match(settings, /snap\.billingStatusError/);
  assert.match(settings, />\s*Retry\s*</);
});

test('adding an account at the Free limit opens the prompt instead of a bare error', () => {
  const library = read('../src/lib/redesign/screens/LibraryScreen.svelte');
  const form = read('../src/app/ui/add-account-form.js');
  const provider = read('../src/lib/VaultAppProvider.svelte');
  const billing = read('../src/app/session/billing.js');
  const assistant = read('../src/lib/redesign/account-assistant/AccountAssistant.svelte');
  const saveFn = assistant.slice(
    assistant.indexOf('async function handleSave()'),
    assistant.indexOf('async function handleMintInbox()')
  );
  assert.match(library, /if \(atLimit\) \{\s*vault\.openUpgrade\('account_limit'\);/);
  assert.match(library, /accountLimitPromptOpen \|\| atLimit/);
  assert.match(library, /if \(snap\.upgradeOpen && !snap\.accountLimitPromptOpen\) paywallOpen = true;/);
  assert.match(library, /if \(snap\.accountLimitPromptOpen\) paywallOpen = false;/);
  assert.match(saveFn, /accountLimitPromptOpen/);
  assert.match(saveFn, /openUpgrade\?\.\('account_limit'\)/);
  assert.doesNotMatch(saveFn, /openUpgrade\?\.\(\)/);
  assert.match(form, /openUpgrade\(ACCOUNT_LIMIT_UPGRADE_REASON\)/);
  assert.match(form, /isAccountLimitError\(error\)/);
  assert.match(form, /getAccounts\(\)\.filter\(\(account\) => account\?\.id !== newAccount\.id\)/);
  assert.match(provider, /onAccountLimit: \(\) => billingController\.openUpgrade\('account_limit'\)/);
  assert.match(provider, /openUpgrade\('account_limit'\)/);
  assert.match(billing, /billingReady\.set\(true\)/);
  assert.match(billing, /billingReady\.set\(false\)/);
  assert.doesNotMatch(
    billing,
    /finally \{[\s\S]*billingReady\.set\(true\)/,
    'failure must not mark billingReady as success'
  );
});

test('cloud save and register still reject over-limit vaults with account_limit', () => {
  const api = read('../functions/api/vault.js');
  const session = read('../src/app/session/vault-session.js');
  assert.equal([...api.matchAll(/code: 'account_limit'/g)].length, 2, 'save and register');
  assert.match(api, /402/);
  assert.doesNotMatch(api, /PLAN_LIMITS\s*=/);
  assert.match(session, /isAccountLimitError\(error\)/);
  assert.match(session, /hooks\.onAccountLimit\?\.\(error\)/);
  assert.match(session, /isAccountLimitError\(registerError\)/);
});
