import assert from 'node:assert/strict';
import test from 'node:test';
import { decryptVault, encryptVault, deriveVaultKey } from '../src/app/crypto.js';
import { normalizeAccount, normalizeVaultPayload } from '../src/app/accounts.js';
import { applyCapture, applyUndo, identityFromCapture } from '../extension/src/background/logins.js';
import { matchAccounts, platformForUrl, registrableDomain, siteKey } from '../extension/src/background/match.js';
import { generateCredentials } from '../extension/src/background/generate.js';
import { isBrowserExtensionOrigin } from '../functions/api/vault.js';

function vault(accounts) {
  return normalizeVaultPayload({ accounts, profile: { displayName: 'Tester' } });
}

test('registrable domains and login families', () => {
  assert.equal(registrableDomain('accounts.example.co.uk'), 'example.co.uk');
  assert.equal(registrableDomain('www.store.steampowered.com'), 'steampowered.com');
  assert.equal(registrableDomain('127.0.0.1'), '127.0.0.1');
  assert.equal(siteKey('accounts.google.com'), siteKey('mail.google.com'));
  assert.equal(siteKey('youtube.com'), siteKey('gmail.com'));
  assert.equal(siteKey('www.fortnite.com'), siteKey('epicgames.com'));
  assert.notEqual(siteKey('discord.com'), siteKey('reddit.com'));
});

test('accounts match their own site and nothing else', () => {
  const discord = normalizeAccount({ id: 'd', gameName: 'Discord', username: 'scout' });
  const gmail = normalizeAccount({ id: 'g', gameName: 'Gmail', loginEmail: 'me@gmail.com' });
  const custom = normalizeAccount({ id: 'c', gameName: 'Forum', websiteUrl: 'https://forum.example.co.uk/' });
  const accounts = [discord, gmail, custom];

  assert.deepEqual(matchAccounts(accounts, 'https://discord.com/login').map((a) => a.id), ['d']);
  assert.deepEqual(matchAccounts(accounts, 'https://accounts.google.com/v3/signin').map((a) => a.id), ['g']);
  assert.deepEqual(matchAccounts(accounts, 'https://login.example.co.uk/').map((a) => a.id), ['c']);
  assert.deepEqual(matchAccounts(accounts, 'https://evil-discord.com/login'), []);
  // An email address on a Gmail domain does not make a Discord login a Google login.
  assert.deepEqual(matchAccounts([normalizeAccount({ id: 'x', gameName: 'Discord', loginEmail: 'a@gmail.com' })], 'https://accounts.google.com/'), []);
});

test('new logins are named after the platform, or the site', () => {
  assert.equal(platformForUrl('https://discord.com/login').name, 'Discord');
  const unknown = platformForUrl('https://app.tinyforum.io/sign-in');
  assert.equal(unknown.name, 'Tinyforum');
  assert.equal(unknown.category, 'Other');
  assert.equal(unknown.websiteUrl, 'https://app.tinyforum.io');
});

test('identity splits email and username', () => {
  assert.deepEqual(identityFromCapture({ username: 'me@example.com' }), { username: '', loginEmail: 'me@example.com' });
  assert.deepEqual(identityFromCapture({ username: 'scout' }), { username: 'scout', loginEmail: '' });
  assert.deepEqual(identityFromCapture({ username: 'scout', email: 'me@example.com' }), { username: 'scout', loginEmail: 'me@example.com' });
});

test('a submitted login is saved once, then updated, then undone', () => {
  const draft = vault([]);
  const capture = { url: 'https://discord.com/login', kind: 'login', username: 'me@example.com', password: 'first-pass' };

  const saved = applyCapture(draft, capture);
  assert.equal(saved.status, 'saved');
  assert.equal(draft.accounts.length, 1);
  assert.equal(draft.accounts[0].gameName, 'Discord');
  assert.equal(draft.accounts[0].loginEmail, 'me@example.com');
  assert.equal(draft.accounts[0].category, 'Social');

  const again = applyCapture(draft, capture);
  assert.equal(again.status, 'exists');
  assert.equal(again.changed, false);

  const updated = applyCapture(draft, { ...capture, username: 'ME@example.com', password: 'second-pass' });
  assert.equal(updated.status, 'updated');
  assert.equal(draft.accounts.length, 1);
  assert.equal(draft.accounts[0].password, 'second-pass');

  assert.equal(applyUndo(draft, updated.undo), true);
  assert.equal(draft.accounts[0].password, 'first-pass');
  assert.equal(applyUndo(draft, saved.undo), true);
  assert.equal(draft.accounts.length, 0);
  assert.deepEqual(draft.deleted.map((item) => item.id), [saved.account.id], 'the undo is recorded as a delete');
});

test('a different username on the same site is a second login', () => {
  const draft = vault([]);
  applyCapture(draft, { url: 'https://www.roblox.com/login', username: 'main', password: 'a' });
  const second = applyCapture(draft, { url: 'https://www.roblox.com/login', username: 'alt', password: 'b' });
  assert.equal(second.status, 'saved');
  assert.equal(draft.accounts.length, 2);
});

test('a generated login follows what was finally submitted', () => {
  const draft = vault([normalizeAccount({ id: 'gen', gameName: 'Twitch', username: 'NeonFox', password: 'Gen3rated!' })]);
  const outcome = applyCapture(draft, {
    url: 'https://www.twitch.tv/signup',
    kind: 'signup',
    username: 'NeonFox77',
    email: 'me@example.com',
    password: 'Gen3rated!',
    generatedId: 'gen'
  });
  assert.equal(outcome.status, 'completed');
  assert.equal(draft.accounts.length, 1);
  assert.equal(draft.accounts[0].username, 'NeonFox77');
  assert.equal(draft.accounts[0].loginEmail, 'me@example.com');
});

test('a later sign-in to another account on that site does not touch the generated login', () => {
  const draft = vault([normalizeAccount({ id: 'gen', gameName: 'Twitch', username: 'NeonFox', password: 'Gen3rated!' })]);
  const outcome = applyCapture(draft, {
    url: 'https://www.twitch.tv/login',
    kind: 'login',
    username: 'my_old_account',
    password: 'something-else',
    generatedId: 'gen'
  });
  assert.equal(outcome.status, 'saved');
  assert.equal(draft.accounts.length, 2);
  assert.equal(draft.accounts.find((a) => a.id === 'gen').username, 'NeonFox');
});

test('passwords without a username are only used when they cannot be misfiled', () => {
  const one = vault([normalizeAccount({ id: 'only', gameName: 'GitHub', username: 'octo', password: 'old' })]);
  assert.equal(applyCapture(one, { url: 'https://github.com/sessions/sudo', kind: 'login', password: 'typo' }).status, 'ignored');
  const changed = applyCapture(one, { url: 'https://github.com/settings/security', kind: 'change', password: 'new' });
  assert.equal(changed.status, 'updated');
  assert.equal(one.accounts[0].password, 'new');

  const two = vault([
    normalizeAccount({ id: 'a', gameName: 'GitHub', username: 'a', password: 'x' }),
    normalizeAccount({ id: 'b', gameName: 'GitHub', username: 'b', password: 'y' })
  ]);
  assert.equal(applyCapture(two, { url: 'https://github.com/settings', kind: 'change', password: 'z' }).status, 'ignored');
});

test('vaults written by the extension open in the web app', async () => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveVaultKey('1234', salt);
  const existing = normalizeAccount({ id: 'keep', gameName: 'Steam', username: 'gaben', password: 'p', notes: 'keep me' });
  const stored = await encryptVault(vault([existing]), key, salt, 'pin');

  const draft = structuredClone(await decryptVault(stored, key));
  applyCapture(draft, { url: 'https://discord.com/login', username: 'scout', password: 'pw' });
  const written = await encryptVault(draft, key, salt, 'pin');
  const reopened = await decryptVault(written, key);

  assert.equal(reopened.accounts.length, 2);
  assert.equal(reopened.accounts.find((a) => a.id === 'keep').notes, 'keep me');
  assert.equal(reopened.accounts.find((a) => a.gameName === 'Discord').username, 'scout');
  assert.equal(reopened.profile.displayName, 'Tester');
});

test('generated credentials respect the form limits', () => {
  for (let i = 0; i < 40; i += 1) {
    const { username, password } = generateCredentials({ platformName: 'Xbox', passwordMax: 12, usernameMax: 12 });
    assert.ok(username.length >= 3 && username.length <= 12, username);
    assert.equal(password.length, 12);
    assert.match(password, /[a-z]/);
    assert.match(password, /[A-Z]/);
    assert.match(password, /\d/);
  }
  assert.equal(generateCredentials().password.length, 18);
  assert.equal(generateCredentials({ passwordMin: 24 }).password.length, 24);
});

test('only real browser-extension origins pass the vault origin check', () => {
  assert.equal(isBrowserExtensionOrigin('chrome-extension://abcdefghijklmnopabcdefghijklmnop'), true);
  assert.equal(isBrowserExtensionOrigin('moz-extension://0d9e3b5a-1c2d-4e5f-8a9b-0c1d2e3f4a5b'), true);
  assert.equal(isBrowserExtensionOrigin('https://chrome-extension.evil.com'), false);
  assert.equal(isBrowserExtensionOrigin('chrome-extension://abc/../x'), false);
  assert.equal(isBrowserExtensionOrigin(''), false);
});

test('undoing a password update counts as a new edit', () => {
  const draft = vault([]);
  const capture = { url: 'https://www.roblox.com/login', username: 'main', password: 'first-pass' };
  applyCapture(draft, capture, { now: '2026-11-01T00:00:00.000Z' });
  const updated = applyCapture(draft, { ...capture, password: 'second-pass' }, { now: '2026-11-02T00:00:00.000Z' });
  assert.equal(applyUndo(draft, updated.undo, { now: '2026-11-03T00:00:00.000Z' }), true);
  assert.equal(draft.accounts[0].password, 'first-pass');
  assert.equal(draft.accounts[0].updatedAt, '2026-11-03T00:00:00.000Z');
});
