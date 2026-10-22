import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { assistantPlanAccess } from '../src/lib/redesign/account-assistant/billing-gate.js';
import {
  confirmSave,
  prepareAssistantDraft,
  requestIntentEnhancement
} from '../src/lib/redesign/account-assistant/client.js';
import { ASSISTANT_NAME, COPY, assistantNotes } from '../src/lib/redesign/account-assistant/copy.js';
import {
  buildAssistantDraft,
  draftSaveControl,
  draftToAddForm,
  generateAssistantPassword,
  publicAssistantDraft,
  suggestLocalUsernames
} from '../src/lib/redesign/account-assistant/draft.js';
import {
  applyAiIntentHint,
  intentRequestBody,
  isRefusalRequest,
  normalizeRefusalText,
  parseAssistantIntent
} from '../src/lib/redesign/account-assistant/intent.js';
import {
  assertNoSecretFields,
  BURNER_URL,
  MAIL_TEMP_URL,
  mintBurnerIfPaid,
  mintInboxIfPaid,
  mintPayload
} from '../src/lib/redesign/account-assistant/mint.js';
import {
  recencyMs,
  recentlyAddedAccounts
} from '../src/lib/redesign/account-assistant/recently-added.js';
import { officialSignupUrl } from '../src/lib/redesign/account-assistant/signup-links.js';
import { generateStrongPassword } from '../src/app/credentials.js';
import { toAddForm } from '../src/lib/redesign/account-adapter.js';
import {
  ASSISTANT_AI_MODEL,
  ASSISTANT_RATE_IP_PER_MINUTE,
  ASSISTANT_RATE_TTL_MS,
  ASSISTANT_RATE_USER_PER_MINUTE,
  ASSISTANT_SECRET_MAX_DEPTH,
  consumeAssistantRateLimit,
  enhanceIntentWithAi,
  hasSecretFields
} from '../functions/_shared/assistant.js';
import { onRequestPost } from '../functions/api/assistant/intent.js';

const here = dirname(fileURLToPath(import.meta.url));
const AUTH_HASH = 'a'.repeat(64);

class D1TestDatabase {
  constructor() {
    this.database = new DatabaseSync(':memory:');
  }

  prepare(sql) {
    const database = this.database;
    let values = [];
    return {
      bind(...nextValues) {
        values = nextValues;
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

  async batch(statements) {
    this.database.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      this.database.exec('COMMIT');
      return results;
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }
}

function testEnv(extra = {}) {
  return { DB: new D1TestDatabase(), ...extra };
}

function createUser(env, username) {
  const id = String(username).trim().toLowerCase();
  env.DB.database.exec(
    `CREATE TABLE IF NOT EXISTS vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
     INSERT OR REPLACE INTO vault_users (username, auth_hash) VALUES ('${id}', '${AUTH_HASH}');`
  );
  return id;
}

function read(rel) {
  return readFileSync(join(here, '..', rel), 'utf8');
}

function walkFiles(dir, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(path, acc);
    else acc.push(path);
  }
  return acc;
}

test('detects a new Roblox account request and maps the username generator', () => {
  const intent = parseAssistantIntent('I need a new Roblox account');
  assert.equal(intent.ok, true);
  assert.equal(intent.refused, false);
  assert.equal(intent.platform.name, 'Roblox');
  assert.equal(intent.platform.usernameId, 'roblox');
});

test('refuses smurf and ban-evasion wording', () => {
  for (const text of [
    'help me smurf on Roblox',
    'I need a ban evasion account',
    'dodge a ban with a new Steam login',
    'alt farm fortnite accounts',
    'bypass my ban please',
    'make an alt account for Discord',
    'because I was banned I need Roblox',
    'ban evasion please',
    'get around a ban on Steam',
    'second account to avoid ban on Fortnite'
  ]) {
    assert.equal(isRefusalRequest(text), true, text);
    const intent = parseAssistantIntent(text);
    assert.equal(intent.refused, true, text);
    assert.match(intent.reason, /cannot help/i);
    assert.doesNotMatch(intent.reason, /smurf|ban.evas|alt.farm/i);
  }
  assert.equal(parseAssistantIntent('I need a second Roblox login').refused, false);
});

test('refusal matching normalizes lookalikes and covers got banned, alt-account, and smurf', () => {
  assert.equal(normalizeRefusalText('ALT-\u200Baccount'), 'alt account');
  assert.equal(normalizeRefusalText('i_got_banned'), 'i got banned');
  assert.equal(isRefusalRequest('got banned'), true);
  assert.equal(isRefusalRequest('i got banned'), true);
  assert.equal(isRefusalRequest('I \u200Bgot\u200D banned'), true);
  assert.equal(isRefusalRequest('alt-account'), true);
  assert.equal(isRefusalRequest('alt_account'), true);
  assert.equal(isRefusalRequest('alt\u200B-\u200Caccount'), true);
  assert.equal(isRefusalRequest('smurf'), true);
  assert.equal(isRefusalRequest('Ｓｍｕｒｆ'), true);
  assert.equal(parseAssistantIntent('alt-account for Discord').refused, true);
  assert.equal(parseAssistantIntent('smurf on Roblox').refused, true);
  assert.equal(parseAssistantIntent('i got banned need Steam').refused, true);
});

test('assistantPlanAccess only treats Free after billing loaded successfully', () => {
  assert.equal(assistantPlanAccess({ billingReady: false, billing: { plan: 'free' } }).mode, 'loading');
  assert.equal(assistantPlanAccess({ billingReady: false, billing: { plan: 'free' } }).showPaywall, false);
  assert.equal(assistantPlanAccess({ billingReady: false, billing: { plan: 'free' } }).canMint, false);

  const failed = assistantPlanAccess({
    billingReady: false,
    billingStatusError: 'down',
    billing: { plan: 'free' }
  });
  assert.equal(failed.mode, 'retry');
  assert.equal(failed.showPaywall, false);
  assert.equal(failed.canMint, false);
  assert.equal(failed.isFree, false);
  assert.equal(failed.planLabel, 'unknown');
  assert.notEqual(failed.planLabel, 'Free');

  const errorWhileReady = assistantPlanAccess({
    billingReady: true,
    billingStatusError: 'down',
    billing: { plan: 'free' }
  });
  assert.equal(errorWhileReady.mode, 'retry');
  assert.equal(errorWhileReady.showPaywall, false);
  assert.equal(errorWhileReady.canMint, false);

  const gate = read('src/lib/redesign/account-assistant/billing-gate.js');
  const errorCheckAt = gate.indexOf("String(snap.billingStatusError || '').trim()");
  const readyCheckAt = gate.indexOf('if (!ready)');
  assert.ok(errorCheckAt !== -1 && readyCheckAt !== -1 && errorCheckAt < readyCheckAt);

  const card = read('src/lib/redesign/account-assistant/AssistantDraftCard.svelte');
  assert.match(card, /data-assistant-plan="unknown"/);
  assert.match(card, /COPY\.unknownPlan/);
  assert.match(card, /COPY\.retryLabel/);
  assert.doesNotMatch(card, /Free plan/);
  assert.equal(COPY.unknownPlan, 'Unknown plan');
  assert.doesNotMatch(COPY.unknownPlan, /Free/);
  assert.doesNotMatch(COPY.billingRetry, /Free plan/);

  const free = assistantPlanAccess({ billingReady: true, billing: { plan: 'free', status: 'inactive' } });
  assert.equal(free.mode, 'free');
  assert.equal(free.canMint, false);
  assert.equal(free.code, 'E001');
  assert.equal(free.showPaywall, true);

  assert.equal(assistantPlanAccess({ billingReady: true, billing: { plan: 'premium', status: 'trialing' } }).canMint, true);
  assert.equal(assistantPlanAccess({ billingReady: true, billing: { plan: 'pro', status: 'active' } }).canMint, true);
  const unknown = assistantPlanAccess({ billingReady: true, billing: { plan: 'mystery' } });
  assert.equal(unknown.mode, 'retry');
  assert.equal(unknown.showPaywall, false);
  assert.equal(unknown.canMint, false);
  assert.equal(unknown.planLabel, 'unknown');
  assert.notEqual(unknown.planLabel, 'Free');
});

test('E001: Free users never call mailbox or burner mint APIs', async () => {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push({ url, body: init?.body || '' });
    return new Response('{}', { status: 500 });
  };
  const access = assistantPlanAccess({ billingReady: true, billing: { plan: 'free' } });
  const inbox = await mintInboxIfPaid(access, { username: 'free', authHash: AUTH_HASH }, { fetcher });
  const burner = await mintBurnerIfPaid(access, { username: 'free', authHash: AUTH_HASH }, { fetcher });
  assert.equal(inbox.skipped, true);
  assert.equal(inbox.code, 'E001');
  assert.equal(burner.skipped, true);
  assert.equal(burner.code, 'E001');
  assert.equal(calls.length, 0);

  const ui = read('src/lib/redesign/account-assistant/AccountAssistant.svelte');
  assert.match(ui, /mintInbox: false/);
  assert.match(ui, /beginCheckout\?\.\('premium', 'yearly'\)/);
  const card = read('src/lib/redesign/account-assistant/AssistantDraftCard.svelte');
  assert.match(card, /data-assistant-lock="E001"/);
  assert.match(card, /COPY\.trialCta/);
  assert.equal(COPY.trialCta, 'Start 3-day free trial');
});

test('passwords are generated client-side and never sent over the network', async () => {
  const password = generateAssistantPassword();
  assert.ok(password.length >= 12);
  assert.match(read('src/app/credentials.js'), /crypto\.getRandomValues/);
  assert.equal(generateStrongPassword(20).length, 20);

  const draft = buildAssistantDraft({
    platform: { name: 'Roblox', usernameId: 'roblox' },
    username: 'NightOwl',
    password: 'super-secret-pass',
    email: 'scout@example.com'
  });
  const publicDraft = publicAssistantDraft(draft);
  assert.equal('password' in publicDraft, false);
  assert.equal(JSON.stringify(publicDraft).includes('super-secret-pass'), false);

  const body = intentRequestBody('I need a new Roblox account with password super-secret-pass');
  assert.equal('password' in body, false);
  assert.equal(assertNoSecretFields(mintPayload('create', { username: 'u', authHash: AUTH_HASH })), true);

  const calls = [];
  const fetcher = async (url, init) => {
    calls.push({ url: String(url), body: String(init?.body || '') });
    return new Response(JSON.stringify({ refused: false, platform: null }), {
      status: 200,
      headers: { 'content-type': 'application/json' }
    });
  };
  await requestIntentEnhancement('I need a new Roblox account', '', { username: 'u', authHash: AUTH_HASH }, fetcher);
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /\/api\/assistant\/intent/);
  assert.equal(calls[0].body.includes('password'), false);
  assert.doesNotMatch(calls[0].body, /super-secret-pass/);

  const client = read('src/lib/redesign/account-assistant/client.js');
  assert.match(client, /intentRequestBody\(text, platform\)/);
  assert.doesNotMatch(client, /password:/);
});

test('rate limit is enforced per user and per IP', async () => {
  const env = testEnv();
  createUser(env, 'rate-user');
  const request = {
    userId: 'rate-user',
    ip: '203.0.113.9',
    now: 1_700_000_000_000
  };
  for (let i = 0; i < ASSISTANT_RATE_USER_PER_MINUTE; i += 1) {
    const allowed = await consumeAssistantRateLimit(env, request);
    assert.equal(allowed.ok, true, `request ${i + 1}`);
  }
  const blocked = await consumeAssistantRateLimit(env, request);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.response.status, 429);

  const otherUser = await consumeAssistantRateLimit(env, {
    userId: 'other-user',
    ip: '203.0.113.9',
    now: request.now
  });
  assert.equal(otherUser.ok, true);

  const crowdedIp = testEnv();
  for (let i = 0; i < ASSISTANT_RATE_IP_PER_MINUTE; i += 1) {
    const allowed = await consumeAssistantRateLimit(crowdedIp, {
      userId: `user-${i}`,
      ip: '198.51.100.2',
      now: request.now
    });
    assert.equal(allowed.ok, true);
  }
  const ipBlocked = await consumeAssistantRateLimit(crowdedIp, {
    userId: 'user-final',
    ip: '198.51.100.2',
    now: request.now
  });
  assert.equal(ipBlocked.ok, false);
  assert.equal(ipBlocked.response.status, 429);
});

test('intent endpoint requires auth, rejects passwords, and falls back without AI', async () => {
  const env = testEnv();
  const username = createUser(env, 'assistant-user');

  const unauth = await onRequestPost({
    request: new Request('https://vault.example/api/assistant/intent', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'I need a new Roblox account' })
    }),
    env
  });
  assert.equal(unauth.status, 401);

  const secret = await onRequestPost({
    request: new Request('https://vault.example/api/assistant/intent', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'hi', username, authHash: AUTH_HASH, password: 'nope' })
    }),
    env
  });
  assert.equal(secret.status, 400);

  const ok = await onRequestPost({
    request: new Request('https://vault.example/api/assistant/intent', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'I need a new Roblox account', username, authHash: AUTH_HASH })
    }),
    env
  });
  const body = await ok.json();
  assert.equal(ok.status, 200);
  assert.equal(body.refused, false);
  assert.equal(body.platform.name, 'Roblox');
  assert.equal(body.usedAi, false);
  assert.equal(body.fallback, 'deterministic');

  const ai = await enhanceIntentWithAi({}, { text: 'something vague' });
  assert.equal(ai.usedAi, false);
  assert.equal(ai.fallback, 'missing_binding');
  assert.match(ASSISTANT_AI_MODEL, /@cf\//);
});

test('new Account Assistant copy has no em dashes', () => {
  const emdash = String.fromCharCode(0x2014);
  const files = [
    ...walkFiles(join(here, '../src/lib/redesign/account-assistant')),
    join(here, '../functions/_shared/assistant.js'),
    join(here, '../functions/api/assistant/intent.js')
  ];
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    assert.equal(source.includes(emdash), false, file);
    assert.equal(source.includes('&mdash;'), false, file);
  }
  for (const value of Object.values(COPY)) {
    assert.equal(String(value).includes(emdash), false, value);
  }
  assert.equal(assistantNotes('Roblox').includes(emdash), false);
  assert.equal(ASSISTANT_NAME.includes(emdash), false);
});

test('vault save uses the existing addAccount path', async () => {
  const draft = buildAssistantDraft({
    platform: { name: 'Roblox', usernameId: 'roblox', category: 'Gaming' },
    username: 'NightOwl',
    email: 'scout@example.com',
    password: 'VaultOnlySecret!'
  });
  const form = draftToAddForm(draft);
  assert.equal(form.gameChoice, 'Roblox');
  assert.equal(form.username, 'NightOwl');
  assert.equal(form.loginEmail, 'scout@example.com');
  assert.equal(form.password, 'VaultOnlySecret!');
  assert.equal(form.websiteUrl, draft.signupUrl);
  assert.equal(form.notes, draft.notes);
  assert.equal(toAddForm({
    title: 'Roblox',
    platform: 'Roblox',
    username: 'NightOwl',
    email: 'scout@example.com',
    password: 'VaultOnlySecret!',
    category: 'Gaming',
    notes: draft.notes,
    websiteUrl: draft.signupUrl,
    status: 'Active'
  }).gameChoice, 'Roblox');

  let formValue = null;
  let added = 0;
  const vault = {
    form: { set(value) { formValue = value; } },
    addAccount: async () => {
      added += 1;
      return true;
    },
    selectedIdStore: {
      subscribe(fn) {
        fn('acct-new');
        return () => {};
      }
    }
  };
  const id = await confirmSave(vault, draft);
  assert.equal(added, 1);
  assert.equal(formValue.gameChoice, 'Roblox');
  assert.equal(formValue.loginEmail, 'scout@example.com');
  assert.equal(formValue.password, 'VaultOnlySecret!');
  assert.equal(id, 'acct-new');

  const client = read('src/lib/redesign/account-assistant/client.js');
  assert.match(client, /saveDraftToVault/);
  const draftSource = read('src/lib/redesign/account-assistant/draft.js');
  assert.match(draftSource, /toAddForm/);
  assert.match(draftSource, /vault\.addAccount\(\)/);
  const assistantUi = read('src/lib/redesign/account-assistant/AccountAssistant.svelte');
  assert.match(assistantUi, /markJustAdded\(id\)/);
  assert.match(assistantUi, /saved=\{Boolean\(savedId\)\}/);
  assert.match(assistantUi, /if \(!draft \|\| busy \|\| savedId\) return;/);

  assert.deepEqual(draftSaveControl({}), { disabled: false, label: COPY.saveLabel });
  assert.deepEqual(draftSaveControl({ busy: true }), { disabled: true, label: COPY.savingLabel });
  assert.deepEqual(draftSaveControl({ saved: true }), { disabled: true, label: COPY.savedLabel });
  assert.deepEqual(draftSaveControl({ busy: true, saved: true }), { disabled: true, label: COPY.savedLabel });
  const cardUi = read('src/lib/redesign/account-assistant/AssistantDraftCard.svelte');
  assert.match(cardUi, /draftSaveControl/);
  assert.match(cardUi, /disabled=\{saveControl\.disabled\}/);
  assert.equal(COPY.savedLabel, 'Saved');
});

test('recently added orders newest first and appears instantly from the same list', () => {
  const older = { id: 'a', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z' };
  const mid = { id: 'b', updatedAt: '2026-03-01T00:00:00.000Z' };
  const accounts = [older, mid];
  assert.equal(recentlyAddedAccounts(accounts)[0].id, 'b');

  const fresh = { id: 'c', createdAt: '2026-10-17T17:00:00.000Z', updatedAt: '2026-10-17T17:00:00.000Z' };
  const next = [fresh, ...accounts];
  assert.equal(recentlyAddedAccounts(next)[0].id, 'c');
  assert.deepEqual(
    recentlyAddedAccounts(next).map((item) => item.id),
    ['c', 'b', 'a']
  );
  assert.ok(recencyMs(fresh) > recencyMs(older));

  const library = read('src/lib/redesign/screens/LibraryScreen.svelte');
  assert.match(library, /recentlyAddedAccounts\(vaultAccounts\)/);
  assert.match(library, /markJustAdded|justAddedIds|highlightIds/);
  assert.match(library, /RecentlyAdded/);
  const recentUi = read('src/lib/redesign/account-assistant/RecentlyAdded.svelte');
  assert.match(recentUi, /prefers-reduced-motion/);
  assert.match(recentUi, /just-added/);
});

test('suggested names come from the existing generator and official signup is linked', () => {
  const names = suggestLocalUsernames('roblox', 6);
  assert.ok(names.length >= 1);
  assert.match(officialSignupUrl('Roblox'), /roblox\.com\/CreateAccount/i);
  const draft = buildAssistantDraft({
    platform: { name: 'Roblox', usernameId: 'roblox' },
    suggestions: names
  });
  assert.equal(draft.username, names[0]);
  assert.match(draft.signupUrl, /roblox\.com/i);
  assert.match(read('src/lib/redesign/account-assistant/draft.js'), /requestAiNames/);
  assert.match(read('src/lib/redesign/account-assistant/draft.js'), /generateUsernames/);
  assert.match(read('src/lib/redesign/account-assistant/draft.js'), /generateStrongPassword/);
});

test('Free drafts leave email empty and never copy the sample inbox', async () => {
  const access = assistantPlanAccess({ billingReady: true, billing: { plan: 'free' } });
  const prepared = await prepareAssistantDraft({
    intent: parseAssistantIntent('I need a new Roblox account'),
    access,
    credentials: { username: 'pin-user', authHash: AUTH_HASH },
    displayName: 'PinUser',
    identityEmail: '',
    mintInbox: false,
    fetcher: async () => new Response('[]', { status: 500 })
  });
  assert.equal(prepared.draft.email, '');
  assert.notEqual(prepared.draft.email, COPY.sampleInbox);
  assert.equal(JSON.stringify(prepared.draft).includes(COPY.sampleInbox), false);

  const form = draftToAddForm({ ...prepared.draft, email: COPY.sampleInbox, phone: '+15550100' });
  assert.equal(form.loginEmail, '');
  assert.equal(form.allowEmptyEmail, true);
  assert.equal(form.recovery, '+15550100');

  let formValue = null;
  const vault = {
    form: { set(value) { formValue = value; } },
    addAccount: async () => true,
    selectedIdStore: { subscribe(fn) { fn('acct-free'); return () => {}; } }
  };
  const id = await confirmSave(vault, { ...prepared.draft, password: 'DeviceOnlyPass1!' });
  assert.equal(id, 'acct-free');
  assert.equal(formValue.loginEmail, '');
  assert.equal(formValue.allowEmptyEmail, true);
  assert.notEqual(formValue.loginEmail, COPY.sampleInbox);

  const card = read('src/lib/redesign/account-assistant/AssistantDraftCard.svelte');
  assert.match(card, /COPY\.sampleInbox/);
  assert.match(card, /data-assistant-lock="E001"/);
  assert.doesNotMatch(card, /emailLocked/);
  assert.match(COPY.trialFinePrint, /\$49\/yr/);
});

test('intent rejects nested aliased and ciphertext-looking fields', async () => {
  assert.equal(hasSecretFields({ text: 'hi', username: 'u', authHash: AUTH_HASH }), false);
  assert.equal(hasSecretFields({ text: 'hi', extra: { password: 'nope' } }), true);
  assert.equal(hasSecretFields({ text: 'hi', alias: { pass: 'x' } }), true);
  assert.equal(hasSecretFields({ text: 'hi', wrap: { pwd: 'x' } }), true);
  assert.equal(hasSecretFields({ text: 'hi', wrap: { secret: 'x' } }), true);
  assert.equal(hasSecretFields({ text: 'hi', wrap: { vault: { blob: 'x' } } }), true);
  assert.equal(hasSecretFields({ text: 'hi', wrap: { ciphertext: 'abc', iv: 'def' } }), true);
  assert.equal(hasSecretFields({ text: 'hi', userPassword: 'x' }), true);

  function nest(depth, leaf) {
    let value = leaf;
    for (let i = 0; i < depth; i += 1) value = { wrap: value };
    return value;
  }
  assert.equal(ASSISTANT_SECRET_MAX_DEPTH, 8);
  assert.equal(hasSecretFields(nest(3, { ok: true })), false);
  assert.equal(hasSecretFields(nest(ASSISTANT_SECRET_MAX_DEPTH + 1, { ok: true })), true);
  assert.equal(hasSecretFields(nest(ASSISTANT_SECRET_MAX_DEPTH + 1, { password: 'hidden' })), true);

  const env = testEnv();
  const username = createUser(env, 'nested-user');
  const nested = await onRequestPost({
    request: new Request('https://vault.example/api/assistant/intent', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        text: 'hi',
        username,
        authHash: AUTH_HASH,
        meta: { ciphertext: 'aaa', iv: 'bbb' }
      })
    }),
    env
  });
  assert.equal(nested.status, 400);
  assert.equal((await nested.json()).code, 'secret_rejected');

  const deepBody = { text: 'hi', username, authHash: AUTH_HASH };
  let cursor = deepBody;
  for (let i = 0; i < ASSISTANT_SECRET_MAX_DEPTH + 1; i += 1) {
    cursor.wrap = {};
    cursor = cursor.wrap;
  }
  const deep = await onRequestPost({
    request: new Request('https://vault.example/api/assistant/intent', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(deepBody)
    }),
    env
  });
  assert.equal(deep.status, 400);
  assert.equal((await deep.json()).code, 'secret_rejected');
});

test('old assistant rate-limit windows are deleted on write', async () => {
  const env = testEnv();
  const now = 1_700_000_000_000;
  await consumeAssistantRateLimit(env, { userId: 'fresh', ip: '203.0.113.10', now });
  env.DB.database.prepare(
    `INSERT INTO assistant_rate_limits (bucket, window_start, count) VALUES (?, ?, ?)`
  ).run('user:stale', now - ASSISTANT_RATE_TTL_MS - 60_000, 3);
  const before = env.DB.database.prepare(`SELECT COUNT(*) AS n FROM assistant_rate_limits`).get().n;
  assert.ok(before >= 2);
  await consumeAssistantRateLimit(env, { userId: 'fresh', ip: '203.0.113.10', now });
  const stale = env.DB.database
    .prepare(`SELECT COUNT(*) AS n FROM assistant_rate_limits WHERE bucket = 'user:stale'`)
    .get().n;
  assert.equal(stale, 0);
});

test('optional AI hint is ignored when deterministic parse already succeeded', () => {
  const base = parseAssistantIntent('I need a new Discord account');
  const next = applyAiIntentHint(base, 'Steam');
  assert.equal(next.platform.name, 'Discord');
  assert.equal(next.usedAi, false);
});

test('Premium mint helpers post to the existing temp-mail and burner endpoints', async () => {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push({ url: String(url), body: JSON.parse(init.body) });
    if (String(url).includes('/mail/temp')) {
      return new Response(JSON.stringify({ mailbox: { address: 'night@loginscout.com' } }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    }
    return new Response(JSON.stringify({ order: { phone: '+15550100' } }), {
      status: 200,
      headers: { 'content-type': 'application/json' }
    });
  };
  const access = { canMint: true };
  const inbox = await mintInboxIfPaid(access, { username: 'paid', authHash: AUTH_HASH }, { fetcher });
  const burner = await mintBurnerIfPaid(access, { username: 'paid', authHash: AUTH_HASH }, { fetcher, platformName: 'Discord' });
  assert.equal(inbox.mailbox.address, 'night@loginscout.com');
  assert.equal(burner.order.phone, '+15550100');
  assert.equal(calls[0].url, MAIL_TEMP_URL);
  assert.equal(calls[0].body.action, 'create');
  assert.equal(calls[1].url, BURNER_URL);
  assert.equal(calls[1].body.action, 'buy');
  assert.equal(calls[1].body.product, 'discord');
});

test('library and billing wire the assistant without changing Stripe checkout args', () => {
  const library = read('src/lib/redesign/screens/LibraryScreen.svelte');
  assert.match(library, /AccountAssistant/);
  assert.match(library, /beginCheckout\('premium', intent\.interval\)/);
  const assistant = read('src/lib/redesign/account-assistant/AccountAssistant.svelte');
  const client = read('src/lib/redesign/account-assistant/client.js');
  assert.match(assistant, /billingStatusError: snap\.billingStatusError/);
  assert.match(client, /billingStatusError: snap\?\.billingStatusError/);
  const billing = read('src/app/session/billing.js');
  assert.match(billing, /billingReady\.set\(true\)/);
  assert.match(billing, /billingStatusError\.set/);
  assert.doesNotMatch(billing, /const billingError = writable/);
  assert.doesNotMatch(billing, /billingReady\.set\(true\);\s*\n\s*\} finally/);
  const wrangler = read('wrangler.toml');
  assert.doesNotMatch(wrangler, /^\[ai\]/m);
  assert.doesNotMatch(wrangler, /binding = "AI"/);
  assert.match(wrangler, /env\.AI|Workers AI is optional/);
});
