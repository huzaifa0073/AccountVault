import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import {
  assignPermanentMailbox,
  createPermanentMailbox,
  deletePermanentMailbox,
  ensurePermanentMailboxes,
  listPermanentMailboxes,
  loadPermanentInbox,
  updateMailboxAppearance
} from '../functions/_shared/admin-ops.js';
import { ensureTempMailTables } from '../functions/_shared/temp-mail.js';
import { onRequestPost as ingestMail } from '../functions/api/mail/ingest.js';
import { onRequestPost as tempMail } from '../functions/api/mail/temp.js';
import { onRequestPost as adminRequest } from '../functions/api/admin.js';
import { createSessionCookie } from '../functions/_shared/auth.js';

const AUTH_HASH = 'a'.repeat(64);

class D1TestDatabase {
  constructor() { this.database = new DatabaseSync(':memory:'); }
  prepare(sql) {
    const database = this.database;
    let values = [];
    return {
      bind(...next) { values = next; return this; },
      async first() { return database.prepare(sql).get(...values) || null; },
      async all() { return { results: database.prepare(sql).all(...values) }; },
      async run() {
        const result = database.prepare(sql).run(...values);
        return { meta: { changes: Number(result.changes || 0) } };
      }
    };
  }
  async batch(statements) {
    this.database.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      this.database.exec('COMMIT');
      return results;
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }
}

async function fixture() {
  const env = { DB: new D1TestDatabase() };
  env.DB.database.exec(`CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL); INSERT INTO vault_users VALUES ('owner', '${AUTH_HASH}');`);
  await ensureTempMailTables(env);
  const now = new Date().toISOString();
  const later = new Date(Date.now() + 86400000).toISOString();
  const insert = env.DB.database.prepare(
    'INSERT INTO temp_mailboxes (address,user_id,local_part,created_at,expires_at,is_active,kept,label,permanent) VALUES (?,?,?,?,?,0,1,?,?)'
  );
  insert.run('ha-1@loginscout.com', 'owner', 'ha-1', now, later, 'Temp', 0);
  insert.run('main@loginscout.com', 'owner', 'main', now, later, 'Main', 1);
  insert.run('support@loginscout.com', 'owner', 'support', now, later, 'Support', 1);
  return env;
}

test('admin list shows only permanent mailboxes and protects configured defaults', async () => {
  const env = await fixture();
  const list = await listPermanentMailboxes(env);
  assert.deepEqual(list.map((box) => box.address), ['main@loginscout.com', 'support@loginscout.com']);
  assert.equal(list[0].protected, true);
  assert.equal(list[1].protected, false);
  await assert.rejects(() => loadPermanentInbox(env, 'ha-1@loginscout.com'), /Inbox not found/);
  await assert.rejects(() => deletePermanentMailbox(env, 'main@loginscout.com'), /required system mailbox/);
});

test('create validates owner and address, rejects duplicate and temp collisions, and preserves other records on delete', async () => {
  const env = await fixture();
  await assert.rejects(() => createPermanentMailbox(env, { localPart: 'bad@other.com', userId: 'owner' }), /Use 1-64/);
  await assert.rejects(() => createPermanentMailbox(env, { localPart: 'news', userId: 'missing' }), /existing LoginScout user/);
  await assert.rejects(() => createPermanentMailbox(env, { localPart: 'HA-1', userId: 'owner' }), /already exists/);
  const created = await createPermanentMailbox(env, { localPart: 'News', displayName: 'News', userId: 'OWNER' });
  assert.equal(created.address, 'news@loginscout.com');
  assert.equal(created.userId, 'owner');
  await assert.rejects(() => createPermanentMailbox(env, { localPart: 'NEWS', userId: 'owner' }), /already exists/);
  await assignPermanentMailbox(env, { address: created.address, userId: 'owner' });
  await assert.rejects(() => assignPermanentMailbox(env, { address: 'ha-1@loginscout.com', userId: 'owner' }), /Inbox not found/);
  await deletePermanentMailbox(env, created.address);
  assert.equal(env.DB.database.prepare('SELECT COUNT(*) AS n FROM temp_mailboxes WHERE address = ?').get(created.address).n, 0);
  assert.equal(env.DB.database.prepare('SELECT COUNT(*) AS n FROM temp_mailboxes').get().n, 3);
  await assert.rejects(() => deletePermanentMailbox(env, created.address), /not found/);
});

test('seeding never promotes an existing temp address to permanent', async () => {
  const env = await fixture();
  env.PERMANENT_MAILBOX_LOCALS = 'ha-1,main';
  await ensurePermanentMailboxes(env, 'owner');
  const row = env.DB.database.prepare('SELECT permanent FROM temp_mailboxes WHERE address = ?').get('ha-1@loginscout.com');
  assert.equal(row.permanent, 0);
});

test('new permanent mailbox receives inbound mail and is inaccessible via temp-mail actions', async () => {
  const env = await fixture();
  env.MAIL_INGEST_SECRET = 'test-secret';
  const box = await createPermanentMailbox(env, { localPart: 'test-permanent', userId: 'owner' });
  const ingest = await ingestMail({
    env,
    request: new Request('https://example.test/api/mail/ingest', {
      method: 'POST',
      headers: { authorization: 'Bearer test-secret', 'content-type': 'application/json' },
      body: JSON.stringify({ to: box.address, from: 'sender@example.com', subject: 'Verification', text: 'Code 081631' })
    })
  });
  assert.equal(ingest.status, 200);
  const inbox = await loadPermanentInbox(env, box.address);
  assert.equal(inbox.messages.length, 1);
  assert.equal(inbox.messages[0].code, '081631');

  async function tempAction(action, extra = {}) {
    return tempMail({
      env,
      request: new Request('https://example.test/api/mail/temp', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, username: 'owner', authHash: AUTH_HASH, ...extra })
      })
    });
  }
  const listed = await tempAction('list');
  assert.equal(listed.status, 200);
  assert.deepEqual((await listed.json()).mailboxes.map((mailbox) => mailbox.address), ['ha-1@loginscout.com']);
  assert.equal((await tempAction('delete', { address: box.address })).status, 404);
  assert.equal((await tempAction('delete-message', { messageId: inbox.messages[0].id })).status, 404);
  assert.equal((await loadPermanentInbox(env, box.address)).messages.length, 1);
});

test('admin mailbox mutations reject unauthenticated requests', async () => {
  const env = await fixture();
  for (const action of ['createPermanentMailbox', 'deletePermanentMailbox']) {
    const response = await adminRequest({
      env,
      request: new Request('https://example.test/api/admin', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, localPart: 'new', userId: 'owner', address: 'support@loginscout.com' })
      })
    });
    assert.equal(response.status, 401);
  }
  assert.equal(env.DB.database.prepare('SELECT COUNT(*) AS n FROM temp_mailboxes').get().n, 3);
});

test('missing permanent inbox returns 404 JSON instead of an unhandled rejection', async () => {
  const env = await fixture();
  env.SESSION_SECRET = 'test-secret';
  env.ADMIN_EMAILS = 'owner@loginscout.com';
  const cookie = await createSessionCookie('owner@loginscout.com', env.SESSION_SECRET);
  const response = await adminRequest({
    env,
    request: new Request('https://example.test/api/admin', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: `av_session=${encodeURIComponent(cookie)}`
      },
      body: JSON.stringify({ action: 'permanentInbox', address: 'missing@loginscout.com' })
    })
  });
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: 'Inbox not found.' });
  assert.match(response.headers.get('cache-control') || '', /private/);
  assert.match(response.headers.get('cache-control') || '', /no-store/);
});

test('mailbox appearance saves a logo and name, validates input, and is removed with the mailbox', async () => {
  const env = await fixture();
  await updateMailboxAppearance(env, 'admin@example.com', { address: 'support@loginscout.com', label: 'Help desk', icon: 'lifebuoy', color: 'amber' });
  let list = await listPermanentMailboxes(env);
  const support = list.find((box) => box.address === 'support@loginscout.com');
  assert.equal(support.label, 'Help desk');
  assert.deepEqual(support.appearance, { icon: 'lifebuoy', color: 'amber', image: '' });
  assert.equal(list.find((box) => box.address === 'main@loginscout.com').appearance, null);

  const image = 'data:image/png;base64,iVBORw0KGgo=';
  await updateMailboxAppearance(env, 'admin@example.com', { address: 'support@loginscout.com', image });
  list = await listPermanentMailboxes(env);
  assert.equal(list.find((box) => box.address === 'support@loginscout.com').appearance.image, image);
  assert.equal(list.find((box) => box.address === 'support@loginscout.com').label, 'Help desk', 'omitting label keeps the name');

  await assert.rejects(() => updateMailboxAppearance(env, 'a', { address: 'support@loginscout.com', icon: 'skull' }), /listed icons/);
  await assert.rejects(() => updateMailboxAppearance(env, 'a', { address: 'support@loginscout.com', color: 'red; x' }), /listed colours/);
  await assert.rejects(() => updateMailboxAppearance(env, 'a', { address: 'support@loginscout.com', image: 'javascript:alert(1)' }), /PNG, JPG or WebP/);
  await assert.rejects(() => updateMailboxAppearance(env, 'a', { address: 'support@loginscout.com', image: 'data:image/svg+xml;base64,PHN2Zz4=' }), /PNG, JPG or WebP/);
  await assert.rejects(() => updateMailboxAppearance(env, 'a', { address: 'ha-1@loginscout.com', icon: 'mail' }), /not found/);

  await deletePermanentMailbox(env, 'support@loginscout.com');
  const left = env.DB.database.prepare("SELECT COUNT(*) AS n FROM admin_mailbox_appearance WHERE address = 'support@loginscout.com'").get();
  assert.equal(left.n, 0);
});
