/**
 * Fail the build if public pages lose titles, canonicals, or leak into the
 * sitemap from private routes.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { blogPosts } from '../src/lib/redesign/landing-content.js';
import { homeFaqs } from '../src/lib/redesign/seo-pages.js';
import {
  contentLastmod,
  guideLinks,
  isPrivatePath,
  uniquePublicCatalog
} from '../src/lib/seo-catalog.js';
import { SITE_URL, canonicalUrl } from '../src/lib/seo.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const errors = [];

if (!existsSync(dist)) {
  console.error('seo-check: dist/ missing. Run the production build first.');
  process.exit(1);
}

function htmlPathFor(route) {
  if (route === '/') return join(dist, 'index.html');
  return join(dist, `${route.replace(/^\//, '')}.html`);
}

function decodeEntities(value) {
  return String(value || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function visibleHtml(html) {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  );
}

function attr(html, pattern) {
  const match = html.match(pattern);
  return match ? decodeEntities(match[1].trim()) : '';
}

function parseJsonLd(html) {
  const blocks = [];
  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const parsed = JSON.parse(match[1]);
      if (Array.isArray(parsed)) blocks.push(...parsed);
      else if (parsed) blocks.push(parsed);
    } catch {
      blocks.push({ invalid: true, raw: match[1] });
    }
  }
  return blocks;
}

function hasType(node, type) {
  if (!node || typeof node !== 'object') return false;
  if (node.invalid) return false;
  const value = node['@type'];
  if (value === type) return true;
  if (Array.isArray(value) && value.includes(type)) return true;
  if (Array.isArray(node['@graph'])) return node['@graph'].some((item) => hasType(item, type));
  return false;
}

const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
const sitemapLocs = [...sitemap.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map((m) => m[1].trim());
const sitemapLastmod = new Map(
  [...sitemap.matchAll(/<loc>\s*([^<]+)\s*<\/loc>[\s\S]*?<lastmod>\s*([^<]+)\s*<\/lastmod>/g)].map((m) => [
    m[1].trim(),
    m[2].trim()
  ])
);

for (const loc of sitemapLocs) {
  const path = loc.replace(SITE_URL, '') || '/';
  if (isPrivatePath(path)) {
    errors.push(`sitemap includes private URL ${loc}`);
  }
}

const expected = new Set(uniquePublicCatalog.map((e) => canonicalUrl(e.path)));
for (const loc of expected) {
  if (!sitemapLocs.includes(loc)) errors.push(`sitemap missing ${loc}`);
}

for (const link of guideLinks) {
  const loc = canonicalUrl(link.href);
  if (!sitemapLocs.includes(loc)) errors.push(`sitemap missing guide ${loc}`);
}

if (!sitemapLocs.includes(canonicalUrl('/glossary'))) {
  errors.push('sitemap missing glossary');
}

for (const post of blogPosts) {
  const loc = canonicalUrl(`/blog/${post.slug}`);
  if (!sitemapLocs.includes(loc)) errors.push(`sitemap missing blog ${loc}`);
  const lastmod = sitemapLastmod.get(loc);
  const expectedLastmod = contentLastmod(post);
  if (lastmod && lastmod !== expectedLastmod) {
    errors.push(`${loc} lastmod ${lastmod} != ${expectedLastmod}`);
  }
}

const titles = new Map();
const descriptions = new Map();
const canonicals = new Map();

for (const entry of uniquePublicCatalog) {
  const file = htmlPathFor(entry.path);
  if (!existsSync(file)) {
    errors.push(`missing prerendered HTML for ${entry.path} (${file})`);
    continue;
  }
  const html = readFileSync(file, 'utf8');
  const title = attr(html, /<title>([^<]+)<\/title>/i);
  const description = attr(html, /<meta[^>]+name="description"[^>]+content="([^"]*)"/i) ||
    attr(html, /<meta[^>]+content="([^"]*)"[^>]+name="description"/i);
  const canonical = attr(html, /rel="canonical" href="([^"]+)"/i);
  const expectedCanonical = canonicalUrl(entry.path);

  if (!title) errors.push(`${entry.path} missing <title>`);
  if (!description) errors.push(`${entry.path} missing description`);
  if (canonical !== expectedCanonical) {
    errors.push(`${entry.path} missing canonical ${expectedCanonical}`);
  }

  if (title) {
    const prev = titles.get(title);
    if (prev) errors.push(`duplicate title "${title}" on ${prev} and ${entry.path}`);
    else titles.set(title, entry.path);
  }
  if (description) {
    const prev = descriptions.get(description);
    if (prev) errors.push(`duplicate description on ${prev} and ${entry.path}`);
    else descriptions.set(description, entry.path);
  }
  if (canonical) {
    const prev = canonicals.get(canonical);
    if (prev) errors.push(`duplicate canonical ${canonical} on ${prev} and ${entry.path}`);
    else canonicals.set(canonical, entry.path);
  }

  const jsonBlocks = parseJsonLd(html);
  for (const block of jsonBlocks) {
    if (block.invalid) errors.push(`${entry.path} has invalid JSON-LD`);
  }

  if (entry.path !== '/' && !jsonBlocks.some((block) => hasType(block, 'BreadcrumbList'))) {
    errors.push(`${entry.path} missing BreadcrumbList JSON-LD`);
  }

  if ((html.match(/<h1[\s>]/gi) || []).length > 2) {
    errors.push(`${entry.path} has more than two H1s`);
  }
}

const homeHtml = existsSync(htmlPathFor('/')) ? readFileSync(htmlPathFor('/'), 'utf8') : '';
if (homeHtml) {
  const homeVisible = visibleHtml(homeHtml);
  if (!/private vault for gaming logins/i.test(homeVisible)) {
    errors.push('homepage H1/copy missing keyword-rich vault phrase');
  }
  if (!/<h1[\s>][\s\S]*?LoginScout[\s\S]*?<\/h1>/i.test(homeHtml)) {
    errors.push('homepage missing LoginScout H1');
  }
  const homeJson = parseJsonLd(homeHtml);
  if (!homeJson.some((block) => hasType(block, 'FAQPage'))) {
    errors.push('homepage missing FAQPage JSON-LD');
  }
  for (const faq of homeFaqs) {
    if (!homeVisible.includes(faq.question)) {
      errors.push(`homepage visible HTML missing FAQ question: ${faq.question}`);
    }
    const snippet = faq.answer.slice(0, 48);
    if (!homeVisible.includes(snippet)) {
      errors.push(`homepage visible HTML missing FAQ answer: ${faq.question}`);
    }
  }
  if (/http-equiv="Cache-Control"/i.test(homeHtml) && /no-store/i.test(homeHtml)) {
    errors.push('homepage HTML still sets no-store via http-equiv Cache-Control');
  }
}

function walkHtml(dir) {
  const out = [];
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const next = join(dir, name.name);
    if (name.isDirectory()) {
      if (name.name === '_app' || name.name === 'brands' || name.name === 'fonts') continue;
      out.push(...walkHtml(next));
    } else if (name.name.endsWith('.html')) {
      out.push(next);
    }
  }
  return out;
}

for (const file of walkHtml(dist)) {
  const rel = file.slice(dist.length).replace(/\\/g, '/');
  if (rel === '/404.html' || rel === '/200.html') continue;
  const path = rel === '/index.html' ? '/' : rel.replace(/\.html$/, '');
  if (!isPrivatePath(path)) continue;
  const loc = canonicalUrl(path);
  if (sitemapLocs.includes(loc)) {
    errors.push(`private HTML ${rel} listed in sitemap`);
  }
}

if (errors.length) {
  console.error(`seo-check failed (${errors.length}):\n${errors.map((e) => `- ${e}`).join('\n')}`);
  process.exit(1);
}

console.log(`seo-check passed (${uniquePublicCatalog.length} public URLs)`);
