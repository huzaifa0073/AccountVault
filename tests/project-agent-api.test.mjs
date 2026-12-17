import assert from 'node:assert/strict';
import test from 'node:test';
import { createSessionCookie } from '../functions/_shared/auth.js';
import { ALERTS_PER_HOUR, EMERGENCY_EMAILS_PER_HOUR, postAlert } from '../functions/_shared/admin-hub-events.js';
import { PROJECT_KEY_HOURLY_LIMIT } from '../functions/_shared/admin-project-keys.js';
import { onRequestPost as adminPost } from '../functions/api/admin.js';
import { onRequestGet, onRequestPost } from '../functions/api/agent/project.js';
import { makeEnv, SECRET } from './helpers/connector-env.mjs';

const OWNER = 'owner@example.com';

async function setup() {
  const env = { ...makeEnv(), ADMIN_EMAILS: OWNER, OUTBOUND_EMAIL_TEST_MODE: '1' };
  const cookie = `av_session=${await createSessionCookie(OWNER, SECRET, { provider: 'google' })}`;
  const read = async (response) => ({ status: response.status, headers: response.headers, body: await response.json() });
  const admin = async (action, payload = {}, headers = { cookie }) =>
    read(
      await adminPost({
        request: new Request('https://loginscout.com/api/admin', {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...headers },
          body: JSON.stringify({ action, ...payload })
        }),
        env
      })
    );
  const newKey = async (projectId, name = 'Social agent') => (await admin('createProjectKey', { projectId, name })).body.key;
  const agent = (key) => {
    const headers = { authorization: `Bearer ${key}`, 'content-type': 'application/json' };
    return {
      get: async (query = '') => read(await onRequestGet({ request: new Request(`https://loginscout.com/api/agent/project${query}`, { headers }), env })),
      post: async (action, fields = {}) =>
        read(
          await onRequestPost({
            request: new Request('https://loginscout.com/api/agent/project', { method: 'POST', headers, body: JSON.stringify({ action, ...fields }) }),
            env
          })
        )
    };
  };
  const hub = async () => (await admin('listSharedAccounts')).body;
  return { env, admin, newKey, agent, hub };
}

test('an agent adds, reads, changes and deletes logins in its project', async () => {
  const { newKey, agent, hub } = await setup();
  const key = await newKey('readsurah');
  assert.match(key, /^lspk_[A-Za-z0-9_-]{40}$/);
  const bot = agent(key);

  const added = await bot.post('addAccount', { platform: 'Instagram', username: '@readsurah', password: ' pw 1 ', url: 'instagram.com/readsurah' });
  assert.equal(added.status, 200);
  assert.equal(added.headers.get('cache-control'), 'no-store');
  const { id } = added.body.account;
  assert.equal(added.body.account.url, 'https://instagram.com/readsurah');

  const list = await bot.get();
  assert.equal(list.body.project.name, 'ReadSurah');
  assert.equal(list.body.accounts.length, 1);
  assert.equal(list.body.accounts[0].hasPassword, true);
  assert.ok(!JSON.stringify(list.body).includes('pw 1'), 'the list never carries passwords');
  assert.equal((await bot.get(`?id=${id}`)).body.account.password, ' pw 1 ');

  // Only the sent field changes.
  const updated = await bot.post('updateAccount', { id, username: '@readsurah_app' });
  assert.deepEqual(updated.body.changed, ['username']);
  const full = (await bot.get(`?id=${id}`)).body.account;
  assert.equal(full.username, '@readsurah_app');
  assert.equal(full.password, ' pw 1 ');
  assert.equal(full.platform, 'Instagram');

  const state = await hub();
  assert.equal(state.accounts.find((account) => account.id === id).projectId, 'readsurah');
  assert.equal((await bot.post('deleteAccount', { id })).status, 200);
  assert.equal((await hub()).accounts.length, 0);
  assert.equal((await bot.post('deleteAccount', { id })).status, 404);
});

test('a key never reaches another project', async () => {
  const { admin, newKey, agent, hub } = await setup();
  const { body } = await admin('saveSharedAccount', { account: { projectId: 'loginscout', title: 'LS X', platform: 'X', username: 'ls', password: 'secret-ls' } });
  const bot = agent(await newKey('readsurah'));
  assert.deepEqual((await bot.get()).body.accounts, []);
  for (const response of [
    await bot.get(`?id=${body.account.id}`),
    await bot.post('updateAccount', { id: body.account.id, password: 'hijack' }),
    await bot.post('deleteAccount', { id: body.account.id })
  ]) {
    assert.equal(response.status, 404);
    assert.ok(!JSON.stringify(response.body).includes('secret-ls'));
  }
  // It can't pick a project, or write over a login by guessing its id.
  assert.equal((await bot.post('addAccount', { platform: 'X', username: 'a', projectId: 'loginscout' })).status, 400);
  assert.equal((await bot.post('addAccount', { platform: 'X', username: 'a', id: body.account.id })).status, 400);
  const { accounts } = await hub();
  assert.deepEqual(accounts.map((account) => [account.projectId, account.password]), [['loginscout', 'secret-ls']]);
});

test('bad, revoked and deleted-project keys are refused, and a key in the address never works', async () => {
  const { env, admin, newKey, agent } = await setup();
  const key = await newKey('readsurah');
  assert.equal((await agent('lspk_wrong').get()).status, 401);
  const inUrl = await onRequestGet({ request: new Request(`https://loginscout.com/api/agent/project?key=${key}`), env });
  assert.equal(inUrl.status, 401);

  const { keys } = (await admin('listProjectKeys')).body;
  assert.equal(keys.length, 1);
  assert.ok(!JSON.stringify(keys).includes(key));
  assert.ok(!JSON.stringify(env.DB.raw.prepare('SELECT * FROM admin_project_keys').all()).includes(key), 'only a hash is stored');
  await admin('revokeProjectKey', { id: keys[0].id });
  assert.equal((await agent(key).get()).status, 401);

  // A new project can reuse a deleted one's id; the old project's key must not open it.
  const old = await newKey('readsurah', 'Old agent');
  assert.equal((await admin('deleteProject', { id: 'readsurah' })).status, 200);
  assert.equal((await admin('saveProject', { project: { name: 'ReadSurah' } })).body.project.id, 'readsurah');
  assert.equal((await agent(old).get()).status, 401);
});

test('only a Google admin can manage project keys', async () => {
  const { admin } = await setup();
  for (const action of ['listProjectKeys', 'createProjectKey', 'revokeProjectKey', 'markHubEventsRead', 'undoHubEvent']) {
    assert.equal((await admin(action, { projectId: 'readsurah', name: 'x' }, {})).status, 401, action);
  }
  assert.equal((await admin('createProjectKey', { projectId: 'gone', name: 'x' })).status, 404);
  assert.equal((await admin('createProjectKey', { projectId: 'readsurah', name: ' ' })).status, 400);
});

test('mistakes get a clear error instead of being dropped', async () => {
  const { newKey, agent } = await setup();
  const bot = agent(await newKey('readsurah'));
  const { id } = (await bot.post('addAccount', { platform: 'TikTok', username: '@ReadSurah' })).body.account;
  const twin = await bot.post('addAccount', { platform: 'tiktok', username: 'readsurah' });
  assert.equal(twin.status, 409);
  assert.equal(twin.body.existingId, id);
  for (const [action, fields] of [
    ['addAccount', { platform: 'X' }],
    ['addAccount', { username: 'a' }],
    ['addAccount', { platform: 'X', username: 'a', user: 'b' }],
    ['addAccount', { platform: 'X', username: 'a', url: 'javascript:alert(1)' }],
    ['addAccount', { platform: 'X', username: 'a', category: 'Nope' }],
    ['addAccount', { platform: 'X', username: 'a'.repeat(201) }],
    ['addAccount', { platform: 'X', username: 5 }],
    ['updateAccount', { id, platform: '' }],
    ['notify', { message: 'no title' }],
    ['notify', { title: 'x', level: 'critical' }],
    ['notify', { title: 'x', url: 'javascript:alert(1)' }],
    ['constructor', {}]
  ]) {
    const { status, body } = await bot.post(action, fields);
    assert.equal(status, 400, `${action} ${JSON.stringify(fields)}`);
    assert.ok(body.error);
  }
});

test("an admin can undo an agent's change and deletion", async () => {
  const { env, admin, newKey, agent, hub } = await setup();
  const bot = agent(await newKey('readsurah'));
  const { id } = (await bot.post('addAccount', { platform: 'X', username: 'good', password: 'right' })).body.account;
  await bot.post('updateAccount', { id, password: 'wrong' });
  await bot.post('deleteAccount', { id });

  let { events, unread } = await hub();
  assert.deepEqual(events.map((event) => event.title), ['Deleted X login good', 'Changed password on X login good', 'Added X login good']);
  assert.deepEqual(events.map((event) => event.canUndo), [true, true, false]);
  assert.deepEqual(unread, { readsurah: 2 }, 'a plain addition is listed but does not ask for attention');
  assert.ok(!/right|wrong/.test(JSON.stringify(events)), 'the feed never carries passwords');

  // Newest first: the older change can't be undone while the login is gone.
  assert.equal((await admin('undoHubEvent', { id: events[1].id })).status, 409);
  assert.equal((await admin('undoHubEvent', { id: events[0].id })).status, 200);
  assert.equal((await admin('undoHubEvent', { id: events[0].id })).status, 409, 'only once');
  assert.equal((await bot.get(`?id=${id}`)).body.account.password, 'wrong');
  ({ events } = await hub());
  assert.equal(events[0].undone, true);

  const fresh = await bot.post('updateAccount', { id, password: 'newer' });
  assert.equal(fresh.status, 200);
  ({ events } = await hub());
  assert.equal((await admin('undoHubEvent', { id: events[0].id })).status, 200);
  assert.equal((await bot.get(`?id=${id}`)).body.account.password, 'wrong');

  // When an admin deletes a login it is gone, including the copies kept for undo.
  await admin('deleteSharedAccount', { id });
  assert.ok(!/right|wrong|newer/.test(JSON.stringify(env.DB.raw.prepare('SELECT * FROM admin_hub_events').all())));
  assert.ok((await hub()).events.every((event) => !event.canUndo));
});

test('a save from an out-of-date form never overwrites newer data', async () => {
  const { admin, newKey, agent, hub } = await setup();
  const bot = agent(await newKey('readsurah'));
  const { id } = (await bot.post('addAccount', { platform: 'X', username: 'u', password: 'one' })).body.account;
  const opened = (await hub()).accounts[0];
  await bot.post('updateAccount', { id, password: 'two' });

  const stale = await admin('saveSharedAccount', { account: { ...opened, notes: 'hi', baseUpdatedAt: opened.updatedAt } });
  assert.equal(stale.status, 409);
  assert.equal(stale.body.code, 'stale');
  assert.equal((await hub()).accounts[0].password, 'two');

  const latest = (await hub()).accounts[0];
  assert.equal((await admin('saveSharedAccount', { account: { ...latest, notes: 'hi', baseUpdatedAt: latest.updatedAt } })).status, 200);
  await bot.post('deleteAccount', { id });
  const gone = await admin('saveSharedAccount', { account: { ...latest, baseUpdatedAt: latest.updatedAt } });
  assert.equal(gone.body.code, 'deleted');
  assert.equal((await hub()).accounts.length, 0, 'a deleted login is not quietly brought back');
});

test('alerts reach the hub, emergencies stay on top until acknowledged', async () => {
  const { admin, newKey, agent, hub } = await setup();
  const bot = agent(await newKey('readsurah', 'Nour'));
  const sos = await bot.post('notify', { title: 'Instagram\nlocked us out', message: 'Needs your phone.', level: 'emergency' });
  assert.equal(sos.body.alert.emailed, true);
  const info = await bot.post('notify', { title: 'Posted today', url: 'instagram.com/p/1' });
  assert.equal(info.body.alert.emailed, false);

  let { events, unread } = await hub();
  assert.deepEqual(events.map((event) => [event.level, event.title, event.agent, event.projectId]), [
    ['emergency', 'Instagram locked us out', 'Nour', 'readsurah'],
    ['info', 'Posted today', 'Nour', 'readsurah']
  ]);
  assert.deepEqual(unread, { readsurah: 2 });

  // "Mark all read" leaves emergencies open; they are cleared one by one.
  await admin('markHubEventsRead', { before: new Date(Date.now() + 1000).toISOString() });
  assert.deepEqual((await hub()).unread, { readsurah: 1 });
  await admin('markHubEventsRead', { ids: [sos.body.alert.id] });
  ({ events, unread } = await hub());
  assert.deepEqual(unread, {});
  assert.equal(events[0].title, 'Posted today');
  assert.equal((await admin('markHubEventsRead')).status, 400);
});

test('emergency emails go to the admin who made the key, are capped, and a failed email is not reported as sent', async () => {
  const { env, newKey } = await setup();
  await newKey('readsurah');
  const row = env.DB.raw.prepare('SELECT id, name FROM admin_project_keys').get();
  const key = { ...row, createdBy: OWNER, project: { id: 'readsurah', name: 'ReadSurah', url: '' } };
  const sent = [];
  const deliver = async (_env, mail) => sent.push(mail);
  const failed = await postAlert(env, key, { level: 'emergency', title: 'first' }, { deliver: async () => { throw new Error('down'); } });
  assert.equal(failed.emailed, false);
  for (let i = 0; i < EMERGENCY_EMAILS_PER_HOUR + 1; i += 1) await postAlert(env, key, { level: 'emergency', title: `sos ${i}` }, { deliver });
  assert.equal(sent.length, EMERGENCY_EMAILS_PER_HOUR - 1);
  assert.equal(sent[0].to, OWNER);
  assert.equal(sent[0].subject, 'Emergency in ReadSurah: sos 0');
  // Someone who is no longer an admin stops getting them.
  env.ADMIN_EMAILS = 'new@example.com';
  await postAlert(env, key, { level: 'emergency', title: 'later' }, { deliver, now: Date.now() + 2 * 3600_000 });
  assert.equal(sent.at(-1).to, 'new@example.com');
});

test('limits: routine alerts cannot block an emergency, and requests are capped per hour', async () => {
  const { env, newKey, agent } = await setup();
  const bot = agent(await newKey('readsurah'));
  for (let i = 0; i < ALERTS_PER_HOUR; i += 1) assert.equal((await bot.post('notify', { title: `n${i}` })).status, 200);
  assert.equal((await bot.post('notify', { title: 'one too many' })).status, 429);
  assert.equal((await bot.post('notify', { title: 'real', level: 'emergency' })).status, 200);

  env.DB.raw.prepare('UPDATE admin_project_keys SET window_count = ?').run(PROJECT_KEY_HOURLY_LIMIT);
  const limited = await bot.get();
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get('retry-after')) > 0);
});
