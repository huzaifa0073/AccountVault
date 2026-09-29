/**
 * Limits PIN guessing. A PIN is only 4 digits, so without a limit anyone who
 * knows a username could try all 10,000 verifiers in minutes.
 *
 * Failures are counted on three keys. While any key is locked, even a correct
 * PIN is refused, otherwise an attacker could keep guessing through the lock.
 *   pair  username + network address  5 free failures  (one attacker, one account)
 *   user  username from anywhere     20 free failures  (attacker rotating addresses)
 *   ip    network address, any user  50 free failures  (one address spraying accounts)
 * After a key's free failures, each further failure locks it for 1, 2, 4 ...
 * minutes, capped at 60. Keys forget failures after 24 quiet hours, and a
 * correct PIN clears the pair and user keys (not ip, so one real login
 * cannot reset a spraying address).
 */

export const PIN_LIMITS = Object.freeze({
  pair: 5,
  user: 20,
  ip: 50
});
export const PIN_MAX_LOCK_MS = 60 * 60 * 1000;
export const PIN_FAILURE_WINDOW_MS = 24 * 60 * 60 * 1000;

const tablesReady = new WeakMap();

async function ensurePinTables(env) {
  let ready = tablesReady.get(env.DB);
  if (!ready) {
    ready = env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS pin_attempts (
        key TEXT PRIMARY KEY,
        failures INTEGER NOT NULL DEFAULT 0,
        last_failed_at INTEGER NOT NULL DEFAULT 0,
        locked_until INTEGER NOT NULL DEFAULT 0
      )`
    )
      .run()
      .catch((error) => {
        tablesReady.delete(env.DB);
        throw error;
      });
    tablesReady.set(env.DB, ready);
  }
  await ready;
}

/** Cloudflare sets cf-connecting-ip itself; clients cannot spoof it. */
export function clientAddress(request) {
  return String(request?.headers?.get('cf-connecting-ip') || '').trim().toLowerCase() || 'unknown';
}

function pinKeys(username, address) {
  return {
    pair: `pair:${username}|${address}`,
    user: `user:${username}`,
    ip: `ip:${address}`
  };
}

export function lockDurationMs(failures, limit) {
  if (failures < limit) return 0;
  return Math.min(60_000 * 2 ** Math.min(failures - limit, 16), PIN_MAX_LOCK_MS);
}

/** Constant-time comparison for two hex verifiers. */
export function sameVerifier(a, b) {
  const left = String(a ?? '');
  const right = String(b ?? '');
  let diff = left.length ^ right.length;
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    diff |= (left.charCodeAt(i) || 0) ^ (right.charCodeAt(i) || 0);
  }
  return diff === 0;
}

async function attemptState(env, keys, now) {
  const row = await env.DB.prepare(
    `SELECT MAX(locked_until) AS locked_until,
            SUM(CASE WHEN key IN (?, ?) THEN 1 ELSE 0 END) AS user_rows
     FROM pin_attempts WHERE key IN (?, ?, ?)`
  )
    .bind(keys.pair, keys.user, keys.pair, keys.user, keys.ip)
    .first();
  const until = Number(row?.locked_until) || 0;
  return {
    waitMs: until > now ? until - now : 0,
    // Only successful checks with failures on record need a write.
    hasUserFailures: Number(row?.user_rows) > 0
  };
}

async function recordFailure(env, key, limit, now) {
  const row = await env.DB.prepare(
    `INSERT INTO pin_attempts (key, failures, last_failed_at, locked_until) VALUES (?, 1, ?, 0)
     ON CONFLICT(key) DO UPDATE SET
       failures = CASE WHEN pin_attempts.last_failed_at < ? THEN 1 ELSE pin_attempts.failures + 1 END,
       last_failed_at = excluded.last_failed_at
     RETURNING failures`
  )
    .bind(key, now, now - PIN_FAILURE_WINDOW_MS)
    .first();
  const lockMs = lockDurationMs(Number(row?.failures) || 1, limit);
  if (lockMs) {
    await env.DB.prepare('UPDATE pin_attempts SET locked_until = ? WHERE key = ?').bind(now + lockMs, key).run();
  }
  return lockMs;
}

/**
 * Checks a PIN verifier with attempt limiting.
 * @param {{ username: string, authHash: string, storedHash: string | null | undefined, exists?: boolean }} attempt
 *   `exists: false` (unknown username) only counts against the network address.
 * @returns {Promise<{ ok: true } | { ok: false, locked: boolean, retryAfterSeconds: number }>}
 */
export async function verifyPinAttempt(env, request, { username, authHash, storedHash, exists = true, now = Date.now() }) {
  await ensurePinTables(env);
  const keys = pinKeys(username, clientAddress(request));

  const { waitMs, hasUserFailures } = await attemptState(env, keys, now);
  if (waitMs) return { ok: false, locked: true, retryAfterSeconds: Math.ceil(waitMs / 1000) };

  const valid = exists && /^[a-f0-9]{64}$/.test(String(authHash || '')) && sameVerifier(storedHash, authHash);
  if (valid) {
    if (hasUserFailures) {
      await env.DB.prepare('DELETE FROM pin_attempts WHERE key IN (?, ?)').bind(keys.pair, keys.user).run();
    }
    return { ok: true };
  }

  const locks = [await recordFailure(env, keys.ip, PIN_LIMITS.ip, now)];
  if (exists) {
    locks.push(await recordFailure(env, keys.pair, PIN_LIMITS.pair, now));
    locks.push(await recordFailure(env, keys.user, PIN_LIMITS.user, now));
  }
  const lockMs = Math.max(...locks);
  return { ok: false, locked: lockMs > 0, retryAfterSeconds: Math.ceil(lockMs / 1000) };
}

export function pinLockedMessage(retryAfterSeconds) {
  const minutes = Math.max(1, Math.ceil(Number(retryAfterSeconds || 0) / 60));
  return `Too many wrong PIN attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`;
}
