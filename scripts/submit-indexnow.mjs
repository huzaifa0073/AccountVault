/**
 * Notify IndexNow only for URLs that are new, whose lastmod or prerendered
 * HTML fingerprint changed, or that left the public catalog (deletes).
 * Never submit private/app URLs.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { uniquePublicCatalog } from '../src/lib/seo-catalog.js';
import { canonicalUrl } from '../src/lib/seo.js';
import {
  DEFAULT_INDEXNOW_KEY,
  INDEXNOW_ENDPOINT,
  INDEXNOW_HOST,
  catalogUrlMap,
  htmlContentFingerprint,
  indexNowKeyLocation,
  indexNowUrlList
} from '../src/lib/indexnow.js';

const KEY = process.env.INDEXNOW_KEY || DEFAULT_INDEXNOW_KEY;
const HOST = INDEXNOW_HOST;
const KEY_LOCATION = indexNowKeyLocation(KEY, HOST);

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const statePath = join(root, '.indexnow-state.json');

function htmlPathFor(route) {
  if (route === '/') return join(dist, 'index.html');
  return join(dist, `${route.replace(/^\//, '')}.html`);
}

/** @type {Record<string, string>} */
const fingerprints = {};
for (const entry of uniquePublicCatalog) {
  const file = htmlPathFor(entry.path);
  if (!existsSync(file)) continue;
  fingerprints[canonicalUrl(entry.path)] = htmlContentFingerprint(readFileSync(file, 'utf8'));
}

const current = catalogUrlMap(uniquePublicCatalog, fingerprints);

let previous = {};
if (existsSync(statePath)) {
  try {
    previous = JSON.parse(readFileSync(statePath, 'utf8'));
  } catch {
    previous = {};
  }
}

const urlList = indexNowUrlList(current, previous);

if (urlList.length === 0) {
  console.log('IndexNow: no new, updated, or deleted public URLs since last submit.');
  process.exit(0);
}

const body = JSON.stringify({
  host: HOST,
  key: KEY,
  keyLocation: KEY_LOCATION,
  urlList
});

const response = await fetch(INDEXNOW_ENDPOINT, {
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
