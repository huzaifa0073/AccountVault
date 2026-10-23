import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { checkoutArgs } from '../src/app/session/billing.js';

test('checkout treats a paywall interval as a Premium plan', () => {
  assert.deepEqual(checkoutArgs('yearly'), { plan: 'premium', interval: 'yearly' });
  assert.deepEqual(checkoutArgs('monthly', 'yearly'), { plan: 'premium', interval: 'monthly' });
});

test('checkout keeps explicit plans and defaults unknown intervals to yearly', () => {
  assert.deepEqual(checkoutArgs('premium', 'monthly'), { plan: 'premium', interval: 'monthly' });
  assert.deepEqual(checkoutArgs('premium', 'weekly'), { plan: 'premium', interval: 'yearly' });
  assert.deepEqual(checkoutArgs('pro', 'yearly'), { plan: 'pro', interval: 'yearly' });
});

test('every in-app paywall starts a Premium checkout and shows billing errors', () => {
  const dir = new URL('../src/lib/redesign/screens/', import.meta.url);
  const screens = readdirSync(dir).filter((f) => f.endsWith('.svelte'));
  let paywalls = 0;
  for (const file of screens) {
    const source = readFileSync(new URL(file, dir), 'utf8');
    const calls = source.match(/on:checkout=\{[^}]*\}/g) || [];
    for (const call of calls) {
      paywalls += 1;
      assert.match(call, /beginCheckout\('premium', e\.detail\)/, `${file}: ${call}`);
    }
    if (calls.length) assert.match(source, /message=\{snap\.billingMessage\}/, `${file} shows billing errors`);
  }
  assert.ok(paywalls >= 7, `found ${paywalls} paywalls`);
});

test('the paywall does not fake a checkout delay', () => {
  const source = readFileSync(new URL('../src/lib/redesign/panels/PaywallDialog.svelte', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /setTimeout/);
});

test('monthly on the paywall is labeled as no trial', () => {
  const source = readFileSync(new URL('../src/lib/redesign/panels/PaywallDialog.svelte', import.meta.url), 'utf8');
  assert.match(source, /PREMIUM_MONTHLY_PRICE/);
  assert.match(source, /No trial\. \$\{formatMoney\(PREMIUM_MONTHLY_PRICE\)\}\/month/);
  const yearlyCta = source.match(/checkoutLabel = selected === 'yearly' \? `Try Premium free for \$\{PREMIUM_YEARLY_TRIAL_DAYS\} days` : 'Continue to checkout'/);
  assert.ok(yearlyCta, 'yearly keeps the trial CTA; monthly does not');
});
