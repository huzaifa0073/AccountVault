import { json } from '../../_shared/auth.js';
import { classifyDestination, toE164Nanp } from '../../_shared/phone-guards.js';
import {
  claimOutboundConnect,
  findCallById,
  findLineByNumber,
  insertPhoneCall,
  updatePhoneCall,
  ensurePhoneLineTables
} from '../../_shared/phone-line.js';
import { getPhoneProvider, normalizeUsNumber, phoneProviderConfigured, voiceConfigured } from '../../_shared/phone-provider.js';
import { billCallDuration, getPhoneUsage, phoneUsageCaps } from '../../_shared/phone-usage.js';
import {
  verifyCallInstructionToken,
  verifyInboundInstructionToken
} from '../../_shared/phone-voice-auth.js';

const XML_HEADERS = { 'content-type': 'text/xml; charset=utf-8', 'cache-control': 'no-store' };

function xml(body) {
  return new Response(body, { status: 200, headers: XML_HEADERS });
}

function voiceUrl(request) {
  const url = new URL(request.url);
  return {
    phase: String(url.searchParams.get('phase') || 'inbound').toLowerCase(),
    lineId: String(url.searchParams.get('line') || '').trim(),
    callId: String(url.searchParams.get('call') || '').trim(),
    to: String(url.searchParams.get('to') || '').trim(),
    dir: String(url.searchParams.get('dir') || '').toLowerCase(),
    vtok: String(url.searchParams.get('vtok') || '').trim()
  };
}

function instructionFields(request, rawBody, contentType, provider) {
  const url = new URL(request.url);
  const fromQuery = {
    callId: String(url.searchParams.get('CallSid') || url.searchParams.get('call') || '').trim(),
    from: String(url.searchParams.get('From') || '').trim(),
    to: String(url.searchParams.get('To') || '').trim()
  };
  if (request.method === 'GET' || !rawBody) return fromQuery;
  const event = provider.parseVoiceCallback(rawBody, contentType) || {};
  return {
    callId: String(event.callId || fromQuery.callId),
    from: String(event.from || fromQuery.from),
    to: String(event.to || fromQuery.to),
    status: event.status,
    durationSeconds: event.durationSeconds
  };
}

async function loadLine(env, { lineId, calledNumber }) {
  await ensurePhoneLineTables(env);
  if (lineId) {
    const row = await env.DB.prepare(`SELECT * FROM phone_lines WHERE id = ? AND status = 'active'`).bind(lineId).first();
    if (row) return row;
  }
  const number = normalizeUsNumber(calledNumber);
  if (number) return findLineByNumber(env, number);
  return null;
}

async function applyCallEvent(env, call, event) {
  if (!call || !event) return call;
  const duration = Math.max(Number(event.durationSeconds) || 0, 0);
  let status = event.status || call.status;
  if (status === 'answered' || status === 'ringing' || status === 'connecting') {
    if (duration > 0) status = 'completed';
  }
  if (status === 'completed' && duration === 0 && call.direction === 'inbound') status = 'missed';
  const ended = ['completed', 'missed', 'busy', 'failed'].includes(status);
  await billCallDuration(env, call, duration);
  const updated = await updatePhoneCall(env, call.id, {
    status,
    endedAt: ended ? call.ended_at || new Date().toISOString() : call.ended_at,
    providerCallId: event.callId || call.provider_call_id
  });
  return updated;
}

function isInstructionPhase(phase) {
  return phase === 'inbound' || phase === 'connect';
}

function isEventPhase(phase) {
  return phase === 'dial-status' || phase === 'status';
}

/**
 * TeXML instruction fetch (inbound Voice URL and outbound Url=) plus signed
 * call-status / Dial-action webhooks.
 *
 * Instruction fetching (Telnyx docs: GET or POST, CallSid/From/To as query or
 * form fields; no Ed25519 listed) is authenticated with an HMAC vtok.
 * Event webhooks keep Telnyx-Signature-Ed25519 verification.
 */
async function handleVoice({ request, env }) {
  if (!phoneProviderConfigured(env)) return json({ error: 'Not configured.' }, 503);
  if (!voiceConfigured(env) && String(env.PHONE_PROVIDER || '').toLowerCase() !== 'mock') {
    return json({ error: 'Voice is not configured.' }, 503);
  }

  const params = voiceUrl(request);
  const provider = getPhoneProvider(env);
  const contentType = request.headers.get('content-type') || '';

  if (isEventPhase(params.phase)) {
    if (request.method !== 'POST') return json({ error: 'Use POST for voice status webhooks.' }, 405);
    const rawBody = await request.text();
    if (!(await provider.verifyInbound(request, rawBody))) {
      return json({ error: 'Invalid signature.' }, 401);
    }
    const event = provider.parseVoiceCallback(rawBody, contentType) || {};
    const formFrom = event.from || '';
    const formTo = event.to || '';
    const line = await loadLine(env, { lineId: params.lineId, calledNumber: formTo || formFrom });
    if (!line) return xml(provider.buildHangupInstructions());
    let call = params.callId ? await findCallById(env, params.callId, line.id) : null;
    if (!call && event.callId) {
      call = await env.DB.prepare(
        `SELECT * FROM phone_calls WHERE line_id = ? AND provider_call_id = ? ORDER BY started_at DESC LIMIT 1`
      )
        .bind(line.id, event.callId)
        .first();
    }
    if (call) await applyCallEvent(env, call, event);
    return xml(provider.buildHangupInstructions());
  }

  if (!isInstructionPhase(params.phase)) {
    return json({ error: 'Unknown voice phase.' }, 400);
  }

  if (request.method !== 'GET' && request.method !== 'POST') {
    return json({ error: 'Use GET or POST for TeXML instruction fetches.' }, 405);
  }

  const rawBody = request.method === 'POST' ? await request.text() : '';
  const fields = instructionFields(request, rawBody, contentType, provider);

  if (params.phase === 'connect') {
    if (!(await verifyCallInstructionToken(env, params.callId, params.vtok))) {
      return json({ error: 'Invalid voice token.' }, 401);
    }
    const call = await claimOutboundConnect(env, params.callId);
    if (!call) return xml(provider.buildHangupInstructions());
    const line = await loadLine(env, { lineId: call.line_id });
    if (!line) return xml(provider.buildHangupInstructions());
    const dest = classifyDestination(call.peer_number, { kind: 'call' });
    if (!dest.ok) return xml(provider.buildHangupInstructions());
    const usage = await getPhoneUsage(env, line.user_id);
    const caps = phoneUsageCaps(env);
    if (usage.callSecondsRemaining <= 0) return xml(provider.buildHangupInstructions());
    const timeLimit = Math.max(1, Math.min(usage.callSecondsRemaining, caps.callSecondsCap, 14400));
    const actionUrl = new URL(request.url);
    actionUrl.search = '';
    actionUrl.searchParams.set('phase', 'dial-status');
    actionUrl.searchParams.set('line', line.id);
    actionUrl.searchParams.set('call', call.id);
    actionUrl.searchParams.set('dir', 'out');
    return xml(
      provider.buildOutboundConnectInstructions({
        destination: dest.e164,
        callerId: line.phone_number,
        timeout: 30,
        actionUrl: actionUrl.toString(),
        timeLimit
      })
    );
  }

  if (!(await verifyInboundInstructionToken(env, params.vtok))) {
    return json({ error: 'Invalid voice token.' }, 401);
  }

  const called = normalizeUsNumber(fields.to) || normalizeUsNumber(params.to);
  const callerRaw = String(fields.from || '').trim();
  const callerE164 = toE164Nanp(callerRaw) || callerRaw;
  const destCheck = callerE164 ? classifyDestination(callerE164, { kind: 'call' }) : { ok: true };
  const line = await loadLine(env, { lineId: params.lineId, calledNumber: called });
  if (!line || line.provider_status !== 'success') return xml(provider.buildHangupInstructions());

  const sipUser = String(line.voice_sip_username || '').trim();
  if (!sipUser) return xml(provider.buildHangupInstructions());

  const caps = phoneUsageCaps(env);
  const usage = await getPhoneUsage(env, line.user_id);
  if (usage.callSecondsRemaining <= 0) return xml(provider.buildHangupInstructions());
  const timeLimit = Math.max(1, Math.min(usage.callSecondsRemaining, caps.callSecondsCap, 14400));

  const call = await insertPhoneCall(env, line, {
    direction: 'inbound',
    peerNumber: destCheck.ok && destCheck.e164 ? destCheck.e164 : callerE164.slice(0, 32),
    status: 'ringing',
    providerCallId: fields.callId || ''
  });

  const actionUrl = new URL(request.url);
  actionUrl.search = '';
  actionUrl.searchParams.set('phase', 'dial-status');
  actionUrl.searchParams.set('line', line.id);
  actionUrl.searchParams.set('call', call.id);
  actionUrl.searchParams.set('dir', 'in');

  return xml(
    provider.buildInboundCallInstructions({
      sipUri: provider.sipUri(sipUser),
      callerId: destCheck.ok && destCheck.e164 ? destCheck.e164 : callerE164,
      timeout: caps.inboundRingSeconds,
      actionUrl: actionUrl.toString(),
      timeLimit
    })
  );
}

export async function onRequestPost(context) {
  return handleVoice(context);
}

export async function onRequestGet(context) {
  return handleVoice(context);
}
