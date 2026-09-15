/**
 * Vault/app routes use `ssr = false`, so prerendered HTML is an empty shell.
 * Stamp noindex into those documents so crawlers that ignore X-Robots-Tag still
 * see a robots meta tag. Does not enable SSR or touch vault crypto.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPrivatePath } from '../src/lib/seo-catalog.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

const ROBOTS = '<meta name="robots" content="noindex, nofollow" />';
const GOOGLEBOT = '<meta name="googlebot" content="noindex, nofollow" />';

function walkHtml(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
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

function pathFromFile(file) {
  const rel = file.slice(dist.length).replace(/\\/g, '/');
  if (rel === '/index.html') return '/';
  return rel.replace(/\.html$/, '');
}

let stamped = 0;
for (const file of walkHtml(dist)) {
  const path = pathFromFile(file);
  if (!isPrivatePath(path)) continue;
  let html = readFileSync(file, 'utf8');
  if (/name="robots"/i.test(html) && /noindex/i.test(html)) continue;
  if (!/<head[^>]*>/i.test(html)) continue;
  html = html.replace(/<head[^>]*>/i, (open) => `${open}\n    ${ROBOTS}\n    ${GOOGLEBOT}`);
  writeFileSync(file, html);
  stamped += 1;
}

console.log(`stamp-private-html: noindex on ${stamped} private documents`);
