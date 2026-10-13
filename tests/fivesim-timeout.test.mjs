import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fivesimFetch } from '../functions/_shared/fivesim.js';

const fivesimSource = readFileSync(new URL('../functions/_shared/fivesim.js', import.meta.url), 'utf8');
const burnerSource = readFileSync(new URL('../functions/api/phone/burner.js', import.meta.url), 'utf8');

test('a timed-out 5sim call is the same 502 provider failure as a dropped connection', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    const err = new Error('The operation was aborted due to timeout');
    err.name = 'TimeoutError';
    throw err;
  };
  try {
    await assert.rejects(
      () => fivesimFetch({ FIVESIM_API_KEY: 'k' }, '/guest/countries', { auth: false }),
      (err) =>
        err.provider === true &&
        err.status === 502 &&
        err.message === '5sim did not answer in time. Try again.'
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('5sim fetch aborts hung calls and treats AbortError the same way', async () => {
  const originalFetch = globalThis.fetch;
  let seenSignal = null;
  globalThis.fetch = async (_url, init) => {
    seenSignal = init?.signal;
    const err = new Error('This operation was aborted');
    err.name = 'AbortError';
    throw err;
  };
  try {
    await assert.rejects(
      () => fivesimFetch({ FIVESIM_API_KEY: 'k' }, '/guest/countries', { auth: false, timeoutMs: 10_000 }),
      (err) =>
        err.provider === true &&
        err.status === 502 &&
        err.message === '5sim did not answer in time. Try again.'
    );
    assert.ok(seenSignal instanceof AbortSignal, 'fetch is given an abort signal');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('5sim fetch defaults to a 10s abort so bootstrap cannot hang forever', () => {
  assert.match(fivesimSource, /timeoutMs = 10_000/);
  assert.match(fivesimSource, /const timer = setTimeout\(\(\) => controller\.abort\(\), timeoutMs\);/);
  assert.match(fivesimSource, /err\?\.name === 'AbortError' \|\| err\?\.name === 'TimeoutError'/);
});

test('a failed countries lookup is logged and then falls through', () => {
  assert.match(
    burnerSource,
    /console\.warn\('5sim \/guest\/countries failed; trying \/countries'/
  );
});

test('bootstrap catch-up refunds are time-bounded so allowance can still return', () => {
  assert.match(burnerSource, /BOOTSTRAP_REFUND_WAIT_MS = 4000/);
  assert.match(burnerSource, /async function refundsBeforeAction/);
  assert.match(burnerSource, /if \(action !== 'bootstrap'\) return work;/);
  assert.match(burnerSource, /waitUntil\(work\.catch/);
});
