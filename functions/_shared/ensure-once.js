/**
 * Run schema/backfill work once per Worker isolate (or once per TTL).
 *
 * Only the *result* ("this is done") is shared across requests. An in-flight
 * promise is never awaited by a different request without a time limit:
 * in Workers, a promise created by one request can never settle for another
 * request once its creator finishes or is cancelled (e.g. a closed tab). The
 * old version shared the pending promise isolate-wide, so one cancelled
 * request left every later caller in that isolate hanging (admin stuck on
 * "Checking admin access…", temp mail requests canceled after ~125s).
 *
 * Callers in the same request (same `env`) still coalesce. Everyone else
 * waits at most `waitMs` for it, then runs the work themselves. Every job
 * passed here is idempotent (CREATE IF NOT EXISTS, guarded ALTERs, purges).
 */

import { makeScopedStore } from './isolate-memo.js';

const doneState = makeScopedStore();
/** env -> Map(key -> in-flight promise). Per request object, never isolate-wide. */
const inflightByEnv = new WeakMap();

const DEFAULT_WAIT_MS = 1500;

function isFresh(entry, now = Date.now()) {
  return Boolean(entry) && (!entry.expires || entry.expires > now);
}

function inflightFor(env) {
  const scope = env && typeof env === 'object' ? env : globalThis;
  let map = inflightByEnv.get(scope);
  if (!map) {
    map = new Map();
    inflightByEnv.set(scope, map);
  }
  return map;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function ensureOnce(env, key, fn, { ttlMs = 0, waitMs = DEFAULT_WAIT_MS } = {}) {
  const done = doneState.map(env);
  if (isFresh(done.get(key))) return;

  const inflight = inflightFor(env);
  const shared = inflight.get(key);
  if (shared) {
    // Bounded wait: if the promise belongs to a request that went away it
    // never settles, so our own timer decides instead.
    const settled = await Promise.race([shared.then(() => true, () => false), sleep(waitMs).then(() => false)]);
    if (settled && isFresh(done.get(key))) return;
  }

  const run = Promise.resolve().then(() => fn());
  inflight.set(key, run);
  try {
    await run;
    done.set(key, { expires: ttlMs > 0 ? Date.now() + ttlMs : 0 });
  } finally {
    if (inflight.get(key) === run) inflight.delete(key);
  }
}

/** Test-only: drop memoized work so fixtures can rebuild schema. */
export function resetEnsureOnce(env) {
  doneState.reset(env);
  inflightByEnv.delete(env && typeof env === 'object' ? env : globalThis);
}
