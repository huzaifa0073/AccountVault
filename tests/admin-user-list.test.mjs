import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { setUserArchive } from '../functions/_shared/admin-user-list.js';
import { listUsers, onRequestPost } from '../functions/api/admin.js';

function fixture() {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT, created_at TEXT, updated_at TEXT);
    INSERT INTO vault_users VALUES ('alt1','secret','2026-09-01','2026-09-01'),('alt2','secret','2026-09-02','2026-09-02');
    CREATE TABLE vault_subscriptions (user_id TEXT, plan TEXT, status TEXT, stripe_customer_id TEXT, stripe_subscription_id TEXT, current_period_end TEXT, cancel_at_period_end INTEGER, updated_at TEXT);
    INSERT INTO vault_subscriptions VALUES ('alt1','premium','active','customer','subscription',NULL,0,NULL);
    CREATE TABLE vault_usage (user_id TEXT, account_count INTEGER);
    INSERT INTO vault_usage VALUES ('alt1',3);
    CREATE TABLE burner_usage (user_id TEXT, period TEXT, buy_count INTEGER);
    CREATE TABLE temp_mailboxes (user_id TEXT);
    INSERT INTO temp_mailboxes VALUES ('alt1');`);
  const DB = { prepare(sql) { let args = []; return {
    bind(...values) { args = values; return this; },
    async first() { return db.prepare(sql).get(...args); },
    async all() { return { results: db.prepare(sql).all(...args) }; },
    async run() { return db.prepare(sql).run(...args); }
  }; }, async batch(statements) {
    db.exec('BEGIN');
    try { const result = []; for (const statement of statements) result.push(await statement.run()); db.exec('COMMIT'); return result; }
    catch(error) { db.exec('ROLLBACK'); throw error; }
  }};
  return { DB, db };
}

test('bulk archive persists, excludes default list and restores without touching owned data', async () => {
  const env = fixture();
  await setUserArchive(env, {email:'admin@example.com'}, { userIds:['alt1','alt2'], archived:true });
  assert.equal((await listUsers(env)).total,0);
  assert.equal((await listUsers(env,{view:'archived'})).total,2);
  assert.equal((await listUsers(env,{view:'all'})).total,2);
  assert.equal(env.db.prepare('SELECT auth_hash FROM vault_users WHERE username = ?').get('alt1').auth_hash,'secret');
  assert.equal(env.db.prepare('SELECT account_count FROM vault_usage').get().account_count,3);
  assert.equal(env.db.prepare('SELECT COUNT(*) AS n FROM temp_mailboxes').get().n,1);
  assert.equal(env.db.prepare('SELECT stripe_subscription_id FROM vault_subscriptions').get().stripe_subscription_id,'subscription');
  assert.equal(env.db.prepare('SELECT archived_by FROM admin_user_archive').get().archived_by,'admin@example.com');
  await setUserArchive(env, {email:'admin@example.com'}, {userIds:['alt1'],archived:false});
  assert.equal((await listUsers(env)).users[0].userId,'alt1');
});

test('search, plan filters and pagination remain scoped to requested view',async()=>{
  const env=fixture();
  assert.equal((await listUsers(env,{query:'alt1',planFilter:'premium'})).total,1);
  assert.equal((await listUsers(env,{planFilter:'free'})).users[0].userId,'alt2');
  assert.equal((await listUsers(env,{limit:1,offset:1})).users[0].userId,'alt1');
  assert.equal((await listUsers(env,{limit:1})).total,2);
});

test('invalid bulk requests never partially archive users',async()=>{
  const env=fixture();
  await assert.rejects(setUserArchive(env,{email:'admin'}, {userIds:['alt1','missing'],archived:true}),{status:404});
  assert.equal(env.db.prepare('SELECT COUNT(*) AS n FROM admin_user_archive').get().n,0);
  for(const input of [{userIds:[],archived:true},{userIds:['alt1'],archived:'true'},{userIds:Array(101).fill('alt1'),archived:true}]) {
    await assert.rejects(setUserArchive(env,{email:'admin'},input),{status:400});
  }
});

test('archive API rejects unauthenticated requests before touching storage',async()=>{
  const response=await onRequestPost({request:new Request('https://loginscout.com/api/admin',{method:'POST',body:JSON.stringify({action:'archiveUsers',userIds:['alt1'],archived:true})}),env:{DB:{prepare(){throw new Error('Must not access storage');}}}});
  assert.equal(response.status,401);
});
