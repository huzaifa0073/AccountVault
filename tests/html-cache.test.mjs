import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MARKETING_HTML_CACHE,
  VAULT_HTML_CACHE,
  htmlCacheControl,
  isVaultPath
} from '../functions/_shared/html-cache.js';

test('vault and app HTML stays uncacheable', () => {
  for (const path of ['/login', '/signup', '/onboarding', '/admin', '/app', '/app/settings', '/redesign/app']) {
    assert.equal(isVaultPath(path), true);
    assert.equal(htmlCacheControl(path), VAULT_HTML_CACHE);
  }
});

test('public marketing HTML can be cached briefly', () => {
  for (const path of ['/', '/pricing', '/features', '/blog/organize-gaming-logins', '/guides', '/glossary', '/guides/organize-gaming-alt-accounts']) {
    assert.equal(isVaultPath(path), false);
    assert.equal(htmlCacheControl(path), MARKETING_HTML_CACHE);
  }
  assert.match(MARKETING_HTML_CACHE, /public/);
  assert.match(MARKETING_HTML_CACHE, /s-maxage=/);
  assert.doesNotMatch(MARKETING_HTML_CACHE, /no-store/);
});
