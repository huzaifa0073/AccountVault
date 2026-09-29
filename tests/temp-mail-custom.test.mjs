import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createPermanentMailbox, deletePermanentMailbox } from '../functions/_shared/admin-ops.js';
import { getEntitlement } from '../functions/_shared/billing.js';
import {
  ensureTempMailTables,
  purgeExpiredTempMail,
  validateCustomLocalPart
} from '../functions/_shared/temp-mail.js';
import { onRequestPost } from '../functions/api/mail/temp.js';

class D1TestDatabase {
  constructor() {
    this.database = new DatabaseSync(':memory:');
  }

  prepare(sql) {
    const database = this.database;
    let values = [];
    return {
      bind(...nextValues) {
        values = nextValues;
        return this;
      },
      async first() {
        return database.prepare(sql).get(...values) || null;
      },
      async all() {
        return { results: database.prepare(sql).all(...values) };
      },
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

const AUTH_HASH = 'a'.repeat(64);

function testEnv(extra = {}) {
  return { DB: new D1TestDatabase(), ...extra };
}

function createUser(env, username) {
  const id = String(username).trim().toLowerCase();
  env.DB.database.exec(
    `CREATE TABLE IF NOT EXISTS vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
     INSERT OR REPLACE INTO vault_users (username, auth_hash) VALUES ('${id}', '${AUTH_HASH}');`
  );
  return id;
}

async function grantPremium(env, userId) {
  await getEntitlement(env, userId);
  const periodEnd = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30;
  env.DB.database
    .prepare(
      `INSERT INTO vault_subscriptions (
        user_id, stripe_customer_id, stripe_subscription_id, plan, status,
        current_period_end, cancel_at_period_end, updated_at
      ) VALUES (?, ?, ?, 'premium', 'active', ?, 0, ?)`
    )
    .run(userId, `cus_${userId}`, `sub_${userId}`, periodEnd, new Date().toISOString());
}

async function premiumUser(env, username) {
  const id = createUser(env, username);
  await grantPremium(env, id);
  return id;
}

async function call(env, { username, action, ...rest }) {
  const response = await onRequestPost({
    request: new Request('https://vault.example/api/mail/temp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, username, authHash: AUTH_HASH, ...rest })
    }),
    env
  });
  return { status: response.status, body: await response.json() };
}

test('custom local parts accept readable names and refuse reserved or malformed ones', () => {
  assert.deepEqual(validateCustomLocalPart('Steam.Main'), { localPart: 'steam.main' });
  assert.deepEqual(validateCustomLocalPart('ricky_2026'), { localPart: 'ricky_2026' });
  assert.deepEqual(validateCustomLocalPart('game-alt@loginscout.com'), { localPart: 'game-alt' });

  for (const bad of ['ab', 'a'.repeat(33), '.steam', 'steam.', 'st..eam', 'st eam', 'stéam', 'st+eam']) {
    assert.ok(validateCustomLocalPart(bad).error, bad);
  }
  for (const reserved of ['support', 'admin', 'noreply', 'postmaster', 'main', 'huz', 'my-loginscout']) {
    assert.match(validateCustomLocalPart(reserved).error, /reserved/, reserved);
  }
  assert.match(validateCustomLocalPart('vip', { PERMANENT_MAILBOX_LOCALS: 'vip' }).error, /reserved/);
});

test('Premium users create a custom address that can be permanent and pinned', async () => {
  const env = testEnv();
  const username = await premiumUser(env, 'custom-owner');

  const random = await call(env, { username, action: 'create' });
  assert.equal(random.status, 200);

  const created = await call(env, {
    username,
    action: 'create',
    localPart: 'Steam.Main',
    keep: true,
    pinned: true
  });
  assert.equal(created.status, 200);
  assert.equal(created.body.mailbox.address, 'steam.main@loginscout.com');
  assert.equal(created.body.mailbox.kept, true);
  assert.equal(created.body.mailbox.pinned, true);
  assert.equal(created.body.mailbox.custom, true);
  assert.equal(created.body.mailbox.active, true);

  const listed = await call(env, { username, action: 'list' });
  assert.equal(listed.body.mailboxes[0].address, 'steam.main@loginscout.com');
  assert.equal(listed.body.mailbox.address, 'steam.main@loginscout.com');
  assert.equal(listed.body.mailboxes.filter((box) => box.active).length, 1);
});

test('custom addresses stay temporary unless kept', async () => {
  const env = testEnv();
  const username = await premiumUser(env, 'short-lived');

  const created = await call(env, { username, action: 'create', localPart: 'quick-signup' });
  assert.equal(created.status, 200);
  assert.equal(created.body.mailbox.kept, false);
  assert.equal(created.body.mailbox.pinned, false);
  const ttl = Date.parse(created.body.mailbox.expiresAt) - Date.now();
  assert.ok(ttl > 0 && ttl <= 1000 * 60 * 60 * 24);
});

test('Free users cannot create, check, or pin custom addresses', async () => {
  const env = testEnv();
  const username = createUser(env, 'free-user');

  for (const payload of [
    { action: 'create', localPart: 'freebie' },
    { action: 'check-address', localPart: 'freebie' },
    { action: 'pin', address: 'freebie@loginscout.com', pinned: true }
  ]) {
    const result = await call(env, { username, ...payload });
    assert.equal(result.status, 403, payload.action);
    assert.equal(result.body.code, 'premium_required');
  }
  const row = env.DB.database.prepare('SELECT COUNT(*) AS n FROM temp_mailboxes').get();
  assert.equal(row.n, 0);
});

test('check-address reports available, taken, yours, and invalid names', async () => {
  const env = testEnv();
  const owner = await premiumUser(env, 'first-owner');
  const other = await premiumUser(env, 'second-owner');

  const free = await call(env, { username: owner, action: 'check-address', localPart: 'raid-team' });
  assert.equal(free.status, 200);
  assert.equal(free.body.available, true);
  assert.equal(free.body.address, 'raid-team@loginscout.com');

  await call(env, { username: owner, action: 'create', localPart: 'raid-team' });

  const mine = await call(env, { username: owner, action: 'check-address', localPart: 'raid-team' });
  assert.equal(mine.body.available, false);
  assert.equal(mine.body.yours, true);

  const theirs = await call(env, { username: other, action: 'check-address', localPart: 'raid-team' });
  assert.equal(theirs.body.available, false);
  assert.equal(theirs.body.yours, false);
  assert.equal(theirs.body.code, 'address_taken');

  const invalid = await call(env, { username: other, action: 'check-address', localPart: 'x' });
  assert.equal(invalid.body.available, false);
  assert.equal(invalid.body.code, 'invalid_address');

  const taken = await call(env, { username: other, action: 'create', localPart: 'raid-team' });
  assert.equal(taken.status, 409);
  assert.equal(taken.body.code, 'address_taken');
});

test('a deleted address stays reserved for its owner and nobody else', async () => {
  const env = testEnv();
  const owner = await premiumUser(env, 'original');
  const other = await premiumUser(env, 'bank');

  await call(env, { username: owner, action: 'create', localPart: 'bank-resets', keep: true });
  const removed = await call(env, { username: owner, action: 'delete', address: 'bank-resets@loginscout.com' });
  assert.equal(removed.status, 200);

  const check = await call(env, { username: other, action: 'check-address', localPart: 'bank-resets' });
  assert.equal(check.body.available, false);
  const stolen = await call(env, { username: other, action: 'create', localPart: 'bank-resets' });
  assert.equal(stolen.status, 409);
  // "bank-resets" starts with the user id "bank", which claim otherwise trusts.
  const claimed = await call(env, { username: other, action: 'claim', address: 'bank-resets@loginscout.com' });
  assert.equal(claimed.status, 403);
  assert.equal(claimed.body.code, 'inbox_owned');

  const reopened = await call(env, { username: owner, action: 'claim', address: 'bank-resets@loginscout.com' });
  assert.equal(reopened.status, 200);
  assert.equal(reopened.body.mailbox.address, 'bank-resets@loginscout.com');
});

test('expired temp inboxes are reserved for their owner and skipped by the allocator', async () => {
  const env = testEnv();
  const owner = await premiumUser(env, 'expired-owner');
  await ensureTempMailTables(env);

  const past = new Date(Date.now() - 1000).toISOString();
  env.DB.database
    .prepare(
      `INSERT INTO temp_mailboxes (address, user_id, local_part, created_at, expires_at, is_active, kept, label)
       VALUES (?, ?, ?, ?, ?, 0, 0, '')`
    )
    .run('eo-1@loginscout.com', owner, 'eo-1', past, past);
  await purgeExpiredTempMail(env);

  const reserved = env.DB.database
    .prepare('SELECT user_id FROM temp_mail_released WHERE address = ?')
    .get('eo-1@loginscout.com');
  assert.equal(reserved?.user_id, owner);

  // Another user with the same initials must not be handed the owner's old address.
  const other = await premiumUser(env, 'eo-other');
  const minted = await call(env, { username: other, action: 'create', displayName: 'Eve Other' });
  assert.equal(minted.status, 200);
  assert.notEqual(minted.body.mailbox.address, 'eo-1@loginscout.com');
});

test('pinning moves an inbox to the top and unpinning restores the order', async () => {
  const env = testEnv();
  const username = await premiumUser(env, 'pinner');

  const first = await call(env, { username, action: 'create' });
  await call(env, { username, action: 'create' });
  const firstAddress = first.body.mailbox.address;

  const pinned = await call(env, { username, action: 'pin', address: firstAddress, pinned: true });
  assert.equal(pinned.status, 200);
  assert.equal(pinned.body.pinned, true);
  assert.equal(pinned.body.mailboxes[0].address, firstAddress);
  assert.equal(pinned.body.mailboxes[0].pinned, true);

  const unpinned = await call(env, { username, action: 'pin', address: firstAddress, pinned: false });
  assert.equal(unpinned.body.pinned, false);
  assert.notEqual(unpinned.body.mailboxes[0].address, firstAddress);

  const missing = await call(env, { username, action: 'pin', address: 'nope@loginscout.com' });
  assert.equal(missing.status, 404);
});

test('custom addresses are capped per user', async () => {
  const env = testEnv({ TEMP_MAIL_CUSTOM_LIMIT: '1' });
  const username = await premiumUser(env, 'hoarder');

  assert.equal((await call(env, { username, action: 'create', localPart: 'one-name' })).status, 200);
  const second = await call(env, { username, action: 'create', localPart: 'two-name' });
  assert.equal(second.status, 409);
  assert.equal(second.body.code, 'custom_limit');
  // Random inboxes are not counted against the custom cap.
  assert.equal((await call(env, { username, action: 'create' })).status, 200);
});

test('system address shapes and separator tricks cannot be picked as custom names', () => {
  for (const blocked of ['vault4302', 'steam1234', 'kf-3', 'user-12', 'scout-k3v9q2xa']) {
    assert.match(validateCustomLocalPart(blocked).error, /automatic LoginScout addresses/, blocked);
  }
  for (const reserved of ['sup.port', 'no-reply', 'no_reply', 'hello', 'h.e.l.l.o', 'login.scout']) {
    assert.match(validateCustomLocalPart(reserved).error, /reserved/, reserved);
  }
  for (const fine of ['steam_2024', 'steam.1234', 'player-two', 'kf-alt']) {
    assert.deepEqual(validateCustomLocalPart(fine), { localPart: fine }, fine);
  }
});

test('look-alikes of another user\'s address are refused, even after they delete it', async () => {
  const env = testEnv();
  const owner = await premiumUser(env, 'kim-owner');
  const other = await premiumUser(env, 'someone-else');

  assert.equal((await call(env, { username: owner, action: 'create', localPart: 'kim.arroach' })).status, 200);
  for (const lookalike of ['kimarroach', 'kim-arroach', 'kim_arroach', 'ki.m.arroach']) {
    const check = await call(env, { username: other, action: 'check-address', localPart: lookalike });
    assert.equal(check.body.available, false, lookalike);
    assert.match(check.body.error, /too close/);
    assert.equal((await call(env, { username: other, action: 'create', localPart: lookalike })).status, 409);
  }
  // Your own variations are fine.
  const own = await call(env, { username: owner, action: 'check-address', localPart: 'kim_arroach' });
  assert.equal(own.body.available, true);

  await call(env, { username: owner, action: 'delete', address: 'kim.arroach@loginscout.com' });
  const afterDelete = await call(env, { username: other, action: 'check-address', localPart: 'kimarroach' });
  assert.equal(afterDelete.body.available, false);
});

test('an address that still holds another user\'s mail cannot be created', async () => {
  const env = testEnv();
  const owner = await premiumUser(env, 'mail-holder');
  const other = await premiumUser(env, 'newcomer');
  await ensureTempMailTables(env);
  env.DB.database
    .prepare(
      `INSERT INTO temp_mail_messages (id, address, user_id, from_addr, subject, body_text, received_at)
       VALUES ('orphan-1', 'orphan-box@loginscout.com', ?, 'a@b.co', 'Reset', 'Your code 482913', ?)`
    )
    .run(owner, new Date().toISOString());

  const result = await call(env, { username: other, action: 'create', localPart: 'orphan-box' });
  assert.equal(result.status, 409);
  assert.equal(result.body.code, 'address_taken');
});

test('Reopen cannot be used to take reserved, fake-generated, or look-alike addresses', async () => {
  const env = testEnv();
  const support = await premiumUser(env, 'support');
  const reserved = await call(env, { username: support, action: 'claim', address: 'support@loginscout.com' });
  assert.equal(reserved.status, 403);
  assert.equal(reserved.body.code, 'address_reserved');

  // Addresses the old generator made up (and people saved in their vaults) stay unclaimable.
  const steam = await premiumUser(env, 'steam');
  const fake = await call(env, { username: steam, action: 'claim', address: 'steam4821@loginscout.com' });
  assert.equal(fake.status, 403);
  assert.equal(fake.body.code, 'invalid_address');

  const owner = await premiumUser(env, 'kim-owner');
  await call(env, { username: owner, action: 'create', localPart: 'kim.arroach', keep: true });
  const kim = await premiumUser(env, 'kim');
  const lookalike = await call(env, { username: kim, action: 'claim', address: 'kimarroach@loginscout.com' });
  assert.equal(lookalike.status, 403);
  assert.equal(lookalike.body.code, 'inbox_owned');

  const count = env.DB.database
    .prepare(`SELECT COUNT(*) AS n FROM temp_mailboxes WHERE user_id IN ('support', 'steam', 'kim')`)
    .get();
  assert.equal(count.n, 0);
});

test('random addresses skip look-alikes of other users\' custom names', async () => {
  const env = testEnv();
  const custom = await premiumUser(env, 'custom-maker');
  await call(env, { username: custom, action: 'create', localPart: 'eo_1', keep: true });

  const other = await premiumUser(env, 'eo-person');
  const minted = await call(env, { username: other, action: 'create', displayName: 'Eve Other' });
  assert.equal(minted.status, 200);
  assert.equal(minted.body.mailbox.address, 'eo-2@loginscout.com');
});

test('admin permanent mailboxes respect user addresses and stay reserved after deletion', async () => {
  const env = testEnv();
  const user = await premiumUser(env, 'regular-user');
  const admin = createUser(env, 'site-admin');
  await call(env, { username: user, action: 'create', localPart: 'raid.lead', keep: true });

  await assert.rejects(
    () => createPermanentMailbox(env, { localPart: 'raidlead', displayName: 'Raid', userId: admin }),
    /too close/
  );
  await call(env, { username: user, action: 'delete', address: 'raid.lead@loginscout.com' });
  await assert.rejects(
    () => createPermanentMailbox(env, { localPart: 'raid.lead', displayName: 'Raid', userId: admin }),
    /taken/
  );

  const box = await createPermanentMailbox(env, { localPart: 'press-desk', displayName: 'Press', userId: admin });
  await deletePermanentMailbox(env, box.address);
  const reclaim = await call(env, { username: user, action: 'create', localPart: 'press-desk' });
  assert.equal(reclaim.status, 409);
});

test('the account form only offers real inboxes, never a made-up @loginscout.com address', () => {
  const form = readFileSync(
    new URL('../src/lib/redesign/panels/AccountFormPanel.svelte', import.meta.url),
    'utf8'
  );
  assert.doesNotMatch(form, /generateEmail/);
  const button = form.slice(form.indexOf('{#if paidPlan}'), form.indexOf('{/if}', form.indexOf('{#if paidPlan}')));
  assert.match(button, /on:click=\{generateTempAddress\}/);
  const generate = form.slice(form.indexOf('function generateTempAddress'), form.indexOf('function createFromSetup'));
  assert.match(generate, /provisionTempMail\(\)/);
});
