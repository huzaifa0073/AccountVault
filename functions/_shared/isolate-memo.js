/**
 * Pages Functions often construct a fresh `env` (and sometimes a fresh D1
 * binding wrapper) on every request. WeakMaps keyed by those objects never
 * hit, so "run once per isolate" work re-ran CREATE/ALTER on each poll.
 *
 * In Cloudflare, memoize on a module-level Map (isolate lifetime).
 * In node:test, keep per-`env` WeakMaps so fixtures stay isolated.
 */

export function isCloudflareIsolate() {
  try {
    return !(typeof process !== 'undefined' && process.release?.name === 'node' && !process.env.CF_PAGES);
  } catch {
    return true;
  }
}

export function makeScopedStore() {
  const isolate = new Map();
  const scoped = new WeakMap();
  return {
    map(env) {
      if (isCloudflareIsolate()) return isolate;
      const key = env && typeof env === 'object' ? env : globalThis;
      let found = scoped.get(key);
      if (!found) {
        found = new Map();
        scoped.set(key, found);
      }
      return found;
    },
    reset(env) {
      if (isCloudflareIsolate()) {
        isolate.clear();
        return;
      }
      if (env && typeof env === 'object') scoped.delete(env);
    }
  };
}
