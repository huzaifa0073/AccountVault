import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createSessionCookie } from '../functions/_shared/auth.js';
import { ensureAdminOpsTables, listSharedAccounts } from '../functions/_shared/admin-ops.js';
import { resetReadLimiter, setReadLimiterForTests } from '../functions/_shared/read-limiter.js';
import { onRequestPost } from '../functions/api/admin.js';
import { makeEnv, SECRET } from './helpers/connector-env.mjs';

async function setup() {
  const env = { ...makeEnv(), ADMIN_EMAILS: 'owner@example.com' };
  const cookie = `av_session=${await createSessionCookie('owner@example.com', SECRET, { provider: 'google' })}`;
  const call = async (action, payload = {}, headers = { cookie }) => {
    const request = new Request('https://loginscout.com/api/admin', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify({ action, ...payload })
    });
    const response = await onRequestPost({ request, env });
    return { status: response.status, body: await response.json() };
  };
  return { env, call };
}

const byProject = (accounts) => accounts.map((account) => `${account.projectId}:${account.title}`).sort();

test('logins saved before projects existed stay with LoginScout', async () => {
  const { env, call } = await setup();
  // The live table as it was at schema version 2.
  env.DB.raw.exec(`
    CREATE TABLE admin_shared_accounts (
      id TEXT PRIMARY KEY, title TEXT NOT NULL DEFAULT '', platform TEXT NOT NULL DEFAULT '', category TEXT NOT NULL DEFAULT 'Social',
      username TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', password TEXT NOT NULL DEFAULT '', url TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL);
    CREATE TABLE schema_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    INSERT INTO schema_meta VALUES ('admin-ops', '2');
    INSERT INTO admin_shared_accounts (id, title, platform, password, created_at, updated_at) VALUES ('old', 'LS Tiktok', 'TikTok', 'pw-1', 'x', 'x');
  `);
  const { status, body } = await call('listSharedAccounts');
  assert.equal(status, 200);
  assert.deepEqual(body.projects.map((project) => project.name), ['LoginScout', 'ReadSurah']);
  assert.deepEqual(byProject(body.accounts), ['loginscout:LS Tiktok']);
  assert.equal(body.accounts[0].password, 'pw-1');
  assert.equal(env.DB.raw.prepare("SELECT value FROM schema_meta WHERE key = 'admin-ops'").get().value, '4');
});

test('a failed migration is retried instead of being marked done', async () => {
  const { env } = await setup();
  const prepare = env.DB.prepare;
  env.DB.prepare = (sql) => {
    if (/ADD COLUMN project_id/.test(sql)) return { run: async () => { throw new Error('D1 is overloaded'); } };
    return prepare(sql);
  };
  env.DB.raw.exec(`CREATE TABLE admin_shared_accounts (id TEXT PRIMARY KEY, title TEXT, platform TEXT, category TEXT, username TEXT, email TEXT,
    password TEXT, url TEXT, notes TEXT, created_at TEXT, updated_at TEXT)`);
  await assert.rejects(ensureAdminOpsTables(env), /project_id/);
  env.DB.prepare = prepare;
  await ensureAdminOpsTables(env);
  assert.deepEqual(await listSharedAccounts(env), []);
});

test('each project keeps its own logins, and a login can be moved', async () => {
  const { call } = await setup();
  const { body: made } = await call('saveProject', { project: { name: '  My   Shop ', url: 'myshop.example' } });
  assert.deepEqual(made.project, { id: 'my-shop', name: 'My Shop', url: 'https://myshop.example' });

  await call('saveSharedAccount', { account: { projectId: 'loginscout', title: 'LS Insta', platform: 'Instagram' } });
  const { body: saved } = await call('saveSharedAccount', { account: { projectId: 'readsurah', title: 'RS Insta', platform: 'Instagram', password: 'pw' } });
  let { body } = await call('listSharedAccounts');
  assert.deepEqual(body.projects.map((project) => project.id), ['loginscout', 'readsurah', 'my-shop']);
  assert.deepEqual(byProject(body.accounts), ['loginscout:LS Insta', 'readsurah:RS Insta']);

  // A tab from before this release sends no project: the login stays where it is, and new ones go to LoginScout.
  const { projectId: _omit, ...oldClient } = saved.account;
  await call('saveSharedAccount', { account: { ...oldClient, title: 'RS Insta 2' } });
  await call('saveSharedAccount', { account: { title: 'From old tab' } });
  ({ body } = await call('listSharedAccounts'));
  assert.deepEqual(byProject(body.accounts), ['loginscout:From old tab', 'loginscout:LS Insta', 'readsurah:RS Insta 2']);

  await call('saveSharedAccount', { account: { ...saved.account, projectId: 'my-shop' } });
  ({ body } = await call('listSharedAccounts'));
  const moved = body.accounts.find((account) => account.id === saved.account.id);
  assert.equal(moved.projectId, 'my-shop');
  assert.equal(moved.password, 'pw');

  const missing = await call('saveSharedAccount', { account: { projectId: 'gone', title: 'Lost' } });
  assert.equal(missing.status, 404);
});

test('projects are validated, renamed, and only deleted when empty', async () => {
  const { env, call } = await setup();
  for (const [project, status] of [
    [{ name: ' ' }, 400],
    [{ name: 'x'.repeat(41) }, 400],
    [{ name: 'readsurah' }, 409],
    [{ name: 'Bad link', url: 'javascript:alert(1)' }, 400],
    [{ name: 'Bad link', url: 'not a site' }, 400],
    [{ id: 'loginscout', name: 'Renamed' }, 400],
    [{ id: 'gone', name: 'Ghost' }, 404]
  ]) {
    assert.equal((await call('saveProject', { project })).status, status, JSON.stringify(project));
  }

  const renamed = await call('saveProject', { project: { id: 'readsurah', name: 'ReadSurah App', url: 'http://readsurah.com:8080/app' } });
  assert.deepEqual(renamed.body.project, { id: 'readsurah', name: 'ReadSurah App', url: 'http://readsurah.com:8080/app' });
  // Same readable id is free to use as a name again, and a name with no Latin letters still works.
  const again = await call('saveProject', { project: { name: 'ReadSurah' } });
  assert.match(again.body.project.id, /^readsurah-[0-9a-f]{8}$/);
  assert.match((await call('saveProject', { project: { name: 'سورة' } })).body.project.id, /^project-[0-9a-f]{8}$/);

  const { body: login } = await call('saveSharedAccount', { account: { projectId: 'readsurah', title: 'RS X' } });
  assert.equal((await call('deleteProject', { id: 'loginscout' })).status, 400);
  assert.equal((await call('deleteProject', { id: 'readsurah' })).status, 409);
  await call('deleteSharedAccount', { id: login.account.id });
  assert.equal((await call('deleteProject', { id: 'readsurah' })).status, 200);
  assert.equal((await call('deleteProject', { id: 'readsurah' })).status, 404);
  await ensureAdminOpsTables(env);
  const { body } = await call('listSharedAccounts');
  assert.ok(!body.projects.some((project) => project.id === 'readsurah'), 'a deleted project is not added back');
});

test('a login whose project is missing shows under LoginScout instead of vanishing', async () => {
  const { env, call } = await setup();
  await call('saveSharedAccount', { account: { projectId: 'readsurah', title: 'Orphan' } });
  env.DB.raw.exec("DELETE FROM admin_projects WHERE id = 'readsurah'");
  const { body } = await call('listSharedAccounts');
  assert.deepEqual(byProject(body.accounts), ['loginscout:Orphan']);
});

test('the list is always read fresh, so a project added elsewhere shows at once', async () => {
  const { env, call } = await setup();
  setReadLimiterForTests({ enforce: true });
  try {
    await call('listSharedAccounts');
    // Written by another isolate, so nothing here busts this isolate's cache.
    env.DB.raw.exec("INSERT INTO admin_projects VALUES ('other', 'Other', '', 'z', 'z')");
    const { body } = await call('listSharedAccounts');
    assert.ok(body.projects.some((project) => project.id === 'other'));
  } finally {
    resetReadLimiter(env);
  }
});

test('project actions need an admin', async () => {
  const { call } = await setup();
  for (const action of ['saveProject', 'deleteProject', 'listSharedAccounts']) {
    assert.equal((await call(action, { id: 'readsurah', project: { name: 'Nope' } }, {})).status, 401, action);
  }
});

test('the screen shows one project at a time and keeps the LoginScout dashboard mounted', () => {
  const screen = readFileSync(new URL('../src/lib/redesign/screens/AdminScreen.svelte', import.meta.url), 'utf8');
  assert.match(screen, /projectAccounts = sharedAccounts\.filter\(\(account\) => account\.projectId === projectId\)/);
  assert.match(screen, /visibleSharedAccounts = projectAccounts\.filter/);
  assert.match(screen, /class="main-project" style:display=\{onMainProject \? 'contents' : 'none'\}/);
});
