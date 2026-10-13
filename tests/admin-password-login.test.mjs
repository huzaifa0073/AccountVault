import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createSessionCookie, readSession } from '../functions/_shared/auth.js';
import { requireAdmin } from '../functions/_shared/admin.js';
import { ADMIN_LOGIN_LIMITS, generateAdminPassword, verifyAdminPassword } from '../functions/_shared/admin-password.js';
import { onRequestGet as adminGet, onRequestPost as adminPost } from '../functions/api/admin.js';
import { onRequestPost as adminLogin } from '../functions/api/auth/admin-login.js';
import { onRequestPost as logout } from '../functions/api/auth/logout.js';
import { onRequestGet as sessionGet } from '../functions/api/auth/session.js';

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

const SITE = 'https://loginscout.com';
const OWNER = 'owner@gmail.com';
let ipCounter = 0;

function setup() {
  return { DB: new D1TestDatabase(), SESSION_SECRET: 'test-secret', ADMIN_EMAILS: OWNER };
}

async function googleCookie(env, email = OWNER) {
  return `av_session=${encodeURIComponent(await createSessionCookie(email, env.SESSION_SECRET, { provider: 'google' }))}`;
}

async function admin(env, payload, cookie) {
  const response = await adminPost({
    env,
    request: new Request(`${SITE}/api/admin`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
      body: JSON.stringify(payload)
    })
  });
  return { status: response.status, data: await response.json() };
}

async function signIn(env, email, password, { ip = '203.0.113.9', origin = SITE } = {}) {
  const response = await adminLogin({
    env,
    request: new Request(`${SITE}/api/auth/admin-login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin, 'cf-connecting-ip': ip },
      body: JSON.stringify({ email, password })
    })
  });
  const setCookie = response.headers.get('set-cookie') || '';
  const value = setCookie.match(/^av_admin=([^;]*)/)?.[1] || '';
  return {
    status: response.status,
    data: await response.json(),
    setCookie,
    retryAfter: response.headers.get('retry-after'),
    cookie: value ? `av_admin=${value}` : ''
  };
}

async function me(env, cookie) {
  const response = await adminGet({ env, request: new Request(`${SITE}/api/admin`, { headers: cookie ? { cookie } : {} }) });
  return { status: response.status, data: await response.json() };
}

async function createLogin(env, fields = {}) {
  const res = await admin(env, { action: 'createAdminLogin', email: 'helper@example.com', label: 'Helper', expiresInDays: 7, ...fields }, await googleCookie(env));
  assert.equal(res.status, 200, JSON.stringify(res.data));
  return res.data;
}

test('generated passwords are long, random and easy to type', () => {
  const seen = new Set();
  for (let i = 0; i < 200; i += 1) {
    const password = generateAdminPassword();
    assert.match(password, /^[a-km-np-z2-9]{5}(-[a-km-np-z2-9]{5}){3}$/);
    seen.add(password);
  }
  assert.equal(seen.size, 200);
});

test('a Google admin creates a login; the password is shown once and never stored', async () => {
  const env = setup();
  const created = await createLogin(env);
  assert.equal(created.login.email, 'helper@example.com');
  assert.equal(created.login.label, 'Helper');
  assert.equal(created.login.createdBy, OWNER);
  assert.ok(created.login.expiresAt);
  assert.equal(created.replaced, false);
  const stored = JSON.stringify(env.DB.database.prepare('SELECT * FROM admin_password_logins').all());
  assert.ok(!stored.includes(created.password) && !stored.includes(created.password.replace(/-/g, '')), 'plaintext never stored');
  const listed = await admin(env, { action: 'listAdminLogins' }, await googleCookie(env));
  assert.equal(listed.data.logins.length, 1);
  assert.equal('hash' in listed.data.logins[0] || 'salt' in listed.data.logins[0], false);
  assert.equal(listed.data.logins[0].lastUsedAt, null);
});

test('sign-in sets a strict admin-only cookie that opens /api/admin but nothing else', async () => {
  const env = setup();
  const { password } = await createLogin(env);
  const res = await signIn(env, 'Helper@Example.com', password.toUpperCase().replace(/-/g, ' '));
  assert.equal(res.status, 200);
  assert.match(res.setCookie, /^av_admin=/);
  assert.match(res.setCookie, /HttpOnly/);
  assert.match(res.setCookie, /Secure/);
  assert.match(res.setCookie, /SameSite=Strict/);
  assert.match(res.setCookie, /Path=\/api;/);
  assert.doesNotMatch(res.setCookie, /Max-Age/, 'ends when the browser closes');
  const claims = JSON.parse(Buffer.from(decodeURIComponent(res.cookie.slice('av_admin='.length)).split('.')[0], 'base64url').toString());
  assert.ok(claims.exp > Date.now() && claims.exp - Date.now() <= 12 * 3600 * 1000, 'server-side 12-hour cap');

  const who = await me(env, res.cookie);
  assert.equal(who.status, 200);
  assert.equal(who.data.email, 'helper@example.com');
  assert.equal(who.data.delegated, true);
  assert.equal((await admin(env, { action: 'me' }, res.cookie)).data.delegated, true);

  // Not a customer session: the vault, billing and session endpoints don't see it.
  const request = new Request(`${SITE}/api/auth/session`, { headers: { cookie: res.cookie } });
  assert.equal(await readSession(request, env), null);
  assert.equal((await (await sessionGet({ env, request })).json()).authenticated, false);

  const used = env.DB.database.prepare('SELECT last_used_at FROM admin_password_logins').get();
  assert.ok(used.last_used_at);
});

test('an emergency login cannot create, reset, list or revoke logins', async () => {
  const env = setup();
  const { password, login } = await createLogin(env);
  const { cookie } = await signIn(env, 'helper@example.com', password);
  for (const payload of [
    { action: 'listAdminLogins' },
    { action: 'createAdminLogin', email: 'evil@example.com', expiresInDays: 0 },
    { action: 'createAdminLogin', email: 'helper@example.com', expiresInDays: 0 },
    { action: 'revokeAdminLogin', id: login.id }
  ]) {
    const res = await admin(env, payload, cookie);
    assert.equal(res.status, 403, payload.action);
  }
  assert.equal(env.DB.database.prepare('SELECT COUNT(*) AS n FROM admin_password_logins').get().n, 1);
});

test('wrong passwords and unknown emails get the same answer, then lock out', async () => {
  const env = setup();
  const { password } = await createLogin(env);
  const ip = `198.51.100.${++ipCounter}`;
  const unknown = await signIn(env, 'nobody@example.com', password, { ip: '192.0.2.1' });
  const wrong = await signIn(env, 'helper@example.com', 'aaaaa-bbbbb-ccccc-ddddd', { ip });
  assert.equal(unknown.status, 401);
  assert.equal(wrong.status, 401);
  assert.equal(unknown.data.error, wrong.data.error);
  for (let i = 1; i < ADMIN_LOGIN_LIMITS.pair - 1; i += 1) await signIn(env, 'helper@example.com', 'nope', { ip });
  const locking = await signIn(env, 'helper@example.com', 'nope', { ip });
  assert.equal(locking.status, 429);
  assert.equal(locking.retryAfter, '60');
  const rightButLocked = await signIn(env, 'helper@example.com', password, { ip });
  assert.equal(rightButLocked.status, 429, 'no guessing through the lock');
  assert.equal(rightButLocked.cookie, '');
  assert.equal((await signIn(env, 'helper@example.com', password, { ip: '198.51.100.250' })).status, 200, 'other networks unaffected');
});

test('revoking a login ends sessions that use it at once', async () => {
  const env = setup();
  const { password, login } = await createLogin(env);
  const { cookie } = await signIn(env, 'helper@example.com', password);
  assert.equal((await me(env, cookie)).status, 200);
  const revoked = await admin(env, { action: 'revokeAdminLogin', id: login.id }, await googleCookie(env));
  assert.equal(revoked.status, 200);
  assert.equal(revoked.data.logins.length, 0);
  assert.equal((await me(env, cookie)).status, 401);
  assert.equal((await signIn(env, 'helper@example.com', password)).status, 401);
  assert.equal((await admin(env, { action: 'revokeAdminLogin', id: login.id }, await googleCookie(env))).status, 404);
});

test('resetting a password signs out the old one everywhere', async () => {
  const env = setup();
  const first = await createLogin(env);
  const { cookie } = await signIn(env, 'helper@example.com', first.password);
  const second = await createLogin(env, { expiresInDays: 30 });
  assert.equal(second.replaced, true);
  assert.notEqual(second.password, first.password);
  assert.equal(second.login.id, first.login.id);
  assert.equal((await me(env, cookie)).status, 401, 'old session ends');
  assert.equal((await signIn(env, 'helper@example.com', first.password)).status, 401, 'old password fails');
  assert.equal((await signIn(env, 'helper@example.com', second.password)).status, 200);
});

test('expired logins stop working, and sessions never outlive the login', async () => {
  const env = setup();
  const { password } = await createLogin(env, { expiresInDays: 1 });
  const { cookie } = await signIn(env, 'helper@example.com', password);
  env.DB.database.prepare('UPDATE admin_password_logins SET expires_at = ?').run(new Date(Date.now() - 1000).toISOString());
  assert.equal((await me(env, cookie)).status, 401);
  assert.equal((await signIn(env, 'helper@example.com', password)).status, 401);
  const later = await verifyAdminPassword(env, { headers: new Headers() }, { email: 'helper@example.com', password });
  assert.equal(later.ok, false);
});

test('no-expiry logins work and keep the 12-hour session cap', async () => {
  const env = setup();
  const { password, login } = await createLogin(env, { expiresInDays: 0 });
  assert.equal(login.expiresAt, null);
  const res = await signIn(env, 'helper@example.com', password);
  assert.equal(res.status, 200);
  const claims = JSON.parse(Buffer.from(decodeURIComponent(res.cookie.slice('av_admin='.length)).split('.')[0], 'base64url').toString());
  assert.ok(Math.abs(claims.exp - (Date.now() + 12 * 3600 * 1000)) < 5000);
});

test('forged, tampered or cross-site attempts are rejected', async () => {
  const env = setup();
  const { password } = await createLogin(env);
  const { cookie } = await signIn(env, 'helper@example.com', password);
  const value = decodeURIComponent(cookie.slice('av_admin='.length));
  const [payload, signature] = value.split('.');
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
  const forgedPayload = Buffer.from(JSON.stringify({ ...claims, exp: claims.exp + 86_400_000 * 30 })).toString('base64url');
  assert.equal((await me(env, `av_admin=${encodeURIComponent(`${forgedPayload}.${signature}`)}`)).status, 401);
  // A customer session cookie value is not an admin cookie.
  const sessionValue = await createSessionCookie(OWNER, env.SESSION_SECRET);
  assert.equal((await me(env, `av_admin=${encodeURIComponent(sessionValue)}`)).status, 401);
  assert.equal((await signIn(env, 'helper@example.com', password, { origin: 'https://evil.example' })).status, 403);
  assert.equal(await requireAdmin(new Request(`${SITE}/api/admin`), env), null);
});

test('bad input is rejected with clear messages, not 500s', async () => {
  const env = setup();
  const google = await googleCookie(env);
  assert.equal((await admin(env, { action: 'createAdminLogin', email: 'not-an-email', expiresInDays: 7 }, google)).status, 400);
  assert.equal((await admin(env, { action: 'createAdminLogin', email: 'a@b.co', expiresInDays: 365 }, google)).status, 400);
  assert.equal((await signIn(env, '', '')).status, 400);
  const post = (body, headers = { origin: SITE }) =>
    adminLogin({ env, request: new Request(`${SITE}/api/auth/admin-login`, { method: 'POST', headers, body }) });
  assert.equal((await post('not json')).status, 400);
  assert.equal((await post('null')).status, 400, 'a null body is a 400, not a crash');
  assert.equal((await post('[]')).status, 400);
  assert.equal((await post(JSON.stringify({ email: ['a'], password: { x: 1 } }))).status, 400);
  assert.equal((await post('{}', {})).status, 403, 'no Origin header is refused');
  assert.equal((await post('{}', { origin: 'http://loginscout.com' })).status, 403, 'scheme must match');
  assert.equal((await post('{}', { origin: 'http://localhost:5173' })).status, 403, 'dev origins only on a local server');
  const noSecret = await adminLogin({ env: { DB: env.DB }, request: new Request(`${SITE}/api/auth/admin-login`, { method: 'POST', body: '{}' }) });
  assert.equal(noSecret.status, 503);
});

test('custom passwords of any length work, exactly as typed, and are never echoed back', async () => {
  const env = setup();
  const created = await createLogin(env, { email: 'desk@example.com', password: 'Cover-Desk 2026!' });
  assert.equal(created.custom, true);
  assert.equal(created.password, null, 'not sent back');
  const stored = JSON.stringify(env.DB.database.prepare('SELECT * FROM admin_password_logins').all());
  assert.ok(!stored.includes('Cover-Desk 2026!'));
  assert.equal(env.DB.database.prepare('SELECT kind FROM admin_password_logins').get().kind, 'custom');

  assert.equal((await signIn(env, 'desk@example.com', 'Cover-Desk 2026!')).status, 200);
  for (const near of ['cover-desk 2026!', 'Cover-Desk2026!', 'CoverDesk 2026!', 'Cover-Desk 2026! ']) {
    assert.equal((await signIn(env, 'desk@example.com', near, { ip: `192.0.2.${++ipCounter}` })).status, 401, near);
  }

  // Short passwords are allowed; a single character still has to match.
  await createLogin(env, { email: 'short@example.com', password: 'x9' });
  assert.equal((await signIn(env, 'short@example.com', 'x9')).status, 200);
  assert.equal((await signIn(env, 'short@example.com', 'X9', { ip: '192.0.2.200' })).status, 401);

  // Resetting with "New password" (blank) switches back to a generated password.
  const reset = await createLogin(env, { email: 'desk@example.com', password: '' });
  assert.equal(reset.custom, false);
  assert.match(reset.password, /^[a-km-np-z2-9]{5}(-[a-km-np-z2-9]{5}){3}$/);
  assert.equal((await signIn(env, 'desk@example.com', 'Cover-Desk 2026!', { ip: '192.0.2.201' })).status, 401);
  assert.equal((await signIn(env, 'desk@example.com', reset.password.toUpperCase())).status, 200);
});

test('custom password limits are enforced', async () => {
  const env = setup();
  const google = await googleCookie(env);
  const create = (password) => admin(env, { action: 'createAdminLogin', email: 'a@example.com', expiresInDays: 7, password }, google);
  assert.equal((await create('   ')).status, 400);
  assert.equal((await create('x'.repeat(201))).status, 400);
  assert.equal((await create({ nope: true })).status, 400);
  assert.equal((await create('x'.repeat(200))).status, 200);
  assert.equal((await signIn(env, 'a@example.com', 'x'.repeat(200))).status, 200);
});

test('someone who knows the email cannot lock a generated-password holder out', async () => {
  const env = setup();
  const { password } = await createLogin(env);
  // Attacker rotates networks: 40 wrong guesses from 40 addresses.
  for (let i = 0; i < 40; i += 1) await signIn(env, 'helper@example.com', 'wrong', { ip: `10.1.0.${i}` });
  assert.equal((await signIn(env, 'helper@example.com', password, { ip: '10.9.9.9' })).status, 200, 'holder still gets in');
});

test('custom-password logins keep a per-email lock, and a reset clears it', async () => {
  const env = setup();
  await createLogin(env, { password: 'short1' });
  for (let i = 0; i < 10; i += 1) await signIn(env, 'helper@example.com', 'wrong', { ip: `10.2.0.${i}` });
  assert.equal((await signIn(env, 'helper@example.com', 'short1', { ip: '10.2.9.9' })).status, 429, 'guessing from many networks is capped');
  await createLogin(env, { password: 'short2' });
  assert.equal((await signIn(env, 'helper@example.com', 'short2', { ip: '10.2.9.10' })).status, 200, 'reset gives a clean start');
});

test('unknown and existing emails lock out the same way (no hint which logins exist)', async () => {
  const env = setup();
  await createLogin(env);
  const statuses = async (email, ip) => {
    const out = [];
    for (let i = 0; i < 6; i += 1) out.push((await signIn(env, email, 'wrong', { ip })).status);
    return out.join(',');
  };
  assert.equal(await statuses('helper@example.com', '10.3.0.1'), await statuses('nobody@example.com', '10.3.0.2'));
});

test('emails that already sign in as admin or owner cannot become emergency logins', async () => {
  const env = { ...setup(), OWNER_EMAILS: 'boss@company.test' };
  const google = await googleCookie(env);
  for (const email of [OWNER, 'Owner@Gmail.com', 'boss@company.test']) {
    const res = await admin(env, { action: 'createAdminLogin', email, expiresInDays: 7 }, google);
    assert.equal(res.status, 400, email);
  }
});

test('emergency logins stop working when their creator is no longer an admin', async () => {
  const env = setup();
  const { password } = await createLogin(env);
  const { cookie } = await signIn(env, 'helper@example.com', password);
  assert.equal((await me(env, cookie)).status, 200);
  env.ADMIN_EMAILS = 'someone-else@gmail.com';
  assert.equal((await me(env, cookie)).status, 401, 'existing session ends');
  assert.equal((await signIn(env, 'helper@example.com', password, { ip: '10.4.0.1' })).status, 401, 'no new sessions');
  env.ADMIN_EMAILS = '';
  assert.equal((await me(env, cookie)).status, 401, 'an empty admin list disables all of them');
});

test('an emergency login never gets owner perks, even with an owner email row', async () => {
  const env = setup();
  const { password } = await createLogin(env);
  // Simulate a row that points at the owner's address (e.g. created before the check existed).
  env.DB.database.prepare('UPDATE admin_password_logins SET email = ?').run(OWNER);
  const { cookie } = await signIn(env, OWNER, password);
  assert.ok(cookie);
  const credits = await admin(env, { action: 'numberCredits' }, cookie);
  assert.equal(credits.status, 200);
  assert.equal(credits.data.ownerBypass, false);
  assert.equal((await admin(env, { action: 'numberCredits' }, await googleCookie(env))).data.ownerBypass, true);
});

test('revoked logins keep their audit row but cannot sign in or be listed', async () => {
  const env = setup();
  const { login, password } = await createLogin(env);
  await admin(env, { action: 'revokeAdminLogin', id: login.id }, await googleCookie(env));
  const row = env.DB.database.prepare('SELECT created_by, revoked_at FROM admin_password_logins').get();
  assert.equal(row.created_by, OWNER);
  assert.ok(row.revoked_at);
  assert.equal((await signIn(env, 'helper@example.com', password)).status, 401);
  const again = await createLogin(env, { password: 'brand-new-one' });
  assert.equal(again.replaced, true, 'recreating the same email reuses and revives the row');
  assert.equal((await signIn(env, 'helper@example.com', 'brand-new-one')).status, 200);
});

test('garbage expiry values are rejected instead of meaning "no expiry"', async () => {
  const env = setup();
  const google = await googleCookie(env);
  for (const expiresInDays of ['', 'abc', [], {}, true, -1, '7.5']) {
    const res = await admin(env, { action: 'createAdminLogin', email: 'x@example.com', expiresInDays }, google);
    assert.equal(res.status, 400, JSON.stringify(expiresInDays));
  }
  // Missing (or null) means the default of 7 days, never "no expiry".
  const defaulted = await admin(env, { action: 'createAdminLogin', email: 'y@example.com', expiresInDays: null }, google);
  assert.equal(defaulted.status, 200);
  assert.ok(Math.abs(Date.parse(defaulted.data.login.expiresAt) - (Date.now() + 7 * 86_400_000)) < 60_000);
  assert.equal((await admin(env, { action: 'createAdminLogin', email: 'x@example.com', expiresInDays: '30' }, google)).status, 200);
});

test('a new Google or other provider sign-in clears any emergency admin cookie', async () => {
  const { finishFlow } = await import('../functions/_shared/oauth.js');
  const env = setup();
  const response = await finishFlow(new Request(`${SITE}/api/auth/discord/callback`), env, { email: 'someone@example.com', provider: 'discord' });
  assert.ok(response.headers.getSetCookie().some((c) => /^av_admin=;/.test(c) && /Max-Age=0/.test(c)));
});

test('a database outage while checking an emergency login is a 503, not "signed out"', async () => {
  const env = setup();
  const { password } = await createLogin(env);
  const { cookie } = await signIn(env, 'helper@example.com', password);
  const broken = { ...env, DB: { prepare() { throw new Error('D1_ERROR: overloaded'); } } };
  assert.equal((await me(broken, cookie)).status, 503);
  assert.equal((await signIn(broken, 'helper@example.com', password)).status, 503);
});

test('Google admins still get in, non-admins still do not', async () => {
  const env = setup();
  assert.equal((await me(env, await googleCookie(env))).data.delegated, false);
  assert.equal((await me(env, await googleCookie(env, 'random@gmail.com'))).status, 403);
  assert.equal((await me(env, '')).status, 401);
});

test('sign-out clears both the customer and the admin cookie', async () => {
  const response = await logout();
  const cookies = response.headers.getSetCookie();
  assert.ok(cookies.some((c) => /^av_session=;/.test(c) && /Max-Age=0/.test(c)));
  assert.ok(cookies.some((c) => /^av_admin=;/.test(c) && /Path=\/api;/.test(c) && /Max-Age=0/.test(c)));
});

test('an existing login can be given any new password, keeping its name and expiry', async () => {
  const env = setup();
  const google = await googleCookie(env);
  const made = await createLogin(env, { email: 'desk2@example.com', label: 'Desk', expiresInDays: 30, password: 'first-password' });
  const id = made.login.id;

  // Any password the admin wants, even a short one, with no warning gate.
  const short = await admin(env, { action: 'changeAdminPassword', id, password: 'ab1' }, google);
  assert.equal(short.status, 200, JSON.stringify(short.data));
  assert.equal(short.data.custom, true);
  assert.equal(short.data.password, null, 'a typed password is never sent back');
  assert.equal(short.data.login.label, 'Desk');
  assert.equal(short.data.login.expiresAt, made.login.expiresAt, 'expiry unchanged');
  assert.equal((await signIn(env, 'desk2@example.com', 'first-password', { ip: '198.51.100.1' })).status, 401, 'old password stops working');
  assert.equal((await signIn(env, 'desk2@example.com', 'ab1', { ip: '198.51.100.2' })).status, 200);

  // Blank generates a strong one and shows it once.
  const generated = await admin(env, { action: 'changeAdminPassword', id, password: '' }, google);
  assert.equal(generated.data.custom, false);
  assert.match(generated.data.password, /^[a-km-np-z2-9]{5}(-[a-km-np-z2-9]{5}){3}$/);

  // Only Google admins may change it, and limits still apply.
  assert.equal((await admin(env, { action: 'changeAdminPassword', id, password: 'x' }, '')).status, 401);
  assert.equal((await admin(env, { action: 'changeAdminPassword', id, password: '   ' }, google)).status, 400);
  assert.equal((await admin(env, { action: 'changeAdminPassword', id: 'nope', password: 'x' }, google)).status, 404);
});
