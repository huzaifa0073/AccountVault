import { phoneError } from './phone-guards.js';

/**
 * Per-subscriber usage caps and anti-abuse rate limits for private numbers.
 *
 * Caps are monthly (UTC calendar month) and configurable via env. Rate limits
 * are rolling windows. Both live in D1 so Pages Functions stay stateless.
 */

export const DEFAULT_MONTHLY_SMS_CAP = 100;
export const DEFAULT_MONTHLY_CALL_MINUTES_CAP = 60;
export const DEFAULT_SMS_PER_MINUTE = 6;
export const DEFAULT_SMS_PER_RECIPIENT_HOUR = 8;
export const DEFAULT_SMS_UNIQUE_RECIPIENTS_DAY = 20;
export const DEFAULT_CALLS_PER_MINUTE = 4;
export const DEFAULT_INBOUND_RING_SECONDS = 30;
export const MIN_INBOUND_RING_SECONDS = 10;
export const MIN_DIAL_SECONDS = 60;
export const MAX_BILLABLE_SECONDS_PER_EVENT = 4 * 60 * 60;

/**
 * Parse a non-negative integer env cap.
 * Empty / unset → fallback (feature uses documented defaults).
 * 0 → 0 (disable sending / that limit).
 * Negative or NaN → 0 (fail closed: do not fall back to 100/60).
 */
function envInt(env, name, fallback, max = 1_000_000) {
  const raw = String(env?.[name] ?? '').trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(max, Math.trunc(value));
}

export function phoneUsageCaps(env = {}) {
  const smsCap = envInt(env, 'PHONE_MONTHLY_SMS_CAP', DEFAULT_MONTHLY_SMS_CAP, 10_000);
  const callMinutes = envInt(
    env,
    'PHONE_MONTHLY_CALL_MINUTES_CAP',
    DEFAULT_MONTHLY_CALL_MINUTES_CAP,
    10_000
  );
  const ringRaw = String(env?.PHONE_INBOUND_RING_SECONDS ?? '').trim();
  let inboundRingSeconds = DEFAULT_INBOUND_RING_SECONDS;
  if (ringRaw) {
    const ring = Number(ringRaw);
    if (!Number.isFinite(ring) || ring < MIN_INBOUND_RING_SECONDS) {
      inboundRingSeconds = MIN_INBOUND_RING_SECONDS;
    } else {
      inboundRingSeconds = Math.min(60, Math.trunc(ring));
    }
  }
  return {
    smsCap,
    callMinutesCap: callMinutes,
    callSecondsCap: callMinutes * 60,
    smsPerMinute: envInt(env, 'PHONE_SMS_PER_MINUTE', DEFAULT_SMS_PER_MINUTE, 60),
    smsPerRecipientHour: envInt(
      env,
      'PHONE_SMS_PER_RECIPIENT_HOUR',
      DEFAULT_SMS_PER_RECIPIENT_HOUR,
      100
    ),
    smsUniqueRecipientsDay: envInt(
      env,
      'PHONE_SMS_UNIQUE_RECIPIENTS_DAY',
      DEFAULT_SMS_UNIQUE_RECIPIENTS_DAY,
      500
    ),
    callsPerMinute: envInt(env, 'PHONE_CALLS_PER_MINUTE', DEFAULT_CALLS_PER_MINUTE, 30),
    inboundRingSeconds
  };
}

export function phonePeriodKey(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function utcDayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function utcMinuteKey(date = new Date()) {
  return date.toISOString().slice(0, 16);
}

function utcHourKey(date = new Date()) {
  return date.toISOString().slice(0, 13);
}

export function publicUsageView(row, caps) {
  const smsSent = Number(row?.outbound_sms || 0);
  const callSeconds = Number(row?.call_seconds || 0);
  return {
    period: row?.period || phonePeriodKey(),
    smsSent,
    smsCap: caps.smsCap,
    smsRemaining: Math.max(0, caps.smsCap - smsSent),
    callSeconds,
    callMinutes: Math.round((callSeconds / 60) * 10) / 10,
    callMinutesCap: caps.callMinutesCap,
    callSecondsRemaining: Math.max(0, caps.callSecondsCap - callSeconds)
  };
}

export async function getPhoneUsage(env, userId, now = new Date()) {
  const caps = phoneUsageCaps(env);
  const period = phonePeriodKey(now);
  const row = await env.DB.prepare(
    `SELECT user_id, period, outbound_sms, call_seconds FROM phone_usage WHERE user_id = ? AND period = ?`
  )
    .bind(userId, period)
    .first();
  return publicUsageView(row ? row : { period, outbound_sms: 0, call_seconds: 0 }, caps);
}

async function bumpUsageRow(env, userId, period, nowIso) {
  await env.DB.prepare(
    `INSERT INTO phone_usage (user_id, period, outbound_sms, call_seconds, updated_at)
     VALUES (?, ?, 0, 0, ?)
     ON CONFLICT(user_id, period) DO NOTHING`
  )
    .bind(userId, period, nowIso)
    .run();
}

/**
 * Atomically consumes one outbound SMS against the monthly cap.
 * Returns { ok: true, usage } or { ok: false, code, message, usage }.
 */
export async function consumeOutboundSms(env, userId, now = new Date()) {
  const caps = phoneUsageCaps(env);
  const period = phonePeriodKey(now);
  const nowIso = now.toISOString();
  await bumpUsageRow(env, userId, period, nowIso);
  const result = await env.DB.prepare(
    `UPDATE phone_usage SET outbound_sms = outbound_sms + 1, updated_at = ?
     WHERE user_id = ? AND period = ? AND outbound_sms < ?`
  )
    .bind(nowIso, userId, period, caps.smsCap)
    .run();
  const usage = await getPhoneUsage(env, userId, now);
  if (!Number(result?.meta?.changes || 0)) {
    return {
      ok: false,
      code: 'sms_cap',
      message: `You’ve used this month’s ${caps.smsCap} outbound texts. Sending unlocks again next month.`,
      usage
    };
  }
  return { ok: true, usage };
}

export async function refundOutboundSms(env, userId, now = new Date()) {
  const period = phonePeriodKey(now);
  await env.DB.prepare(
    `UPDATE phone_usage SET outbound_sms = MAX(outbound_sms - 1, 0), updated_at = ?
     WHERE user_id = ? AND period = ?`
  )
    .bind(now.toISOString(), userId, period)
    .run();
}

export async function addCallSeconds(env, userId, seconds, now = new Date()) {
  const caps = phoneUsageCaps(env);
  const billed = Math.min(
    MAX_BILLABLE_SECONDS_PER_EVENT,
    caps.callSecondsCap,
    Math.max(0, Math.trunc(Number(seconds) || 0))
  );
  if (!billed) return getPhoneUsage(env, userId, now);
  const period = phonePeriodKey(now);
  const nowIso = now.toISOString();
  await bumpUsageRow(env, userId, period, nowIso);
  await env.DB.prepare(
    `UPDATE phone_usage SET call_seconds = call_seconds + ?, updated_at = ?
     WHERE user_id = ? AND period = ?`
  )
    .bind(billed, nowIso, userId, period)
    .run();
  return getPhoneUsage(env, userId, now);
}

/**
 * Atomically bills a call's reported duration. Concurrent status callbacks
 * for the same call cannot double-count: usage is incremented by
 * max(0, target - billed_seconds) in the same D1 batch that raises billed_seconds.
 */
export async function billCallDuration(env, call, durationSeconds, now = new Date()) {
  if (!call?.id || !call.user_id) return { billedDelta: 0 };
  const caps = phoneUsageCaps(env);
  const reported = Math.max(0, Math.trunc(Number(durationSeconds) || 0));
  const target = Math.min(reported, MAX_BILLABLE_SECONDS_PER_EVENT, caps.callSecondsCap);
  const period = phonePeriodKey(now);
  const nowIso = now.toISOString();
  await bumpUsageRow(env, call.user_id, period, nowIso);
  if (target > 0) {
    await env.DB.batch([
      env.DB.prepare(
        `UPDATE phone_usage SET call_seconds = call_seconds + (
           SELECT MAX(0, ? - billed_seconds) FROM phone_calls WHERE id = ?
         ), updated_at = ?
         WHERE user_id = ? AND period = ?`
      ).bind(target, call.id, nowIso, call.user_id, period),
      env.DB.prepare(
        `UPDATE phone_calls
         SET billed_seconds = MAX(billed_seconds, ?),
             duration_seconds = MAX(duration_seconds, ?)
         WHERE id = ?`
      ).bind(target, reported, call.id)
    ]);
  } else if (reported > 0) {
    await env.DB.prepare(
      `UPDATE phone_calls SET duration_seconds = MAX(duration_seconds, ?) WHERE id = ?`
    )
      .bind(reported, call.id)
      .run();
  }
  return getPhoneUsage(env, call.user_id, now);
}

export function assertCallMinutesAvailable(usage, caps) {
  if (usage.callSecondsRemaining < MIN_DIAL_SECONDS) {
    throw phoneError(
      `You’ve used this month’s ${caps.callMinutesCap} call minutes. Calling unlocks again next month.`,
      429,
      'call_cap'
    );
  }
}

/** Telnyx Dial timeLimit minimum is 60s. 0 means hang up instead of dialing. */
export function remainingDialSeconds(usage, caps) {
  const remaining = Math.max(0, Number(usage?.callSecondsRemaining || 0));
  if (remaining < MIN_DIAL_SECONDS) return 0;
  return Math.min(remaining, Number(caps?.callSecondsCap || remaining), 14400);
}

async function bumpRate(env, userId, bucket, windowStart, cap, nowIso) {
  await env.DB.prepare(
    `INSERT INTO phone_rate_limits (user_id, bucket, window_start, count)
     VALUES (?, ?, ?, 0)
     ON CONFLICT(user_id, bucket, window_start) DO NOTHING`
  )
    .bind(userId, bucket, windowStart)
    .run();
  const result = await env.DB.prepare(
    `UPDATE phone_rate_limits SET count = count + 1
     WHERE user_id = ? AND bucket = ? AND window_start = ? AND count < ?`
  )
    .bind(userId, bucket, windowStart, cap)
    .run();
  return Number(result?.meta?.changes || 0) > 0;
}

async function dropRate(env, userId, bucket, windowStart) {
  await env.DB.prepare(
    `UPDATE phone_rate_limits SET count = MAX(count - 1, 0)
     WHERE user_id = ? AND bucket = ? AND window_start = ?`
  )
    .bind(userId, bucket, windowStart)
    .run();
}

/**
 * Per-minute, per-recipient, and unique-recipient-per-day limits for SMS.
 * Returns a receipt so the caller can refund slots if the send does not go through.
 */
export async function consumeSmsRateLimit(env, userId, peerNumber, now = new Date()) {
  const caps = phoneUsageCaps(env);
  const nowIso = now.toISOString();
  const minuteWindow = utcMinuteKey(now);
  const hourWindow = utcHourKey(now);
  const day = utcDayKey(now);
  const receipt = {
    uniqueInserted: false,
    day,
    peerNumber,
    minuteWindow,
    hourWindow
  };

  const minuteOk = await bumpRate(env, userId, 'sms', minuteWindow, caps.smsPerMinute, nowIso);
  if (!minuteOk) {
    return {
      ok: false,
      code: 'sms_rate',
      message: 'Slow down — you can only send a few texts per minute from this number.'
    };
  }
  const hourOk = await bumpRate(
    env,
    userId,
    `sms-peer:${peerNumber}`,
    hourWindow,
    caps.smsPerRecipientHour,
    nowIso
  );
  if (!hourOk) {
    await dropRate(env, userId, 'sms', minuteWindow);
    return {
      ok: false,
      code: 'sms_peer_rate',
      message: 'You’ve texted that number too many times in the last hour. Try again later.'
    };
  }

  const unique = await env.DB.prepare(
    `INSERT INTO phone_sms_recipients (user_id, day, peer_number, first_at)
     SELECT ?, ?, ?, ?
     WHERE EXISTS (
       SELECT 1 FROM phone_sms_recipients WHERE user_id = ? AND day = ? AND peer_number = ?
     ) OR (
       SELECT COUNT(*) FROM phone_sms_recipients WHERE user_id = ? AND day = ?
     ) < ?
     ON CONFLICT(user_id, day, peer_number) DO NOTHING`
  )
    .bind(
      userId,
      day,
      peerNumber,
      nowIso,
      userId,
      day,
      peerNumber,
      userId,
      day,
      caps.smsUniqueRecipientsDay
    )
    .run();
  if (Number(unique?.meta?.changes || 0) > 0) {
    return { ok: true, ...receipt, uniqueInserted: true };
  }

  const already = await env.DB.prepare(
    `SELECT peer_number FROM phone_sms_recipients WHERE user_id = ? AND day = ? AND peer_number = ?`
  )
    .bind(userId, day, peerNumber)
    .first();
  if (already) return { ok: true, ...receipt, uniqueInserted: false };

  await dropRate(env, userId, 'sms', minuteWindow);
  await dropRate(env, userId, `sms-peer:${peerNumber}`, hourWindow);
  return {
    ok: false,
    code: 'sms_bulk_blocked',
    message: 'This number is for person-to-person texts, not bulk sending. Try fewer recipients today.'
  };
}

/**
 * Refunds per-minute / per-recipient counters. The unique-recipient row is
 * dropped only when this attempt inserted it *and* no successful outbound
 * to that peer exists for the day (overlapping sends must not wipe a slot
 * that another send already used).
 */
export async function refundSmsRateLimit(env, userId, receipt, now = new Date()) {
  if (!receipt) return;
  const peerNumber = String(receipt.peerNumber || '');
  const minuteWindow = receipt.minuteWindow || utcMinuteKey(now);
  const hourWindow = receipt.hourWindow || utcHourKey(now);
  const day = receipt.day || utcDayKey(now);
  await dropRate(env, userId, 'sms', minuteWindow);
  if (peerNumber) await dropRate(env, userId, `sms-peer:${peerNumber}`, hourWindow);
  if (receipt.uniqueInserted && peerNumber) {
    await env.DB.prepare(
      `DELETE FROM phone_sms_recipients
       WHERE user_id = ? AND day = ? AND peer_number = ?
         AND NOT EXISTS (
           SELECT 1 FROM phone_messages
           WHERE user_id = ?
             AND peer_number = ?
             AND direction = 'outbound'
             AND status != 'failed'
             AND substr(received_at, 1, 10) = ?
         )`
    )
      .bind(userId, day, peerNumber, userId, peerNumber, day)
      .run();
  }
}

export async function consumeCallRateLimit(env, userId, now = new Date()) {
  const caps = phoneUsageCaps(env);
  const ok = await bumpRate(env, userId, 'call', utcMinuteKey(now), caps.callsPerMinute, now.toISOString());
  if (!ok) {
    return {
      ok: false,
      code: 'call_rate',
      message: 'Slow down — you can only start a few calls per minute from this number.'
    };
  }
  return { ok: true };
}

export async function isOptedOut(env, lineId, peerNumber) {
  const row = await env.DB.prepare(
    `SELECT peer_number FROM phone_opt_outs WHERE line_id = ? AND peer_number = ?`
  )
    .bind(lineId, peerNumber)
    .first();
  return Boolean(row);
}

export async function recordOptOut(env, lineId, peerNumber, source = 'stop') {
  if (!lineId || !peerNumber) return;
  await env.DB.prepare(
    `INSERT INTO phone_opt_outs (line_id, peer_number, opted_out_at, source)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(line_id, peer_number) DO UPDATE SET opted_out_at = excluded.opted_out_at, source = excluded.source`
  )
    .bind(lineId, peerNumber, new Date().toISOString(), source)
    .run();
}

export async function clearOptOut(env, lineId, peerNumber) {
  if (!lineId || !peerNumber) return;
  await env.DB.prepare(`DELETE FROM phone_opt_outs WHERE line_id = ? AND peer_number = ?`)
    .bind(lineId, peerNumber)
    .run();
}
