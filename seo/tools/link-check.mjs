/**
 * Check every internal link in the production build (dist/) resolves to a
 * prerendered page, a static file, or a redirect in static/_redirects.
 *
 *   npm run build && node seo/tools/link-check.mjs
 *
 * Exit code 1 when anything is broken, so it can gate a deploy.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const dist = join(root, 'dist');
if (!existsSync(dist)) {
  console.error('link-check: dist/ missing. Run npm run build first.');
  process.exit(1);
}

const redirects = new Set(
  readFileSync(join(root, 'static/_redirects'), 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => line.split(/\s+/)[0])
);

/** @param {string} dir */
function htmlFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name === '_app') continue;
      out.push(...htmlFiles(full));
    } else if (name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

/** @param {string} path */
function resolves(path) {
  if (path === '/') return existsSync(join(dist, 'index.html'));
  if (redirects.has(path)) return true;
  const clean = path.replace(/^\//, '');
  return (
    existsSync(join(dist, `${clean}.html`)) ||
    existsSync(join(dist, clean, 'index.html')) ||
    (existsSync(join(dist, clean)) && statSync(join(dist, clean)).isFile())
  );
}

const broken = new Map();
let checked = 0;
for (const file of htmlFiles(dist)) {
  const page = `/${relative(dist, file).replace(/\\/g, '/').replace(/(index)?\.html$/, '')}`.replace(/\/$/, '') || '/';
  if (page === '/200' || page === '/404') continue;
  const html = readFileSync(file, 'utf8');
  for (const match of html.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)) {
    let href = match[1].replace(/&amp;/g, '&');
    if (/^https?:\/\/(www\.)?loginscout\.com/i.test(href)) href = href.replace(/^https?:\/\/(www\.)?loginscout\.com/i, '') || '/';
    if (!href.startsWith('/') || href.startsWith('//')) continue;
    const path = href.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
    checked++;
    if (!resolves(path)) {
      if (!broken.has(path)) broken.set(path, new Set());
      broken.get(path).add(page);
    }
  }
}

if (broken.size) {
  console.error(`link-check: ${broken.size} broken internal link target(s) out of ${checked} links checked:`);
  for (const [target, pages] of broken) {
    console.error(`  ${target}  <- ${[...pages].slice(0, 5).join(', ')}${pages.size > 5 ? ` (+${pages.size - 5} more)` : ''}`);
  }
  process.exit(1);
}
console.log(`link-check: ${checked} internal links checked, none broken.`);
