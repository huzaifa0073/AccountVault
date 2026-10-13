import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ensureOnce, resetEnsureOnce } from '../functions/_shared/ensure-once.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

// Production incident (2026-10-09): admin requests sat 125s with ~4ms CPU and were
// canceled. A schema/purge promise started by one request was shared isolate-wide;
// once that request went away the promise never settled for anyone else.

test('a caller never hangs on work started by a request that went away', async () => {
  const env = {};
  resetEnsureOnce(env);
  // Request A starts the work and is then cancelled: its promise never settles.
  void ensureOnce(env, 'schema:x', () => new Promise(() => {}), { waitMs: 50 });

  let ranOwn = 0;
  const started = Date.now();
  await ensureOnce(env, 'schema:x', async () => {
    ranOwn += 1;
  }, { waitMs: 50 });
  assert.equal(ranOwn, 1, 'B runs the idempotent work itself instead of waiting forever');
  assert.ok(Date.now() - started < 1000, 'and only waited briefly');

  // Once someone finished it, nobody runs it again.
  await ensureOnce(env, 'schema:x', async () => {
    ranOwn += 1;
  });
  assert.equal(ranOwn, 1);
});

test('a failed run is not marked done, so the next caller retries', async () => {
  const env = {};
  resetEnsureOnce(env);
  await assert.rejects(ensureOnce(env, 'k', async () => {
    throw new Error('D1 hiccup');
  }));
  let runs = 0;
  await ensureOnce(env, 'k', async () => {
    runs += 1;
  });
  assert.equal(runs, 1);
});

test('TTL work runs again after it expires', async () => {
  const env = {};
  resetEnsureOnce(env);
  let runs = 0;
  await ensureOnce(env, 'purge', async () => { runs += 1; }, { ttlMs: 20 });
  await ensureOnce(env, 'purge', async () => { runs += 1; }, { ttlMs: 20 });
  assert.equal(runs, 1);
  await new Promise((r) => setTimeout(r, 30));
  await ensureOnce(env, 'purge', async () => { runs += 1; }, { ttlMs: 20 });
  assert.equal(runs, 2);
});

test('in-flight promises are never stored isolate-wide', () => {
  const source = read('../functions/_shared/ensure-once.js');
  assert.doesNotMatch(source, /if \(entry\?\.pending\) return entry\.pending;/);
  assert.match(source, /Promise\.race\(\[shared\.then/);
  assert.match(source, /new WeakMap\(\)/);
});
