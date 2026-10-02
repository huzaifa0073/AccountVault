import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');

test('homepage and header CTAs are visible before the session check answers', () => {
  const header = read('lib/redesign/components/LandingHeader.svelte');
  const landing = read('lib/redesign/screens/LandingScreen.svelte');
  for (const source of [header, landing]) {
    assert.doesNotMatch(source, /auth-ctas-pending/);
    assert.doesNotMatch(source, /aria-hidden=\{authPending\}/);
  }
  assert.match(landing, /\{#if !auth\.authenticated\}\s*<ul class="hero-assurances"/);
});

test('phones get a signup button in the header, not only inside the menu', () => {
  const header = read('lib/redesign/components/LandingHeader.svelte');
  assert.match(header, /label: 'Sign up free'/);
  assert.match(header, /<div class="flex items-center gap-1\.5 sm:hidden">\s*<Button size="sm" href=\{mobileCta\.href\}>/);
});

test('signup acknowledges a Premium or trial choice and shows the username rules', () => {
  const auth = read('lib/redesign/screens/AuthScreen.svelte');
  assert.match(auth, /then start your 3-day free trial/);
  assert.match(auth, /params\.get\('plan'\) === 'premium'/);
  assert.match(auth, /a–z, 0–9, dot, dash or underscore/);
});

test('the vault continues to checkout when Premium was picked before signup', () => {
  const library = read('lib/redesign/screens/LibraryScreen.svelte');
  assert.match(library, /readCheckoutIntent\(\)/);
  assert.match(library, /clearCheckoutIntent\(\)/);
  assert.match(library, /vault\.beginCheckout\('premium', intent\.interval\)/);
  assert.match(library, /if \(started\)/);
  assert.match(library, /Retry checkout/);
  assert.match(library, /checkoutError/);
  assert.match(library, /billingReady/);
});
