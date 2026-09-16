/**
 * Build static/sitemap.xml from the public catalog. Run before vite build so
 * adapter-static copies the file into dist.
 *
 * Must always write a valid urlset: catalog import / lastmod enrichment
 * failures fall back to the static public path list instead of failing the
 * build with a missing sitemap (which can 404/500 crawlers).
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSitemapXml } from '../src/lib/sitemap-xml.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'static', 'sitemap.xml');

let entries = [];
let note = 'fallback path list';
try {
  const { uniquePublicCatalog } = await import('../src/lib/seo-catalog.js');
  entries = uniquePublicCatalog;
  note = `${uniquePublicCatalog.length} catalog URLs`;
} catch (err) {
  console.warn('generate-sitemap: catalog import failed, writing fallback urlset', err);
}

const xml = buildSitemapXml(entries);
writeFileSync(out, xml);
console.log(`Wrote sitemap.xml (${note})`);
