import { json } from './auth.js';
import { isCloudflareIsolate } from './isolate-memo.js';
import { makeScopedStore } from './isolate-memo.js';
import { jsonWithEtag, memoryGet, memorySet } from './short-cache.js';

export const ADMIN_READ_MIN_INTERVAL_MS = 15_000;
export const ADMIN_D1_READS_PER_MINUTE = 8;
export const MAIL_READ_MIN_INTERVAL_MS = 12_000;
export const MAIL_D1_READS_PER_MINUTE = 8;
export const FREE_MAIL_READ_MIN_INTERVAL_MS = 12_000;
export const FREE_MAIL_D1_READS_PER_MINUTE = 6;
export const SUPPORT_READ_MIN_INTERVAL_MS = 15_000;
export const SUPPORT_D1_READS_PER_MINUTE = 8;

export const ADMIN_READ_ACTIONS = new Set([
  'me',
  'stats',
  'growth',
  'signupSources',
  'listUsers',
  'listPermanentMailboxes',
  'permanentInbox',
  'permanentSent',
  'listSharedAccounts',
  'listNumbers',
  'numberCredits',
  'numberCatalog',
  'outboundStatus',
  'supportUnread',
  'supportTickets',
  'supportTicket'
]);

export const MAIL_READ_ACTIONS = new Set(['list', 'inbox', 'status', 'unread', 'sent', 'outbound-status']);

const buckets = makeScopedStore();

/** Test-only overrides. Production always enforces. */
const testConfig = {
  enforce: null,
  minIntervalMs: null,
  maxPerMinute: null
};

export function setReadLimiterForTests(next = {}) {
  Object.assign(testConfig, next);
}

export function resetReadLimiter(env) {
  buckets.reset(env);
  testConfig.enforce = null;
  testConfig.minIntervalMs = null;
  testConfig.maxPerMinute = null;
}

export function limiterIdentity(request, sessionKey = '') {
  const ip =
    request?.headers?.get?.('cf-connecting-ip') ||
    String(request?.headers?.get?.('x-forwarded-for') || '')
      .split(',')[0]
      .trim() ||
    'unknown';
  return sessionKey ? `${sessionKey}|${ip}` : ip;
}

function shouldEnforce() {
  if (testConfig.enforce != null) return Boolean(testConfig.enforce);
  return isCloudflareIsolate();
}

function limits({ minIntervalMs, maxPerMinute }) {
  return {
    minIntervalMs: testConfig.minIntervalMs ?? minIntervalMs,
    maxPerMinute: testConfig.maxPerMinute ?? maxPerMinute
  };
}

/**
 * In-memory + optional colo Cache API sliding window.
 * Never stores response bodies (admin payloads can include passwords).
 */
export function inspectReadBudget(env, identity, family, action, opts = {}) {
  const { minIntervalMs, maxPerMinute } = limits(opts);
  if (!shouldEnforce()) return { allow: true, reason: 'test' };

  const now = Date.now();
  const map = buckets.map(env);
  const key = `${family}:${identity}`;
  let bucket = map.get(key);
  if (!bucket || now - bucket.windowStart >= 60_000) {
    bucket = { windowStart: now, count: 0, last: new Map() };
    map.set(key, bucket);
  }

  const last = Number(bucket.last.get(action) || 0);
  if (last && now - last < minIntervalMs) {
    return {
      allow: false,
      reason: 'interval',
      retryAfterSec: Math.max(1, Math.ceil((minIntervalMs - (now - last)) / 1000))
    };
  }
  if (bucket.count >= maxPerMinute) {
    return {
      allow: false,
      reason: 'budget',
      retryAfterSec: Math.max(1, Math.ceil((60_000 - (now - bucket.windowStart)) / 1000))
    };
  }
  return { allow: true, reason: 'ok', bucket, now };
}

export async function consumeReadBudget(env, identity, family, action, opts = {}) {
  const { maxPerMinute } = limits(opts);
  const decision = inspectReadBudget(env, identity, family, action, opts);
  if (!decision.allow) return decision;
  const colo = await takeColoCount(family, identity, maxPerMinute);
  if (!colo.allow) return colo;
  if (decision.bucket) {
    decision.bucket.count += 1;
    decision.bucket.last.set(action, decision.now);
  }
  return decision;
}

async function takeColoCount(family, identity, maxPerMinute) {
  if (typeof caches === 'undefined' || !caches?.open) return { allow: true };
  try {
    const cache = await caches.open('d1-read-limiter');
    const url = `https://d1-limiter.internal/${family}/${encodeURIComponent(identity)}`;
    const request = new Request(url);
    const now = Date.now();
    let state = { start: now, count: 0 };
    const hit = await cache.match(request);
    if (hit) {
      const parsed = await hit.json().catch(() => null);
      if (parsed && now - Number(parsed.start) < 60_000) {
        state = { start: Number(parsed.start), count: Number(parsed.count) || 0 };
      }
    }
    if (state.count >= maxPerMinute) {
      return {
        allow: false,
        reason: 'colo',
        retryAfterSec: Math.max(1, Math.ceil((60_000 - (now - state.start)) / 1000))
      };
    }
    state.count += 1;
    await cache.put(
      request,
      new Response(JSON.stringify(state), {
        headers: { 'cache-control': 'max-age=60', 'content-type': 'application/json' }
      })
    );
    return { allow: true };
  } catch {
    return { allow: true };
  }
}

export function throttleResponse(retryAfterSec = 15) {
  return json(
    { error: 'Slow down.', code: 'read_throttled', retryAfter: retryAfterSec },
    429,
    {
      'retry-after': String(retryAfterSec),
      'cache-control': 'private, max-age=5',
      'x-d1-limited': '1'
    }
  );
}

/**
 * Serve a prior body or 429 without calling `compute` / D1.
 * On a miss + budget available, compute once, store in memory, return.
 */
export async function cachedOrThrottled(request, env, opts, compute) {
  const {
    cacheKey,
    identity,
    family,
    action,
    ttlMs,
    minIntervalMs,
    maxPerMinute,
    etag = true
  } = opts;

  const adminHeaders = family === 'admin' ? { 'cache-control': 'private, no-store' } : {};
  const cached = memoryGet(cacheKey, env);
  if (cached !== undefined) {
    return etag
      ? jsonWithEtag(request, cached, 200, { 'x-d1-cache': 'HIT', ...adminHeaders })
      : json(cached, 200, { 'cache-control': family === 'admin' ? 'private, no-store' : 'private, max-age=15', 'x-d1-cache': 'HIT' });
  }

  const decision = await consumeReadBudget(env, identity, family, action, { minIntervalMs, maxPerMinute });
  if (!decision.allow) return throttleResponse(decision.retryAfterSec);

  const body = await compute();
  memorySet(cacheKey, body, ttlMs, env);
  return etag
    ? jsonWithEtag(request, body, 200, { 'x-d1-cache': 'MISS', ...adminHeaders })
    : json(body, 200, { 'cache-control': family === 'admin' ? 'private, no-store' : 'private, max-age=15', 'x-d1-cache': 'MISS' });
}
