import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequest } from '../functions/_middleware.js';
import {
  BUSY_MESSAGE,
  friendlyErrorResponse,
  isCapacityError,
  secondsUntilUtcMidnight,
  softenCapacityErrorResponse
} from '../functions/_shared/busy.js';

const D1_LIMIT =
  "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue.";

function run(path, next, headers = {}) {
  return onRequest({
    request: new Request(`https://loginscout.com${path}`, { method: 'POST', headers }),
    next
  });
}

test('capacity errors are recognised; ordinary errors are not', () => {
  assert.ok(isCapacityError(new Error(D1_LIMIT)));
  assert.ok(isCapacityError('D1 DB is overloaded. Too many requests queued.'));
  assert.ok(isCapacityError(new Error('wrapped', { cause: new Error('D1_ERROR: storage limit') })));
  assert.equal(isCapacityError(new Error('Cannot read properties of undefined')), false);
  assert.equal(isCapacityError(new Error('D1_ERROR: no such table: vault_users: SQLITE_ERROR')), false, 'a schema bug is not "busy"');
  assert.equal(isCapacityError('Invalid username or PIN.'), false);
});

test('an API crash from the D1 limit becomes a friendly 503 instead of error 1101', async () => {
  const response = await run('/api/vault', async () => {
    throw new Error(D1_LIMIT);
  });
  assert.equal(response.status, 503);
  assert.match(response.headers.get('content-type'), /application\/json/);
  const body = await response.json();
  assert.deepEqual(body, { error: BUSY_MESSAGE, code: 'service_busy' });
  const retry = Number(response.headers.get('retry-after'));
  assert.ok(retry >= 60 && retry <= 86400, 'retry after the UTC reset');
  assert.doesNotMatch(JSON.stringify(body), /D1|paid plan|upgrade/i, 'no quota wording reaches customers');
});

test('a page crash shows a branded busy page', async () => {
  const response = await run('/app', async () => {
    throw new Error(D1_LIMIT);
  }, { accept: 'text/html' });
  assert.equal(response.status, 503);
  assert.match(response.headers.get('content-type'), /text\/html/);
  const html = await response.text();
  assert.match(html, /We'll be right back/);
  assert.match(html, /temporarily busy/);
  assert.doesNotMatch(html, /D1_ERROR|paid plan/);
  assert.equal(response.headers.get('cache-control'), 'no-store, max-age=0');
});

test('other crashes get a friendly 500 without internal details', async () => {
  const response = await run('/api/mail/temp', async () => {
    throw new TypeError("Cannot read properties of undefined (reading 'address')");
  });
  assert.equal(response.status, 500);
  const body = await response.json();
  assert.equal(body.code, 'server_error');
  assert.doesNotMatch(body.error, /undefined|address/);
  assert.equal(response.headers.get('retry-after'), null);
});

test('handlers that echo the raw D1 message are rewritten to the busy message', async () => {
  const leaked = Response.json({ error: D1_LIMIT, detail: D1_LIMIT }, { status: 500 });
  const response = await run('/api/billing/status', async () => leaked);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: BUSY_MESSAGE, code: 'service_busy' });
});

test('normal API answers pass through untouched', async () => {
  for (const original of [
    Response.json({ ok: true }),
    Response.json({ error: 'Invalid username or PIN.' }, { status: 401 }),
    Response.json({ error: 'Not found' }, { status: 404 })
  ]) {
    const expected = await original.clone().text();
    const response = await run('/api/vault', async () => original);
    assert.equal(response.status, original.status);
    assert.equal(await response.text(), expected);
  }
  const big = new Response('x'.repeat(20000), { status: 500, headers: { 'content-type': 'application/json', 'content-length': '20000' } });
  assert.equal(await softenCapacityErrorResponse(big), big, 'large bodies are not buffered');
});

test('the reset countdown targets midnight UTC', () => {
  assert.equal(secondsUntilUtcMidnight(Date.parse('2026-10-04T16:43:00Z')), 7 * 3600 + 17 * 60);
  assert.equal(secondsUntilUtcMidnight(Date.parse('2026-10-04T23:59:50Z')), 60, 'never below a minute');
  const response = friendlyErrorResponse(new Request('https://loginscout.com/api/x'), '/api/x', new Error('D1 DB is overloaded'));
  assert.equal(response.headers.get('retry-after'), '60', 'short retry for momentary overload');
});
