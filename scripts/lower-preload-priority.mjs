/**
 * SvelteKit adds a `<link rel="modulepreload">` for every JS chunk a page needs
 * (60+ on the homepage, ~900KB). On a phone those downloads share the connection
 * with the hero image, which is the largest thing on screen, so it arrived last
 * (LCP 8.7s on a throttled phone, 2.5s with this step).
 *
 * Marking the chunk preloads `fetchpriority="low"` keeps them discoverable early
 * but lets the browser send the image, CSS and font first. The entry and route
 * files keep their normal priority so hydration still starts promptly.
 *
 * Only public (prerendered marketing) pages are touched. The vault shell and
 * other private pages are JavaScript apps with no hero image, so they keep
 * SvelteKit's defaults.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isPrivatePath } from '../src/lib/seo-catalog.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

/** Entry points and route modules stay at normal priority. */
const KEEP = /\/_app\/immutable\/(entry|nodes)\//;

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

export function lowerPreloadPriority(html) {
  return html.replace(/<link ([^>]*rel="modulepreload"[^>]*)>/g, (tag, attrs) => {
    if (KEEP.test(tag) || /fetchpriority=/.test(tag)) return tag;
    return `<link ${attrs} fetchpriority="low">`;
  });
}

// Importable for tests; only walks dist when run as a script.
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
let pages = 0;
let links = 0;
for (const file of isMain ? walkHtml(dist) : []) {
  const path = pathFromFile(file);
  if (path === '/200' || isPrivatePath(path)) continue;
  const html = readFileSync(file, 'utf8');
  const next = lowerPreloadPriority(html);
  if (next === html) continue;
  links += (next.match(/fetchpriority="low"/g) || []).length - (html.match(/fetchpriority="low"/g) || []).length;
  writeFileSync(file, next);
  pages += 1;
}

if (isMain) console.log(`lower-preload-priority: ${links} chunk preloads set to low on ${pages} public pages`);
