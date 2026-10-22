import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ONBOARDING_KEY } from '../src/app/constants.js';
import { shouldSkipOnboardingForAppLaunch } from '../src/app/onboarding-route.js';

const storage = (value) => ({ getItem: (k) => (k === ONBOARDING_KEY ? value : null) });

test('app launch skips onboarding once the tour is done', () => {
  assert.equal(shouldSkipOnboardingForAppLaunch({ search: '?source=android' }, storage('complete')), true);
});

test('first app launch shows onboarding', () => {
  assert.equal(shouldSkipOnboardingForAppLaunch({ search: '?source=android' }, storage(null)), false);
});

test('website visitors to /onboarding are never redirected', () => {
  assert.equal(shouldSkipOnboardingForAppLaunch({ search: '' }, storage('complete')), false);
  assert.equal(shouldSkipOnboardingForAppLaunch({ search: '?step=2' }, storage('complete')), false);
});

test('web manifest has the large icons the Android app needs', () => {
  const manifest = JSON.parse(readFileSync(new URL('../static/site.webmanifest', import.meta.url), 'utf8'));
  assert.ok(manifest.icons.some((i) => i.sizes === '512x512' && i.purpose === 'any'));
  assert.ok(manifest.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'));
});

test('onboarding page uses the app-launch skip', () => {
  const page = readFileSync(new URL('../src/routes/(vault)/onboarding/+page.svelte', import.meta.url), 'utf8');
  assert.match(page, /shouldSkipOnboardingForAppLaunch\(window\.location, localStorage\)/);
});
