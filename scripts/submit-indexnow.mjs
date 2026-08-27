/**
 * Notify IndexNow only for URLs that are new or whose lastmod changed since
 * the last successful submit. Do not spam unchanged URLs.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { uniquePublicCatalog } from '../src/lib/seo-catalog.js';
import { canonicalUrl } from '../src/lib/seo.js';

const KEY = process.env.INDEXNOW_KEY || 'b19ceec9e553ed0b257ac6e5a0289c1a';
const HOST = 'loginscout.com';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const statePath = join(root, '.indexnow-state.json');

const current = Object.fromEntries(
  uniquePublicCatalog.map((entry) => [canonicalUrl(entry.path), entry.lastmod])
);

let previous = {};
if (existsSync(statePath)) {
  try {
    previous = JSON.parse(readFileSync(statePath, 'utf8'));
  } catch {
    previous = {};
  }
}

const urlList = Object.keys(current).filter((url) => previous[url] !== current[url]);

if (urlList.length === 0) {
  console.log('IndexNow: no new or updated URLs since last submit.');
  process.exit(0);
}

const body = JSON.stringify({
  host: HOST,
  key: KEY,
  keyLocation: KEY_LOCATION,
  urlList
});

const response = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body
});

const text = await response.text();
console.log(`IndexNow ${response.status} (${urlList.length} URLs)\n${text}`.trim());

if (![200, 202].includes(response.status)) {
  process.exit(1);
}

writeFileSync(statePath, `${JSON.stringify(current, null, 2)}\n`);
