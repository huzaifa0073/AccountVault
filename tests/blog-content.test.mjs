// Quality gate for data-driven blog posts (src/content/blog). Every rule here
// is something a reviewer would otherwise have to catch by hand, so the daily
// blog routine can only ship posts that pass it.
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bodyLinks, bodyText, linkSegments, wordCount } from '../src/content/blog/format.js';
import { contentPostSources } from '../src/content/blog/index.js';
import { blogPosts } from '../src/lib/redesign/landing-content.js';
import { publicCatalog } from '../src/lib/seo-catalog.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TAGS = ['Guides', 'Security', 'Product'];
const BANNED = [
  'excited to announce',
  "in today's digital world",
  'in today’s digital world',
  'revolutionize',
  'game changer',
  'game-changer',
  'unlock the power',
  'seamlessly',
  'delve',
  'look no further',
  'ultimate guide'
];
const catalogPaths = new Set(publicCatalog.map((entry) => entry.path));
// Route groups like (vault) don't appear in URLs, so look inside each one too.
const routeRoots = [
  join(root, 'src/routes'),
  ...readdirSync(join(root, 'src/routes')).filter((d) => /^\(.+\)$/.test(d)).map((d) => join(root, 'src/routes', d))
];

/** A link is valid when it is a public catalog page or an existing route. */
function linkExists(href) {
  const path = href.split(/[?#]/)[0].replace(/\/$/, '') || '/';
  if (catalogPaths.has(path)) return true;
  return routeRoots.some((dir) => existsSync(join(dir, path, '+page.svelte')));
}

const allText = (post) =>
  [post.title, post.excerpt, post.imageAlt, bodyText(post.body), ...post.faqs.flatMap((f) => [f.question, f.answer])].join('\n');

const words = (s) => new Set(s.toLowerCase().match(/[a-z0-9]+/g) || []);
const similarity = (a, b) => {
  const A = words(a);
  const B = words(b);
  const shared = [...A].filter((w) => B.has(w)).length;
  return shared / Math.max(1, Math.min(A.size, B.size));
};

test('every post file is listed once in index.js and matches its slug', () => {
  const files = readdirSync(join(root, 'src/content/blog')).filter((f) => f.endsWith('.js') && !['index.js', 'format.js'].includes(f));
  const slugs = contentPostSources.map((p) => p.slug);
  assert.deepEqual([...slugs].sort(), files.map((f) => f.replace(/\.js$/, '')).sort(), 'index.js must list every post file');
  assert.equal(new Set(slugs).size, slugs.length, 'duplicate slug in index.js');
});

for (const post of contentPostSources) {
  test(`blog post passes the quality gate: ${post.slug}`, () => {
    // Identity and metadata
    assert.match(post.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug must be kebab-case');
    assert.ok(post.slug.length <= 70, 'slug too long');
    assert.ok(post.title.length >= 30 && post.title.length <= 70, `title should be 30-70 chars (${post.title.length})`);
    assert.ok(post.excerpt.length >= 100 && post.excerpt.length <= 170, `excerpt should be 100-170 chars (${post.excerpt.length})`);
    assert.ok(TAGS.includes(post.tag), `tag must be one of ${TAGS.join(', ')}`);
    assert.ok(post.imageAlt?.length >= 10, 'imageAlt required');
    assert.match(post.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(!Number.isNaN(Date.parse(post.date)), 'date must be valid');
    assert.ok(Date.parse(post.date) <= Date.now() + 2 * 86400000, 'date is in the future');
    if (post.updated) assert.ok(post.updated >= post.date, 'updated before date');
    assert.ok(existsSync(join(root, 'static/blog', `${post.slug}.jpg`)), 'run node scripts/render-blog-image.mjs <slug>');
    assert.ok(existsSync(join(root, 'static/blog', `${post.slug}.webp`)), 'missing WebP hero image');

    // Keyword targeting
    assert.ok(post.keyword?.trim().length >= 8, 'keyword required');
    const focus = [...words(post.keyword)].filter((w) => w.length >= 4);
    const lead = `${post.title} ${post.body[0]?.text || ''}`.toLowerCase();
    const covered = focus.filter((w) => lead.includes(w.replace(/s$/, ''))).length;
    assert.ok(covered / Math.max(1, focus.length) >= 0.6, 'keyword words should appear in the title or first paragraph');

    // Body structure and depth
    assert.equal(post.body[0]?.type, 'p', 'start with a hook paragraph, not a heading');
    assert.ok(post.body.filter((b) => b.type === 'h2').length >= 4, 'need at least 4 H2 sections');
    const count = wordCount(post.body);
    assert.ok(count >= 900 && count <= 3000, `body should be 900-3000 words (${count})`);
    for (const block of post.body) {
      const texts = 'items' in block ? block.items : [block.text];
      assert.ok(texts.length && texts.every((t) => typeof t === 'string' && t.trim()), `empty ${block.type} block`);
    }

    // Internal linking
    const links = [...new Set(bodyLinks(post.body))];
    assert.ok(links.length >= 4, `need 4+ distinct internal links in the body (${links.length})`);
    assert.ok(links.includes('/signup'), 'body must link to /signup');
    for (const href of links) assert.ok(linkExists(href), `broken internal link ${href}`);
    for (const text of post.body.flatMap((b) => ('items' in b ? b.items : [b.text]))) {
      assert.doesNotMatch(text, /\]\((?!\/)/, 'only internal links like [label](/path) are allowed');
      assert.ok(linkSegments(text).every((s) => !s.text.includes('](')), 'malformed link');
    }
    assert.ok(post.related?.length >= 2 && post.related.length <= 5, 'need 2-5 related links');
    for (const link of post.related) {
      assert.ok(linkExists(link.href), `broken related link ${link.href}`);
      assert.notEqual(link.href, `/blog/${post.slug}`, 'related links to itself');
    }

    // FAQs (rendered as FAQPage JSON-LD)
    assert.ok(post.faqs?.length >= 3 && post.faqs.length <= 6, 'need 3-6 FAQs');
    for (const faq of post.faqs) {
      assert.ok(faq.question.endsWith('?'), `FAQ question should end with "?": ${faq.question}`);
      assert.ok(faq.answer.length >= 60, `FAQ answer too thin: ${faq.question}`);
    }

    // House style: no em dashes, no marketing filler
    const text = allText(post);
    assert.ok(!text.includes('—') && !/&mdash;/.test(text), 'no em dashes');
    for (const phrase of BANNED) assert.ok(!text.toLowerCase().includes(phrase), `banned phrase: "${phrase}"`);
  });
}

test('blog posts do not collide with each other or with existing pages', () => {
  const keywords = contentPostSources.map((p) => p.keyword.toLowerCase().trim());
  assert.equal(new Set(keywords).size, keywords.length, 'two posts target the same keyword');
  for (const post of contentPostSources) {
    const clash = [...catalogPaths].find((path) => path !== `/blog/${post.slug}` && path.replace(/^\/[^/]+\//, '/').slice(1) === post.slug);
    assert.equal(clash, undefined, `slug ${post.slug} duplicates the page ${clash}`);
  }
  for (const [i, a] of blogPosts.entries()) {
    for (const b of blogPosts.slice(i + 1)) {
      assert.ok(similarity(a.title, b.title) < 0.8, `titles too similar: "${a.title}" vs "${b.title}"`);
    }
  }
});
