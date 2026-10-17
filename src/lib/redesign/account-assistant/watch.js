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

export function nextWatchDelayMs(attemptIndex) {
  const index = Math.max(0, Number(attemptIndex) || 0);
  if (index < WATCH_INTERVALS_MS.length) return WATCH_INTERVALS_MS[index];
  return WATCH_INTERVAL_CAP_MS;
}

export function watchDeadlineReached(startedAt, now, maxMs = WATCH_MAX_MS) {
  return Number(now) - Number(startedAt) >= maxMs;
}

export function shouldPauseWatch(hidden) {
  return Boolean(hidden);
}

/**
 * @param {{ canMint?: boolean }} access
 * @param {{ username?: string, authHash?: string }} credentials
 * @param {{ address?: string, since?: string, cursor?: string, fetcher?: typeof fetch }} [options]
 */
export async function pollInboxIfPaid(access, credentials, options = {}) {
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
 * @param {{ orderId?: string, fetcher?: typeof fetch }} [options]
 */
export async function pollBurnerIfPaid(access, credentials, options = {}) {
  if (!access?.canMint) return { skipped: true, code: 'E001', order: null };
  const orderId = String(options.orderId || '').trim();
  if (!orderId) return { skipped: true, code: 'no_order', order: null };
  const fetcher = options.fetcher || globalThis.fetch;
  const data = await callJsonApi(
    BURNER_URL,
    mintPayload('check', credentials, { id: orderId, orderId }),
    fetcher
  );
  return { skipped: false, code: '', order: data.order || null, refund: data.refund || null };
}

export async function pollWatchSources(access, credentials, options = {}) {
  const inbox = options.address
    ? await pollInboxIfPaid(access, credentials, options)
    : { skipped: true, code: 'no_inbox', messages: [] };
  const burner = options.orderId
    ? await pollBurnerIfPaid(access, credentials, options)
    : { skipped: true, code: 'no_order', order: null };
  const hit = extractWatchHit(inbox.messages || [], burner.order, {
    platformUrl: options.platformUrl || ''
  });
  return { inbox, burner, hit };
}

/**
 * Poll `task` with 5s / 10s / 15s / 20s cap. Stops after ~10 minutes, when
 * found, on unmount, and pauses while the tab is hidden.
 *
 * @param {() => Promise<{ found?: boolean } | void>} task
 * @param {{
 *   now?: () => number,
 *   maxMs?: number,
 *   hidden?: () => boolean,
 *   setTimeoutFn?: (fn: () => void, ms: number) => any,
 *   clearTimeoutFn?: (id: any) => void,
 *   addEventListenerFn?: (type: string, fn: () => void) => void,
 *   removeEventListenerFn?: (type: string, fn: () => void) => void,
 *   onFound?: (result: any) => void,
 *   onTimeout?: () => void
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
  const startedAt = now();

  const clearTimer = () => {
    if (timer) {
      clearTimeoutFn(timer);
      timer = 0;
    }
  };

  const finishTimeout = () => {
    if (stopped) return;
    stopped = true;
    clearTimer();
    options.onTimeout?.();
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
    try {
      const result = await task();
      if (result?.found) {
        stopped = true;
        clearTimer();
        options.onFound?.(result);
        return;
      }
    } finally {
      inFlight = false;
    }
    if (stopped || hidden()) return;
    if (watchDeadlineReached(startedAt, now(), maxMs)) {
      finishTimeout();
      return;
    }
    schedule(nextWatchDelayMs(attempt));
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
    loopOptions.onTimeout?.();
    return () => {};
  }
  const watchSince = since || new Date().toISOString();
  return startWatchLoop(
    async () => {
      const polled = await pollWatchSources(access, credentials, {
        address,
        orderId,
        since: watchSince,
        cursor: watchSince,
        platformUrl,
        fetcher
      });
      return polled.hit;
    },
    loopOptions
  );
}
