import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  CHECKOUT_INTENT_KEY,
  PREMIUM_MONTHLY_PRICE,
  PREMIUM_YEARLY_PRICE,
  clearCheckoutIntent,
  comparisonRows,
  formatMoney,
  premiumPricing,
  pricingPlans,
  readCheckoutIntent,
  saveCheckoutIntent,
  signupHrefFor
} from '../src/lib/redesign/pricing.js';

test('pricing and compare show the same qualified value comparison', () => {
  const pricingPage = readFileSync(new URL('../src/routes/pricing/+page.svelte', import.meta.url), 'utf8');
  const comparePage = readFileSync(new URL('../src/routes/compare/+page.svelte', import.meta.url), 'utf8');
  const comparison = readFileSync(new URL('../src/lib/redesign/components/ValueComparison.svelte', import.meta.url), 'utf8');
  assert.match(pricingPage, /<ValueComparison onPricingPage \/>/);
  assert.match(comparePage, /<ValueComparison \/>/);
  assert.match(comparison, /PREMIUM_YEARLY_PRICE/);
  assert.match(comparison, /PREMIUM_MONTHLY_PRICE/);
  assert.match(comparison, /LoginScout does not offer browser autofill or unlimited calls and texts/);
  assert.match(comparison, /number availability or acceptance can vary/);
  assert.doesNotMatch(comparison, /\$126|guaranteed savings/i);
});

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    map
  };
}

test('prices match the published plans and are not altered', () => {
  assert.equal(PREMIUM_MONTHLY_PRICE, 4.99);
  assert.equal(PREMIUM_YEARLY_PRICE, 49);
});

test('monthly pricing shows $4.99 billed monthly', () => {
  const p = premiumPricing('monthly');
  assert.equal(p.interval, 'monthly');
  assert.equal(p.perMonthLabel, '$4.99');
  assert.equal(p.billedLabel, 'Billed monthly');
  assert.equal(p.ctaLabel, 'Upgrade to Premium');
});

test('annual pricing shows $4.08/mo, billed $49, saving $10.88 (18%)', () => {
  const p = premiumPricing('yearly');
  assert.equal(p.interval, 'yearly');
  assert.equal(p.perMonthLabel, '$4.08');
  assert.equal(p.billedLabel, 'Billed $49 annually');
  assert.equal(p.savingsPercent, 18);
  assert.equal(p.savingsLabel, 'Save 18%');
  assert.equal(p.yearlySavingsLabel, 'Save $10.88/year');
  assert.equal(p.trialDays, 3);
  assert.equal(p.ctaLabel, 'Upgrade to Premium');
  assert.match(p.ctaHint, /3-day free trial, then \$49\/year/);
});

test('default interval is yearly and unknown values fall back safely', () => {
  assert.equal(premiumPricing().interval, 'yearly');
  assert.equal(premiumPricing('weekly').interval, 'monthly');
});

test('formatMoney trims .00 only when asked', () => {
  assert.equal(formatMoney(49), '$49.00');
  assert.equal(formatMoney(49, { trimZeros: true }), '$49');
  assert.equal(formatMoney(4.083333), '$4.08');
});

test('plan CTAs route through the existing signup flow with a plan/interval hint', () => {
  assert.equal(signupHrefFor('free'), '/signup');
  assert.equal(signupHrefFor('free', 'monthly'), '/signup');
  assert.equal(signupHrefFor('premium', 'monthly'), '/signup?plan=premium&interval=monthly');
  assert.equal(signupHrefFor('premium', 'yearly'), '/signup?plan=premium&interval=yearly');
  assert.equal(signupHrefFor('premium', 'bogus'), '/signup?plan=premium&interval=yearly');
});

test('checkout intent round-trips through storage and rejects garbage', () => {
  const storage = memoryStorage();
  assert.equal(readCheckoutIntent(storage), null);

  assert.equal(saveCheckoutIntent({ plan: 'premium', interval: 'monthly' }, storage), true);
  assert.deepEqual(readCheckoutIntent(storage), { plan: 'premium', interval: 'monthly' });

  assert.equal(saveCheckoutIntent({ plan: 'free', interval: 'monthly' }, storage), false);
  assert.equal(saveCheckoutIntent({ plan: 'premium', interval: 'daily' }, storage), false);
  assert.deepEqual(readCheckoutIntent(storage), { plan: 'premium', interval: 'monthly' });

  storage.setItem(CHECKOUT_INTENT_KEY, '{not json');
  assert.equal(readCheckoutIntent(storage), null);

  saveCheckoutIntent({ plan: 'premium', interval: 'yearly' }, storage);
  clearCheckoutIntent(storage);
  assert.equal(readCheckoutIntent(storage), null);

  assert.equal(saveCheckoutIntent({ plan: 'premium', interval: 'yearly' }, null), false);
  assert.equal(readCheckoutIntent(null), null);
});

test('plan content stays within the documented feature set', () => {
  const premium = pricingPlans.find((p) => p.id === 'premium');
  const free = pricingPlans.find((p) => p.id === 'free');
  assert.ok(premium.featured && !free.featured);
  assert.deepEqual(
    free.features.map((f) => f.label),
    ['Up to 5 accounts', 'Local encryption', 'Encrypted cloud sync', 'Notes & authenticator codes', 'Encrypted backups']
  );
  assert.equal(
    free.features.some((f) => /temp mail|mailbox|burner/i.test(f.label)),
    false,
    'Free must not advertise temp mail or burner SMS'
  );
  for (const label of ['Up to 100 accounts', 'Private temp mailbox']) {
    assert.ok(premium.features.some((f) => f.label === label), `missing ${label}`);
  }
  // Every vault syncs and every card can hold quick links, so neither is sold as Premium.
  for (const label of ['Encrypted cloud sync', 'Quick links']) {
    assert.equal(premium.features.some((f) => f.label === label), false, `${label} is not Premium-only`);
    const row = comparisonRows.find((r) => r.label === label);
    assert.equal(row?.free, true, `${label} is free`);
  }
  assert.ok(premium.features.some((f) => /burner/i.test(f.label)), 'Premium must list burner SMS');
  const mailbox = comparisonRows.find((r) => /temp mail|mailbox/i.test(r.label));
  assert.ok(mailbox, 'comparison should include the private mailbox row');
  assert.equal(mailbox.free, false);
  assert.notEqual(mailbox.premium, false);
  const recoveryEmail = comparisonRows.find((r) => /recovery email/i.test(r.label));
  assert.ok(recoveryEmail, 'comparison should distinguish storing recovery email from an issued mailbox');
  assert.equal(recoveryEmail.free, true);
  assert.equal(recoveryEmail.premium, true);
  const burner = comparisonRows.find((r) => /burner/i.test(r.label));
  assert.equal(burner?.free, false);
  assert.notEqual(burner?.premium, false);
  assert.ok(comparisonRows.length >= 6);
  assert.ok(comparisonRows.every((r) => r.label && 'free' in r && 'premium' in r));
});

test('homepage and /pricing render the same plan cards from pricing.js', () => {
  const pricingPage = readFileSync(new URL('../src/routes/pricing/+page.svelte', import.meta.url), 'utf8');
  const landing = readFileSync(new URL('../src/lib/redesign/screens/LandingScreen.svelte', import.meta.url), 'utf8');
  const cards = readFileSync(new URL('../src/lib/redesign/components/pricing/PlanCards.svelte', import.meta.url), 'utf8');

  assert.match(cards, /pricingPlans/);
  assert.match(pricingPage, /<PlanCards bind:interval \/>/);
  // seo-check reads the homepage lists by these names: "Free plan includes", "Premium plan includes".
  assert.match(landing, /<PlanCards bind:interval=\{billingInterval\} headingLevel=\{3\} listLabel="plan includes" \/>/);
  assert.doesNotMatch(landing, /\$4\.99|\$49\b/, 'homepage prices must come from pricing.js');
});

test('onboarding and paywall plan copy comes from pricing.js and stays accurate', async () => {
  const { billingOptions, onboardingSteps, paywallFeatures } = await import('../src/lib/redesign/demo-data.js');
  const yearly = premiumPricing('yearly');
  const monthly = premiumPricing('monthly');
  const option = (id) => billingOptions.find((o) => o.id === id);

  assert.equal(option('yearly').price, `${yearly.perMonthLabel}/mo`);
  assert.equal(option('yearly').save, yearly.savingsLabel);
  assert.equal(option('yearly').badge, `${yearly.trialDays} days free`);
  assert.equal(option('monthly').price, `${monthly.perMonthLabel}/mo`);
  assert.equal(option('monthly').badge, 'No trial');
  assert.match(option('monthly').detail, /no trial/i);
  assert.equal(paywallFeatures.some((f) => /reminder/i.test(f)), false, 'reminders are not a Premium feature');

  // Vaults unlock with a 4-digit PIN or Google sign-in. No overclaims: the server holds the
  // PIN check hash and Google vault keys, and 2FA codes and quick notes stay on the device.
  const copy = JSON.stringify(onboardingSteps);
  assert.doesNotMatch(copy, /your password|password-derived/i);
  assert.doesNotMatch(copy, /zero-knowledge|cannot read|can't read|never leaves|end-to-end|Premium sync/i);
  assert.doesNotMatch(JSON.stringify(paywallFeatures), /sync|quick link/i, 'sync and quick links are free');
  assert.match(copy, /PIN/);
  assert.match(copy, /Google sign-in is a convenience mode/);
  assert.equal(onboardingSteps.at(-1).id, 'plan');
});
