import assert from 'node:assert/strict';
import test from 'node:test';
import { blogPosts } from '../src/lib/redesign/landing-content.js';
import { glossaryTerms } from '../src/lib/redesign/glossary-terms.js';
import {
  contentLastmod,
  guideLinks,
  isNestedResourcePath,
  latestDate,
  uniquePublicCatalog
} from '../src/lib/seo-catalog.js';

const byPath = new Map(uniquePublicCatalog.map((entry) => [entry.path, entry]));

test('sitemap catalog includes every public blog, guide, and glossary URL', () => {
  assert.ok(byPath.has('/blog'));
  assert.ok(byPath.has('/guides'));
  assert.ok(byPath.has('/glossary'));
  assert.ok(glossaryTerms.length > 0, 'glossary stays one hub page with terms');

  for (const post of blogPosts) {
    const entry = byPath.get(`/blog/${post.slug}`);
    assert.ok(entry, `missing blog ${post.slug}`);
    assert.equal(entry.lastmod, contentLastmod(post));
  }

  for (const link of guideLinks) {
    assert.ok(byPath.has(link.href), `missing guide ${link.href}`);
  }
});

test('blog hub lastmod follows the latest post date', () => {
  const latest = latestDate(...blogPosts.map((post) => contentLastmod(post)));
  assert.equal(byPath.get('/blog')?.lastmod, latest);
});

test('nested resource paths include blog posts, compare pages, and hubs', () => {
  assert.equal(isNestedResourcePath('/'), false);
  assert.equal(isNestedResourcePath('/pricing'), false);
  assert.equal(isNestedResourcePath('/blog/organize-gaming-logins'), true);
  assert.equal(isNestedResourcePath('/compare/loginscout-vs-1password'), true);
  assert.equal(isNestedResourcePath('/guides'), true);
  assert.equal(isNestedResourcePath('/glossary'), true);
});
