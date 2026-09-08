import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { normalizeAccount } from '../src/app/accounts.js';
import { toUiAccount, toVaultFields } from '../src/lib/redesign/account-adapter.js';

test('legacy account display names survive normalization and become a Username / ID fallback', () => {
  const legacy = normalizeAccount({
    id: 'legacy-account',
    gameName: 'Steam',
    displayName: 'hatchenberg#1234',
    loginEmail: 'legacy@example.com',
    password: 'stored-secret'
  });

  assert.equal(legacy.displayName, 'hatchenberg#1234');
  assert.equal(legacy.username, '');

  const ui = toUiAccount(legacy);
  assert.equal(ui.displayName, 'hatchenberg#1234');
  assert.equal(ui.username, 'hatchenberg#1234');

  const saved = toVaultFields(ui);
  assert.equal(saved.displayName, 'hatchenberg#1234');
  assert.equal(saved.username, 'hatchenberg#1234');
});

test('a saved username takes precedence without deleting a legacy display name', () => {
  const ui = toUiAccount({
    id: 'modern-account',
    gameName: 'Discord',
    displayName: 'Old Discord name',
    username: 'new-handle',
    loginEmail: 'member@example.com'
  });

  assert.equal(ui.username, 'new-handle');
  assert.equal(toVaultFields(ui).displayName, 'Old Discord name');
  assert.equal(toVaultFields(ui).username, 'new-handle');
});

test('the redesign form exposes one Username or ID field and no Display name field', async () => {
  const source = await readFile(new URL('../src/lib/redesign/panels/AccountFormPanel.svelte', import.meta.url), 'utf8');

  assert.doesNotMatch(source, /label="Display name"/);
  assert.match(source, /label="Username or ID"/);
  assert.match(source, /placeholder="Username, gamer tag, handle, or account ID"/);
});
