import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MARKETING_HTML_CACHE,
  VAULT_HTML_CACHE,
  VAULT_ROBOTS_TAG,
  htmlCacheControl,
  htmlRobotsTag,
  isCollapsedWwwPath,
  isVaultPath
} from '../functions/_shared/html-cache.js';

test('vault and app HTML stays uncacheable', () => {
  for (const path of ['/login', '/signup', '/onboarding', '/admin', '/app', '/app/settings', '/redesign/app']) {
    assert.equal(isVaultPath(path), true);
    assert.equal(htmlCacheControl(path), VAULT_HTML_CACHE);
  }
});

test('vault HTML always gets X-Robots-Tag noindex, marketing production does not', () => {
  for (const path of ['/login', '/signup', '/onboarding', '/admin', '/app', '/app/settings']) {
    assert.equal(htmlRobotsTag(path), VAULT_ROBOTS_TAG);
  }
  assert.equal(htmlRobotsTag('/pricing'), null);
  assert.equal(htmlRobotsTag('/guides/burner-sms-for-game-signups'), null);
  assert.equal(htmlRobotsTag('/pricing', { previewHost: true }), VAULT_ROBOTS_TAG);
});

test('www collapse is only for app and admin shells, not signup or login', () => {
  assert.equal(isCollapsedWwwPath('/app'), true);
  assert.equal(isCollapsedWwwPath('/app/settings'), true);
  assert.equal(isCollapsedWwwPath('/admin'), true);
  assert.equal(isCollapsedWwwPath('/admin/users'), true);
  assert.equal(isCollapsedWwwPath('/signup'), false);
  assert.equal(isCollapsedWwwPath('/login'), false);
  assert.equal(isCollapsedWwwPath('/onboarding'), false);
  assert.equal(isCollapsedWwwPath('/password-generator'), false);
  assert.equal(isCollapsedWwwPath('/guides/burner-sms-for-game-signups'), false);
});

test('public marketing HTML can be cached briefly', () => {
  for (const path of ['/', '/pricing', '/features', '/blog/organize-gaming-logins', '/guides', '/glossary', '/guides/organize-gaming-alt-accounts', '/guides/burner-sms-for-game-signups']) {
    assert.equal(isVaultPath(path), false);
    assert.equal(htmlCacheControl(path), MARKETING_HTML_CACHE);
  }
  assert.match(MARKETING_HTML_CACHE, /public/);
  assert.match(MARKETING_HTML_CACHE, /s-maxage=/);
  assert.doesNotMatch(MARKETING_HTML_CACHE, /no-store/);
});

test('browsers never show a stale page after a deploy', () => {
  // A day-old page points at deleted hashed chunks and only "clear cache" fixed it.
  assert.match(MARKETING_HTML_CACHE, /max-age=0/);
  assert.match(MARKETING_HTML_CACHE, /must-revalidate/);
  assert.doesNotMatch(MARKETING_HTML_CACHE, /stale-while-revalidate/);
});
