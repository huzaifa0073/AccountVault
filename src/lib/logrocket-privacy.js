/**
 * LogRocket settings for a password vault. Session replay keeps layout and clicks, but never
 * the vault's contents: every input value and page text is masked, and request and response
 * bodies and credential headers are dropped before anything leaves the browser.
 */

export const LOGROCKET_APP_ID = 'dafmhu/accountvalut';

const SENSITIVE_HEADERS = ['authorization', 'cookie', 'x-vault-auth', 'x-auth-hash'];

/** @param {{ body?: unknown, headers?: Record<string, string> }} entry */
export function dropBodyAndCredentials(entry) {
  if (!entry || typeof entry !== 'object') return entry;
  entry.body = null;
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
