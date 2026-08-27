/**
 * Fail the build if public pages lose titles, canonicals, or leak into the
 * sitemap from private routes.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPrivatePath, uniquePublicCatalog } from '../src/lib/seo-catalog.js';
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

const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
const sitemapLocs = [...sitemap.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map((m) => m[1].trim());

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

for (const entry of uniquePublicCatalog) {
  const file = htmlPathFor(entry.path);
  if (!existsSync(file)) {
    errors.push(`missing prerendered HTML for ${entry.path} (${file})`);
    continue;
  }
  const html = readFileSync(file, 'utf8');
  if (!/<title>[^<]+<\/title>/i.test(html)) errors.push(`${entry.path} missing <title>`);
  if (!/<meta[^>]+name="description"/i.test(html)) errors.push(`${entry.path} missing description`);
  const canonical = canonicalUrl(entry.path);
  if (!html.includes(`rel="canonical" href="${canonical}"`)) {
    errors.push(`${entry.path} missing canonical ${canonical}`);
  }
  const jsonBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const block of jsonBlocks) {
    try {
      JSON.parse(block[1]);
    } catch {
      errors.push(`${entry.path} has invalid JSON-LD`);
    }
  }
  if ((html.match(/<h1[\s>]/gi) || []).length > 2) {
    errors.push(`${entry.path} has more than two H1s`);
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
