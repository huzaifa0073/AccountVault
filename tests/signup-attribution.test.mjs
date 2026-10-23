import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { FIRST_TOUCH_KEY, FIRST_TOUCH_MAX_AGE_MS, captureFirstTouch, readFirstTouch, touchFromVisit } from '../src/lib/attribution.js';
import { channelFor, cleanAttribution, recordSignupSource, summarizeSignupSources } from '../functions/_shared/signup-sources.js';
import { logRocketOptions, dropBodyAndCredentials, stripIdentifierQuery } from '../src/lib/logrocket-privacy.js';

class D1TestDatabase {
  constructor() {
    this.database = new DatabaseSync(':memory:');
  }
  prepare(sql) {
    const database = this.database;
    let values = [];
    return {
      bind(...next) {
        values = next;
        return this;
      },
      async first() {
        return database.prepare(sql).get(...values) || null;
      },
      async all() {
        return { results: database.prepare(sql).all(...values) };
      },
      async run() {
        const result = database.prepare(sql).run(...values);
        return { meta: { changes: Number(result.changes || 0) } };
      }
    };
  }
}

function memoryStorage() {
  const map = new Map();
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
}

test('a landing with UTM tags and an ad click records the tags and only the click type', () => {
  const touch = touchFromVisit('https://loginscout.com/free-temp-mail?utm_source=TikTok&utm_medium=paid-social&utm_campaign=temp-mail&gclid=abc123secret');
  assert.deepEqual(touch, {
    source: 'TikTok',
    medium: 'paid-social',
    campaign: 'temp-mail',
    content: '',
    term: '',
    click: 'gclid',
    referrer: '',
    landing: '/free-temp-mail'
  });
  assert.ok(!JSON.stringify(touch).includes('abc123secret'), 'the click ID itself is never kept');
});

test('outside referrers are kept by host; our own pages and plain visits are not', () => {
  assert.equal(touchFromVisit('https://loginscout.com/', 'https://www.reddit.com/r/Steam/comments/xyz').referrer, 'www.reddit.com');
  assert.equal(touchFromVisit('https://loginscout.com/pricing', 'https://loginscout.com/'), null);
  assert.equal(touchFromVisit('https://loginscout.com/'), null);
});

test('the first touch wins for 30 days, then expires', () => {
  const storage = memoryStorage();
  captureFirstTouch({ href: 'https://loginscout.com/?utm_source=reddit', storage, now: 0 });
  captureFirstTouch({ href: 'https://loginscout.com/?utm_source=tiktok', storage, now: 1000 });
  assert.equal(readFirstTouch(storage, 2000).source, 'reddit');
  assert.equal(readFirstTouch(storage, FIRST_TOUCH_MAX_AGE_MS + 1), null);
  assert.equal(storage.getItem(FIRST_TOUCH_KEY), null, 'expired record is removed');
});

test('attribution is cleaned on the server before it is stored', () => {
  const clean = cleanAttribution({
    source: 'TikTok<script>',
    medium: 'Paid-Social',
    campaign: 'x'.repeat(300),
    click: 'gclid_value',
    referrer: 'https://evil.example/path',
    landing: '//evil.example',
    extra: 'ignored'
  });
  assert.equal(clean.source, '', 'unsafe characters drop the value');
  assert.equal(clean.medium, 'paid-social');
  assert.equal(clean.campaign.length, 100);
  assert.equal(clean.click, '', 'only known click types');
  assert.equal(clean.referrer, '', 'a host, not a URL');
  assert.equal(clean.landing, '', 'a local path only');
  assert.equal(cleanAttribution(null).source, '');
});

test('channels read naturally in reports', () => {
  assert.equal(channelFor({ source: 'tiktok', medium: 'paid-social' }), 'tiktok / paid-social');
  assert.equal(channelFor({ source: '', click: 'fbclid' }), 'fbclid (untagged ad)');
  assert.equal(channelFor({ source: '', click: '', referrer: 'www.reddit.com' }), 'www.reddit.com (referral)');
  assert.equal(channelFor({}), 'direct');
});

test('signups are recorded once per vault and summarized by channel and campaign', async () => {
  const env = { DB: new D1TestDatabase() };
  const now = '2026-09-30T12:00:00.000Z';
  await recordSignupSource(env, 'alice', { source: 'tiktok', medium: 'paid-social', campaign: 'alt37' }, { provider: 'google', now });
  await recordSignupSource(env, 'bob', { source: 'tiktok', medium: 'paid-social', campaign: 'alt37' }, { provider: 'pin', now });
  await recordSignupSource(env, 'carol', null, { provider: 'pin', now });
  await recordSignupSource(env, 'carol', { source: 'reddit' }, { provider: 'pin', now });
  const summary = await summarizeSignupSources(env, { days: 30, now: Date.parse(now) + 1000 });
  assert.equal(summary.total, 3);
  assert.deepEqual(summary.channels, [
    { channel: 'tiktok / paid-social', signups: 2 },
    { channel: 'direct', signups: 1 }
  ]);
  assert.deepEqual(summary.campaigns, [{ source: 'tiktok', medium: 'paid-social', campaign: 'alt37', signups: 2 }]);
});

test('recording never throws, even without a database', async () => {
  assert.equal(await recordSignupSource({}, 'alice', { source: 'x' }), false);
  const broken = { DB: { prepare: () => { throw new Error('down'); } } };
  assert.equal(await recordSignupSource(broken, 'alice', { source: 'x' }), false);
});

test('vault registration sends the first touch and the server records it', () => {
  const client = readFileSync(new URL('../src/app/session/vault-session.js', import.meta.url), 'utf8');
  assert.equal((client.match(/attribution: readFirstTouch\(\)/g) || []).length, 3);
  const server = readFileSync(new URL('../functions/api/vault.js', import.meta.url), 'utf8');
  assert.match(server, /recordSignupSource\(env, username, body\.attribution/);
  const layout = readFileSync(new URL('../src/routes/+layout.svelte', import.meta.url), 'utf8');
  assert.match(layout, /captureFirstTouch\(/);
});

test('session replay masks inputs and text and drops request and response bodies', () => {
  const options = logRocketOptions();
  assert.equal(options.dom.inputSanitizer, true);
  assert.equal(options.dom.textSanitizer, true);
  assert.equal(options.shouldCaptureIP, false);
  const request = dropBodyAndCredentials({ body: '{"authHash":"x"}', headers: { Authorization: 'Bearer y', 'content-type': 'application/json' } });
  assert.equal(request.body, null);
  assert.equal(request.headers.Authorization, '[redacted]');
  assert.equal(request.headers['content-type'], 'application/json');
  const provider = readFileSync(new URL('../src/lib/VaultAppProvider.svelte', import.meta.url), 'utf8');
  assert.match(provider, /LogRocket\.init\(LOGROCKET_APP_ID, logRocketOptions\(\)\)/);
});

test('session replay never identifies a vault username or email to LogRocket', () => {
  const identified = dropBodyAndCredentials({
    url: 'https://r.logr-in.com/i?u=vault-user&is=IDENTIFIED',
    body: '{"email":"user@example.com"}',
    headers: {}
  });
  assert.equal(identified.body, null);
  assert.equal(identified.url, 'https://r.logr-in.com/i?is=IDENTIFIED');
  assert.ok(!identified.url.includes('vault-user'));
  assert.equal(
    stripIdentifierQuery('https://r.logr-in.com/i?u=alice&email=alice@example.com&is=IDENTIFIED'),
    'https://r.logr-in.com/i?is=IDENTIFIED'
  );

  const logrocket = readFileSync(new URL('../src/lib/logrocket.js', import.meta.url), 'utf8');
  const provider = readFileSync(new URL('../src/lib/VaultAppProvider.svelte', import.meta.url), 'utf8');
  const session = readFileSync(new URL('../src/app/session/vault-session.js', import.meta.url), 'utf8');
  const authScreen = readFileSync(new URL('../src/components/AuthScreen.svelte', import.meta.url), 'utf8');
  for (const source of [logrocket, provider, session, authScreen]) {
    assert.doesNotMatch(source, /LogRocket\.identify/);
    assert.doesNotMatch(source, /identifyVaultUser/);
    assert.doesNotMatch(source, /syncAuthLogRocketUser|onSyncAuthLogRocketUser/);
  }
});

test('in-app checkout and the billing portal return to the vault, not the homepage', () => {
  const checkout = readFileSync(new URL('../functions/api/billing/checkout.js', import.meta.url), 'utf8');
  assert.match(checkout, /\/app\/settings\?billing=success/);
  assert.match(checkout, /\/app\/settings\?billing=cancelled/);
  assert.doesNotMatch(checkout, /\/\?billing=/);
  const portal = readFileSync(new URL('../functions/api/billing/portal.js', import.meta.url), 'utf8');
  assert.doesNotMatch(portal, /\/#settings/);
});
