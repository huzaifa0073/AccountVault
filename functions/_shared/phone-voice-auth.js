/**
 * Auth for TeXML instruction fetches (Voice URL / Url=).
 *
 * Telnyx docs for instruction fetching list CallSid/From/To as GET query
 * params or POST form fields. They do not mention Ed25519 headers. Event
 * webhooks (status, Dial action) do use Telnyx-Signature-Ed25519 over
 * `${timestamp}|${rawBody}` — those stay on verifyInbound.
 *
 * Instruction URLs therefore carry an HMAC token:
 *   - inbound Voice URL: versioned HMAC with no short expiry. The operator
 *     pastes this URL into the Telnyx portal once; there is no remint path.
 *     Bump INBOUND_TOKEN_VERSION or rotate PHONE_VOICE_HMAC_SECRET to
 *     invalidate a leaked URL, and update the Telnyx Voice URL in the same
 *     change.
 *   - outbound connect Url=: expiring token bound to the stored call id
 */

const encoder = new TextEncoder();
const CONNECT_TTL_SECONDS = 15 * 60;
const INBOUND_PURPOSE = 'phone-voice-inbound';
const CONNECT_PURPOSE = 'phone-voice-connect';

/** Bump to invalidate all outstanding inbound Voice URL tokens. */
export const INBOUND_TOKEN_VERSION = 1;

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

function inboundPayload(version) {
  return `${INBOUND_PURPOSE}:${version}`;
}

/** Non-expiring (per version/secret) token for the TeXML application's Voice URL. */
export async function signInboundInstructionToken(env) {
  return signInboundInstructionTokenAt(env, { version: INBOUND_TOKEN_VERSION });
}

export async function signInboundInstructionTokenAt(env, { version }) {
  const secret = voiceHmacSecret(env);
  if (!secret) return '';
  const ver = Number(version);
  if (!Number.isInteger(ver)) return '';
  const mac = await hmacHex(secret, inboundPayload(ver));
  return `${ver}.${mac}`;
}

export async function verifyInboundInstructionToken(env, token) {
  const secret = voiceHmacSecret(env);
  const raw = String(token || '').trim();
  if (!secret || !raw) return false;
  const dot = raw.indexOf('.');
  if (dot <= 0) return false;
  const version = Number(raw.slice(0, dot));
  const mac = raw.slice(dot + 1);
  if (!Number.isInteger(version) || !mac || raw.includes('.', dot + 1)) return false;
  if (version !== INBOUND_TOKEN_VERSION) return false;
  const expected = await hmacHex(secret, inboundPayload(version));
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
