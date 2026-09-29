/**
 * Phone-number providers for private numbers (numbers a user keeps).
 *
 * Every provider exposes the same small surface so the rest of the feature
 * never talks to a carrier API directly:
 *   searchNumbers({ areaCode, limit }) -> [{ phoneNumber, locality, region }]
 *   orderNumber({ phoneNumber, reference }) -> { orderId, status }
 *   orderStatus(orderId) -> 'pending' | 'success' | 'failure'
 *   releaseNumber(phoneNumber) -> true
 *   configureNumber({ phoneNumber }) -> true
 *   sendSms({ from, to, text, webhookUrl }) -> { id, status }
 *   verifyInbound(request, rawBody) -> boolean
 *   parseInbound(rawBody) -> [{ id, from, to[], text, receivedAt, kind, mediaCount }]
 *   parseStatus(rawBody) -> [{ id, status }]
 *   parseVoiceCallback(rawBody, contentType) -> voice event | null
 *   voiceConfigured() -> boolean
 *   ensureVoiceCredential({ lineId, existing }) -> { credentialId, sipUsername }
 *   deleteVoiceCredential(credentialId) -> true
 *   voiceToken(credentialId) -> { token, sipUsername }
 *   sipUri(sipUsername) -> string
 *   createOutboundCall({ from, to, url, statusCallback, timeLimit }) -> { callId, status }
 *   buildInboundCallInstructions({ sipUri, callerId, timeout, actionUrl }) -> xml
 *   buildOutboundConnectInstructions({ destination, callerId, timeout, actionUrl, timeLimit }) -> xml
 *   buildHangupInstructions() -> xml
 *
 * PHONE_PROVIDER picks the provider: 'telnyx' (default) or 'mock' for local
 * development and tests. Never set 'mock' in production.
 *
 * Voice uses a TeXML application on each DID (so inbound PSTN routes per
 * subscriber) plus a Credential Connection + telephony credential so the
 * browser can register with Telnyx WebRTC. The SDK never places PSTN calls
 * itself; outbound calls are created by our Worker so usage caps apply.
 */

import { escapeXml } from './phone-guards.js';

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
 * Voice needs a TeXML app (inbound PSTN routing) and a Credential Connection
 * (WebRTC registration). Account SID is used to start outbound TeXML calls.
 */
export function voiceConfigured(env) {
  if (phoneProviderName(env) === 'mock') return true;
  return Boolean(
    String(env?.TELNYX_VOICE_CONNECTION_ID || '').trim() &&
      String(env?.TELNYX_TEXML_APP_ID || '').trim() &&
      String(env?.TELNYX_ACCOUNT_SID || '').trim()
  );
}

/**
 * Whether the app shows the "My number" sidebar item: once TELNYX_API_KEY is
 * set in production, or always with the local mock provider.
 */
export function privateNumberNavEnabled(env) {
  return phoneProviderName(env) === 'mock' || Boolean(String(env?.TELNYX_API_KEY || '').trim());
}

export function phoneWebhookBase(request, env) {
  const configured = String(env?.PHONE_WEBHOOK_BASE_URL || '').trim().replace(/\/$/, '');
  if (configured) return configured;
  try {
    return new URL(request.url).origin;
  } catch {
    return 'https://loginscout.com';
  }
}

export function getPhoneProvider(env) {
  const name = phoneProviderName(env);
  if (!phoneProviderConfigured(env)) {
    throw httpError('Private numbers are not configured yet.', 503);
  }
  if (name === 'mock') return mockProvider(env);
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

function parseJsonEvent(rawBody) {
  try {
    return JSON.parse(rawBody);
  } catch {
    return null;
  }
}

/** Normalizes a Telnyx message.received webhook into provider-neutral messages. */
export function parseTelnyxInbound(rawBody) {
  const event = parseJsonEvent(rawBody);
  if (!event) return [];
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

function normalizeDeliveryStatus(eventType, payload) {
  const type = String(eventType || '').toLowerCase();
  if (type === 'message.failed') return 'failed';
  const toStatus = String(payload?.to?.[0]?.status || payload?.errors?.[0]?.code || '').toLowerCase();
  if (toStatus === 'delivered') return 'delivered';
  if (toStatus === 'sending_failed' || toStatus === 'delivery_failed' || toStatus === 'failed' || toStatus === 'undelivered') {
    return 'failed';
  }
  if (type === 'message.finalized') return toStatus === 'webhook_delivered' ? 'delivered' : 'sent';
  if (type === 'message.sent') return 'sent';
  return '';
}

/** Delivery receipts: message.sent / message.finalized / message.failed. */
export function parseTelnyxMessageStatus(rawBody) {
  const event = parseJsonEvent(rawBody);
  if (!event) return [];
  const data = event?.data;
  const status = normalizeDeliveryStatus(data?.event_type, data?.payload);
  if (!status) return [];
  const payload = data.payload || {};
  const id = String(payload.id || '').trim();
  if (!id) return [];
  return [{ id, status, completedAt: String(data.occurred_at || payload.completed_at || new Date().toISOString()) }];
}

function parseFormBody(rawBody) {
  const params = new URLSearchParams(String(rawBody || ''));
  const out = {};
  for (const [key, value] of params.entries()) out[key] = value;
  return out;
}

function mapDialStatus(value) {
  const status = String(value || '').trim().toLowerCase();
  if (status === 'completed' || status === 'answered') return 'completed';
  if (status === 'busy') return 'busy';
  if (status === 'failed' || status === 'canceled' || status === 'cancelled') return 'failed';
  if (status === 'no-answer' || status === 'no_answer') return 'missed';
  if (status === 'ringing' || status === 'initiated' || status === 'queued' || status === 'in-progress') return 'ringing';
  return status || '';
}

/**
 * TeXML action/status callbacks (form) and Call Control JSON events.
 * Returns a provider-neutral voice event or null.
 */
export function parseTelnyxVoiceCallback(rawBody, contentType = '') {
  const type = String(contentType || '').toLowerCase();
  if (type.includes('json')) {
    const event = parseJsonEvent(rawBody);
    const data = event?.data;
    if (!data) return null;
    const payload = data.payload || {};
    const eventType = String(data.event_type || '');
    let status = '';
    if (eventType === 'call.initiated' || eventType === 'call.answered') status = 'ringing';
    if (eventType === 'call.answered') status = 'answered';
    if (eventType === 'call.hangup' || eventType === 'call.bridged') {
      const hangup = String(payload.hangup_cause || payload.state || '').toLowerCase();
      status = hangup === 'originator_cancel' || hangup === 'timeout' ? 'missed' : 'completed';
    }
    const duration = Number(payload.duration_secs || Math.round(Number(payload.duration_millis || 0) / 1000) || 0);
    return {
      callId: String(payload.call_control_id || payload.call_session_id || data.id || ''),
      from: String(payload.from || '').trim(),
      to: String(payload.to || '').trim(),
      status,
      durationSeconds: Number.isFinite(duration) ? Math.max(0, Math.trunc(duration)) : 0,
      eventType
    };
  }

  const form = parseFormBody(rawBody);
  if (!form.CallSid && !form.From && !form.To) return null;
  const dialStatus = mapDialStatus(form.DialCallStatus || form.CallStatus);
  const duration = Number(form.DialCallDuration || form.CallDuration || 0);
  return {
    callId: String(form.CallSid || form.DialCallSid || ''),
    from: String(form.From || '').trim(),
    to: String(form.To || '').trim(),
    status: dialStatus || 'ringing',
    durationSeconds: Number.isFinite(duration) ? Math.max(0, Math.trunc(duration)) : 0,
    eventType: form.DialCallStatus ? 'dial.complete' : String(form.CallStatus || 'texml')
  };
}

export function buildTelnyxHangupTexml() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Hangup />
</Response>`;
}

export function buildTelnyxInboundDialTexml({ sipUri, callerId, timeout = 30, actionUrl = '', timeLimit = 0 }) {
  const timeoutSecs = Math.min(60, Math.max(10, Number(timeout) || 30));
  const action = actionUrl ? ` action="${escapeXml(actionUrl)}" method="POST"` : '';
  const caller = callerId ? ` callerId="${escapeXml(callerId)}"` : '';
  const limitSecs = Math.trunc(Number(timeLimit) || 0);
  if (limitSecs < 60) return buildTelnyxHangupTexml();
  const limit = ` timeLimit="${Math.min(14400, limitSecs)}"`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Dial timeout="${timeoutSecs}" answerOnBridge="true"${caller}${action}${limit}>
    <Sip>${escapeXml(sipUri)}</Sip>
  </Dial>
</Response>`;
}

export function buildTelnyxConnectDestTexml({ destination, callerId, timeout = 30, actionUrl = '', timeLimit = 0 }) {
  const timeoutSecs = Math.min(60, Math.max(10, Number(timeout) || 30));
  const action = actionUrl ? ` action="${escapeXml(actionUrl)}" method="POST"` : '';
  const caller = callerId ? ` callerId="${escapeXml(callerId)}"` : '';
  const limitSecs = Math.trunc(Number(timeLimit) || 0);
  if (limitSecs < 60) return buildTelnyxHangupTexml();
  const limit = ` timeLimit="${Math.min(14400, limitSecs)}"`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Dial timeout="${timeoutSecs}" answerOnBridge="true"${caller}${action}${limit}>
    <Number>${escapeXml(destination)}</Number>
  </Dial>
</Response>`;
}

export function telnyxSipUri(sipUsername) {
  const user = String(sipUsername || '').trim();
  return user ? `sip:${user}@sip.telnyx.com` : '';
}

function regionName(item, type) {
  const regions = Array.isArray(item?.region_information) ? item.region_information : [];
  return String(regions.find((region) => region?.region_type === type)?.region_name || '');
}

async function telnyxFetch(env, path, { method = 'GET', body, searchParams, raw = false } = {}) {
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
  if (raw) {
    const text = await response.text();
    if (!response.ok) {
      const error = httpError(`Phone provider error (${response.status}).`, response.status >= 500 ? 502 : response.status);
      error.providerStatus = response.status;
      throw error;
    }
    return text;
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
  const texmlAppId = String(env.TELNYX_TEXML_APP_ID || '').trim();
  const voiceConnectionId = String(env.TELNYX_VOICE_CONNECTION_ID || '').trim();
  const accountSid = String(env.TELNYX_ACCOUNT_SID || '').trim();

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
      if (voiceConfigured(env)) params.push(['filter[features][]', 'voice']);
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
        const body = {
          phone_numbers: [{ phone_number: phoneNumber }],
          messaging_profile_id: String(env.TELNYX_MESSAGING_PROFILE_ID).trim(),
          customer_reference: String(reference).slice(0, 64)
        };
        if (texmlAppId) body.connection_id = texmlAppId;
        const data = await telnyxFetch(env, '/number_orders', { method: 'POST', body });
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

    async configureNumber({ phoneNumber }) {
      if (!texmlAppId) return true;
      try {
        await telnyxFetch(env, `/phone_numbers/${encodeURIComponent(phoneNumber)}`, {
          method: 'PATCH',
          body: {
            connection_id: texmlAppId,
            messaging_profile_id: String(env.TELNYX_MESSAGING_PROFILE_ID).trim()
          }
        });
      } catch (error) {
        if (error.providerStatus !== 404) throw error;
      }
      return true;
    },

    async sendSms({ from, to, text, webhookUrl = '' }) {
      const body = {
        from,
        to,
        text,
        type: 'SMS',
        messaging_profile_id: String(env.TELNYX_MESSAGING_PROFILE_ID).trim()
      };
      if (webhookUrl) body.webhook_url = webhookUrl;
      const data = await telnyxFetch(env, '/messages', { method: 'POST', body });
      const payload = data?.data || {};
      return {
        id: String(payload.id || ''),
        status: String(payload.to?.[0]?.status || payload.status || 'queued')
      };
    },

    verifyInbound(request, rawBody) {
      return verifyTelnyxSignature({
        rawBody,
        signature: request.headers.get('telnyx-signature-ed25519'),
        timestamp: request.headers.get('telnyx-timestamp'),
        publicKey: env.TELNYX_PUBLIC_KEY
      });
    },

    parseInbound: parseTelnyxInbound,
    parseStatus: parseTelnyxMessageStatus,
    parseVoiceCallback: parseTelnyxVoiceCallback,

    voiceConfigured() {
      return voiceConfigured(env);
    },

    sipUri: telnyxSipUri,

    buildInboundCallInstructions(params) {
      return buildTelnyxInboundDialTexml(params);
    },

    buildOutboundConnectInstructions(params) {
      return buildTelnyxConnectDestTexml(params);
    },

    buildHangupInstructions() {
      return buildTelnyxHangupTexml();
    },

    async ensureVoiceCredential({ lineId, existing } = {}) {
      if (existing?.credentialId && existing?.sipUsername) return existing;
      if (!voiceConnectionId) throw httpError('Voice calling is not configured yet.', 503);
      const data = await telnyxFetch(env, '/telephony_credentials', {
        method: 'POST',
        body: {
          connection_id: voiceConnectionId,
          name: `loginscout-${String(lineId || '').slice(0, 40)}`,
          tag: 'private-number'
        }
      });
      const cred = data?.data || {};
      const credentialId = String(cred.id || '');
      const sipUsername = String(cred.sip_username || cred.user_name || '');
      if (!credentialId || !sipUsername) throw httpError('Couldn’t set up calling for this number. Try again.', 502);
      return { credentialId, sipUsername };
    },

    async deleteVoiceCredential(credentialId) {
      const id = String(credentialId || '').trim();
      if (!id) return true;
      try {
        await telnyxFetch(env, `/telephony_credentials/${encodeURIComponent(id)}`, { method: 'DELETE' });
      } catch (error) {
        if (error.providerStatus !== 404) throw error;
      }
      return true;
    },

    async voiceToken(credentialId) {
      const id = String(credentialId || '').trim();
      if (!id) throw httpError('Voice calling is not set up for this number yet.', 503);
      const token = await telnyxFetch(env, `/telephony_credentials/${encodeURIComponent(id)}/token`, {
        method: 'POST',
        raw: true
      });
      return { token: String(token || '').trim() };
    },

    async createOutboundCall({ from, to, url, statusCallback = '', timeLimit = 0 }) {
      if (!accountSid) throw httpError('Voice calling is not configured yet.', 503);
      const body = { From: from, To: to, Url: url };
      if (statusCallback) {
        body.StatusCallback = statusCallback;
        body.StatusCallbackEvent = 'initiated ringing answered completed';
        body.StatusCallbackMethod = 'POST';
      }
      if (Number(timeLimit) >= 60) body.TimeLimit = Math.min(14400, Math.trunc(Number(timeLimit)));
      const data = await telnyxFetch(env, `/texml/Accounts/${encodeURIComponent(accountSid)}/Calls`, {
        method: 'POST',
        body
      });
      return {
        callId: String(data?.sid || data?.call_sid || data?.data?.call_session_id || ''),
        status: String(data?.status || 'queued')
      };
    }
  };
}

/** Local-only provider: fake numbers, instant orders, Telnyx-shaped webhooks. */
function mockProvider(env = {}) {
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

    async configureNumber() {
      return true;
    },

    async sendSms() {
      if (String(env?.PHONE_MOCK_FAIL_SMS || '').trim()) {
        const error = new Error('The text could not be sent. Try again.');
        error.status = 502;
        throw error;
      }
      return { id: `mock-sms-${crypto.randomUUID()}`, status: 'queued' };
    },

    async verifyInbound() {
      return true;
    },

    parseInbound: parseTelnyxInbound,
    parseStatus: parseTelnyxMessageStatus,
    parseVoiceCallback: parseTelnyxVoiceCallback,

    voiceConfigured() {
      return true;
    },

    sipUri(sipUsername) {
      const user = String(sipUsername || 'mock-sip').trim();
      return `sip:${user}@sip.example.test`;
    },

    buildInboundCallInstructions(params) {
      return buildTelnyxInboundDialTexml(params);
    },

    buildOutboundConnectInstructions(params) {
      return buildTelnyxConnectDestTexml(params);
    },

    buildHangupInstructions() {
      return buildTelnyxHangupTexml();
    },

    async ensureVoiceCredential({ existing } = {}) {
      if (existing?.credentialId && existing?.sipUsername) return existing;
      return { credentialId: `mock-cred-${crypto.randomUUID()}`, sipUsername: `mock-sip-${crypto.randomUUID().slice(0, 8)}` };
    },

    async deleteVoiceCredential() {
      return true;
    },

    async voiceToken() {
      return { token: 'mock-voice-token' };
    },

    async createOutboundCall() {
      return { callId: `mock-call-${crypto.randomUUID()}`, status: 'queued' };
    }
  };
}
