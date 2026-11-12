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

  const cloud = await server.read();
  assert.deepEqual(ids(cloud), ['A', 'B', 'C']);
  assert.equal(cloud.accounts.find((a) => a.id === 'A').favorite, true, 'the merge made before the lock is still saved');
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

/** Separate browsers: each has its own localStorage and sessionStorage. Switch before acting as one. */
function makeDevice() {
  const store = () => {
    const map = new Map();
    return {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: (k) => map.delete(k),
      clear: () => map.clear(),
      key: (i) => [...map.keys()][i] ?? null,
      get length() {
        return map.size;
      }
    };
  };
  const device = { local: store(), session: store() };
  return () => {
    globalThis.localStorage = device.local;
    globalThis.sessionStorage = device.session;
  };
}

/** Wraps the fake server's fetch to watch or change answers; restore() puts it back. */
function tapFetch(onRequest) {
  const serverFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const body = JSON.parse(init.body || '{}');
    return (await onRequest(body, () => serverFetch(url, init))) ?? serverFetch(url, init);
  };
  return () => (globalThis.fetch = serverFetch);
}

test('a restored login keeps a real edit made on another device before the import', async () => {
  const laptop = makeDevice();
  const phone = makeDevice();
  const server = await makeServer({ accounts: [login('A'), login('X'), login('W')], profile: {} }, { pin: '1234' });

  phone();
  const phoneTab = await openPinTab();
  laptop();
  const laptopTab = await openPinTab();
  const backup = localStorage.getItem('account-vault.encrypted.v1');
  laptopTab.recordDeletion('X');
  await laptopTab.saveAccounts(val(laptopTab.accounts).filter((a) => a.id !== 'X'));
  await wait(5);

  // The phone, offline and still showing X, changes its password.
  phone();
  server.setOffline(true);
  await phoneTab.saveAccounts(val(phoneTab.accounts).map((a) => (a.id === 'X' ? { ...a, password: 'phone-new', updatedAt: now() } : a)));
  server.setOffline(false);
  await wait(5);

  // Later the laptop restores the older backup.
  laptop();
  assert.equal((await laptopTab.importEncryptedBackup(new File([backup], 'backup.json'))).ok, true);
  await laptopTab.unlockVault('1234');
  await tick();
  assert.deepEqual(ids(await server.read()), ['A', 'W', 'X']);

  // The phone reopens online: its newer password beats the backup's older copy.
  phone();
  await openPinTab();
  await tick();
  const x = (await server.read()).accounts.find((a) => a.id === 'X');
  assert.equal(x.password, 'phone-new');
  assert.ok(x.restoredAt, 'still marked restored, so old deletion records do not remove it');
});

test('a deletion made before the import that syncs after the restore does not undo it', async () => {
  const laptop = makeDevice();
  const other = makeDevice();
  const server = await makeServer({ accounts: [login('A'), login('X')], profile: {} }, { pin: '1234' });

  other();
  const otherTab = await openPinTab();
  laptop();
  const laptopTab = await openPinTab();
  const backup = localStorage.getItem('account-vault.encrypted.v1');
  laptopTab.recordDeletion('X');
  await laptopTab.saveAccounts(val(laptopTab.accounts).filter((a) => a.id !== 'X'));
  await wait(5);

  // Another device, offline, deletes X too before the import.
  other();
  server.setOffline(true);
  otherTab.recordDeletion('X');
  await otherTab.saveAccounts(val(otherTab.accounts).filter((a) => a.id !== 'X'));
  server.setOffline(false);
  await wait(5);

  laptop();
  assert.equal((await laptopTab.importEncryptedBackup(new File([backup], 'backup.json'))).ok, true);
  await laptopTab.unlockVault('1234');
  await tick();

  // That device's deletion reaches the cloud only now; the restore still wins.
  other();
  await openPinTab();
  await tick();
  assert.deepEqual(ids(await server.read()), ['A', 'X']);
});

test('importing a backup made with an earlier PIN in one tab cannot lock the vault through another tab', async () => {
  const server = await pinServer({ accounts: [login('A')], profile: {} });
  const tabB = await openPinTab();
  const tabA = await openPinTab();
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const oldKey = await vaultCrypto.deriveVaultKey('1111', salt);
  const oldBackup = JSON.stringify(await vaultCrypto.encryptVault({ accounts: [login('OLD')], profile: {} }, oldKey, salt, 'pin'));
  assert.equal((await tabA.importEncryptedBackup(new File([oldBackup], 'old-pin-backup.json'))).ok, true);

  // The other tab, still open, saves while the local copy is the old-PIN backup.
  await tabB.saveAccounts(val(tabB.accounts).map((a) => ({ ...a, favorite: true, updatedAt: now() })));
  await tick();

  const fresh = await openPinTab();
  assert.equal(val(fresh.session).isUnlocked, true, 'the vault still opens with its PIN');
  assert.equal(val(fresh.accounts).find((a) => a.id === 'A').favorite, true);
});

test('locking while the PIN is being changed stops the change instead of saving an empty vault', async () => {
  await pinServer({ accounts: [login('A'), login('B')], profile: {} });
  const tab = await openPinTab();
  let pinChanges = 0;
  const restore = tapFetch((body) => {
    if (body.action === 'changePin') pinChanges += 1;
  });
  try {
    const changing = tab.changePin({ currentPinCode: '1234', newPinCode: '5678', confirmNewPinCode: '5678' });
    tab.lockVault();
    const result = await changing;
    assert.equal(result.ok, false);
    assert.equal(pinChanges, 0, 'nothing was sent');
  } finally {
    restore();
  }
  const fresh = await openPinTab();
  assert.deepEqual(val(fresh.accounts).map((a) => a.id).sort(), ['A', 'B']);
});

test('a full plan at the unlock save keeps the vault open with its key', async () => {
  const server = await pinServer({ accounts: [login('A')], profile: {} });
  const tab = await openPinTab();
  server.setOffline(true);
  await tab.saveAccounts([...val(tab.accounts), login('N', { updatedAt: now(), createdAt: now() })]);
  server.setOffline(false);

  const restore = tapFetch(async (body) => {
    if (body.action !== 'save') return undefined;
    return new Response(JSON.stringify({ error: 'Your Free plan is full.', code: 'account_limit' }), {
      status: 402,
      headers: { 'content-type': 'application/json' }
    });
  });
  try {
    const reopened = createVaultSession({});
    reopened.patchSession({ cloudUsername: 'bob', identityLoading: false });
    await reopened.unlockVault('1234');
    assert.equal(val(reopened.session).isUnlocked, true);
    assert.ok(val(reopened.session).vaultKey, 'the key stays, so later edits are still saved');
    assert.match(val(reopened.session).syncStatus, /plan is full/i);
  } finally {
    restore();
  }
});

/** Records each request as `<action or path>:start` and `:end`; restore() puts fetch back. */
function logRequests() {
  const order = [];
  const serverFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const name = JSON.parse(init.body || '{}').action || String(url);
    order.push(`${name}:start`);
    try {
      return await serverFetch(url, init);
    } finally {
      order.push(`${name}:end`);
    }
  };
  return { order, restore: () => (globalThis.fetch = serverFetch) };
}

test('a PIN tab whose account was deleted in another tab locks, and writes nothing back', async () => {
  await pinServer({ accounts: [login('A')], profile: {} });
  const tab = await openPinTab();
  // Another tab deleted the account and wiped this browser's copy.
  localStorage.removeItem('account-vault.encrypted.v1');
  localStorage.removeItem('account-vault.username.v1');
  const actions = [];
  const restore = tapFetch((body) => {
    actions.push(body.action);
  });
  try {
    await tab.saveAccounts(val(tab.accounts).map((a) => ({ ...a, favorite: true, updatedAt: now() })));
  } finally {
    restore();
  }
  assert.equal(localStorage.getItem('account-vault.encrypted.v1'), null, 'nothing was written back');
  assert.equal(localStorage.getItem('account-vault.pending-sync.v1'), null);
  assert.deepEqual(actions, [], 'nothing was sent, so the deleted vault cannot be created again');
  assert.equal(val(tab.session).isUnlocked, false);
  assert.match(sessionStorage.getItem('loginscout.lock-notice.v1') || '', /not saved/);
});

test('a PIN tab locks, and leaves the copy alone, when another vault is opened in another tab', async () => {
  await pinServer({ accounts: [login('A')], profile: {} });
  const tab = await openPinTab();
  // Another tab opened alice's vault: this browser's copy, owner and pending marker are now hers.
  localStorage.setItem('account-vault.encrypted.v1', '{"alice":"copy"}');
  localStorage.setItem('account-vault.username.v1', 'alice');
  localStorage.setItem('account-vault.pending-sync.v1', JSON.stringify({ username: 'alice', iv: 'alice-iv' }));
  const actions = [];
  const restore = tapFetch((body) => {
    actions.push(body.action);
  });
  try {
    await tab.saveAccounts(val(tab.accounts).map((a) => ({ ...a, favorite: true, updatedAt: now() })));
  } finally {
    restore();
  }
  assert.deepEqual(actions, []);
  assert.equal(localStorage.getItem('account-vault.encrypted.v1'), '{"alice":"copy"}', "alice's copy is untouched");
  assert.equal(JSON.parse(localStorage.getItem('account-vault.pending-sync.v1')).username, 'alice');
  assert.equal(val(tab.session).isUnlocked, false);
  assert.match(sessionStorage.getItem('loginscout.lock-notice.v1') || '', /closed in another tab/);
});

test('a PIN tab locks instead of saving once an email account holds this browser', async () => {
  await pinServer({ accounts: [login('A')], profile: {} });
  const tab = await openPinTab();
  localStorage.setItem('account-vault.username.v1', 'someone@example.com');
  const actions = [];
  const restore = tapFetch((body) => {
    actions.push(body.action);
  });
  try {
    await tab.saveAccounts(val(tab.accounts).map((a) => ({ ...a, favorite: true, updatedAt: now() })));
  } finally {
    restore();
  }
  assert.deepEqual(actions, [], 'nothing was sent: the server would go by that account');
  assert.equal(val(tab.session).isUnlocked, false);
  assert.match(sessionStorage.getItem('loginscout.lock-notice.v1') || '', /closed in another tab/);
});

test('a signed-in tab locks when another account takes this browser', async () => {
  localStorage.clear();
  sessionStorage.clear();
  await makeServer({ accounts: [login('A')], profile: {} });
  const tab = await openTab();
  localStorage.setItem('account-vault.username.v1', 'other@example.com');
  const actions = [];
  const restore = tapFetch((body) => {
    actions.push(body.action);
  });
  try {
    await tab.saveAccounts(val(tab.accounts).map((a) => ({ ...a, favorite: true, updatedAt: now() })));
  } finally {
    restore();
  }
  assert.deepEqual(actions, []);
  assert.equal(val(tab.session).isUnlocked, false);
});

test('a PIN tab whose PIN was changed somewhere else locks instead of piling up edits', async () => {
  await pinServer({ accounts: [login('A')], profile: {} });
  const tab = await openPinTab();
  const restore = tapFetch(async (body) => {
    if (body.action !== 'save') return undefined;
    return new Response(JSON.stringify({ error: 'That username and PIN do not match.' }), {
      status: 401,
      headers: { 'content-type': 'application/json' }
    });
  });
  try {
    await tab.saveAccounts(val(tab.accounts).map((a) => ({ ...a, favorite: true, updatedAt: now() })));
  } finally {
    restore();
  }
  assert.equal(val(tab.session).isUnlocked, false);
  assert.match(sessionStorage.getItem('loginscout.lock-notice.v1') || '', /PIN was changed/);
});

test('a signed-in vault keeps saving when the stored email differs only in case', async () => {
  localStorage.clear();
  sessionStorage.clear();
  const server = await makeServer({ accounts: [login('A')], profile: {} });
  const tab = await openTab();
  // The sign-in check stores the email as the server spells it.
  localStorage.setItem('account-vault.username.v1', 'User@Example.com');
  await tab.saveAccounts(val(tab.accounts).map((a) => ({ ...a, favorite: true, updatedAt: now() })));
  await tick();
  assert.equal(val(tab.session).isUnlocked, true);
  assert.equal((await server.read()).accounts[0].favorite, true);
});

test('a tab opened again with the old PIN while the PIN change was saving locks for the new PIN', async () => {
  await pinServer({ accounts: [login('A')], profile: {} });
  const tab = await openPinTab();
  let release;
  let arrived;
  const held = new Promise((resolve) => (release = resolve));
  const reached = new Promise((resolve) => (arrived = resolve));
  const restore = tapFetch(async (body) => {
    if (body.action !== 'changePin') return undefined;
    arrived();
    await held;
    return new Response(JSON.stringify({ ok: true, revision: 'r-new' }), { status: 200, headers: { 'content-type': 'application/json' } });
  });
  try {
    const changing = tab.changePin({ currentPinCode: '1234', newPinCode: '5678', confirmNewPinCode: '5678' });
    await reached;
    tab.lockVault();
    await tab.unlockVault('1234');
    assert.equal(val(tab.session).isUnlocked, true);
    release();
    assert.equal((await changing).ok, true);
  } finally {
    restore();
  }
  assert.equal(val(tab.session).isUnlocked, false, 'the old key no longer matches the cloud');
  assert.match(val(tab.session).authError, /new PIN/);
});

test('sign-out goes out even if the page closes right after the click', async () => {
  localStorage.clear();
  sessionStorage.clear();
  await makeServer({ accounts: [login('A')], profile: {} });
  const tab = await openTab();
  const sent = [];
  const serverFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    sent.push({ url: String(url), keepalive: init.keepalive === true });
    return serverFetch(url, init);
  };
  try {
    await tab.signOutGoogle();
  } finally {
    globalThis.fetch = serverFetch;
  }
  assert.deepEqual(
    sent.filter((request) => request.url === '/api/auth/logout'),
    [{ url: '/api/auth/logout', keepalive: true }]
  );
  assert.equal(val(tab.session).isUnlocked, false);
});

test('a lock notice nobody saw is dropped once the vault opens again', async () => {
  await pinServer({ accounts: [login('A')], profile: {} });
  const tab = await openPinTab();
  sessionStorage.setItem('loginscout.lock-notice.v1', 'This vault was closed in another tab.');
  tab.lockVault();
  await tab.unlockVault('1234');
  assert.equal(val(tab.session).isUnlocked, true);
  assert.equal(sessionStorage.getItem('loginscout.lock-notice.v1'), null);
});

test('a PIN change waits for a save that is still running', async () => {
  const server = await pinServer({ accounts: [login('A')], profile: {} });
  const tab = await openPinTab();
  const gate = server.hold('save');
  const { order, restore } = logRequests();
  try {
    const save = tab.saveAccounts(val(tab.accounts).map((a) => ({ ...a, favorite: true, updatedAt: now() })));
    await gate.arrived;
    const changing = tab.changePin({ currentPinCode: '1234', newPinCode: '5678', confirmNewPinCode: '5678' });
    await wait(1000); // longer than deriving the keys, so an unqueued change would already be sent
    gate.release();
    await save;
    await changing;
  } finally {
    restore();
  }
  const saveEnd = order.indexOf('save:end');
  const changeStart = order.indexOf('changePin:start');
  assert.ok(saveEnd !== -1 && changeStart > saveEnd, `the save finished first: ${order.join(', ')}`);
});
