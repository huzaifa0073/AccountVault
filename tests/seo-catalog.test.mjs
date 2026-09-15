import assert from 'node:assert/strict';
import test from 'node:test';
import { blogPosts } from '../src/lib/redesign/landing-content.js';
import { glossaryTerms } from '../src/lib/redesign/glossary-terms.js';
import { howToRelated } from '../src/lib/redesign/seo-pages.js';
import { editorialGuideLinks } from '../src/lib/redesign/guide-pages.js';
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
  assert.ok(glossaryTerms.some((term) => term.id === 'gaming-alt'));
  assert.ok(glossaryTerms.some((term) => term.id === 'steam-guard-backup'));
  assert.ok(glossaryTerms.some((term) => term.id === 'launcher-recovery-email'));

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
  assert.equal(isNestedResourcePath('/guides/organize-gaming-alt-accounts'), true);
  assert.equal(isNestedResourcePath('/guides/temp-email-for-game-signups'), true);
  assert.equal(isNestedResourcePath('/guides/burner-sms-for-game-signups'), true);
  assert.equal(isNestedResourcePath('/glossary'), true);
});

test('editorial guides are in the public catalog and hub links', () => {
  assert.ok(byPath.has('/guides/organize-gaming-alt-accounts'));
  assert.ok(byPath.has('/guides/temp-email-for-game-signups'));
  assert.ok(byPath.has('/guides/burner-sms-for-game-signups'));
  assert.ok(guideLinks.some((link) => link.href === '/guides/organize-gaming-alt-accounts'));
  assert.ok(guideLinks.some((link) => link.href === '/guides/temp-email-for-game-signups'));
  assert.ok(guideLinks.some((link) => link.href === '/guides/burner-sms-for-game-signups'));
});

test('game how-to related links include every editorial guide', () => {
  const related = howToRelated('/how-to-make-a-fortnite-account');
  for (const link of editorialGuideLinks) {
    assert.ok(
      related.some((item) => item.href === link.href),
      `how-to related missing ${link.href}`
    );
  }
});

test('public catalog never includes private vault routes', () => {
  for (const entry of uniquePublicCatalog) {
    assert.equal(
      entry.path.startsWith('/login') ||
        entry.path.startsWith('/signup') ||
        entry.path.startsWith('/app') ||
        entry.path.startsWith('/admin'),
      false,
      entry.path
    );
  }
});
