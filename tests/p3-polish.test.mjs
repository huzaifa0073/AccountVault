import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  clearVaultCreatedThisSession,
  markVaultCreatedThisSession,
  sidebarGreeting,
  vaultCreatedThisSession
} from '../src/app/session/new-vault-greeting.js';
import { isValidVaultUsername, usernameProblem } from '../src/lib/username-rules.js';
import { cleanSenderName, formatStoredSender, splitStoredSender } from '../functions/_shared/mail-sender.js';
import { mailboxPublicView, senderNameFromMessage } from '../functions/_shared/temp-mail.js';
import { freeMessagesView } from '../functions/_shared/free-temp-mail.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key)
  };
}

test('a vault created in this tab says "Welcome"; locking makes the next visit "Welcome back"', () => {
  const storage = memoryStorage();
  assert.equal(sidebarGreeting(vaultCreatedThisSession(storage)), 'Welcome back');
  markVaultCreatedThisSession(storage);
  assert.equal(sidebarGreeting(vaultCreatedThisSession(storage)), 'Welcome');
  clearVaultCreatedThisSession(storage);
  assert.equal(sidebarGreeting(vaultCreatedThisSession(storage)), 'Welcome back');
});

test('vault creation marks the greeting and lock/sign-out clears it', () => {
  const session = read('../src/app/session/vault-session.js');
  assert.equal(session.match(/markVaultCreatedThisSession\(\);/g)?.length, 2, 'PIN and Google sign-up');
  assert.match(session, /function lockVault\(\) \{[\s\S]*?clearVaultCreatedThisSession\(\);/);
  const sidebar = read('../src/lib/redesign/components/Sidebar.svelte');
  assert.doesNotMatch(sidebar, /Welcome back,/);
  assert.match(sidebar, /\{greeting\}, <span/);
});

test('premium members get "Manage plan" instead of "Upgrade plan"', () => {
  const sidebar = read('../src/lib/redesign/components/Sidebar.svelte');
  assert.match(sidebar, /\$: paidPlan = String\(planName \|\| 'Free'\)\.trim\(\)\.toLowerCase\(\) !== 'free';/);
  const blocks = sidebar.match(/\{#if paidPlan\}[\s\S]*?\{\/if\}/g) || [];
  assert.equal(blocks.length, 1, 'plan card');
  const menu = read('../src/lib/redesign/components/AccountMenu.svelte');
  assert.match(menu, /\$: paidPlan = String\(planName \|\| 'Free'\)\.trim\(\)\.toLowerCase\(\) !== 'free';/);
  const menuBlocks = menu.match(/\{#if paidPlan\}\s*<a[\s\S]*?\{\/if\}/g) || [];
  assert.equal(menuBlocks.length, 1, 'account menu');
  for (const block of [...blocks, ...menuBlocks]) {
    const [paid, free] = block.split('{:else}');
    assert.match(paid, /Manage plan/);
    assert.match(paid, /\/app\/settings\?tab=plan/);
    assert.doesNotMatch(paid, /Upgrade|dispatch\('upgrade'\)|act\('upgrade'\)/);
    assert.match(free, /Upgrade plan|Upgrade to Premium/);
    assert.match(free, /dispatch\('upgrade'\)|act\('upgrade'\)/);
  }
  const settings = read('../src/lib/redesign/screens/SettingsScreen.svelte');
  // Reward-only (earned) Premium can still upgrade to paid; real subscribers can't see it.
  assert.match(settings, /\{#if !paidPlan \|\| snap\.billing\?\.rewardOnly\}\s*<Button[\s\S]*?Upgrade plan\s*<\/Button>\s*\{\/if\}/);
  assert.match(settings, /\{:else if paidPlan\}\s*You are on the \{planName\} plan, with room for/);
});

test('username rules explain exactly what is wrong', () => {
  for (const ok of ['player1', 'Pro.Gamer_99', 'abc', 'x-y-z', 'someone@gmail.com']) {
    assert.ok(isValidVaultUsername(ok), ok);
    assert.equal(usernameProblem(ok), '');
  }
  assert.match(usernameProblem('ab'), /too short/);
  assert.match(usernameProblem('my name'), /can't contain spaces/);
  assert.match(usernameProblem('gamer!'), /characters we can't use/);
  assert.match(usernameProblem('a'.repeat(65)), /too long/);
  assert.match(usernameProblem('gamer!'), /letters, numbers, dots \(\.\), dashes \(-\) or underscores \(_\)/);
});

test('the API and the sign-up form use the shared username message', () => {
  const api = read('../functions/api/vault.js');
  assert.doesNotMatch(api, /Use a valid username or sign in with Google/);
  assert.match(api, /json\(\{ error: usernameProblem\(username\), code: 'invalid_username' \}, 400\)/);
  const auth = read('../src/lib/redesign/screens/AuthScreen.svelte');
  assert.match(auth, /if \(isSignup\) \{\s*const problem = usernameProblem\(username\);/);
});

test('sender display names are read from the raw From header', () => {
  const raw = (from) => `From: ${from}\r\nTo: you@loginscout.com\r\nSubject: Code\r\n\r\nBody From: Fake <x@y.com>`;
  assert.equal(senderNameFromMessage(raw('Epic Games <help@acct.epicgames.com>')), 'Epic Games');
  assert.equal(senderNameFromMessage(raw('"Riot Games" <noreply@mail.accounts.riotgames.com>')), 'Riot Games');
  assert.equal(senderNameFromMessage(raw('=?UTF-8?Q?Pok=C3=A9mon_GO?= <no-reply@nianticlabs.com>')), 'Pokémon GO');
  assert.equal(senderNameFromMessage(raw('=?UTF-8?B?U3RlYW0gU3VwcG9ydA==?= <noreply@steampowered.com>')), 'Steam Support');
  assert.equal(senderNameFromMessage(raw('noreply@ea.com (EA Help)')), 'EA Help');
  assert.equal(senderNameFromMessage('From: Xbox\r\n <xbox@microsoft.com>\r\n\r\nhi'), 'Xbox', 'folded header');
  assert.equal(senderNameFromMessage(raw('noreply@epicgames.com')), '');
  assert.equal(senderNameFromMessage('', 'Battle.net <noreply@blizzard.com>'), 'Battle.net', 'no raw, from field');
});

test('names that pretend to be an address are dropped', () => {
  assert.equal(cleanSenderName('support@paypal.com'), '');
  assert.equal(cleanSenderName('  "Epic\\"s  Team"  '), 'Epics Team');
  assert.equal(cleanSenderName('<script>alert(1)</script>'), 'scriptalert(1)/script');
  assert.equal(cleanSenderName('a'.repeat(200)).length, 80);
});

test('stored senders round-trip and API views keep a bare address in `from`', () => {
  assert.equal(formatStoredSender('Epic Games', 'help@epicgames.com'), 'Epic Games <help@epicgames.com>');
  assert.equal(formatStoredSender('', 'help@epicgames.com'), 'help@epicgames.com');
  assert.equal(formatStoredSender('help@epicgames.com', 'help@epicgames.com'), 'help@epicgames.com');
  assert.equal(formatStoredSender('Epic Games', 'unknown'), 'unknown');
  assert.deepEqual(splitStoredSender('Epic Games <Help@EpicGames.com>'), { name: 'Epic Games', address: 'help@epicgames.com' });
  assert.deepEqual(splitStoredSender('help@epicgames.com'), { name: '', address: 'help@epicgames.com' });

  const row = {
    id: 'm1', address: 'me@loginscout.com', from_addr: 'Epic Games <help@epicgames.com>', subject: 'Code',
    body_text: 'Your code is 123456', body_html: '', code: '123456', received_at: '2026-10-01T10:00:00Z', read_at: null
  };
  const [message] = mailboxPublicView({ address: 'me@loginscout.com' }, [row]).messages;
  assert.equal(message.from, 'help@epicgames.com', 'replies go to the bare address');
  assert.equal(message.fromName, 'Epic Games');

  const [free] = freeMessagesView([row]);
  assert.equal(free.from, 'help@epicgames.com');
  assert.equal(free.fromName, 'Epic Games');
  const [, locked] = freeMessagesView([row, { ...row, id: 'm2', received_at: '2026-10-01T10:01:00Z' }]);
  assert.equal(locked.fromDomain, 'epicgames.com');
  assert.equal(locked.fromName, undefined, 'locked emails stay domain-only');
});

test('ingest stores the display name and the inbox prefers it', () => {
  const ingest = read('../functions/api/mail/ingest.js');
  assert.match(ingest, /const fromAddr = formatStoredSender\(fromName, fromAddress\);/);
  const screen = read('../src/lib/redesign/screens/TempMailScreen.svelte');
  assert.match(screen, /senderParts\(message\.from, message\.fromName\)/);
  assert.match(screen, /senderParts\(selectedMessage\?\.from \|\| '', selectedMessage\?\.fromName\)/);
});

test('form fields and the tag box have accessible names', () => {
  const field = read('../src/lib/redesign/components/Field.svelte');
  assert.match(field, /\$: inputId = id \|\| autoId;/);
  assert.match(field, /<Label forId=\{inputId\}/);
  assert.match(field, /id=\{inputId\}/);
  const tags = read('../src/lib/redesign/components/TagInput.svelte');
  assert.match(tags, /aria-label=\{label\}/);
  assert.match(tags, /aria-describedby=\{helpId\}/);
  assert.doesNotMatch(tags, /id="rd-tag-input-help"/, 'help ids are unique per instance');
});
