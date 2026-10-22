/**
 * Watch an owned LoginScout inbox (and optional burner) for a confirmation.
 * Uses the existing temp-mail inbox and burner check endpoints only.
 */

import { extractWatchHit, isLoginScoutInbox } from './extract.js';
import { BURNER_URL, MAIL_TEMP_URL, callJsonApi, mintPayload } from './mint.js';

export const WATCH_INTERVALS_MS = Object.freeze([5_000, 10_000, 15_000]);
export const WATCH_INTERVAL_CAP_MS = 20_000;
export const WATCH_MAX_MS = 10 * 60 * 1000;
export const WATCH_INBOX_LIMIT = 12;
export const BURNER_WATCH_INTERVALS_MS = Object.freeze([15_000, 30_000]);
export const BURNER_WATCH_INTERVAL_CAP_MS = 30_000;
export const WATCH_RATE_LIMIT_MIN_MS = 30_000;
export const WATCH_ERROR_MIN_MS = 10_000;
export const WATCH_RETRY_AFTER_MAX_MS = 120_000;

export function nextWatchDelayMs(attemptIndex) {
  const index = Math.max(0, Number(attemptIndex) || 0);
  if (index < WATCH_INTERVALS_MS.length) return WATCH_INTERVALS_MS[index];
  return WATCH_INTERVAL_CAP_MS;
}

export function nextBurnerWatchDelayMs(attemptIndex) {
  const index = Math.max(0, Number(attemptIndex) || 0);
  if (index < BURNER_WATCH_INTERVALS_MS.length) return BURNER_WATCH_INTERVALS_MS[index];
  return BURNER_WATCH_INTERVAL_CAP_MS;
}

export function shouldPollBurner(lastBurnerAt, now, completedPolls = 0) {
  if (lastBurnerAt == null || !Number.isFinite(Number(lastBurnerAt))) return true;
  const wait = nextBurnerWatchDelayMs(Math.max(0, Number(completedPolls) - 1));
  return Number(now) - Number(lastBurnerAt) >= wait;
}

export function watchDeadlineReached(startedAt, now, maxMs = WATCH_MAX_MS) {
  return Number(now) - Number(startedAt) >= maxMs;
}

export function shouldPauseWatch(hidden) {
  return Boolean(hidden);
}

export function parseRetryAfterMs(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return 0;
  const seconds = Number(raw);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, WATCH_RETRY_AFTER_MAX_MS);
  }
  const date = Date.parse(raw);
  if (!Number.isFinite(date)) return 0;
  return Math.min(Math.max(0, date - Date.now()), WATCH_RETRY_AFTER_MAX_MS);
}

export function isWatchRateLimitError(error) {
  return Number(error?.status) === 429;
}

export function watchBackoffMs(error, attemptIndex) {
  if (isWatchRateLimitError(error)) {
    return Math.max(WATCH_RATE_LIMIT_MIN_MS, parseRetryAfterMs(error.retryAfter) || WATCH_RATE_LIMIT_MIN_MS);
  }
  return Math.max(nextWatchDelayMs(attemptIndex), WATCH_ERROR_MIN_MS);
}

export function captureWatchBinding({ accountId = '', address = '', orderId = '' } = {}) {
  return Object.freeze({
    accountId: String(accountId || ''),
    address: String(address || ''),
    orderId: String(orderId || '')
  });
}

export function emptyWatchHit() {
  return { found: false, emailCode: '', smsCode: '', link: '', sender: '' };
}

function cancelledPoll(extra = {}) {
  return {
    cancelled: true,
    inbox: extra.inbox || { skipped: true, code: 'aborted', messages: [] },
    burner: extra.burner || { skipped: true, code: 'aborted', order: null },
    hit: emptyWatchHit()
  };
}

function aborted(signal) {
  return Boolean(signal?.aborted);
}

/**
 * @param {{ canMint?: boolean }} access
 * @param {{ username?: string, authHash?: string }} credentials
 * @param {{ address?: string, since?: string, cursor?: string, fetcher?: typeof fetch, signal?: AbortSignal }} [options]
 */
export async function pollInboxIfPaid(access, credentials, options = {}) {
  if (aborted(options.signal)) return { skipped: true, code: 'aborted', messages: [] };
  if (!access?.canMint) return { skipped: true, code: 'E001', messages: [] };
  const address = String(options.address || '').trim();
  if (!address || !isLoginScoutInbox(address)) {
    return { skipped: true, code: 'not_loginscout', messages: [] };
  }
  const fetcher = options.fetcher || globalThis.fetch;
  const data = await callJsonApi(
    MAIL_TEMP_URL,
    mintPayload('inbox', credentials, {
      address,
      since: options.since || '',
      cursor: options.cursor || options.since || '',
      limit: WATCH_INBOX_LIMIT
    }),
    fetcher
  );
  if (aborted(options.signal)) return { skipped: true, code: 'aborted', messages: [] };
  return {
    skipped: false,
    code: '',
    messages: data.mailbox?.messages || [],
    mailbox: data.mailbox || null
  };
}

/**
 * Reuses the existing burner `check` action (rate/refund logic unchanged).
 * @param {{ canMint?: boolean }} access
 * @param {{ username?: string, authHash?: string }} credentials
 * @param {{ orderId?: string, fetcher?: typeof fetch, signal?: AbortSignal }} [options]
 */
export async function pollBurnerIfPaid(access, credentials, options = {}) {
  if (aborted(options.signal)) return { skipped: true, code: 'aborted', order: null };
  if (!access?.canMint) return { skipped: true, code: 'E001', order: null };
  const orderId = String(options.orderId || '').trim();
  if (!orderId) return { skipped: true, code: 'no_order', order: null };
  const fetcher = options.fetcher || globalThis.fetch;
  const data = await callJsonApi(
    BURNER_URL,
    mintPayload('check', credentials, { id: orderId, orderId }),
    fetcher
  );
  if (aborted(options.signal)) return { skipped: true, code: 'aborted', order: null };
  return { skipped: false, code: '', order: data.order || null, refund: data.refund || null };
}

export async function pollWatchSources(access, credentials, options = {}) {
  if (aborted(options.signal)) return cancelledPoll();
  const inbox = options.address
    ? await pollInboxIfPaid(access, credentials, options)
    : { skipped: true, code: 'no_inbox', messages: [] };
  if (aborted(options.signal)) return cancelledPoll({ inbox });
  const burner =
    options.orderId && options.pollBurner !== false
      ? await pollBurnerIfPaid(access, credentials, options)
      : { skipped: true, code: options.orderId ? 'burner_wait' : 'no_order', order: null };
  if (aborted(options.signal)) return cancelledPoll({ inbox, burner });
  const hit = extractWatchHit(inbox.messages || [], burner.order, {
    platformUrl: options.platformUrl || ''
  });
  return { inbox, burner, hit };
}

/**
 * Poll `task` with 5s / 10s / 15s / 20s cap. Stops after ~10 minutes, when
 * found, on close/unmount, and pauses while the tab is hidden.
 * Transient errors (including 429) back off and retry until the cap.
 *
 * @param {(ctx?: { signal?: AbortSignal }) => Promise<{ found?: boolean } | void>} task
 * @param {{
 *   now?: () => number,
 *   maxMs?: number,
 *   hidden?: () => boolean,
 *   setTimeoutFn?: (fn: () => void, ms: number) => any,
 *   clearTimeoutFn?: (id: any) => void,
 *   addEventListenerFn?: (type: string, fn: () => void) => void,
 *   removeEventListenerFn?: (type: string, fn: () => void) => void,
 *   onFound?: (result: any) => void,
 *   onTimeout?: (info?: { error?: any }) => void,
 *   onError?: (error: any) => void
 * }} [options]
 */
export function startWatchLoop(task, options = {}) {
  const now = options.now || (() => Date.now());
  const maxMs = options.maxMs ?? WATCH_MAX_MS;
  const hidden =
    options.hidden || (() => typeof document !== 'undefined' && Boolean(document.hidden));
  const setTimeoutFn = options.setTimeoutFn || ((fn, ms) => setTimeout(fn, ms));
  const clearTimeoutFn = options.clearTimeoutFn || ((id) => clearTimeout(id));
  const addEventListenerFn =
    options.addEventListenerFn ||
    ((type, fn) => {
      if (typeof document !== 'undefined') document.addEventListener(type, fn);
    });
  const removeEventListenerFn =
    options.removeEventListenerFn ||
    ((type, fn) => {
      if (typeof document !== 'undefined') document.removeEventListener(type, fn);
    });

  let stopped = false;
  let timer = 0;
  let attempt = 0;
  let inFlight = false;
  let lastError = null;
  const startedAt = now();
  const abort = new AbortController();

  const clearTimer = () => {
    if (timer) {
      clearTimeoutFn(timer);
      timer = 0;
    }
  };

  const finishTimeout = () => {
    if (stopped) return;
    stopped = true;
    abort.abort();
    clearTimer();
    options.onTimeout?.({ error: lastError || null });
  };

  const schedule = (ms) => {
    if (stopped || hidden()) return;
    clearTimer();
    timer = setTimeoutFn(() => {
      void run();
    }, ms);
  };

  const run = async () => {
    if (stopped || inFlight) return;
    if (hidden()) {
      clearTimer();
      return;
    }
    if (watchDeadlineReached(startedAt, now(), maxMs)) {
      finishTimeout();
      return;
    }
    inFlight = true;
    let result = null;
    let error = null;
    try {
      result = await task({ signal: abort.signal });
    } catch (err) {
      error = err;
    } finally {
      inFlight = false;
    }
    if (stopped || abort.signal.aborted) return;
    if (result?.found) {
      stopped = true;
      abort.abort();
      clearTimer();
      try {
        options.onFound?.(result);
      } catch {
        /* UI updates must not escape the loop */
      }
      return;
    }
    if (error) {
      lastError = error;
      try {
        options.onError?.(error);
      } catch {
        /* observers must not escape the loop */
      }
    } else {
      lastError = null;
    }
    if (stopped || hidden()) return;
    if (watchDeadlineReached(startedAt, now(), maxMs)) {
      finishTimeout();
      return;
    }
    const delay = error ? watchBackoffMs(error, attempt) : nextWatchDelayMs(attempt);
    schedule(delay);
    attempt += 1;
  };

  const onVisibility = () => {
    if (stopped) return;
    if (hidden()) {
      clearTimer();
      return;
    }
    void run();
  };

  addEventListenerFn('visibilitychange', onVisibility);
  void run();

  return () => {
    stopped = true;
    abort.abort();
    clearTimer();
    removeEventListenerFn('visibilitychange', onVisibility);
  };
}

export function startVerificationWatch({
  access,
  credentials,
  address = '',
  orderId = '',
  platformUrl = '',
  since = '',
  fetcher = globalThis.fetch,
  ...loopOptions
} = {}) {
  if (!access?.canMint) {
    loopOptions.onTimeout?.({ error: null });
    return () => {};
  }
  const watchSince = since || new Date().toISOString();
  const binding = captureWatchBinding({ address, orderId });
  let lastBurnerAt = null;
  let burnerPolls = 0;
  return startWatchLoop(async ({ signal } = {}) => {
    if (aborted(signal)) return emptyWatchHit();
    const nowTs = (loopOptions.now || Date.now)();
    const burnerDue = Boolean(binding.orderId) && shouldPollBurner(lastBurnerAt, nowTs, burnerPolls);
    const polled = await pollWatchSources(access, credentials, {
      address: binding.address,
      orderId: burnerDue ? binding.orderId : '',
      pollBurner: burnerDue,
      since: watchSince,
      cursor: watchSince,
      platformUrl,
      fetcher,
      signal
    });
    if (aborted(signal)) return emptyWatchHit();
    if (burnerDue) {
      lastBurnerAt = nowTs;
      burnerPolls += 1;
    }
    return polled.hit;
  }, loopOptions);
}
