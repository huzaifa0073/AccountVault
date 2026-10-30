import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  ANDROID_APP_HEADER,
  ANDROID_APP_HIDDEN_PAGES,
  ANDROID_APP_KEY,
  ANDROID_APP_OPEN_PAGES,
  ANDROID_APP_VAULT_PAGES,
  androidAppHeaders,
  androidAppLinks,
  androidAppNav,
  androidAppRedirect,
  detectAndroidApp,
  isAndroidApp
} from '../src/app/android-app-mode.js';
import { ANDROID_APP_HEADER as SERVER_HEADER, androidAppPurchaseRefused, isAndroidAppRequest } from '../functions/_shared/app-mode.js';
import { onRequestPost as checkoutPost } from '../functions/api/billing/checkout.js';
import { onRequestPost as portalPost } from '../functions/api/billing/portal.js';
import { applyAction, getAction, getNode, matchIntent } from '../src/lib/redesign/chat/conversation.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// nav.js imports Svelte icons, so read its link lists as text.
const navSource = read('src/lib/redesign/nav.js');
const linksIn = (text) => [...text.matchAll(/{ href: '([^']+)', label: '([^']+)' }/g)].map(([, href, label]) => ({ href, label }));
const headerLinks = linksIn(navSource.slice(navSource.indexOf('export const headerLinks'), navSource.indexOf('export const footerGroups')));
const footerLinks = linksIn(navSource.slice(navSource.indexOf('export const footerGroups'), navSource.indexOf('export function appNav')));
const appNavIds = [...navSource.slice(navSource.indexOf('export function appNav')).matchAll(/id: '([a-z-]+)'/g)].map(([, id]) => ({ id }));

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    map
  };
}

test('the app start URL, the app referrer, or an earlier page in the tab means app mode', () => {
  const storage = memoryStorage();
  assert.equal(detectAndroidApp({ search: '?source=android', storage }), true);
  assert.equal(storage.getItem(ANDROID_APP_KEY), '1', 'remembered for the rest of the tab');
  assert.equal(detectAndroidApp({ search: '', storage }), true, 'later pages have no ?source=android');

  assert.equal(detectAndroidApp({ referrer: 'android-app://com.loginscout.app/', storage: memoryStorage() }), true);
  assert.equal(detectAndroidApp({ search: '?step=2&source=android', storage: memoryStorage() }), true);
});

test('the normal website is never app mode and never marks the tab', () => {
  const storage = memoryStorage();
  assert.equal(detectAndroidApp({ search: '', referrer: 'https://www.google.com/', storage }), false);
  assert.equal(detectAndroidApp({ search: '?source=ios', storage }), false);
  assert.equal(detectAndroidApp({ referrer: 'android-app://com.other.app/', storage }), false);
  assert.equal(storage.map.size, 0);
});

test('blocked storage still trusts the URL and referrer', () => {
  const broken = {
    getItem() {
      throw new Error('blocked');
    },
    setItem() {
      throw new Error('blocked');
    }
  };
  assert.equal(detectAndroidApp({ search: '?source=android', storage: broken }), true);
  assert.equal(detectAndroidApp({ search: '', storage: broken }), false);
  assert.equal(detectAndroidApp(), false);
});

test('app mode is always off on the server', () => {
  assert.equal(typeof window, 'undefined');
  assert.equal(isAndroidApp(), false);
  assert.deepEqual(androidAppHeaders(), {});
});

test('app mode lives in sessionStorage, never localStorage (the app shares storage with Chrome)', () => {
  const source = read('src/app/android-app-mode.js');
  assert.match(source, /window\.sessionStorage/);
  assert.doesNotMatch(source, /localStorage\.|window\.localStorage/);
});

test('marketing pages and the burner number go to the vault in the app', () => {
  for (const path of ['/', '/pricing', '/pricing/', '/features', '/free-tools', '/blog/some-post', '/compare/x', '/burner-numbers', '/redesign/app']) {
    assert.equal(androidAppRedirect(path, true), '/app', path);
  }
  assert.equal(androidAppRedirect('/app/burner', true), '/app');
  assert.equal(androidAppRedirect('/app/burner/', true), '/app');
});

test('the vault and the legal and help pages stay open in the app', () => {
  for (const path of ['/app', '/app/settings', '/app/temp-mail', '/app/number', '/login', '/signup', '/onboarding', '/admin']) {
    assert.equal(androidAppRedirect(path, true), '', path);
  }
  for (const path of ['/privacy', '/terms', '/contact', '/delete-account', '/help', '/faq', '/faq/']) {
    assert.equal(androidAppRedirect(path, true), '', path);
  }
});

test('the website never redirects', () => {
  for (const path of ['/', '/pricing', '/app/burner', '/features']) {
    assert.equal(androidAppRedirect(path, false), '');
  }
});

test('header and footer links leave out marketing pages in the app and keep them on the web', () => {
  assert.ok(headerLinks.some((link) => link.href === '/pricing'));
  assert.deepEqual(androidAppLinks(headerLinks, false), headerLinks);
  assert.deepEqual(androidAppLinks(headerLinks, true), []);

  assert.deepEqual(androidAppLinks(footerLinks, false), footerLinks);
  const appFooter = androidAppLinks(footerLinks, true).map((link) => link.href);
  assert.ok(!appFooter.includes('/pricing'));
  assert.ok(!appFooter.includes('/burner-numbers'));
  for (const href of ['/privacy', '/terms', '/contact', '/delete-account', '/help', '/faq', '/signup']) {
    assert.ok(appFooter.includes(href), href);
  }
  const external = [{ href: 'https://www.instagram.com/login_scout' }, { href: 'mailto:hello@loginscout.com' }];
  assert.deepEqual(androidAppLinks(external, true), external);
  assert.deepEqual(androidAppLinks([{ href: 'https://loginscout.com/pricing' }], true), []);
});

test('the app nav has no burner number; the website nav is unchanged', () => {
  const nav = appNavIds;
  assert.ok(nav.some((item) => item.id === 'burner'));
  assert.ok(nav.some((item) => item.id === 'temp-mail'));
  assert.deepEqual(androidAppNav(nav, false), nav);
  assert.ok(!androidAppNav(nav, true).some((item) => item.id === 'burner'));
  assert.equal(androidAppNav(nav, true).length, nav.length - 1);
});

test('app.html redirects with the same page lists as the module', () => {
  const html = read('src/app.html');
  const list = (name) => JSON.parse(html.match(new RegExp(`const ${name} = (\\[[^\\]]*\\])`))[1].replace(/'/g, '"'));
  assert.deepEqual(list('openPages'), [...ANDROID_APP_OPEN_PAGES]);
  assert.deepEqual(list('vaultPages'), [...ANDROID_APP_VAULT_PAGES]);
  assert.deepEqual(ANDROID_APP_HIDDEN_PAGES, ['/app/burner']);
  assert.match(html, /under\('\/app\/burner'\)/);
  assert.match(html, /sessionStorage\.getItem\(KEY\)/);
  assert.match(html, new RegExp(`const KEY = '${ANDROID_APP_KEY.replace(/\./g, '\\.')}'`));
  // Ahrefs still loads on the website.
  assert.match(html, /analytics\.ahrefs\.com\/analytics\.js/);
});

test('checkout and the billing portal refuse calls from the app with a plain 403', async () => {
  assert.equal(SERVER_HEADER, ANDROID_APP_HEADER);
  const fromApp = () =>
    new Request('https://loginscout.com/api/billing/checkout', {
      method: 'POST',
      headers: { 'content-type': 'application/json', [ANDROID_APP_HEADER]: 'android' },
      body: '{}'
    });
  assert.equal(isAndroidAppRequest(fromApp()), true);
  assert.equal(isAndroidAppRequest(new Request('https://loginscout.com/', { headers: { [ANDROID_APP_HEADER]: 'ios' } })), false);
  assert.equal(isAndroidAppRequest(new Request('https://loginscout.com/')), false);

  for (const handler of [checkoutPost, portalPost]) {
    const response = await handler({ request: fromApp(), env: {} });
    assert.equal(response.status, 403);
    const data = await response.json();
    assert.equal(data.code, 'android_app');
    assert.match(data.error, /can’t be bought or changed in the app/);
  }
  assert.equal(androidAppPurchaseRefused().status, 403);
});

test('the private number add-on checkout refuses the app too', () => {
  const line = read('functions/api/phone/line.js');
  assert.match(line, /action === 'checkout'\) \{\s*\/\/[^\n]*\n\s*if \(isAndroidAppRequest\(request\)\) return androidAppPurchaseRefused\(\);/);
});

const SELLING = /\$\d|\/year|\/month|per month|trial|checkout|upgrade|pricing|burner/i;
const ZONES = ['default', 'home', 'pricing', 'closing', 'auth', 'dashboard', 'settings', 'onboarding', 'features', 'support'];
const ACTION_IDS = [
  'product-overview', 'how-it-works', 'feature-details', 'view-pricing', 'compare-plans', 'choose-plan',
  'begin-onboarding', 'goal-accounts', 'goal-recovery', 'goal-tools', 'goal-everything', 'size-small', 'size-large',
  'size-unsure', 'onboarding-small', 'onboarding-large', 'onboarding-unsure', 'recommend-free', 'recommend-premium',
  'existing-customer', 'auth-help', 'dashboard-help', 'security', 'trial', 'signup', 'billing', 'support',
  'create-support-ticket', 'ask-question', 'start-free', 'continue-premium', 'sign-in', 'account-settings',
  'help-center', 'contact-support'
];

function assertAppSafe(node, label) {
  for (const message of node.messages) {
    assert.notEqual(message.kind, 'recommendation', `${label}: plan card`);
    assert.doesNotMatch(String(message.text || ''), SELLING, `${label}: ${message.text}`);
  }
  for (const item of node.replies) {
    assert.doesNotMatch(item.label, SELLING, `${label}: reply ${item.label}`);
    // Draft and support replies are handled by the widget itself, on the web too.
    if (getAction(item.id, false)) assert.ok(getAction(item.id, true), `${label}: reply ${item.id} has no app action`);
  }
}

test('Lilly shows no plans, prices, trials, checkout, or burner numbers in the app', () => {
  for (const zone of ZONES) {
    assertAppSafe(getNode('welcome', { zone }, true), `welcome/${zone}`);
    for (const id of ACTION_IDS) {
      const result = applyAction(id, { zone }, true);
      assertAppSafe(result.node, `${id}/${zone}`);
      if (result.action) {
        assert.equal(result.action.scrollTarget, undefined, `${id}: opens a marketing page`);
        assert.ok(!['/pricing'].includes(result.action.destination), id);
      }
    }
  }
  for (const question of ['how much is premium', 'is there a free trial', 'cancel my subscription', 'buy premium', 'burner number', 'which countries', 'what features']) {
    assertAppSafe(getNode(matchIntent(question).node, { zone: 'dashboard' }, true), question);
  }
  for (const id of ['view-pricing', 'choose-plan', 'continue-premium', 'trial', 'recommend-premium', 'billing']) {
    assert.equal(getAction(id, true), null, id);
  }
});

test('Lilly on the website is unchanged', () => {
  assert.match(getNode('pricing', {}, false).messages.map((m) => m.text).join(' '), /\$4\.99/);
  assert.equal(getNode('pricing', {}).id, 'pricing');
  assert.ok(getNode('premiumRecommendation', {}, false).messages.some((m) => m.kind === 'recommendation'));
  assert.equal(getAction('view-pricing', false).scrollTarget, 'pricing');
  assert.ok(getNode('welcome', { zone: 'default' }, false).replies.some((r) => r.id === 'view-pricing'));
  // A restored session keeps the website node id even in the app.
  assert.equal(getNode('pricing', {}, true).id, 'pricing');
});

test('app screens hide every way to buy behind the app-mode store', () => {
  const expectations = {
    'src/lib/redesign/components/Sidebar.svelte': [/androidAppNav\(shownNav, \$androidApp\)/],
    'src/lib/redesign/components/AccountMenu.svelte': [
      /\.\.\.\(\$androidApp \? \[\] : \[\{ href: '\/app\/burner'/,
      /\{#if !\$androidApp\}\s*\{#if paidPlan\}/
    ],
    'src/lib/redesign/components/MobileMoreSheet.svelte': [/\$androidApp \? \[\] : \[\{ href: '\/app\/burner'/, /\{#if \$androidApp\}/],
    'src/lib/redesign/components/PremiumLockedPreview.svelte': [/\{#if \$androidApp\}/],
    'src/lib/redesign/panels/PaywallDialog.svelte': [/\{#if \$androidApp\}/],
    'src/lib/redesign/panels/AccountLimitDialog.svelte': [/\{#if \$androidApp\}/],
    'src/lib/redesign/screens/OnboardingScreen.svelte': [/onboardingSteps\.filter\(\(s\) => s\.id !== 'plan'\)/],
    'src/lib/redesign/screens/SettingsScreen.svelte': [/\{#if !\$androidApp\}\s*<div class="mt-4 flex flex-wrap gap-2">/],
    'src/lib/redesign/screens/LibraryScreen.svelte': [/isAndroidApp\(\) \? null : readCheckoutIntent\(\)/, /\{#if !\$androidApp\}\s*<Button size="sm" on:click=\{openUpgradeFromNudge\}>/],
    'src/lib/redesign/screens/PrivateNumberScreen.svelte': [/\.\.\.androidAppHeaders\(\)/, /\{:else if \$androidApp\}/],
    'src/lib/redesign/account-assistant/AssistantDraftCard.svelte': [/access\.showPaywall && \$androidApp/],
    'src/lib/redesign/account-assistant/AssistantWatchCard.svelte': [/phase === 'locked' && \$androidApp/],
    'src/lib/redesign/account-assistant/AccountAssistant.svelte': [/aiNames: !isAndroidApp\(\)/, /minting \|\| isAndroidApp\(\)\) return;/],
    'src/lib/redesign/components/LandingHeader.svelte': [/androidAppLinks\(headerLinks, \$androidApp\)/],
    'src/lib/redesign/components/LandingFooter.svelte': [/androidAppLinks\(group\.links, \$androidApp\)/],
    'src/routes/app/burner/+page.svelte': [/if \(hiddenInApp\) void goto\('\/app', \{ replaceState: true \}\)/],
    'src/routes/+layout.svelte': [/androidAppRedirect\(to\.url\.pathname\)/, /androidAppRedirect\(\$page\.url\.pathname, true\)/],
    'src/lib/VaultAppProvider.svelte': [/if \(!isAndroidApp\(\)\) \{\s*try \{\s*\/\/[^\n]*\n\s*LogRocket\.init/],
    'src/app/billing-service.js': [/\.\.\.androidAppHeaders\(\)/]
  };
  for (const [file, patterns] of Object.entries(expectations)) {
    const source = read(file);
    for (const pattern of patterns) assert.match(source, pattern, `${file}: ${pattern}`);
  }
});

// Answers the app shows: no burner numbers or SMS, and no pointers to pages the app leaves out.
const NOT_IN_APP = /burner|5sim|\bSMS\b|compare page|pricing|prices|temporary email page|guide\b/i;
const appAnswers = (faqs) => faqs.filter((f) => !f.appHidden).map((f) => f.appAnswer || f.answer);

test('the FAQ page in the app leaves out burner numbers; the website keeps every answer', async () => {
  const { corePages } = await import('../src/lib/redesign/core-pages.js');
  const faqs = corePages.faq.faqs;
  for (const answer of appAnswers(faqs)) assert.doesNotMatch(answer, NOT_IN_APP, answer);
  assert.ok(faqs.some((f) => f.appHidden && /burner number/i.test(f.question)));
  assert.ok(faqs.some((f) => !f.appHidden && /burner numbers/.test(f.answer)), 'website answers unchanged');
  const page = read('src/routes/faq/+page.svelte');
  assert.match(page, /\$androidApp \? page\.faqs\.filter\(\(f\) => !f\.appHidden\) : page\.faqs/);
  assert.match(page, /\(\$androidApp && item\.appAnswer\) \|\| item\.answer/);
});

test('the Help Center in the app leaves out burner numbers and the compare pages', () => {
  const page = read('src/routes/help/+page.svelte');
  const list = page.slice(page.indexOf('const faqs = ') + 'const faqs = '.length, page.indexOf('];', page.indexOf('const faqs = ')) + 1);
  const faqs = new Function(`return ${list}`)();
  for (const answer of appAnswers(faqs)) assert.doesNotMatch(answer, NOT_IN_APP, answer);
  assert.ok(faqs.some((f) => f.appHidden && /burner numbers/i.test(f.question)));
  assert.match(page, /\$androidApp \? faqs\.filter\(\(f\) => !f\.appHidden\) : faqs/);
  assert.match(page, /\{#each shownFaqs as item\}/);
});

test('Contact in the app only links to the Help Center and FAQ', () => {
  const page = read('src/routes/contact/+page.svelte');
  const appPart = page.slice(page.indexOf('{#if $androidApp}'), page.indexOf('{:else}'));
  const hrefs = [...appPart.matchAll(/href="([^"]+)"/g)].map(([, href]) => href);
  assert.deepEqual(hrefs, ['/help', '/faq']);
  for (const href of ['/resources', '/guides/burner-sms-for-game-signups', '/compare/loginscout-vs-proton-pass', '/about']) {
    assert.ok(page.includes(`href="${href}"`), `website keeps ${href}`);
  }
});

test('the footer tagline and the Free Premium note skip burner numbers in the app', () => {
  const footer = read('src/lib/redesign/components/LandingFooter.svelte');
  const footerApp = footer.slice(footer.indexOf('{#if $androidApp}'), footer.indexOf('{:else}'));
  assert.match(footerApp, /gaming logins, recovery context, and temporary email\./);
  assert.doesNotMatch(footerApp.replace(/<!--[\s\S]*?-->/g, ''), /burner/i);
  assert.match(footer, /temporary email, and burner numbers\./, 'website tagline unchanged');

  const rewards = read('src/lib/redesign/components/RewardsPanel.svelte');
  const rewardsApp = rewards.slice(rewards.indexOf('{#if $androidApp}'), rewards.indexOf('{:else}', rewards.indexOf('{#if $androidApp}')));
  assert.match(rewardsApp, /Earned Premium includes everything in Premium except sending email\./);
  assert.doesNotMatch(rewardsApp.replace(/<!--[\s\S]*?-->/g, ''), /burner|paid/i);
});

test('sign-up and the tour drop "no card" in the app', async () => {
  const { onboardingSteps } = await import('../src/lib/redesign/demo-data.js');
  const setup = onboardingSteps.find((s) => s.id === 'setup');
  assert.ok(setup.bullets.some((b) => b.appHidden && /card/i.test(b.text)));
  assert.ok(setup.bullets.filter((b) => !b.appHidden).every((b) => !/card/i.test(b.text)));
  assert.match(read('src/lib/redesign/screens/OnboardingScreen.svelte'), /\$androidApp \? current\.bullets\?\.filter\(\(b\) => !b\.appHidden\)/);
  const auth = read('src/lib/redesign/screens/AuthScreen.svelte');
  assert.match(auth, /\$androidApp \? 'Free for 5 accounts' : 'Free for 5 accounts, no card needed'/);
  assert.match(auth, /\$androidApp\s*\? 'Free for 5 accounts\.'\s*: 'Free for 5 accounts\. No card needed\.'/);
});

test('in the app, pages stay hidden until the app version is drawn', () => {
  const html = read('src/app.html');
  assert.match(html, /html\.android-app:not\(\.android-app-ready\) body \{ visibility: hidden; \}/);
  const guard = html.slice(html.indexOf('if (fromApp) {'), html.indexOf('return;', html.indexOf('if (fromApp) {')));
  assert.match(guard, /root\.classList\.add\('android-app'\)/);
  assert.match(guard, /setTimeout\(\(\) => root\.classList\.add\('android-app-ready'\), 10000\)/, 'never stuck blank');
  // Set before %sveltekit.head% loads the app scripts, so importing logrocket loads nothing.
  assert.match(guard, /window\._disableLogRocket = true;/);
  assert.ok(html.indexOf('window._disableLogRocket') < html.indexOf('%sveltekit.head%'));
  const layout = read('src/routes/+layout.svelte');
  assert.match(layout, /\$: if \(browser && \$androidApp\) void tick\(\)\.then\(showAppPage\)/);
  assert.match(layout, /if \(!isAndroidApp\(\)\) showAppPage\(\)/);
  assert.match(layout, /if \(root\.classList\.contains\('android-app'\)\) root\.classList\.add\('android-app-ready'\)/);
});

test('the Android app marks every launch URL, links from other apps included', async () => {
  const { ANDROID_APP_SOURCE } = await import('../src/app/onboarding-route.js');
  const java = read('android/app/src/main/java/com/loginscout/app/LauncherActivity.java');
  assert.match(java, /return withAppSource\(uri\);/);
  assert.match(java, new RegExp(`APP_SOURCE = "${ANDROID_APP_SOURCE}";`));
  assert.match(java, /appendQueryParameter\("source", APP_SOURCE\)/);
});

// Runs last: it fakes a browser tab opened by the app, and app mode then stays on for this process.
test('inside the app, checkout and the billing portal never start and billing calls carry the app header', async () => {
  const session = memoryStorage();
  globalThis.window = { location: { search: '?source=android' }, sessionStorage: session };
  globalThis.document = { referrer: '' };
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify({ plan: 'free' }), { status: 200 });
  };
  try {
    assert.equal(isAndroidApp(), true);
    assert.equal(session.getItem(ANDROID_APP_KEY), '1');
    assert.deepEqual(androidAppHeaders(), { [ANDROID_APP_HEADER]: 'android' });
    assert.equal(androidAppRedirect('/pricing'), '/app');

    const { createBillingController } = await import('../src/app/session/billing.js');
    const { get } = await import('svelte/store');
    const controller = createBillingController({ getCredentials: () => ({ username: 'u', authHash: 'h' }) });
    assert.equal(await controller.beginCheckout('premium', 'yearly'), false);
    assert.match(get(controller.billingMessage), /can’t be bought or changed in the app/);
    await controller.openBillingPortal();
    assert.equal(calls.length, 0, 'no checkout or portal request is made');

    await controller.loadBillingStatus();
    assert.equal(calls.length, 1);
    assert.equal(calls[0].init.headers[ANDROID_APP_HEADER], 'android');

    // The default (no third argument) follows the tab: Lilly hides pricing here.
    assert.equal(getAction('view-pricing'), null);
  } finally {
    globalThis.fetch = realFetch;
    delete globalThis.window;
    delete globalThis.document;
  }
});
