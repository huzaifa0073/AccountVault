/** Admin dashboard lists and support inbox. */
export const ADMIN_POLL_MS = 45_000;
/** User temp-mail inbox / free-tool / account-form helper. */
export const MAIL_POLL_MS = 30_000;
/** Waiting admin/user phone numbers (SMS still refreshable on demand). */
export const NUMBER_POLL_MS = 30_000;
/** Admin support ticket list. */
export const SUPPORT_POLL_MS = 45_000;
/** Sidebar unread badges. */
export const UNREAD_POLL_MS = 45_000;

const MAX_BACKOFF_MS = 300_000;
const FOCUS_GAP_MS = 5_000;

/**
 * Poll `task` while the tab is visible.
 * Pauses on hide, refreshes on focus, never overlaps, backs off on errors.
 *
 * @param {() => (void | Promise<void>)} task
 * @param {{ intervalMs?: number, immediate?: boolean }} [options]
 * @returns {() => void}
 */
export function startVisiblePoll(task, { intervalMs = MAIL_POLL_MS, immediate = false } = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};

  let timer = 0;
  let inFlight = false;
  let stopped = false;
  let delay = intervalMs;
  let failures = 0;
  let lastRun = 0;

  const schedule = (ms) => {
    if (stopped) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      void run();
    }, ms);
  };

  const run = async ({ force = false } = {}) => {
    if (stopped || document.hidden) return;
    if (inFlight) return;
    if (!force && lastRun && Date.now() - lastRun < Math.min(FOCUS_GAP_MS, intervalMs)) {
      schedule(Math.max(0, delay - (Date.now() - lastRun)));
      return;
    }
    inFlight = true;
    lastRun = Date.now();
    try {
      await task();
      failures = 0;
      delay = intervalMs;
    } catch {
      failures += 1;
      delay = Math.min(intervalMs * 2 ** failures, MAX_BACKOFF_MS);
    } finally {
      inFlight = false;
      if (!stopped && !document.hidden) schedule(delay);
    }
  };

  const onVisibility = () => {
    if (document.hidden) {
      window.clearTimeout(timer);
      timer = 0;
      return;
    }
    delay = intervalMs;
    void run({ force: true });
  };

  const onFocus = () => {
    if (document.hidden) return;
    delay = intervalMs;
    void run();
  };

  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('focus', onFocus);
  if (immediate) void run({ force: true });
  else schedule(intervalMs);

  return () => {
    stopped = true;
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('focus', onFocus);
  };
}
