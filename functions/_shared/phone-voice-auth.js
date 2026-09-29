/**
 * Auth for TeXML instruction fetches (Voice URL / Url=).
 *
 * Telnyx docs for instruction fetching list CallSid/From/To as GET query
 * params or POST form fields. They do not mention Ed25519 headers. Event
 * webhooks (status, Dial action) do use Telnyx-Signature-Ed25519 over
 * `${timestamp}|${rawBody}` — those stay on verifyInbound.
 *
 * Instruction URLs therefore carry an HMAC token:
 *   - inbound Voice URL: non-expiring app token (HMAC of a fixed purpose
 *     string with TELNYX_API_KEY), so unauthenticated callers cannot fetch
 *     Dial-Sip TeXML
 *   - outbound connect Url=: expiring token bound to the stored call id
 */

const encoder = new TextEncoder();
const CONNECT_TTL_SECONDS = 15 * 60;
const INBOUND_PURPOSE = 'phone-voice-inbound';
const CONNECT_PURPOSE = 'phone-voice-connect';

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

/** Non-expiring token for the TeXML application's Voice URL. */
export async function signInboundInstructionToken(env) {
  const secret = voiceHmacSecret(env);
  if (!secret) return '';
  return hmacHex(secret, INBOUND_PURPOSE);
}

export async function verifyInboundInstructionToken(env, token) {
  const expected = await signInboundInstructionToken(env);
  if (!expected || !token) return false;
  return timingSafeEqual(expected, String(token).trim());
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
