import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import test from 'node:test';
import { blogPosts } from '../src/lib/redesign/landing-content.js';
import { glossaryTerms } from '../src/lib/redesign/glossary-terms.js';
import { howToRelated, keywordPages } from '../src/lib/redesign/seo-pages.js';
import { editorialGuideLinks, guidePages } from '../src/lib/redesign/guide-pages.js';
import { compareHub, comparePagePaths, comparePages } from '../src/lib/redesign/compare-data.js';
import { organizationNode, canonicalUrl, isApexHttpsUrl, absoluteUrl } from '../src/lib/seo.js';
import { corePages } from '../src/lib/redesign/core-pages.js';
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
  assert.ok(glossaryTerms.some((term) => term.id === 'hide-my-email'));
  assert.ok(glossaryTerms.some((term) => term.id === 'public-temp-mail'));
  assert.ok(glossaryTerms.some((term) => term.id === 'public-receive-sms'));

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
  assert.equal(isNestedResourcePath('/compare/loginscout-vs-bitwarden'), true);
  assert.ok(byPath.has('/compare/loginscout-vs-1password'));
  assert.ok(byPath.has('/compare/loginscout-vs-bitwarden'));
  assert.ok(byPath.has('/compare/loginscout-vs-proton-pass'));
  assert.ok(byPath.has('/compare/loginscout-vs-temp-mail'));
  assert.ok(byPath.has('/compare/loginscout-vs-receive-sms'));
  assert.equal(isNestedResourcePath('/compare/loginscout-vs-proton-pass'), true);
  assert.equal(isNestedResourcePath('/compare/loginscout-vs-temp-mail'), true);
  assert.equal(isNestedResourcePath('/compare/loginscout-vs-receive-sms'), true);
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

test('organize-gaming-alt-accounts ships a practical checklist with honest Free vs Premium', () => {
  const page = guidePages['organize-gaming-alt-accounts'];
  assert.ok(page.checklist?.length >= 8);
  assert.match(page.checklistHeading, /checklist/i);
  assert.ok(page.planSplit?.some((plan) => /No LoginScout-issued temp inbox on Free/i.test(plan.body)));
  assert.ok(page.faqs?.some((faq) => /checklist on the free plan/i.test(faq.question)));
});

test('new compare URLs are in the public catalog', () => {
  for (const path of comparePagePaths) {
    assert.ok(byPath.has(path), path);
  }
  assert.ok(comparePagePaths.includes('/compare/loginscout-vs-proton-pass'));
  assert.ok(comparePagePaths.includes('/compare/loginscout-vs-temp-mail'));
  assert.ok(comparePagePaths.includes('/compare/loginscout-vs-receive-sms'));
  assert.match(comparePages['loginscout-vs-receive-sms'].description, /Free does not include SMS/i);
  assert.match(comparePages['loginscout-vs-receive-sms'].lede, /Premium/i);
});

test('blog posts ship FAQs and a WebP on-page image', () => {
  for (const post of blogPosts) {
    assert.ok(post.faqs?.length >= 3, post.slug);
    assert.ok(post.imageWebp?.endsWith('.webp'), post.slug);
    // The original hand-written posts were all refreshed on 2026-09-15; data-driven
    // posts (with a body) carry their own dates, checked in blog-content.test.mjs.
    if (!post.body) assert.ok(contentLastmod(post).startsWith('2026-09-15'), post.slug);
  }
});

test('footer exposes the previously orphaned integrations URL and signup tools', () => {
  const navSource = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../src/lib/redesign/nav.js'), 'utf8');
  assert.match(navSource, /href: '\/integrations'/);
  assert.match(navSource, /href: '\/authenticator'/);
  assert.match(navSource, /href: '\/temporary-email'/);
  assert.match(navSource, /href: '\/burner-numbers'/);
  assert.match(navSource, /href: '\/compare\/loginscout-vs-temp-mail'/);
  assert.match(navSource, /href: '\/compare\/loginscout-vs-receive-sms'/);
});

test('marketing footer includes a plain-text Featured on Fazier link', () => {
  const footer = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), '../src/lib/redesign/components/LandingFooter.svelte'),
    'utf8'
  );
  const fazierLink = footer.match(/<a\b[^>]*href="https:\/\/fazier\.com"[^>]*>[\s\S]*?<\/a\s*>/);
  assert.ok(fazierLink, 'expected a Featured on Fazier anchor');
  assert.match(fazierLink[0], />Featured on Fazier</);
  assert.doesNotMatch(fazierLink[0], /nofollow/i);
  assert.doesNotMatch(fazierLink[0], /<img/i);
  assert.doesNotMatch(fazierLink[0], /<script/i);
});

test('integrations title names the real providers', () => {
  assert.match(corePages.integrations.metaTitle, /Google sign-in, Stripe, and 5sim/);
  assert.ok(corePages.integrations.sections?.some((section) => /actually see in the product/i.test(section.heading)));
});

test('compare meta descriptions stay snippet-length', () => {
  assert.ok(compareHub.description.length <= 165, compareHub.description.length);
  for (const page of Object.values(comparePages)) {
    assert.ok(page.description.length <= 165, `${page.path} ${page.description.length}`);
  }
});

test('Organization logo JSON-LD includes 128px dimensions', () => {
  const logo = organizationNode().logo;
  assert.equal(logo.width, 128);
  assert.equal(logo.height, 128);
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

test('canonicalUrl always emits apex https without www, http, or trailing slash', () => {
  assert.equal(canonicalUrl('/blog'), 'https://loginscout.com/blog');
  assert.equal(canonicalUrl('/blog/'), 'https://loginscout.com/blog');
  assert.equal(canonicalUrl('https://www.loginscout.com/blog'), 'https://loginscout.com/blog');
  assert.equal(canonicalUrl('http://www.loginscout.com/blog/'), 'https://loginscout.com/blog');
  assert.equal(canonicalUrl('https://loginscout.com/blog?utm=1'), 'https://loginscout.com/blog');
  assert.equal(canonicalUrl('/'), 'https://loginscout.com/');
  assert.equal(isApexHttpsUrl('https://loginscout.com/blog'), true);
  assert.equal(isApexHttpsUrl('https://www.loginscout.com/blog'), false);
  assert.equal(isApexHttpsUrl('http://loginscout.com/blog'), false);
  assert.equal(isApexHttpsUrl('https://loginscout.com/blog/'), false);
  assert.equal(absoluteUrl('https://www.loginscout.com/og-image.jpg'), 'https://loginscout.com/og-image.jpg');
  assert.equal(absoluteUrl('https://www.instagram.com/login_scout'), 'https://www.instagram.com/login_scout');
});

test('GTA 6 how-to is in the public catalog', () => {
  assert.ok(byPath.has('/how-to-make-a-gta-6-account'));
});

test('temporary-email is the permanent temp mail product URL', () => {
  const page = keywordPages['temporary-email'];
  const entry = byPath.get('/temporary-email');
  assert.equal(page.path, '/temporary-email');
  assert.match(page.title, /Permanent temp mail/i);
  assert.match(page.metaTitle, /Permanent temp mail/i);
  assert.match(page.description, /they do not issue a LoginScout mailbox/i);
  assert.equal(page.primaryHref, '/pricing');
  assert.ok(page.howTo?.name);
  assert.ok(page.faqs.length >= 5);
  assert.ok(page.contrasts?.length >= 3);
  assert.match(JSON.stringify(page), /not an unlimited forever/i);
  assert.doesNotMatch(JSON.stringify(page), /never expires|guaranteed to rank/i);
  assert.equal(entry?.changefreq, 'weekly');
  assert.equal(entry?.priority, 0.9);
  assert.equal(canonicalUrl('/temporary-email'), 'https://loginscout.com/temporary-email');
  const redirects = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../static/_redirects'), 'utf8');
  assert.match(redirects, /\/permanent-temp-mail \/temporary-email 301/);
  assert.equal(byPath.has('/permanent-temp-mail'), false);
});
