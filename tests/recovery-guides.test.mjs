import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { gameGuidePages } from '../src/lib/redesign/game-guide-pages.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

// Each guide must send people to the platform's own official support, never a third party.
const OFFICIAL = {
  xbox: /account\.live\.com\/acsr/,
  playstation: /playstation\.com\/support/,
  activision: /support\.activision\.com\/account-recovery/,
  ea: /help\.ea\.com/,
  'battle-net': /blizzard\.com|battle\.net/,
  nintendo: /accounts\.nintendo\.com|Nintendo Support/
};

test('every new hacked-account guide is published, linked and points to official support', () => {
  const sitemap = read('../src/lib/sitemap-xml.js');
  const llms = read('../static/llms.txt');
  for (const [platform, official] of Object.entries(OFFICIAL)) {
    const slug = `how-to-recover-a-hacked-${platform}-account`;
    const page = gameGuidePages[slug];
    assert.ok(page, `${slug} exists`);
    assert.equal(page.kind, 'fix');
    assert.ok(existsSync(new URL(`../src/routes/${slug}/+page.svelte`, import.meta.url)), `${slug} has a route`);
    assert.match(sitemap, new RegExp(`'/${slug}'`), `${slug} in sitemap`);
    assert.match(llms, new RegExp(`https://loginscout\\.com/${slug}`), `${slug} in llms.txt`);
    assert.match(JSON.stringify(page.steps), official, `${slug} names the official recovery route`);
    assert.ok(page.steps.length >= 5 && page.faqs.length >= 4, `${slug} is a full guide`);
    assert.ok(page.metaTitle.length <= 90, `${slug} title fits search results`);
    assert.ok(page.description.length <= 220, `${slug} description fits search results`);
    assert.ok(
      page.faqs.some((faq) => /Can LoginScout recover/.test(faq.question) && /^No\./.test(faq.answer)),
      `${slug} is honest that only the platform can recover it`
    );
  }
});

test('guides only link to pages that exist', () => {
  for (const page of Object.values(gameGuidePages)) {
    for (const section of page.sections || []) {
      for (const link of section.links || []) {
        const slug = link.href.replace(/^\//, '');
        assert.ok(existsSync(new URL(`../src/routes/${slug}/+page.svelte`, import.meta.url)), `${page.path} → ${link.href}`);
      }
    }
  }
});
