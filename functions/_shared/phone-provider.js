/**
 * Phone-number providers for private numbers (numbers a user keeps).
 *
 * Every provider exposes the same small surface so the rest of the feature
 * never talks to a carrier API directly:
 *   searchNumbers({ areaCode, limit }) -> [{ phoneNumber, locality, region }]
 *   orderNumber({ phoneNumber, reference }) -> { orderId, status }
 *   orderStatus(orderId) -> 'pending' | 'success' | 'failure'
 *   releaseNumber(phoneNumber) -> true
 *   verifyInbound(request, rawBody) -> boolean
 *   parseInbound(rawBody) -> [{ id, from, to[], text, receivedAt, kind, mediaCount }]
 *
 * PHONE_PROVIDER picks the provider: 'telnyx' (default) or 'mock' for local
 * development and tests. Never set 'mock' in production.
 */

const TELNYX_BASE = 'https://api.telnyx.com/v2';
const SIGNATURE_TOLERANCE_SECONDS = 300;

const encoder = new TextEncoder();

/** US/Canada NANP number in E.164, e.g. +14155550123. */
export const NANP_E164 = /^\+1[2-9]\d{2}[2-9]\d{6}$/;

function httpError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export function normalizeUsNumber(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  const national = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  const e164 = `+1${national}`;
  return national.length === 10 && NANP_E164.test(e164) ? e164 : '';
}

export function sanitizeAreaCode(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  return /^[2-9]\d{2}$/.test(digits) ? digits : '';
}

export function formatUsNumber(e164) {
  const number = normalizeUsNumber(e164);
  if (!number) return String(e164 || '');
  return `(${number.slice(2, 5)}) ${number.slice(5, 8)}-${number.slice(8)}`;
}

export function phoneProviderName(env) {
  return String(env?.PHONE_PROVIDER || 'telnyx').trim().toLowerCase();
}

export function phoneProviderConfigured(env) {
  const name = phoneProviderName(env);
  if (name === 'mock') return true;
  if (name === 'telnyx') {
    return Boolean(
      String(env?.TELNYX_API_KEY || '').trim() &&
        String(env?.TELNYX_MESSAGING_PROFILE_ID || '').trim() &&
        String(env?.TELNYX_PUBLIC_KEY || '').trim()
    );
  }
  return false;
}

/**
 * Whether the app shows the "My number" sidebar item: once TELNYX_API_KEY is
 * set in production, or always with the local mock provider.
 */
export function privateNumberNavEnabled(env) {
  return phoneProviderName(env) === 'mock' || Boolean(String(env?.TELNYX_API_KEY || '').trim());
}

export function getPhoneProvider(env) {
  const name = phoneProviderName(env);
  if (!phoneProviderConfigured(env)) {
    throw httpError('Private numbers are not configured yet.', 503);
  }
  if (name === 'mock') return mockProvider();
  return telnyxProvider(env);
}

function normalizeOrderStatus(value) {
  const status = String(value || '').trim().toLowerCase();
  if (status === 'success') return 'success';
  if (status === 'failure' || status === 'failed' || status === 'cancelled') return 'failure';
  return 'pending';
}

function base64ToBytes(value) {
  const binary = atob(String(value || '').trim());
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

/** Verifies Telnyx's Ed25519 signature over `${timestamp}|${rawBody}`. */
export async function verifyTelnyxSignature({ rawBody, signature, timestamp, publicKey, now = Date.now() }) {
  if (!rawBody || !signature || !timestamp || !publicKey) return false;
  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds)) return false;
  if (Math.abs(now / 1000 - seconds) > SIGNATURE_TOLERANCE_SECONDS) return false;
  try {
    const key = await crypto.subtle.importKey('raw', base64ToBytes(publicKey), { name: 'Ed25519' }, false, [
      'verify'
    ]);
    return await crypto.subtle.verify(
      { name: 'Ed25519' },
      key,
      base64ToBytes(signature),
      encoder.encode(`${timestamp}|${rawBody}`)
    );
  } catch {
    return false;
  }
}

/** Normalizes a Telnyx message.received webhook into provider-neutral messages. */
export function parseTelnyxInbound(rawBody) {
  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return [];
  }
  const data = event?.data;
  if (data?.event_type !== 'message.received') return [];
  const payload = data.payload || {};
  const id = String(payload.id || '').trim();
  const from = String(payload.from?.phone_number || '').trim();
  const to = (Array.isArray(payload.to) ? payload.to : [])
    .map((recipient) => normalizeUsNumber(recipient?.phone_number))
    .filter(Boolean);
  if (!id || !to.length) return [];
  const media = Array.isArray(payload.media) ? payload.media : [];
  return [
    {
      id,
      from: from.slice(0, 32),
      to,
      text: String(payload.text || '').slice(0, 2000),
      receivedAt: String(payload.received_at || data.occurred_at || new Date().toISOString()),
      kind: String(payload.type || 'SMS').toUpperCase() === 'MMS' ? 'mms' : 'sms',
      mediaCount: media.length
    }
  ];
}

function regionName(item, type) {
  const regions = Array.isArray(item?.region_information) ? item.region_information : [];
  return String(regions.find((region) => region?.region_type === type)?.region_name || '');
}

async function telnyxFetch(env, path, { method = 'GET', body, searchParams } = {}) {
  const url = new URL(`${TELNYX_BASE}${path}`);
  for (const [key, value] of searchParams || []) url.searchParams.append(key, value);
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        authorization: `Bearer ${String(env.TELNYX_API_KEY).trim()}`,
        accept: 'application/json',
        ...(body ? { 'content-type': 'application/json' } : {})
      },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw httpError('The phone provider could not be reached. Try again.', 502);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = data?.errors?.[0]?.detail || data?.errors?.[0]?.title || '';
    const error = httpError(detail || `Phone provider error (${response.status}).`, response.status >= 500 ? 502 : response.status);
    error.providerStatus = response.status;
    throw error;
  }
  return data;
}

function telnyxProvider(env) {
  return {
    name: 'telnyx',

    async searchNumbers({ areaCode = '', limit = 10 } = {}) {
      const params = [
        ['filter[country_code]', 'US'],
        ['filter[phone_number_type]', 'local'],
        ['filter[features][]', 'sms'],
        ['filter[exclude_held_numbers]', 'true'],
        ['filter[limit]', String(Math.min(Math.max(Number(limit) || 10, 1), 20))]
      ];
      const code = sanitizeAreaCode(areaCode);
      if (code) params.push(['filter[national_destination_code]', code]);
      const data = await telnyxFetch(env, '/available_phone_numbers', { searchParams: params });
      return (Array.isArray(data?.data) ? data.data : [])
        .map((item) => ({
          phoneNumber: normalizeUsNumber(item?.phone_number),
          locality: regionName(item, 'location') || regionName(item, 'rate_center'),
          region: regionName(item, 'state')
        }))
        .filter((item) => item.phoneNumber);
    },

    async orderNumber({ phoneNumber, reference = '' }) {
      try {
        const data = await telnyxFetch(env, '/number_orders', {
          method: 'POST',
          body: {
            phone_numbers: [{ phone_number: phoneNumber }],
            messaging_profile_id: String(env.TELNYX_MESSAGING_PROFILE_ID).trim(),
            customer_reference: String(reference).slice(0, 64)
          }
        });
        const order = data?.data || {};
        return {
          orderId: String(order.id || ''),
          status: normalizeOrderStatus(order.phone_numbers?.[0]?.status || order.status)
        };
      } catch (error) {
        if (error.providerStatus >= 400 && error.providerStatus < 500) {
          throw httpError('That number is no longer available. Pick another one.', 409);
        }
        throw error;
      }
    },

    async orderStatus(orderId) {
      const data = await telnyxFetch(env, `/number_orders/${encodeURIComponent(orderId)}`);
      const order = data?.data || {};
      return normalizeOrderStatus(order.phone_numbers?.[0]?.status || order.status);
    },

    async releaseNumber(phoneNumber) {
      try {
        await telnyxFetch(env, `/phone_numbers/${encodeURIComponent(phoneNumber)}`, { method: 'DELETE' });
      } catch (error) {
        // Already gone at the provider: nothing left to release.
        if (error.providerStatus !== 404) throw error;
      }
      return true;
    },

    verifyInbound(request, rawBody) {
      return verifyTelnyxSignature({
        rawBody,
        signature: request.headers.get('telnyx-signature-ed25519'),
        timestamp: request.headers.get('telnyx-timestamp'),
        publicKey: env.TELNYX_PUBLIC_KEY
      });
    },

    parseInbound: parseTelnyxInbound
  };
}

/** Local-only provider: fake numbers, instant orders, Telnyx-shaped webhooks. */
function mockProvider() {
  return {
    name: 'mock',

    async searchNumbers({ areaCode = '', limit = 10 } = {}) {
      const code = sanitizeAreaCode(areaCode) || '415';
      const count = Math.min(Math.max(Number(limit) || 10, 1), 20);
      return Array.from({ length: count }, (_, index) => ({
        phoneNumber: `+1${code}555${String(1000 + index * 37).slice(-4)}`,
        locality: 'Test City',
        region: 'CA'
      }));
    },

    async orderNumber() {
      return { orderId: `mock-order-${crypto.randomUUID()}`, status: 'success' };
    },

    async orderStatus() {
      return 'success';
    },

    async releaseNumber() {
      return true;
    },

    async verifyInbound() {
      return true;
    },

    parseInbound: parseTelnyxInbound
  };
}
