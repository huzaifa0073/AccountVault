/**
 * Run schema/backfill work once per Worker isolate (or once per TTL).
 * Concurrent callers share the same in-flight promise so a poll storm
 * cannot re-enter CREATE/ALTER/UPDATE.
 *
 * Production uses a module-level Map: Pages often allocates a new `env`
 * per request, which made a WeakMap(env) miss every time.
 */

import { makeScopedStore } from './isolate-memo.js';

const state = makeScopedStore();

export async function ensureOnce(env, key, fn, { ttlMs = 0 } = {}) {
  const map = state.map(env);
  const now = Date.now();
  const entry = map.get(key);
  if (entry?.pending) return entry.pending;
  if (entry?.done && (!entry.expires || entry.expires > now)) return;

  const next = { done: false };
  const pending = Promise.resolve()
    .then(() => fn())
    .then(() => {
      next.done = true;
      next.pending = undefined;
      if (ttlMs > 0) next.expires = Date.now() + ttlMs;
    })
    .catch((error) => {
      map.delete(key);
      throw error;
    });
  next.pending = pending;
  map.set(key, next);
  return pending;
}

/** Test-only: drop memoized work so fixtures can rebuild schema. */
export function resetEnsureOnce(env) {
  state.reset(env);
}
