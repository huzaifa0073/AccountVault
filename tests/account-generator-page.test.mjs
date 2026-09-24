import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { keywordPages } from '../src/lib/redesign/seo-pages.js';
import { describeGuide } from '../src/lib/redesign/components/resource/guide-blurbs.js';

const page = keywordPages['account-generator'];
const screen = readFileSync(new URL('../src/lib/redesign/screens/AccountGeneratorScreen.svelte', import.meta.url), 'utf8');
const route = readFileSync(new URL('../src/routes/account-generator/+page.svelte', import.meta.url), 'utf8');
const landing = readFileSync(new URL('../src/lib/redesign/screens/KeywordLanding.svelte', import.meta.url), 'utf8');

test('account generator keeps the existing SEO metadata and FAQ answers', () => {
  assert.equal(page.path, '/account-generator');
  assert.equal(page.metaTitle, 'Account generator for signups — email, password, burner number | LoginScout');
  assert.match(page.description, /does not sell game accounts/);
  assert.equal(page.title, 'Account generator: temp email, strong passwords, and burner numbers');
  assert.equal(page.faqs.length, 4);
  assert.match(page.faqs[0].question, /Steam, Fortnite, or Google/);
  assert.match(page.faqs[1].answer, /Netflix/);
  for (const href of [
    '/temporary-email',
    '/burner-numbers',
    '/guides/temp-email-for-game-signups',
    '/guides/burner-sms-for-game-signups',
    '/compare/loginscout-vs-temp-mail',
    '/account-storage',
    '/how-to-make-a-fortnite-account',
    '/blog/organize-gaming-logins'
  ]) {
    assert.ok(page.related.some((link) => link.href === href), href);
  }
});

test('account generator screen shows the product and keeps the crawlable copy', () => {
  assert.match(route, /AccountGeneratorScreen/);
  assert.doesNotMatch(route, /KeywordLanding/);
  assert.match(screen, /Create the pieces\. Keep the account\./);
  assert.match(screen, /supporting=\{page\.title\}/);
  assert.match(screen, /items=\{page\.faqs\}/);
  assert.match(screen, /page\.sections/);
  assert.match(screen, /page\.lede/);
  assert.match(screen, /Create free vault/);
  assert.match(screen, /See how it works/);
  assert.match(screen, /Create my first account/);
  assert.match(screen, /does not sell, farm, or generate Steam, Fortnite, Google, or Netflix/i);
  assert.match(screen, /does not generate, buy, or sell Steam, Fortnite, or Google accounts/);
  assert.match(screen, /Add the platform, generate a password/);
  assert.match(screen, /@loginscout\.com/);
  assert.doesNotMatch(screen, /fetch\(|\/api\//);
});

test('shared resource components are used by the keyword template', () => {
  for (const name of ['ResourceHero', 'FeatureGrid', 'StepGuide', 'FAQ', 'RelatedGuides', 'BottomCTA']) {
    assert.match(landing, new RegExp(name));
  }
  assert.match(describeGuide({ href: '/temporary-email', label: 'Permanent temp mail' }), /private inbox/i);
  assert.match(describeGuide({ href: '/guides/custom-topic', label: 'Custom' }), /LoginScout guide/i);
});
