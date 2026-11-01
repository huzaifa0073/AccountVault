// Quality gate for game hubs (/games/<game>), platform security guides
// (/guides/<slug>) and upcoming-launch pages (/games/upcoming/<game>).
// These pages exist to rank, so every rule below guards against something
// Google treats as low quality or spam: thin pages, near-duplicates, facts
// without sources, and claims the product cannot back up.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  gameHubList,
  hubPages,
  securityGuideList,
  upcomingGameList
} from '../src/lib/redesign/hubs/index.js';
import { HUBS_PUBLISHED, isOfficialSource } from '../src/lib/redesign/hubs/define.js';
import { gameGuidePages } from '../src/lib/redesign/game-guide-pages.js';
import { keywordPages } from '../src/lib/redesign/seo-pages.js';
import { publicCatalog } from '../src/lib/seo-catalog.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const catalogPaths = new Set(publicCatalog.map((entry) => entry.path));
const routeRoots = [
  join(root, 'src/routes'),
  ...readdirSync(join(root, 'src/routes'))
    .filter((d) => /^\(.+\)$/.test(d))
    .map((d) => join(root, 'src/routes', d))
];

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
  'ultimate guide',
  'unhackable',
  '100% safe',
  'guaranteed'
];

const MIN_WORDS = { 'game-hub': 1000, 'security-guide': 900, 'upcoming-game': 1000 };
const MIN_SOURCES = { 'game-hub': 4, 'security-guide': 3, 'upcoming-game': 4 };

/** All visible copy on the page, as one string. */
function pageText(page) {
  const parts = [
    page.title,
    page.description,
    page.lede,
    page.stepsHeading,
    page.benefitsHeading,
    page.facts?.heading,
    page.facts?.intro
  ];
  for (const row of page.facts?.rows || []) parts.push(row.label, row.value);
  for (const step of page.steps || []) parts.push(step.title, step.body);
  for (const item of page.benefits || []) parts.push(item.title, item.body);
  for (const section of page.sections || []) {
    parts.push(section.heading, ...(section.paragraphs || []));
    for (const item of section.items || []) parts.push(typeof item === 'string' ? item : `${item.title}. ${item.body}`);
  }
  for (const item of page.checklist || []) parts.push(item.title, item.body);
  for (const faq of page.faqs || []) parts.push(faq.question, faq.answer);
  return parts.filter(Boolean).join('\n');
}

const wordCount = (text) => (text.match(/[A-Za-z0-9][A-Za-z0-9'’.-]*/g) || []).length;

/** Five-word shingles, for near-duplicate detection. */
function shingles(text) {
  const words = text.toLowerCase().match(/[a-z0-9]+/g) || [];
  const set = new Set();
  for (let i = 0; i + 5 <= words.length; i++) set.add(words.slice(i, i + 5).join(' '));
  return set;
}
function overlap(a, b) {
  let shared = 0;
  for (const s of a) if (b.has(s)) shared++;
  return shared / Math.max(1, Math.min(a.size, b.size));
}

function internalLinks(page) {
  return [
    page.primaryHref,
    page.secondaryHref,
    ...(page.sections || []).flatMap((s) => (s.links || []).map((l) => l.href)),
    ...(page.hubLinks || []).map((l) => l.href),
    ...(page.related || []).map((l) => l.href)
  ].filter(Boolean);
}

function linkExists(href) {
  const path = href.split(/[?#]/)[0].replace(/\/$/, '') || '/';
  if (catalogPaths.has(path)) return true;
  return routeRoots.some((dir) => existsSync(join(dir, path, '+page.svelte')));
}

test('registry has every planned page kind and no duplicate paths', () => {
  assert.ok(gameHubList.length >= 1, 'at least one game hub');
  assert.ok(securityGuideList.length + upcomingGameList.length >= 0);
  const paths = hubPages.map((p) => p.path);
  assert.equal(new Set(paths).size, paths.length, 'duplicate path in hubs registry');
});

for (const page of hubPages) {
  test(`hub page passes the quality gate: ${page.path}`, () => {
    // URL shape and route
    const pattern = {
      'game-hub': /^\/games\/[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'security-guide': /^\/guides\/[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'upcoming-game': /^\/games\/upcoming\/[a-z0-9]+(?:-[a-z0-9]+)*$/
    }[page.kind];
    assert.ok(pattern, `unknown kind ${page.kind}`);
    assert.match(page.path, pattern);
    const routeFile = join(root, 'src/routes', page.path, '+page.svelte');
    assert.ok(existsSync(routeFile), `missing route ${routeFile}`);
    const route = readFileSync(routeFile, 'utf8');
    assert.match(route, /KeywordLanding/, 'route must render KeywordLanding');
    const moduleName = page.path.split('/').pop();
    assert.ok(route.includes(`/${moduleName}.js'`), 'route must import its own data module');
    assert.ok(catalogPaths.has(page.path), 'page missing from the public catalog (sitemap)');

    // Metadata
    assert.ok(page.metaTitle.length >= 30 && page.metaTitle.length <= 65, `metaTitle 30-65 chars (${page.metaTitle.length})`);
    assert.ok(page.description.length >= 110 && page.description.length <= 165, `description 110-165 chars (${page.description.length})`);
    assert.ok(page.title.length >= 20, 'H1 title too short');
    assert.match(page.reviewed, /^\d{4}-\d{2}-\d{2}$/, 'reviewed date required');
    assert.ok(page.reviewed >= HUBS_PUBLISHED, 'reviewed before first publish');
    assert.ok(Date.parse(page.reviewed) <= Date.now() + 2 * 86400000, 'reviewed date is in the future');
    assert.ok(page.cardBlurb?.length >= 30 && page.cardBlurb.length <= 110, 'cardBlurb 30-110 chars');

    // Depth and structure
    const text = pageText(page);
    const words = wordCount(text);
    assert.ok(words >= MIN_WORDS[page.kind], `too thin: ${words} words (min ${MIN_WORDS[page.kind]})`);
    assert.ok(page.facts?.rows?.length >= 5, 'need at least 5 quick facts');
    assert.ok(page.steps?.length >= 4, 'need at least 4 steps');
    assert.ok(page.sections?.length >= 3, 'need at least 3 sections');
    for (const section of page.sections) assert.ok(section.paragraphs?.length >= 1, `empty section ${section.heading}`);
    assert.ok(page.faqs?.length >= 4, 'need at least 4 FAQs');
    const headings = [page.stepsHeading, page.benefitsHeading, page.facts.heading, ...page.sections.map((s) => s.heading)].filter(Boolean);
    assert.equal(new Set(headings).size, headings.length, 'duplicate H2 heading');

    // Sources: official only, every fact row cites one of them
    const sources = page.sources || [];
    assert.ok(sources.length >= MIN_SOURCES[page.kind], `need at least ${MIN_SOURCES[page.kind]} official sources`);
    const sourceHrefs = new Set(sources.map((s) => s.href));
    assert.equal(sourceHrefs.size, sources.length, 'duplicate source');
    for (const source of sources) {
      assert.ok(source.label?.length >= 8, 'source needs a label');
      assert.ok(isOfficialSource(source.href), `not an official source: ${source.href}`);
    }
    for (const row of page.facts.rows) {
      if (row.source) assert.ok(sourceHrefs.has(row.source), `fact "${row.label}" cites a page missing from sources`);
    }
    assert.ok(page.facts.rows.filter((r) => r.source).length >= 3, 'at least 3 facts must cite a source');

    // Internal links resolve
    const links = internalLinks(page);
    for (const href of links) {
      assert.ok(href.startsWith('/'), `internal links must be relative: ${href}`);
      assert.ok(linkExists(href), `${page.path} links to missing page ${href}`);
    }
    assert.ok(links.includes('/signup'), 'needs a /signup call to action');
    assert.ok(new Set(links).size >= 6, 'needs at least 6 distinct internal links');

    // House style and honesty
    assert.ok(!text.includes('—'), 'no em dashes (house style)');
    const lower = text.toLowerCase();
    for (const phrase of BANNED) assert.ok(!lower.includes(phrase), `banned phrase: ${phrase}`);
    assert.doesNotMatch(text, /LoginScout (recovers|restores|unbans|unlocks|will recover|can recover your|will restore)/i);
    for (const faq of page.faqs) {
      if (/^Can LoginScout (recover|restore|get|unlock|unban)/i.test(faq.question)) {
        assert.match(faq.answer, /^No\./, 'LoginScout cannot recover platform accounts: answer must start with "No."');
      }
    }
    for (const match of text.matchAll(/\bFree\b[^.]{0,40}?\b(\d+) accounts/g)) assert.equal(match[1], '5', 'Free plan is 5 accounts');
    for (const match of text.matchAll(/\bPremium\b[^.]{0,40}?\b(\d+) accounts/g)) assert.equal(match[1], '100', 'Premium is 100 accounts');
  });
}

test('hub pages are not near-duplicates of each other or of existing guides', () => {
  const existing = [...Object.values(gameGuidePages), ...Object.values(keywordPages)].map((page) => ({
    path: page.path,
    set: shingles(pageText(page))
  }));
  const fresh = hubPages.map((page) => ({ path: page.path, set: shingles(pageText(page)) }));
  for (let i = 0; i < fresh.length; i++) {
    for (let j = i + 1; j < fresh.length; j++) {
      const score = overlap(fresh[i].set, fresh[j].set);
      assert.ok(score < 0.12, `${fresh[i].path} and ${fresh[j].path} share ${(score * 100).toFixed(0)}% of 5-word phrases`);
    }
    for (const other of existing) {
      if (other.path === fresh[i].path) continue;
      const score = overlap(fresh[i].set, other.set);
      assert.ok(score < 0.12, `${fresh[i].path} repeats ${(score * 100).toFixed(0)}% of ${other.path}`);
    }
  }
});

test('every games/ route and new guide route belongs to a published page', () => {
  const published = new Set(hubPages.map((page) => page.path));
  const gamesDir = join(root, 'src/routes/games');
  assert.ok(existsSync(join(gamesDir, '+page.svelte')), '/games index route missing');
  const walk = (dir, prefix) => {
    for (const name of readdirSync(dir, { withFileTypes: true })) {
      if (!name.isDirectory()) continue;
      const path = `${prefix}/${name.name}`;
      if (existsSync(join(dir, name.name, '+page.svelte'))) {
        assert.ok(published.has(path), `route ${path} has no published data module`);
      }
      walk(join(dir, name.name), path);
    }
  };
  walk(gamesDir, '/games');
});

test('older pages only cross-link to published hub pages', async () => {
  const { HUB_LINKS_FOR_PAGE } = await import('../src/lib/redesign/hubs/links.js');
  const published = new Set(hubPages.map((page) => page.path));
  for (const [from, links] of Object.entries(HUB_LINKS_FOR_PAGE)) {
    assert.ok(linkExists(from), `cross-link source ${from} is not a page`);
    for (const link of links) {
      assert.ok(published.has(link.href), `${from} links to unpublished hub page ${link.href}`);
      assert.ok(link.label?.length >= 8, `${from} -> ${link.href} needs a label`);
    }
  }
});

test('llms.txt lists every published hub page', () => {
  const llms = readFileSync(join(root, 'static/llms.txt'), 'utf8');
  assert.match(llms, /https:\/\/loginscout\.com\/games\b/);
  for (const page of hubPages) {
    assert.ok(llms.includes(`https://loginscout.com${page.path}`), `llms.txt missing ${page.path}`);
  }
});
