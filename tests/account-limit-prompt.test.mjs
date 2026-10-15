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
  isAccountLimitError
} from '../src/app/session/account-limit.js';
import { createBillingController } from '../src/app/session/billing.js';
import { PLAN_LIMITS } from '../functions/_shared/billing.js';
import { PREMIUM_YEARLY_PRICE, PREMIUM_YEARLY_TRIAL_DAYS } from '../src/lib/redesign/pricing.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('PLAN_LIMITS is 5 on Free and 100 on Premium, matching PLAN_DETAILS', () => {
  assert.equal(PLAN_LIMITS.free, 5);
  assert.equal(PLAN_LIMITS.premium, 100);
  assert.equal(PLAN_LIMITS.pro, null);
  assert.equal(PLAN_DETAILS.free.limit, PLAN_LIMITS.free);
  assert.equal(PLAN_DETAILS.premium.limit, PLAN_LIMITS.premium);
  assert.equal(PLAN_DETAILS.pro.limit, PLAN_LIMITS.pro);
});

test('isAccountLimitError matches the vault API account_limit / 402 shape', () => {
  assert.equal(isAccountLimitError({ code: ACCOUNT_LIMIT_CODE, status: 402 }), true);
  assert.equal(isAccountLimitError({ code: ACCOUNT_LIMIT_CODE }), true);
  assert.equal(isAccountLimitError({ status: 402 }), true);
  assert.equal(isAccountLimitError({ status: 400, code: 'invalid_username' }), false);
  assert.equal(isAccountLimitError({ status: 409, code: 'vault_conflict' }), false);
  assert.equal(isAccountLimitError(new Error('Could not save this account.')), false);
  assert.equal(isAccountLimitError(null), false);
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

test('openUpgrade(account_limit) opens the limit prompt instead of the full paywall', () => {
  const billing = createBillingController({
    getCredentials: () => ({ username: 'player', authHash: 'hash' })
  });
  billing.openUpgrade(ACCOUNT_LIMIT_UPGRADE_REASON);
  assert.equal(get(billing.accountLimitPromptOpen), true);
  assert.equal(get(billing.upgradeOpen), false);

  billing.closeUpgrade();
  assert.equal(get(billing.accountLimitPromptOpen), false);

  billing.openUpgrade();
  assert.equal(get(billing.upgradeOpen), true);
  assert.equal(get(billing.accountLimitPromptOpen), false);
});

test('the unlocked vault hosts the prompt and starts yearly Premium checkout', () => {
  const provider = read('../src/lib/VaultAppProvider.svelte');
  const dialog = read('../src/lib/redesign/panels/AccountLimitDialog.svelte');
  assert.match(provider, /AccountLimitDialog/);
  assert.match(provider, /accountLimitPromptOpen/);
  assert.match(
    provider,
    /beginCheckout\(ACCOUNT_LIMIT_CHECKOUT_PLAN, ACCOUNT_LIMIT_CHECKOUT_INTERVAL\)/
  );
  assert.match(dialog, /accountLimitPromptCopy/);
  assert.match(dialog, /copy\.headline/);
  assert.match(dialog, /copy\.cta/);
  assert.match(dialog, /copy\.dismiss/);
  assert.match(dialog, /copy\.finePrint/);
  assert.match(dialog, /dispatch\('checkout', 'yearly'\)/);
});

test('adding an account at the Free limit opens the prompt instead of a bare error', () => {
  const library = read('../src/lib/redesign/screens/LibraryScreen.svelte');
  const form = read('../src/app/ui/add-account-form.js');
  const provider = read('../src/lib/VaultAppProvider.svelte');
  assert.match(library, /if \(atLimit\) \{\s*vault\.openUpgrade\('account_limit'\);/);
  assert.match(library, /accountLimitPromptOpen \|\| atLimit/);
  assert.match(form, /openUpgrade\(ACCOUNT_LIMIT_UPGRADE_REASON\)/);
  assert.match(form, /isAccountLimitError\(error\)/);
  assert.match(provider, /onAccountLimit: \(\) => billingController\.openUpgrade\('account_limit'\)/);
  assert.match(provider, /openUpgrade\('account_limit'\)/);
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
