import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { readSession } from '../functions/_shared/auth.js';
import {
  CODE_MAX_ATTEMPTS,
  CODE_SENDS_PER_HOUR,
  passwordEmailProblem,
  sendEmailCode,
  signInWithPassword,
  verifyEmailCode
} from '../functions/_shared/password-auth.js';
import { onRequestPost as passwordPost } from '../functions/api/auth/password.js';

class D1TestDatabase {
  constructor() {
    this.database = new DatabaseSync(':memory:');
  }
  prepare(sql) {
    const database = this.database;
    let values = [];
    return {
      bind(...next) {
        values = next;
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
    const results = [];
    for (const statement of statements) results.push(await statement.run());
    return results;
  }
}

const SITE = 'https://loginscout.com';
let ipCounter = 0;

function setup() {
  return { DB: new D1TestDatabase(), SESSION_SECRET: 'password-test-secret', ADMIN_EMAILS: 'boss@gmail.com' };
}

function request(ip = `198.51.100.${(ipCounter += 1) % 250}`) {
  return new Request(`${SITE}/api/auth/password`, { method: 'POST', headers: { 'cf-connecting-ip': ip, origin: SITE } });
}

async function codeFor(env, email, req = request()) {
  const sent = [];
  await sendEmailCode(env, req, { email, deliver: async (_env, message) => sent.push(message) });
  assert.equal(sent.length, 1);
  const match = sent[0].text.match(/code is (\d{6})/);
  assert.ok(match, 'the email carries a 6-digit code');
  assert.deepEqual(sent[0].to, [email.trim().toLowerCase()]);
  assert.match(sent[0].from, /@loginscout\.com>$/);
  return match[1];
}

test('a password is only set after the emailed code proves the inbox', async () => {
  const env = setup();
  const code = await codeFor(env, ' Owl@Example.com ');
  const stored = await env.DB.prepare('SELECT code_hash FROM email_codes WHERE email = ?').bind('owl@example.com').first();
  assert.ok(stored.code_hash && !stored.code_hash.includes(code), 'only a hash of the code is stored');

  await assert.rejects(
    () => verifyEmailCode(env, request(), { email: 'owl@example.com', code, password: 'short' }),
    (error) => error.code === 'weak_password'
  );
  const wrong = code === '000000' ? '111111' : '000000';
  await assert.rejects(
    () => verifyEmailCode(env, request(), { email: 'owl@example.com', code: wrong, password: 'correct horse 1' }),
    (error) => error.code === 'code_mismatch'
  );
  const result = await verifyEmailCode(env, request(), { email: 'owl@example.com', code: ` ${code.slice(0, 3)} ${code.slice(3)} `, password: 'correct horse 1' });
  assert.equal(result.email, 'owl@example.com');
  const session = await readSession(
    new Request(SITE, { headers: { cookie: `av_session=${encodeURIComponent(result.session)}` } }),
    env
  );
  assert.equal(session.email, 'owl@example.com');
  assert.equal(session.provider, 'email');

  const user = await env.DB.prepare('SELECT salt, hash FROM password_users WHERE email = ?').bind('owl@example.com').first();
  assert.ok(user.salt && user.hash);
  assert.equal(user.hash.includes('correct horse'), false, 'the password itself is never stored');

  await assert.rejects(
    () => verifyEmailCode(env, request(), { email: 'owl@example.com', code, password: 'correct horse 1' }),
    (error) => error.code === 'code_expired',
    'a code works once'
  );
});

test('a code stops working after too many wrong tries or when it expires', async () => {
  const env = setup();
  const code = await codeFor(env, 'tries@example.com');
  const wrong = code === '000000' ? '111111' : '000000';
  for (let i = 0; i < CODE_MAX_ATTEMPTS; i += 1) {
    await assert.rejects(() => verifyEmailCode(env, request(), { email: 'tries@example.com', code: wrong, password: 'long enough 1' }));
  }
  await assert.rejects(
    () => verifyEmailCode(env, request(), { email: 'tries@example.com', code, password: 'long enough 1' }),
    (error) => error.code === 'code_expired'
  );

  const late = await codeFor(env, 'late@example.com');
  await assert.rejects(
    () => verifyEmailCode(env, request(), { email: 'late@example.com', code: late, password: 'long enough 1', now: Date.now() + 11 * 60 * 1000 }),
    (error) => error.code === 'code_expired'
  );
});

test('sign in checks the password and never says which part was wrong', async () => {
  const env = setup();
  const code = await codeFor(env, 'login@example.com');
  await verifyEmailCode(env, request(), { email: 'login@example.com', code, password: 'Hunter#2049x' });

  const ok = await signInWithPassword(env, request(), { email: 'LOGIN@example.com', password: 'Hunter#2049x' });
  assert.equal(ok.email, 'login@example.com');
  await assert.rejects(
    () => signInWithPassword(env, request(), { email: 'login@example.com', password: 'hunter#2049x' }),
    (error) => error.status === 401 && /don't match/.test(error.message),
    'passwords are case-sensitive'
  );
  await assert.rejects(
    () => signInWithPassword(env, request(), { email: 'nobody@example.com', password: 'Hunter#2049x' }),
    (error) => error.status === 401 && /don't match/.test(error.message),
    'an unknown email gets the same answer'
  );
});

test('too many wrong passwords lock sign-in, and a reset with a code unlocks it', async () => {
  const env = setup();
  const code = await codeFor(env, 'lock@example.com');
  await verifyEmailCode(env, request(), { email: 'lock@example.com', code, password: 'first password' });

  const ip = '203.0.113.77';
  let locked = false;
  for (let i = 0; i < 8 && !locked; i += 1) {
    try {
      await signInWithPassword(env, request(ip), { email: 'lock@example.com', password: `wrong guess ${i}` });
    } catch (error) {
      locked = error.code === 'locked';
    }
  }
  assert.ok(locked, 'repeated wrong passwords from one network lock it');
  await assert.rejects(
    () => signInWithPassword(env, request(ip), { email: 'lock@example.com', password: 'first password' }),
    (error) => error.code === 'locked',
    'even the right password waits while locked'
  );

  const reset = await codeFor(env, 'lock@example.com');
  await verifyEmailCode(env, request(ip), { email: 'lock@example.com', code: reset, password: 'second password' });
  const after = await signInWithPassword(env, request(ip), { email: 'lock@example.com', password: 'second password' });
  assert.equal(after.email, 'lock@example.com');
  await assert.rejects(() => signInWithPassword(env, request(), { email: 'lock@example.com', password: 'first password' }));
});

test('LoginScout inboxes and admin addresses cannot use a password', async () => {
  const env = setup();
  assert.match(passwordEmailProblem(env, 'owl7@loginscout.com'), /LoginScout inboxes/);
  assert.match(passwordEmailProblem(env, 'a@mail.privatesolution.org'), /LoginScout inboxes/);
  assert.match(passwordEmailProblem(env, 'boss@gmail.com'), /Google/);
  assert.match(passwordEmailProblem(env, 'boss'), /valid email/);
  assert.equal(passwordEmailProblem(env, 'me@my-own-domain.dev'), '');
  await assert.rejects(
    () => sendEmailCode(env, request(), { email: 'owl7@loginscout.com', deliver: async () => assert.fail('no email is sent') }),
    (error) => error.code === 'invalid_email'
  );
});

test('code emails are limited per address and per network', async () => {
  const env = setup();
  const deliver = async () => {};
  for (let i = 0; i < CODE_SENDS_PER_HOUR.email; i += 1) {
    await sendEmailCode(env, request(), { email: 'spam@example.com', deliver });
  }
  await assert.rejects(
    () => sendEmailCode(env, request(), { email: 'spam@example.com', deliver }),
    (error) => error.status === 429
  );
  const ip = '192.0.2.50';
  for (let i = 0; i < CODE_SENDS_PER_HOUR.ip; i += 1) {
    await sendEmailCode(env, request(ip), { email: `n${i}@example.com`, deliver });
  }
  await assert.rejects(() => sendEmailCode(env, request(ip), { email: 'one-more@example.com', deliver }), (error) => error.status === 429);
});

test('the endpoint signs in with a cookie, and only from LoginScout pages', async () => {
  const env = setup();
  const code = await codeFor(env, 'endpoint@example.com');
  await verifyEmailCode(env, request(), { email: 'endpoint@example.com', code, password: 'endpoint pass 1' });

  const call = (body, origin = SITE) =>
    passwordPost({
      env,
      request: new Request(`${SITE}/api/auth/password`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin, 'cf-connecting-ip': '198.18.0.9' },
        body: JSON.stringify(body)
      })
    });

  let response = await call({ action: 'login', email: 'endpoint@example.com', password: 'endpoint pass 1' });
  assert.equal(response.status, 200);
  const cookies = response.headers.getSetCookie();
  assert.ok(cookies.some((cookie) => cookie.startsWith('av_session=') && /HttpOnly; Secure; SameSite=Lax/.test(cookie)));
  assert.ok(cookies.some((cookie) => cookie.startsWith('av_admin=;')), 'an admin login ends');
  assert.deepEqual(await response.json(), { ok: true, email: 'endpoint@example.com' });

  response = await call({ action: 'login', email: 'endpoint@example.com', password: 'nope nope 1' });
  assert.equal(response.status, 401);
  assert.equal(response.headers.getSetCookie().length, 0);

  response = await call({ action: 'login', email: 'endpoint@example.com', password: 'endpoint pass 1' }, 'https://evil.example');
  assert.equal(response.status, 403);

  response = await call({ action: 'code', email: 'owl7@loginscout.com' });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /LoginScout inboxes/);
});

test('deleting an account removes its password and pending codes', () => {
  const deletion = readFileSync(new URL('../functions/_shared/account-deletion.js', import.meta.url), 'utf8');
  assert.match(deletion, /byUser\('password_users', 'email'\)/);
  assert.match(deletion, /byUser\('email_codes', 'email'\)/);
  assert.match(deletion, /'pw:user:' \|\| \?1/);
});
