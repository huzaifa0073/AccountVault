import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fivesimFetch } from '../functions/_shared/fivesim.js';

const fivesimSource = readFileSync(new URL('../functions/_shared/fivesim.js', import.meta.url), 'utf8');
const burnerSource = readFileSync(new URL('../functions/api/phone/burner.js', import.meta.url), 'utf8');

function hangingFetch(_url, init) {
  return new Promise((_, reject) => {
    const abort = () => {
      const err = new Error('The operation was aborted due to timeout');
      err.name = 'TimeoutError';
      reject(err);
    };
    if (init?.signal?.aborted) {
      abort();
      return;
    }
    init?.signal?.addEventListener('abort', abort, { once: true });
  });
}

test('a hung 5sim call times out as the same 502 provider failure as a dropped connection', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = hangingFetch;
  try {
    await assert.rejects(
      () => fivesimFetch({ FIVESIM_API_KEY: 'k' }, '/guest/countries', { auth: false, timeoutMs: 40 }),
      (err) =>
        err.provider === true &&
        err.status === 502 &&
        err.message === 'Could not reach 5sim.'
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('5sim fetch defaults to an 8s abort so bootstrap cannot hang forever', () => {
  assert.match(fivesimSource, /timeoutMs = 8000/);
  assert.match(fivesimSource, /AbortSignal\.timeout/);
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
