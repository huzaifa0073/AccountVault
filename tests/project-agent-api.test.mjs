import assert from 'node:assert/strict';
import test from 'node:test';
import { createSessionCookie } from '../functions/_shared/auth.js';
import { ALERTS_PER_HOUR, EMERGENCY_EMAILS_PER_HOUR, EVENT_KEEP_DAYS, FEED_PAGE, postAlert } from '../functions/_shared/admin-hub-events.js';
import { PROJECT_KEY_HOURLY_LIMIT } from '../functions/_shared/admin-project-keys.js';
import { onRequestPost as adminPost } from '../functions/api/admin.js';
import { onRequestGet, onRequestPost } from '../functions/api/agent/project.js';
import { onRequestPost as passwordSignIn } from '../functions/api/auth/admin-login.js';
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
  const { env, admin, newKey, agent, hub } = await setup();
  const key = await newKey('readsurah');
  assert.equal((await agent('lspk_wrong').get()).status, 401);
  const inUrl = await onRequestGet({ request: new Request(`https://loginscout.com/api/agent/project?key=${key}`), env });
  assert.equal(inUrl.status, 401);

  const { keys } = await hub();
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

test('a key stops working when the admin who made it is no longer one', async () => {
  const { env, newKey, agent, hub } = await setup();
  const bot = agent(await newKey('readsurah'));
  assert.equal((await bot.get()).status, 200);
  assert.equal((await hub()).keys[0].works, true);
  env.ADMIN_EMAILS = 'new@example.com';
  const { status, body } = await bot.get();
  assert.equal(status, 401);
  assert.match(body.error, /no longer an admin/);
});

test('only a Google admin can see or manage project keys', async () => {
  const { env, admin, newKey } = await setup();
  await newKey('readsurah');
  // An emergency login (email and password) uses the hub, but gets no keys.
  const handed = await admin('createAdminLogin', { email: 'helper@example.com', label: 'Helper', password: 'a-long-Passw0rd-here' });
  assert.equal(handed.status, 200, JSON.stringify(handed.body));
  const signedIn = await passwordSignIn({
    request: new Request('https://loginscout.com/api/auth/admin-login', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://loginscout.com' },
      body: JSON.stringify({ email: 'helper@example.com', password: 'a-long-Passw0rd-here' })
    }),
    env
  });
  assert.equal(signedIn.status, 200);
  const helper = { cookie: signedIn.headers.get('set-cookie').split(';')[0] };
  const seen = await admin('listSharedAccounts', {}, helper);
  assert.equal(seen.status, 200);
  assert.deepEqual(seen.body.keys, []);
  assert.equal((await admin('createProjectKey', { projectId: 'readsurah', name: 'x' }, helper)).status, 403);
  for (const action of ['createProjectKey', 'revokeProjectKey', 'markHubEventsRead', 'undoHubEvent']) {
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

  // Nothing to change back while the login is gone.
  assert.match((await admin('undoHubEvent', { id: events[1].id })).body.error, /Undo the deletion first/);
  assert.equal((await admin('undoHubEvent', { id: events[0].id })).status, 200);
  assert.equal((await admin('undoHubEvent', { id: events[0].id })).status, 409, 'only once');
  assert.equal((await bot.get(`?id=${id}`)).body.account.password, 'wrong');
  ({ events } = await hub());
  assert.equal(events[0].undone, true);
  // Then the older change: back to the very first password.
  assert.equal((await admin('undoHubEvent', { id: events[1].id })).status, 200);
  assert.equal((await bot.get(`?id=${id}`)).body.account.password, 'right');
  await bot.post('updateAccount', { id, password: 'newer' });

  // When an admin deletes a login it is gone, including the copies kept for undo.
  await admin('deleteSharedAccount', { id });
  assert.ok(!/right|wrong|newer/.test(JSON.stringify(env.DB.raw.prepare('SELECT * FROM admin_hub_events').all())));
  assert.ok((await hub()).events.every((event) => !event.canUndo));
});

test('undo takes back one change and keeps every other edit', async () => {
  const { admin, newKey, agent, hub } = await setup();
  const bot = agent(await newKey('readsurah'));
  const { id } = (await bot.post('addAccount', { platform: 'X', username: 'u', password: 'ORIGINAL', notes: 'n0' })).body.account;
  const eventFor = async (title) => (await hub()).events.find((event) => event.title.startsWith(title) && event.canUndo).id;
  const stored = async () => (await bot.get(`?id=${id}`)).body.account;

  await bot.post('updateAccount', { id, password: 'W1' });
  const first = await eventFor('Changed password');
  await bot.post('updateAccount', { id, notes: 'agent note' });
  // An admin edits something else afterwards. Undoing the password must not touch it.
  const open = (await hub()).accounts[0];
  await admin('saveSharedAccount', { account: { ...open, title: 'Main X', baseUpdatedAt: open.updatedAt } });
  assert.equal((await admin('undoHubEvent', { id: first })).status, 200);
  let now = await stored();
  assert.deepEqual([now.password, now.notes, now.title], ['ORIGINAL', 'agent note', 'Main X']);

  // Two password changes: the older one only after the newer one, then all the way back.
  await bot.post('updateAccount', { id, password: 'W2' });
  const second = await eventFor('Changed password');
  await bot.post('updateAccount', { id, password: 'W3' });
  const third = await eventFor('Changed password');
  assert.notEqual(second, third);
  assert.equal((await admin('undoHubEvent', { id: second })).status, 409);
  assert.equal((await admin('undoHubEvent', { id: third })).status, 200);
  assert.equal((await admin('undoHubEvent', { id: second })).status, 200);
  now = await stored();
  assert.equal(now.password, 'ORIGINAL');

  // A value an admin typed since is never replaced.
  await bot.post('updateAccount', { id, password: 'W4' });
  const last = await eventFor('Changed password');
  const mine = (await hub()).accounts[0];
  await admin('saveSharedAccount', { account: { ...mine, password: 'typed by me', baseUpdatedAt: mine.updatedAt } });
  assert.equal((await admin('undoHubEvent', { id: last })).status, 409);
  assert.equal((await stored()).password, 'typed by me');
});

test('two requests at the same moment never save a login twice or record a change that did not happen', async () => {
  const { env, newKey, agent, hub } = await setup();
  const bot = agent(await newKey('readsurah'));
  // Like D1: every read takes a moment, so both requests read before either writes.
  const prepare = env.DB.prepare;
  const slow = (statement) => ({
    ...statement,
    bind: (...args) => slow(statement.bind(...args)),
    first: async () => (await new Promise((done) => setTimeout(done, 15)), statement.first()),
    all: async () => (await new Promise((done) => setTimeout(done, 15)), statement.all())
  });
  const together = async (...calls) => {
    env.DB.prepare = (sql) => slow(prepare(sql));
    const statuses = (await Promise.all(calls.map((call) => call()))).map((response) => response.status).sort();
    env.DB.prepare = prepare;
    return statuses;
  };
  const add = (username) => () => bot.post('addAccount', { platform: 'X', username, password: 'ORIGINAL' });
  assert.deepEqual(await together(add('@Same'), add('same')), [200, 409]);
  let state = await hub();
  assert.equal(state.accounts.length, 1);
  assert.equal(state.events.length, 1);

  assert.deepEqual(await together(add('Élan'), add('Élan')), [200, 409], 'any alphabet');

  // The same millisecond too: only the change that was saved is listed.
  const { id } = state.accounts[0];
  const toISOString = Date.prototype.toISOString;
  const at = new Date(Date.now() + 1000).toISOString();
  Date.prototype.toISOString = () => at;
  try {
    assert.deepEqual(await together(() => bot.post('updateAccount', { id, password: 'NEW' }), () => bot.post('updateAccount', { id, username: 'other' })), [200, 409]);
  } finally {
    Date.prototype.toISOString = toISOString;
  }
  state = await hub();
  assert.equal(state.events.filter((event) => event.title.startsWith('Changed')).length, 1);
});

test('a busy agent cannot push another project out of the feed', async () => {
  const { env, admin, newKey, agent, hub } = await setup();
  const main = agent(await newKey('loginscout', 'Main agent'));
  const { id } = (await main.post('addAccount', { platform: 'X', username: 'ls', password: 'keep-me' })).body.account;
  await main.post('deleteAccount', { id });
  await main.post('notify', { title: 'Look at this', level: 'warning' });
  const busy = agent(await newKey('readsurah', 'Busy agent'));
  const other = (await busy.post('addAccount', { platform: 'X', username: 'rs' })).body.account.id;
  for (let i = 0; i < FEED_PAGE + 10; i += 1) assert.equal((await busy.post('updateAccount', { id: other, notes: `note ${i}` })).status, 200);

  let state = await hub();
  assert.deepEqual(state.unread, { loginscout: 2 });
  assert.equal(state.events.length, FEED_PAGE + 2, 'unread events are listed on top of the newest ones');
  assert.equal(state.older, true);
  const deletion = state.events.find((event) => event.title === 'Deleted X login ls');
  assert.equal(deletion.canUndo, true);
  assert.equal((await admin('undoHubEvent', { id: deletion.id })).status, 200);
  assert.equal((await hub()).accounts.find((account) => account.id === id).password, 'keep-me');

  const all = (await admin('listSharedAccounts', { events: FEED_PAGE * 2 })).body;
  assert.equal(all.events.length, env.DB.raw.prepare('SELECT COUNT(*) AS n FROM admin_hub_events').get().n);
  assert.equal(all.older, false);
});

test('"Show older" is only offered when there is something older to show', async () => {
  const { env, admin, newKey, hub } = await setup();
  await newKey('readsurah');
  const insert = env.DB.raw.prepare("INSERT INTO admin_hub_events (id, project_id, kind, title, created_at, read_at) VALUES (?, 'readsurah', 'alert', 't', ?, ?)");
  const at = (i) => new Date(Date.now() - i * 1000).toISOString();
  for (let i = 0; i < FEED_PAGE + 8; i += 1) insert.run(`e${i}`, at(i), null);
  let state = await hub();
  assert.equal(state.events.length, FEED_PAGE + 8);
  assert.equal(state.older, false, 'all are listed already');
  insert.run('read-one', at(500), at(0));
  state = await hub();
  assert.equal(state.older, true);
  const more = (await admin('listSharedAccounts', { events: state.events.length + FEED_PAGE })).body;
  assert.equal(more.events.length, FEED_PAGE + 9);
  assert.equal(more.older, false);
});

test('every login of a mass deletion can be restored', async () => {
  const { admin, newKey, agent, hub } = await setup();
  const bot = agent(await newKey('readsurah'));
  const total = FEED_PAGE + 15;
  for (let i = 0; i < total; i += 1) {
    const { id } = (await bot.post('addAccount', { platform: 'X', username: `u${i}` })).body.account;
    await bot.post('deleteAccount', { id });
  }
  for (const event of (await hub()).events.filter((item) => item.canUndo)) assert.equal((await admin('undoHubEvent', { id: event.id })).status, 200);
  assert.equal((await hub()).accounts.length, total);
});

test('old copies of passwords are removed even if nobody sends an alert', async () => {
  const { env, admin, newKey, agent, hub } = await setup();
  const bot = agent(await newKey('readsurah'));
  const { id } = (await bot.post('addAccount', { platform: 'X', username: 'u', password: 'ancient' })).body.account;
  await bot.post('updateAccount', { id, password: 'newer' });
  const old = new Date(Date.now() - (EVENT_KEEP_DAYS + 1) * 24 * 3600_000).toISOString();
  env.DB.raw.prepare('UPDATE admin_hub_events SET created_at = ?').run(old);
  await bot.post('updateAccount', { id, notes: 'x' });
  const left = env.DB.raw.prepare('SELECT title, snapshot FROM admin_hub_events ORDER BY rowid').all();
  assert.deepEqual(left.map((row) => row.title), ['Changed password on X login u', 'Changed notes on X login u'], 'read ones go, an unread one stays listed');
  assert.ok(!JSON.stringify(left).includes('ancient'));

  // Also when no agent does anything any more and an admin only looks.
  await bot.post('updateAccount', { id, password: 'newest' });
  await admin('revokeProjectKey', { id: (await hub()).keys[0].id });
  env.DB.raw.prepare('UPDATE admin_hub_events SET created_at = ?').run(old);
  assert.ok((await hub()).events.every((event) => !event.canUndo));
  assert.ok(!JSON.stringify(env.DB.raw.prepare('SELECT snapshot FROM admin_hub_events').all()).includes('newer'));
});

test('deleting a project asks first when deleted logins could still be restored', async () => {
  const { admin, newKey, agent, hub } = await setup();
  const bot = agent(await newKey('readsurah'));
  const { id } = (await bot.post('addAccount', { platform: 'X', username: 'u', password: 'pw' })).body.account;
  await bot.post('deleteAccount', { id });
  const asked = await admin('deleteProject', { id: 'readsurah' });
  assert.equal(asked.status, 409);
  assert.equal(asked.body.code, 'restorable');
  assert.equal((await hub()).events.filter((event) => event.canUndo).length, 1, 'nothing was removed yet');
  assert.equal((await admin('deleteProject', { id: 'readsurah', discardDeleted: true })).status, 200);
  assert.equal((await hub()).events.length, 0);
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

  // Only what the admin was shown is marked.
  await admin('markHubEventsRead', { ids: [events[1].id] });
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
  assert.deepEqual(sent[0].to, [OWNER], 'a list: Postmark needs one');
  assert.equal(sent[0].subject, 'Emergency in ReadSurah: sos 0');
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
