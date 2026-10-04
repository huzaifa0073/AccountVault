/**
 * Run schema/backfill work once per Worker isolate (or once per TTL).
 * Concurrent callers share the same in-flight promise so a poll storm
 * cannot re-enter CREATE/ALTER/UPDATE.
 */

/** @type {WeakMap<object, Map<string, { done?: boolean, expires?: number, pending?: Promise<void> }>>} */
const state = new WeakMap();

function scopeOf(env) {
  return env && typeof env === 'object' ? env : globalThis;
}

export async function ensureOnce(env, key, fn, { ttlMs = 0 } = {}) {
  const scope = scopeOf(env);
  let map = state.get(scope);
  if (!map) {
    map = new Map();
    state.set(scope, map);
  }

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
  if (env) state.delete(scopeOf(env));
  else {
    /* WeakMap cannot be cleared globally; tests pass the env they used. */
  }
}
