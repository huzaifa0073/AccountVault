import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { cachedVaultForUser, mayOpenCachedVault } from '../src/app/session/local-vault-owner.js';

const vault = { salt: 'x', iv: 'y', data: 'z' };

test('a cached vault is only used by the username it belongs to', () => {
  assert.equal(cachedVaultForUser(vault, 'player1', 'player1'), vault);
  assert.equal(cachedVaultForUser(vault, 'Player1 ', 'player1'), vault);
  assert.equal(cachedVaultForUser(vault, 'player1', 'player2'), null, 'typo or another user must not open it');
  assert.equal(cachedVaultForUser(vault, '', 'player2'), vault, 'legacy vaults with no recorded owner still open');
  assert.equal(cachedVaultForUser(null, 'player1', 'player1'), null);
});

test('a server "no such vault" answer beats the cached copy; offline still falls back', () => {
  assert.equal(mayOpenCachedVault({ status: 404 }, 'player1'), false, 'deleted/typo account must not reappear');
  assert.equal(mayOpenCachedVault({ status: 404 }, ''), true, 'legacy local-only vault');
  assert.equal(mayOpenCachedVault(new Error('Failed to fetch'), 'player1'), true, 'offline');
  assert.equal(mayOpenCachedVault({ status: 503 }, 'player1'), true, 'server outage');
  assert.equal(mayOpenCachedVault(null, 'player1'), true);
});

test('PIN sign-in uses the owner rules and explains unknown usernames', () => {
  const source = readFileSync(new URL('../src/app/session/vault-session.js', import.meta.url), 'utf8');
  assert.match(source, /cachedVaultForUser\(readStoredVault\(\), localOwner, username\)/);
  assert.match(source, /if \(!mayOpenCachedVault\(cloudLoginError, localOwner\)\) throw cloudLoginError;/);
  assert.match(source, /couldn't find a vault with that username/);
});
