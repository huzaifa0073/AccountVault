import assert from 'node:assert/strict';
import test from 'node:test';
import { createVaultSession, makeServer, now, openTab, tick, val, wait } from './helpers/vault-session-env.mjs';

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
