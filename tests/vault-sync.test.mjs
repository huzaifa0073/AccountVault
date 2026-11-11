import assert from 'node:assert/strict';
import test from 'node:test';
import { createVaultSession, makeServer, now, openTab, tick, val, wait } from './helpers/vault-session-env.mjs';
import { mergeVaultPayloads } from '../src/app/accounts.js';
import * as vaultCrypto from '../src/app/crypto.js';

const t0 = '2026-11-01T00:00:00.000Z';
const login = (id, extra = {}) => ({ id, gameName: id, password: id.toLowerCase(), updatedAt: t0, createdAt: t0, ...extra });
const ids = (payload) => payload.accounts.map((account) => account.id).sort();

test('a save queued before a merge does not undo what an AI app added', async () => {
  const server = await makeServer({ accounts: [login('A'), login('B')], profile: { displayName: 'U' } });
  const tab = await openTab();
  await server.aiChange((p) => p.accounts.push(login('C', { updatedAt: now() })));

  // Two quick edits: the first save is still out when the second one is queued.
  const gate = server.hold('save');
  const first = tab.saveAccounts(val(tab.accounts).map((a) => (a.id === 'A' ? { ...a, favorite: true, updatedAt: now() } : a)));
  await gate.arrived;
  const second = tab.saveAccounts(val(tab.accounts).map((a) => (a.id === 'B' ? { ...a, favorite: true, updatedAt: now() } : a)));
  gate.release();
  await first;
  await second;
  await tick();

  const cloud = await server.read();
  assert.deepEqual(ids(cloud), ['A', 'B', 'C']);
  assert.deepEqual(cloud.deleted, []);
  assert.ok(cloud.accounts.find((a) => a.id === 'A').favorite && cloud.accounts.find((a) => a.id === 'B').favorite);
});

test('starring a login keeps the new password an AI app just saved for it', async () => {
  const server = await makeServer({ accounts: [login('X', { password: 'old' })], profile: {} });
  const tab = await openTab();
  await server.aiChange((p) => {
    p.accounts[0] = { ...p.accounts[0], password: 'new-from-ai', updatedAt: now() };
  });
  await wait(5);
  await tab.saveAccounts(val(tab.accounts).map((a) => ({ ...a, favorite: true, updatedAt: now() })));
  await tick();

  const x = (await server.read()).accounts[0];
  assert.equal(x.password, 'new-from-ai');
  assert.equal(x.favorite, true);
  assert.equal(val(tab.accounts)[0].password, 'new-from-ai');
});

test('a deleted login stays deleted when another tab saves', async () => {
  const server = await makeServer({ accounts: [login('A')], profile: {} });
  const tab1 = await openTab();
  await tab1.saveAccounts([login('N', { updatedAt: now(), createdAt: now() }), ...val(tab1.accounts)]);
  const tab2 = await openTab();
  assert.ok(val(tab2.accounts).some((a) => a.id === 'N'));

  tab1.recordDeletion('N');
  await tab1.saveAccounts(val(tab1.accounts).filter((a) => a.id !== 'N'));
  await wait(5);
  await tab2.saveAccounts(val(tab2.accounts).map((a) => (a.id === 'A' ? { ...a, notes: 'x', updatedAt: now() } : a)));
  await tick();

  const cloud = await server.read();
  assert.deepEqual(ids(cloud), ['A']);
  assert.deepEqual(cloud.deleted.map((d) => d.id), ['N']);
});

test('deleting a login again uses the new time, so the second delete sticks', async () => {
  const server = await makeServer({ accounts: [login('A'), login('X')], profile: {} });
  const tab1 = await openTab();
  const tab2 = await openTab();

  tab1.recordDeletion('X');
  await tab1.saveAccounts(val(tab1.accounts).filter((a) => a.id !== 'X'));
  await wait(20);
  // An edit made after the delete wins: X comes back.
  await tab2.saveAccounts(val(tab2.accounts).map((a) => (a.id === 'X' ? { ...a, notes: 'edited', updatedAt: now() } : a)));
  assert.deepEqual(ids(await server.read()), ['A', 'X']);

  await tab1.refreshVaultFromCloud();
  await wait(20);
  tab1.recordDeletion('X');
  await tab1.saveAccounts(val(tab1.accounts).filter((a) => a.id !== 'X'));
  await wait(20);
  await tab2.saveAccounts(val(tab2.accounts).map((a) => (a.id === 'A' ? { ...a, favorite: true, updatedAt: now() } : a)));
  await tick();
  assert.deepEqual(ids(await server.read()), ['A']);
});

test('restoring an encrypted backup brings back a login deleted after it was made', async () => {
  const server = await makeServer({ accounts: [login('A'), login('X')], profile: {} }, { pin: '1234' });
  const tab = createVaultSession({});
  tab.patchSession({ cloudUsername: 'bob', identityLoading: false });
  await tab.unlockVault('1234');
  const backup = localStorage.getItem('account-vault.encrypted.v1');

  tab.recordDeletion('X');
  await tab.saveAccounts(val(tab.accounts).filter((a) => a.id !== 'X'));
  assert.deepEqual(ids(await server.read()), ['A']);

  assert.equal((await tab.importEncryptedBackup(new File([backup], 'backup.json'))).ok, true);
  await tab.unlockVault('1234');
  await tick();
  assert.deepEqual(val(tab.accounts).map((a) => a.id).sort(), ['A', 'X']);
  const cloud = await server.read();
  assert.deepEqual(ids(cloud), ['A', 'X']);
  assert.deepEqual(cloud.deleted, []);
});

test('a refresh that lands while a save is out does not drop the save', async () => {
  const server = await makeServer({ accounts: [login('A'), login('B')], profile: {} });
  const tab = await openTab();
  await server.aiChange((p) => p.accounts.push(login('C', { updatedAt: now() })));

  const gate = server.hold('login');
  const refresh = tab.refreshVaultFromCloud();
  await gate.arrived;
  const save = tab.saveAccounts(val(tab.accounts).map((a) => (a.id === 'A' ? { ...a, favorite: true, updatedAt: now() } : a)));
  gate.release();
  await refresh;
  await save;
  await tick();

  const cloud = await server.read();
  assert.deepEqual(ids(cloud), ['A', 'B', 'C']);
  assert.equal(cloud.accounts.find((a) => a.id === 'A').favorite, true);
});

const RESTORE_MARKER = 'account-vault.restore-pending.v1';

/** A username + PIN vault opened in a fresh tab, with nothing left over from other tests. */
async function openPinTab() {
  const tab = createVaultSession({});
  tab.patchSession({ cloudUsername: 'bob', identityLoading: false });
  await tab.unlockVault('1234');
  return tab;
}

async function pinServer(payload) {
  localStorage.clear();
  sessionStorage.clear();
  return makeServer(payload, { pin: '1234' });
}

test('a field changed on both sides keeps the newer edit', () => {
  const before = login('X', { password: 'p1' });
  const cloud = { accounts: [{ ...before, password: 'p3', updatedAt: '2026-11-03T00:00:00.000Z' }], deleted: [] };
  const local = { accounts: [{ ...before, password: 'p2', favorite: true, updatedAt: '2026-11-02T00:00:00.000Z' }], deleted: [] };
  const base = new Map([['X', before]]);
  const merged = mergeVaultPayloads(cloud, local, base).accounts[0];
  assert.equal(merged.password, 'p3', 'the newer password saved elsewhere stays');
  assert.equal(merged.favorite, true, 'a field only this side changed still applies');
  const newerHere = { accounts: [{ ...local.accounts[0], updatedAt: '2026-11-04T00:00:00.000Z' }], deleted: [] };
  assert.equal(mergeVaultPayloads(cloud, newerHere, base).accounts[0].password, 'p2');
});

test('a PIN vault edit made offline survives a reload and the next save', async () => {
  const server = await pinServer({ accounts: [login('X', { password: 'old' }), login('Y')], profile: {} });
  const tab = await openPinTab();
  server.setOffline(true);
  await wait(5);
  await tab.saveAccounts(val(tab.accounts).map((a) => (a.id === 'X' ? { ...a, password: 'set-offline', updatedAt: now() } : a)));

  // Reload while still offline: the cached copy opens with the edit.
  const reloaded = await openPinTab();
  assert.equal(val(reloaded.accounts).find((a) => a.id === 'X').password, 'set-offline');

  server.setOffline(false);
  await wait(5);
  await reloaded.saveAccounts(val(reloaded.accounts).map((a) => (a.id === 'Y' ? { ...a, favorite: true, updatedAt: now() } : a)));
  await tick();
  const cloud = await server.read();
  assert.equal(cloud.accounts.find((a) => a.id === 'X').password, 'set-offline');
  assert.equal(cloud.accounts.find((a) => a.id === 'Y').favorite, true);
  assert.equal(val(reloaded.accounts).find((a) => a.id === 'X').password, 'set-offline');
});

/** Opens bob's vault, keeps a backup, deletes X and saves, then imports the backup. */
async function restoreAfterDelete(server) {
  const tab = await openPinTab();
  const backup = localStorage.getItem('account-vault.encrypted.v1');
  tab.recordDeletion('X');
  await tab.saveAccounts(val(tab.accounts).filter((a) => a.id !== 'X'));
  assert.deepEqual(ids(await server.read()), ['A']);
  assert.equal((await tab.importEncryptedBackup(new File([backup], 'backup.json'))).ok, true);
  return tab;
}

test('a restored backup survives a save conflict', async () => {
  const server = await pinServer({ accounts: [login('A'), login('X')], profile: {} });
  const tab = await restoreAfterDelete(server);

  // Another device saves while the restore is on its way, so the restore's save gets a conflict.
  const gate = server.hold('save');
  const unlocking = tab.unlockVault('1234');
  await gate.arrived;
  await server.aiChange((p) => p.accounts.push(login('Z', { updatedAt: now() })));
  gate.release();
  await unlocking;
  await tick();

  const cloud = await server.read();
  assert.deepEqual(ids(cloud), ['A', 'X', 'Z']);
  assert.deepEqual(cloud.deleted, []);
  assert.equal(localStorage.getItem(RESTORE_MARKER), null, 'the restore is done once it is saved');
});

test('a backup restored offline still brings logins back once online', async () => {
  const server = await pinServer({ accounts: [login('A'), login('X')], profile: {} });
  const tab = await restoreAfterDelete(server);

  server.setOffline(true);
  await tab.unlockVault('1234');
  assert.deepEqual(val(tab.accounts).map((a) => a.id).sort(), ['A', 'X']);
  server.setOffline(false);
  await wait(5);
  await tab.saveAccounts(val(tab.accounts).map((a) => (a.id === 'A' ? { ...a, favorite: true, updatedAt: now() } : a)));
  await tick();

  const cloud = await server.read();
  assert.deepEqual(ids(cloud), ['A', 'X']);
  assert.deepEqual(cloud.deleted, []);
  assert.equal(localStorage.getItem(RESTORE_MARKER), null);
});

test('a leftover restore marker for another copy is dropped, not applied', async () => {
  const server = await pinServer({ accounts: [login('A'), login('Y')], profile: {} });
  const tab = await openPinTab();
  // A marker from an import whose copy was since replaced (another tab saved over it).
  localStorage.setItem(RESTORE_MARKER, JSON.stringify({ username: 'bob', iv: 'some-other-copy', ids: null }));
  server.setOffline(true);
  await tab.saveAccounts(val(tab.accounts).map((a) => (a.id === 'A' ? { ...a, notes: 'offline', updatedAt: now() } : a)));
  server.setOffline(false);
  // Meanwhile another device deletes Y.
  await server.aiChange((p) => {
    p.accounts = p.accounts.filter((a) => a.id !== 'Y');
    p.deleted = [{ id: 'Y', at: now() }];
  });

  const reopened = await openPinTab();
  await tick();
  assert.deepEqual(val(reopened.accounts).map((a) => a.id), ['A']);
  assert.deepEqual(ids(await server.read()), ['A']);
  assert.equal(localStorage.getItem(RESTORE_MARKER), null);
});

test('an edit made while a merge is being encrypted is kept', async () => {
  const server = await makeServer({ accounts: [login('A'), login('B')], profile: {} });
  const tab = await openTab();
  await server.aiChange((p) => p.accounts.push(login('C', { updatedAt: now() })));

  // Hold the merge's encryption (the second one in this save) and edit B meanwhile.
  const subtle = globalThis.crypto.subtle;
  const realEncrypt = subtle.encrypt;
  let calls = 0;
  let release;
  let arrived;
  const held = new Promise((resolve) => (release = resolve));
  const merging = new Promise((resolve) => (arrived = resolve));
  subtle.encrypt = async function (...args) {
    calls += 1;
    if (calls === 2) {
      arrived();
      await held;
    }
    return realEncrypt.apply(this, args);
  };
  try {
    const first = tab.saveAccounts(val(tab.accounts).map((a) => (a.id === 'A' ? { ...a, favorite: true, updatedAt: now() } : a)));
    await merging;
    const second = tab.saveAccounts(val(tab.accounts).map((a) => (a.id === 'B' ? { ...a, notes: 'typed during merge', updatedAt: now() } : a)));
    release();
    await first;
    await second;
    await tick();
  } finally {
    subtle.encrypt = realEncrypt;
  }

  const cloud = await server.read();
  assert.deepEqual(ids(cloud), ['A', 'B', 'C']);
  assert.equal(cloud.accounts.find((a) => a.id === 'A').favorite, true);
  assert.equal(cloud.accounts.find((a) => a.id === 'B').notes, 'typed during merge');
  assert.equal(val(tab.accounts).find((a) => a.id === 'B').notes, 'typed during merge');
});

/** Hold the Nth call to crypto.subtle.encrypt (counting from now) until release() is called. */
function holdEncrypt(n) {
  const subtle = globalThis.crypto.subtle;
  const realEncrypt = subtle.encrypt;
  let calls = 0;
  let release;
  let arrived;
  const held = new Promise((resolve) => (release = resolve));
  const reached = new Promise((resolve) => (arrived = resolve));
  subtle.encrypt = async function (...args) {
    calls += 1;
    if (calls === n) {
      arrived();
      await held;
    }
    return realEncrypt.apply(this, args);
  };
  return { reached, release, restore: () => (subtle.encrypt = realEncrypt) };
}

test('locking while a merge is being encrypted never saves the emptied screen', async () => {
  localStorage.clear();
  sessionStorage.clear();
  const server = await makeServer({ accounts: [login('A'), login('B')], profile: {} });
  const tab = await openTab();
  await server.aiChange((p) => p.accounts.push(login('C', { updatedAt: now() })));

  const merge = holdEncrypt(2);
  try {
    const first = tab.saveAccounts(val(tab.accounts).map((a) => (a.id === 'A' ? { ...a, favorite: true, updatedAt: now() } : a)));
    await merge.reached;
    const second = tab.saveAccounts(val(tab.accounts).map((a) => (a.id === 'B' ? { ...a, favorite: true, updatedAt: now() } : a)));
    tab.lockVault();
    merge.release();
    await first;
    await second;
    await tick();
  } finally {
    merge.restore();
  }

  assert.deepEqual(ids(await server.read()), ['A', 'B', 'C']);
  assert.equal(val(tab.session).isUnlocked, false);
  assert.equal(val(tab.session).vaultKey, null);
  assert.deepEqual(val(tab.accounts), []);
});

test('a restore does not undo a deletion made after the backup was imported', async () => {
  const server = await pinServer({ accounts: [login('A'), login('X'), login('Y')], profile: {} });
  const tab = await openPinTab();
  const backup = localStorage.getItem('account-vault.encrypted.v1');
  tab.recordDeletion('X');
  await tab.saveAccounts(val(tab.accounts).filter((a) => a.id !== 'X'));
  assert.deepEqual(ids(await server.read()), ['A', 'Y']);
  assert.equal((await tab.importEncryptedBackup(new File([backup], 'backup.json'))).ok, true);

  server.setOffline(true);
  await tab.unlockVault('1234');
  assert.deepEqual(val(tab.accounts).map((a) => a.id).sort(), ['A', 'X', 'Y']);
  await wait(5);
  // Another device deletes Y after the import.
  server.setOffline(false);
  await server.aiChange((p) => {
    p.accounts = p.accounts.filter((a) => a.id !== 'Y');
    p.deleted = [...p.deleted, { id: 'Y', at: now() }];
  });
  await wait(5);
  await tab.saveAccounts(val(tab.accounts).map((a) => (a.id === 'A' ? { ...a, favorite: true, updatedAt: now() } : a)));
  await tick();

  const cloud = await server.read();
  assert.deepEqual(ids(cloud), ['A', 'X'], 'X comes back, Y stays deleted');
  assert.deepEqual(cloud.deleted.map((d) => d.id), ['Y']);
});

test('a restored login survives a tab that still holds its old deletion record', async () => {
  const server = await pinServer({ accounts: [login('A'), login('X')], profile: {} });
  const tab = await openPinTab();
  const backup = localStorage.getItem('account-vault.encrypted.v1');
  tab.recordDeletion('X');
  await tab.saveAccounts(val(tab.accounts).filter((a) => a.id !== 'X'));
  const other = await openPinTab();
  assert.deepEqual(val(other.accounts).map((a) => a.id), ['A']);
  await wait(5);

  assert.equal((await tab.importEncryptedBackup(new File([backup], 'backup.json'))).ok, true);
  await tab.unlockVault('1234');
  await tick();
  assert.deepEqual(ids(await server.read()), ['A', 'X']);

  // The other tab saves with its old copy, which still records X as deleted.
  await other.saveAccounts(val(other.accounts).map((a) => ({ ...a, favorite: true, updatedAt: now() })));
  await tick();
  assert.deepEqual(ids(await server.read()), ['A', 'X']);
});

test("another tab's save does not clear this tab's unsynced copy", async () => {
  const server = await pinServer({ accounts: [login('X', { password: 'old' }), login('Y'), login('Z')], profile: {} });
  const tabB = await openPinTab();
  const tabA = await openPinTab();

  // Tab B's save is out; tab A then changes X's password, and its own save fails.
  const gate = server.hold('save');
  const bSave = tabB.saveAccounts(val(tabB.accounts).map((a) => (a.id === 'Y' ? { ...a, notes: 'from B', updatedAt: now() } : a)));
  await gate.arrived;
  server.setOffline(true);
  await tabA.saveAccounts(val(tabA.accounts).map((a) => (a.id === 'X' ? { ...a, password: 'new-in-A', updatedAt: now() } : a)));
  server.setOffline(false);
  gate.release();
  await bSave;

  // Tab A reloads while offline, then saves once back online.
  server.setOffline(true);
  const reopened = await openPinTab();
  assert.equal(val(reopened.accounts).find((a) => a.id === 'X').password, 'new-in-A');
  server.setOffline(false);
  await wait(5);
  await reopened.saveAccounts(val(reopened.accounts).map((a) => (a.id === 'Z' ? { ...a, favorite: true, updatedAt: now() } : a)));
  await tick();

  const cloud = await server.read();
  assert.equal(cloud.accounts.find((a) => a.id === 'X').password, 'new-in-A');
  assert.equal(cloud.accounts.find((a) => a.id === 'Y').notes, 'from B');
  assert.equal(cloud.accounts.find((a) => a.id === 'Z').favorite, true);
});

test('a backup made with an earlier PIN is left out, and the vault stays openable', async () => {
  const server = await pinServer({ accounts: [login('A')], profile: {} });
  const tab = await openPinTab();
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const oldKey = await vaultCrypto.deriveVaultKey('1111', salt);
  const oldBackup = JSON.stringify(await vaultCrypto.encryptVault({ accounts: [login('OLD')], profile: {} }, oldKey, salt, 'pin'));

  assert.equal((await tab.importEncryptedBackup(new File([oldBackup], 'old-pin-backup.json'))).ok, true);
  await tab.unlockVault('1234');
  assert.deepEqual(val(tab.accounts).map((a) => a.id), ['A']);
  assert.match(val(tab.session).syncStatus, /different PIN/);

  await tab.saveAccounts(val(tab.accounts).map((a) => ({ ...a, favorite: true, updatedAt: now() })));
  await tick();
  // A fresh session derives the key from the saved copy's salt: it must still open.
  const fresh = await openPinTab();
  assert.equal(val(fresh.session).isUnlocked, true);
  assert.equal(val(fresh.accounts)[0].favorite, true);
});

test("a save made right after unlocking waits for the unlock's own save", async () => {
  const server = await pinServer({ accounts: [login('X', { password: 'old' }), login('Y')], profile: {} });
  const tab = await openPinTab();
  server.setOffline(true);
  await tab.saveAccounts(val(tab.accounts).map((a) => (a.id === 'X' ? { ...a, password: 'set-offline', updatedAt: now() } : a)));
  server.setOffline(false);

  const order = [];
  const serverFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const action = JSON.parse(init.body || '{}').action;
    order.push(`${action}:start`);
    try {
      return await serverFetch(url, init);
    } finally {
      order.push(`${action}:end`);
    }
  };
  try {
    const reopened = createVaultSession({});
    reopened.patchSession({ cloudUsername: 'bob', identityLoading: false });
    const gate = server.hold('save');
    const unlocking = reopened.unlockVault('1234');
    await gate.arrived;
    const star = reopened.saveAccounts(val(reopened.accounts).map((a) => (a.id === 'Y' ? { ...a, favorite: true, updatedAt: now() } : a)));
    await wait(50); // time for an unqueued save to go out alongside the held one
    gate.release();
    await unlocking;
    await star;
    await tick();
    const saves = order.filter((step) => step.startsWith('save:'));
    assert.deepEqual(saves, ['save:start', 'save:end', 'save:start', 'save:end']);
    const cloud = await server.read();
    assert.equal(cloud.accounts.find((a) => a.id === 'X').password, 'set-offline');
    assert.equal(cloud.accounts.find((a) => a.id === 'Y').favorite, true);
  } finally {
    globalThis.fetch = serverFetch;
  }
});
