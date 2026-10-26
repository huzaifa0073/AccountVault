/**
 * LogRocket settings for a password vault. Session replay keeps layout and clicks, but never
 * the vault's contents: every input value and page text is masked, and request and response
 * bodies and credential headers are dropped before anything leaves the browser.
 *
 * Do not call LogRocket.identify. Vault usernames, emails, and other user identifiers must
 * never go to r.logr-in.com (that is the /i?u=...&is=IDENTIFIED beacon).
 */

export const LOGROCKET_APP_ID = 'dafmhu/accountvalut';

const SENSITIVE_HEADERS = ['authorization', 'cookie', 'x-vault-auth', 'x-auth-hash'];
const IDENTIFIER_QUERY_KEYS = ['u', 'uid', 'user', 'username', 'email', 'name'];

/** @param {string} raw */
export function stripIdentifierQuery(raw) {
  if (typeof raw !== 'string' || !raw) return raw;
  try {
    const url = new URL(raw, 'https://r.logr-in.com');
    for (const key of IDENTIFIER_QUERY_KEYS) url.searchParams.delete(key);
    if (/^https?:\/\//i.test(raw)) return url.toString();
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return raw;
  }
}

/** @param {{ body?: unknown, headers?: Record<string, string>, url?: string }} entry */
export function dropBodyAndCredentials(entry) {
  if (!entry || typeof entry !== 'object') return entry;
  entry.body = null;
  if (typeof entry.url === 'string') entry.url = stripIdentifierQuery(entry.url);
  if (entry.headers && typeof entry.headers === 'object') {
    for (const name of Object.keys(entry.headers)) {
      if (SENSITIVE_HEADERS.includes(name.toLowerCase())) entry.headers[name] = '[redacted]';
    }
  }
  return entry;
}

export function logRocketOptions() {
  return {
    shouldCaptureIP: false,
    dom: {
      inputSanitizer: true,
      textSanitizer: true
    },
    network: {
      requestSanitizer: dropBodyAndCredentials,
      responseSanitizer: dropBodyAndCredentials
    }
  };
}
