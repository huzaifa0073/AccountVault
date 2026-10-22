/**
 * Premium-only mint wrappers. Free (E001) never calls mailbox or burner APIs.
 */

export const MAIL_TEMP_URL = '/api/mail/temp';
export const BURNER_URL = '/api/phone/burner';

export function mintPayload(action, credentials = {}, extra = {}) {
  return { action, ...credentials, ...extra };
}

export async function callJsonApi(url, body, fetcher = globalThis.fetch) {
  const response = await fetcher(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = /** @type {Error & { status?: number, code?: string, retryAfter?: string }} */ (
      new Error(data.error || 'Request failed.')
    );
    error.status = response.status;
    error.code = data.code || '';
    error.retryAfter =
      (typeof response.headers?.get === 'function' && response.headers.get('Retry-After')) ||
      data.retryAfter ||
      '';
    throw error;
  }
  return data;
}

/**
 * @param {{ canMint?: boolean }} access
 * @param {{ username?: string, authHash?: string }} credentials
 * @param {{ keep?: boolean, displayName?: string, fetcher?: typeof fetch }} [options]
 */
export async function mintInboxIfPaid(access, credentials, options = {}) {
  if (!access?.canMint) {
    return { skipped: true, code: 'E001', mailbox: null };
  }
  const fetcher = options.fetcher || globalThis.fetch;
  const created = await callJsonApi(
    MAIL_TEMP_URL,
    mintPayload('create', credentials, { displayName: options.displayName || '' }),
    fetcher
  );
  const address = created.mailbox?.address || '';
  if (options.keep && address) {
    const kept = await callJsonApi(
      MAIL_TEMP_URL,
      mintPayload('keep', credentials, { address, label: options.displayName || '' }),
      fetcher
    );
    return { skipped: false, code: '', mailbox: kept.mailbox || created.mailbox, kept: true };
  }
  return { skipped: false, code: '', mailbox: created.mailbox || null, kept: false };
}

export async function keepInboxIfPaid(access, credentials, address, options = {}) {
  if (!access?.canMint) {
    return { skipped: true, code: 'E001', mailbox: null };
  }
  const nextAddress = String(address || '').trim();
  if (!nextAddress) return { skipped: false, code: '', mailbox: null, kept: false };
  const fetcher = options.fetcher || globalThis.fetch;
  const kept = await callJsonApi(
    MAIL_TEMP_URL,
    mintPayload('keep', credentials, { address: nextAddress, label: options.label || '' }),
    fetcher
  );
  return { skipped: false, code: '', mailbox: kept.mailbox || null, kept: true };
}

/**
 * @param {{ canMint?: boolean }} access
 * @param {{ username?: string, authHash?: string }} credentials
 * @param {{ product?: string, country?: string, operator?: string, fetcher?: typeof fetch }} [options]
 */
export async function mintBurnerIfPaid(access, credentials, options = {}) {
  if (!access?.canMint) {
    return { skipped: true, code: 'E001', order: null };
  }
  const fetcher = options.fetcher || globalThis.fetch;
  const data = await callJsonApi(
    BURNER_URL,
    mintPayload('buy', credentials, {
      country: options.country || 'usa',
      operator: options.operator || 'any',
      product: options.product || burnerProductFor(options.platformName)
    }),
    fetcher
  );
  return { skipped: false, code: '', order: data.order || null, quota: data.quota || null };
}

export function burnerProductFor(platformName) {
  const key = String(platformName || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
  if (key.includes('discord')) return 'discord';
  if (key.includes('steam')) return 'steam';
  if (key.includes('google') || key.includes('gmail')) return 'google';
  if (key.includes('microsoft') || key.includes('xbox')) return 'microsoft';
  if (key.includes('apple') || key.includes('icloud')) return 'apple';
  if (key.includes('twitch')) return 'other';
  return 'other';
}

export function assertNoSecretFields(payload) {
  const raw = typeof payload === 'string' ? payload : JSON.stringify(payload || {});
  return !/"password"\s*:/.test(raw) && !/"vault"\s*:/.test(raw);
}
