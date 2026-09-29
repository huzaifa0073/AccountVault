/**
 * Auth for TeXML instruction fetches (Voice URL / Url=).
 *
 * Telnyx docs for instruction fetching list CallSid/From/To as GET query
 * params or POST form fields. They do not mention Ed25519 headers. Event
 * webhooks (status, Dial action) do use Telnyx-Signature-Ed25519 over
 * `${timestamp}|${rawBody}` — those stay on verifyInbound.
 *
 * Instruction URLs therefore carry an HMAC token:
 *   - inbound Voice URL: versioned, windowed HMAC so a leaked URL expires.
 *     Current and previous windows (and key versions) are accepted so the
 *     Telnyx Voice URL can be rotated without a hard cutover.
 *   - outbound connect Url=: expiring token bound to the stored call id
 */

const encoder = new TextEncoder();
const CONNECT_TTL_SECONDS = 15 * 60;
const INBOUND_PURPOSE = 'phone-voice-inbound';
const CONNECT_PURPOSE = 'phone-voice-connect';

/** Bump to invalidate all outstanding inbound Voice URL tokens. */
export const INBOUND_TOKEN_VERSION = 1;
/** Seven-day windows. Current + previous are valid (rotation grace). */
export const INBOUND_WINDOW_SECONDS = 7 * 24 * 60 * 60;

function providerName(env) {
  return String(env?.PHONE_PROVIDER || 'telnyx').trim().toLowerCase();
}

export function voiceHmacSecret(env) {
  const configured = String(env?.PHONE_VOICE_HMAC_SECRET || env?.TELNYX_API_KEY || '').trim();
  if (configured) return configured;
  if (providerName(env) === 'mock') return 'mock-phone-voice-hmac';
  return '';
}

function bytesToHex(bytes) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function timingSafeEqual(left, right) {
  const a = encoder.encode(String(left || ''));
  const b = encoder.encode(String(right || ''));
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign'
  ]);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return bytesToHex(new Uint8Array(signature));
}

export function inboundTokenWindow(now = Date.now()) {
  return Math.floor(now / 1000 / INBOUND_WINDOW_SECONDS);
}

function inboundPayload(version, window) {
  return `${INBOUND_PURPOSE}:${version}:${window}`;
}

/** Windowed token for the TeXML application's Voice URL. */
export async function signInboundInstructionToken(env, now = Date.now()) {
  return signInboundInstructionTokenAt(env, {
    version: INBOUND_TOKEN_VERSION,
    window: inboundTokenWindow(now)
  });
}

export async function signInboundInstructionTokenAt(env, { version, window }) {
  const secret = voiceHmacSecret(env);
  if (!secret) return '';
  const mac = await hmacHex(secret, inboundPayload(version, window));
  return `${version}.${window}.${mac}`;
}

export async function verifyInboundInstructionToken(env, token, now = Date.now()) {
  const secret = voiceHmacSecret(env);
  const raw = String(token || '').trim();
  if (!secret || !raw) return false;
  const parts = raw.split('.');
  if (parts.length !== 3) return false;
  const version = Number(parts[0]);
  const window = Number(parts[1]);
  const mac = parts[2];
  if (!Number.isInteger(version) || !Number.isInteger(window) || !mac) return false;
  if (version !== INBOUND_TOKEN_VERSION && version !== INBOUND_TOKEN_VERSION - 1) return false;
  const current = inboundTokenWindow(now);
  if (window !== current && window !== current - 1) return false;
  const expected = await hmacHex(secret, inboundPayload(version, window));
  return timingSafeEqual(expected, mac);
}

/** Expiring token bound to a stored phone_calls.id for phase=connect. */
export async function signCallInstructionToken(env, callId, now = Date.now()) {
  const secret = voiceHmacSecret(env);
  const id = String(callId || '').trim();
  if (!secret || !id) return '';
  const exp = Math.floor(now / 1000) + CONNECT_TTL_SECONDS;
  const mac = await hmacHex(secret, `${CONNECT_PURPOSE}:${id}:${exp}`);
  return `${exp}.${mac}`;
}

export async function verifyCallInstructionToken(env, callId, token, now = Date.now()) {
  const secret = voiceHmacSecret(env);
  const id = String(callId || '').trim();
  const raw = String(token || '').trim();
  if (!secret || !id || !raw) return false;
  const dot = raw.indexOf('.');
  if (dot <= 0) return false;
  const exp = Number(raw.slice(0, dot));
  const mac = raw.slice(dot + 1);
  if (!Number.isFinite(exp) || exp * 1000 < now) return false;
  const expected = await hmacHex(secret, `${CONNECT_PURPOSE}:${id}:${exp}`);
  return timingSafeEqual(expected, mac);
}

export function appendVoiceToken(url, token) {
  const next = new URL(url);
  if (token) next.searchParams.set('vtok', token);
  return next.toString();
}
