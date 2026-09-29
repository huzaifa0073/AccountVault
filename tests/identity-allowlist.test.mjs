import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { isAdminIdentity } from '../functions/_shared/admin.js';
import { isOwnerIdentity } from '../functions/_shared/admin-ops.js';
import { identityMatchesAllowlist, parseAllowlist } from '../functions/_shared/auth.js';
import { getEntitlement } from '../functions/_shared/billing.js';
import { isPrivateNumberAllowlisted } from '../functions/_shared/phone-line.js';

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
    const results = [];
    for (const statement of statements) results.push(await statement.run());
    return results;
  }
}

test('bare allowlist entries match the username and that Gmail address only', () => {
  const list = parseAllowlist(' Hatchenberg , vip@example.com ,, ');
  assert.deepEqual([...list], ['hatchenberg', 'vip@example.com']);

  // Exact matches, case-insensitive
  assert.equal(identityMatchesAllowlist(list, 'hatchenberg'), true);
  assert.equal(identityMatchesAllowlist(list, ' HATCHENBERG '), true);
  assert.equal(identityMatchesAllowlist(list, 'VIP@example.com'), true);

  // A bare name also covers the Gmail account with that name
  assert.equal(identityMatchesAllowlist(list, 'hatchenberg@gmail.com'), true);
  assert.equal(identityMatchesAllowlist(list, 'Hatchenberg@GoogleMail.com'), true);

  // ...but never the same name on any other domain
  for (const id of [
    'hatchenberg@attacker.test',
    'hatchenberg@gmail.com.attacker.test',
    'hatchenberg@sub.gmail.com',
    'x@hatchenberg@gmail.com',
    'vip@gmail.com',
    '@gmail.com',
    'hatchenberg2',
    ''
  ]) {
    assert.equal(identityMatchesAllowlist(list, id), false, id);
  }
  assert.equal(identityMatchesAllowlist(new Set(), 'hatchenberg'), false);
  assert.equal(identityMatchesAllowlist(null, 'hatchenberg'), false);
  assert.equal(identityMatchesAllowlist(list, undefined), false);
});

test('admin and owner checks use the strict matching', () => {
  const env = { ADMIN_EMAILS: 'boss@company.test,huz', OWNER_EMAILS: 'founder' };
  assert.equal(isAdminIdentity(env, 'boss@company.test'), true);
  assert.equal(isAdminIdentity(env, 'huz@gmail.com'), true);
  assert.equal(isAdminIdentity(env, 'huz@evil.test'), false);
  assert.equal(isAdminIdentity(env, 'boss@evil.test'), false);
  assert.equal(isOwnerIdentity(env, 'founder@gmail.com'), true);
  assert.equal(isOwnerIdentity(env, 'founder@evil.test'), false);
});

test('private-number allowlist uses the strict matching', () => {
  const env = { PRIVATE_NUMBER_ALLOWLIST: 'tester, qa@company.test' };
  assert.equal(isPrivateNumberAllowlisted(env, 'tester'), true);
  assert.equal(isPrivateNumberAllowlisted(env, 'tester@gmail.com'), true);
  assert.equal(isPrivateNumberAllowlisted(env, 'qa@company.test'), true);
  assert.equal(isPrivateNumberAllowlisted(env, 'tester@evil.test'), false);
  assert.equal(isPrivateNumberAllowlisted({}, 'tester'), false);
});

test('complimentary Premium allowlist uses the strict matching', async () => {
  const env = { DB: new D1TestDatabase(), FREE_PREMIUM_ALLOWLIST: 'hatchenberg' };
  assert.equal((await getEntitlement(env, 'hatchenberg')).plan, 'premium');
  assert.equal((await getEntitlement(env, 'hatchenberg@gmail.com')).plan, 'premium');
  assert.equal((await getEntitlement(env, 'hatchenberg@evil.test')).plan, 'free');
  assert.equal((await getEntitlement(env, 'someone-else')).plan, 'free');
});
