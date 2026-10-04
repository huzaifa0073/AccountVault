import { json } from './auth.js';

/**
 * Short-lived per-isolate cache for authenticated admin/mail reads.
 * Admin payloads can include shared-account passwords, so this stays
 * in-memory (never Cache API / CDN). Scoped to `env` so test fixtures
 * and Worker isolates cannot leak entries across databases.
 */

const globalStore = new Map();
/** @type {WeakMap<object, Map<string, { value: any, expires: number }>>} */
const scoped = new WeakMap();

export const SHORT_CACHE_TTL_MS = 30_000;
export const ADMIN_LIST_TTL_MS = 20_000;
export const ADMIN_STATS_TTL_MS = 30_000;
export const MAIL_LIST_TTL_MS = 15_000;

function storeFor(env) {
  if (env && typeof env === 'object') {
    let map = scoped.get(env);
    if (!map) {
      map = new Map();
      scoped.set(env, map);
    }
    return map;
  }
  return globalStore;
}

export function memoryGet(key, env) {
  const store = storeFor(env);
  const entry = store.get(key);
  if (!entry) return undefined;
  if (entry.expires <= Date.now()) {
    store.delete(key);
    return undefined;
  }
  return entry.value;
}

export function memorySet(key, value, ttlMs = SHORT_CACHE_TTL_MS, env) {
  storeFor(env).set(key, { value, expires: Date.now() + ttlMs });
  return value;
}

export function memoryDelete(prefix = '', env) {
  const store = storeFor(env);
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of [...store.keys()]) {
    if (key === prefix || key.startsWith(prefix)) store.delete(key);
  }
}

export async function etagFor(value) {
  const encoded = new TextEncoder().encode(typeof value === 'string' ? value : JSON.stringify(value));
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  let hex = '';
  for (const byte of new Uint8Array(digest)) hex += byte.toString(16).padStart(2, '0');
  return `"${hex.slice(0, 32)}"`;
}

export async function jsonWithEtag(request, body, status = 200, headers = {}) {
  const etag = await etagFor(body);
  const inbound = String(request?.headers?.get?.('if-none-match') || '');
  const cacheHeaders = {
    etag,
    'cache-control': 'private, max-age=15',
    ...headers
  };
  if (inbound && inbound === etag) {
    return new Response(null, { status: 304, headers: cacheHeaders });
  }
  return json(body, status, cacheHeaders);
}

export async function cachedJson(request, key, compute, { ttlMs = SHORT_CACHE_TTL_MS, env } = {}) {
  let body = memoryGet(key, env);
  if (body === undefined) {
    body = await compute();
    memorySet(key, body, ttlMs, env);
  }
  return jsonWithEtag(request, body);
}
