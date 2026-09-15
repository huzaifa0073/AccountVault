import assert from 'node:assert/strict';
import test from 'node:test';
import { isPrivatePath } from '../src/lib/seo-catalog.js';
import { isStructuredDataImage } from '../src/lib/seo.js';
import {
  catalogUrlMap,
  indexNowUrlList,
  isIndexNowUrl
} from '../src/lib/indexnow.js';

test('IndexNow never accepts private or non-canonical hosts', () => {
  assert.equal(isIndexNowUrl('https://loginscout.com/guides/organize-gaming-alt-accounts'), true);
  assert.equal(isIndexNowUrl('https://loginscout.com/guides/burner-sms-for-game-signups'), true);
  assert.equal(isIndexNowUrl('https://loginscout.com/'), true);
  assert.equal(isIndexNowUrl('https://loginscout.com/login'), false);
  assert.equal(isIndexNowUrl('https://loginscout.com/signup'), false);
  assert.equal(isIndexNowUrl('https://loginscout.com/app'), false);
  assert.equal(isIndexNowUrl('https://loginscout.com/app/settings'), false);
  assert.equal(isIndexNowUrl('https://preview.pages.dev/pricing'), false);
  assert.equal(isIndexNowUrl('http://loginscout.com/pricing'), false);
});

test('IndexNow delta includes new, changed, and deleted public URLs only', () => {
  const current = {
    'https://loginscout.com/': '2026-09-15',
    'https://loginscout.com/guides/temp-email-for-game-signups': '2026-09-15'
  };
  const previous = {
    'https://loginscout.com/': '2026-08-01',
    'https://loginscout.com/old-page': '2026-08-01',
    'https://loginscout.com/login': '2026-08-01'
  };
  const urls = indexNowUrlList(current, previous);
  assert.ok(urls.includes('https://loginscout.com/'));
  assert.ok(urls.includes('https://loginscout.com/guides/temp-email-for-game-signups'));
  assert.ok(urls.includes('https://loginscout.com/old-page'));
  assert.ok(!urls.includes('https://loginscout.com/login'));
});

test('IndexNow catalog map skips private paths', () => {
  const map = catalogUrlMap([
    { path: '/', lastmod: '2026-09-15', changefreq: 'weekly', priority: 1 },
    { path: '/login', lastmod: '2026-09-15', changefreq: 'weekly', priority: 0.1 }
  ]);
  assert.ok(map['https://loginscout.com/']);
  assert.equal(map['https://loginscout.com/login'], undefined);
  assert.equal(isPrivatePath('/login'), true);
});

test('unchanged catalog URLs are not resubmitted', () => {
  const current = { 'https://loginscout.com/pricing': '2026-09-15' };
  assert.deepEqual(indexNowUrlList(current, current), []);
});

test('structured data images reject videos and empty paths', () => {
  assert.equal(isStructuredDataImage('/og-image.jpg'), true);
  assert.equal(isStructuredDataImage('/blog/temp-mail-for-signups.jpg'), true);
  assert.equal(isStructuredDataImage('/demos/burner.mp4'), false);
  assert.equal(isStructuredDataImage(''), false);
});
