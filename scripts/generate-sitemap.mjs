/**
 * Build static/sitemap.xml from the public catalog. Run before vite build so
 * adapter-static copies the file into dist.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { uniquePublicCatalog } from '../src/lib/seo-catalog.js';
import { SITE_URL, canonicalUrl } from '../src/lib/seo.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const loc = (path) => canonicalUrl(path).replace(/&/g, '&amp;');

const body = uniquePublicCatalog
  .map(
    (entry) => `  <url>
    <loc>${loc(entry.path)}</loc>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority.toFixed(1)}</priority>
    <lastmod>${entry.lastmod}</lastmod>
  </url>`
  )
  .join('\n');

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;

writeFileSync(join(root, 'static', 'sitemap.xml'), xml);
console.log(`Wrote sitemap.xml (${uniquePublicCatalog.length} URLs) for ${SITE_URL}`);
