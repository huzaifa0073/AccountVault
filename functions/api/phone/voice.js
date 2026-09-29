import { json } from '../../_shared/auth.js';
import { classifyDestination } from '../../_shared/phone-guards.js';
import {
  findCallById,
  findLineByNumber,
  insertPhoneCall,
  updatePhoneCall,
  ensurePhoneLineTables
} from '../../_shared/phone-line.js';
import { getPhoneProvider, normalizeUsNumber, phoneProviderConfigured, voiceConfigured } from '../../_shared/phone-provider.js';
import { addCallSeconds, getPhoneUsage, phoneUsageCaps } from '../../_shared/phone-usage.js';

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
    dir: String(url.searchParams.get('dir') || '').toLowerCase()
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
  const already = Number(call.billed_seconds || 0);
  const newlyBilled = Math.max(0, duration - already);
  let status = event.status || call.status;
  if (status === 'answered' || status === 'ringing') {
    if (duration > 0) status = 'completed';
  }
  if (status === 'completed' && duration === 0 && call.direction === 'inbound') status = 'missed';
  const ended = ['completed', 'missed', 'busy', 'failed'].includes(status);
  const updated = await updatePhoneCall(env, call.id, {
    status,
    durationSeconds: Math.max(duration, Number(call.duration_seconds || 0)),
    billedSeconds: already + newlyBilled,
    endedAt: ended ? call.ended_at || new Date().toISOString() : call.ended_at,
    providerCallId: event.callId || call.provider_call_id
  });
  if (newlyBilled > 0) await addCallSeconds(env, call.user_id, newlyBilled);
  return updated;
}

/**
 * TeXML + call-status webhook. Point the TeXML application's Voice URL at
 * https://loginscout.com/api/phone/voice?phase=inbound (POST). Signature
 * verification is required except for the local mock provider.
 */
export async function onRequestPost({ request, env }) {
  if (!phoneProviderConfigured(env)) return json({ error: 'Not configured.' }, 503);
  if (!voiceConfigured(env) && String(env.PHONE_PROVIDER || '').toLowerCase() !== 'mock') {
    return json({ error: 'Voice is not configured.' }, 503);
  }

  const rawBody = await request.text();
  const provider = getPhoneProvider(env);
  if (!(await provider.verifyInbound(request, rawBody))) {
    return json({ error: 'Invalid signature.' }, 401);
  }

  const params = voiceUrl(request);
  const event = provider.parseVoiceCallback(rawBody, request.headers.get('content-type') || '') || {};
  const formFrom = event.from || '';
  const formTo = event.to || '';

  if (params.phase === 'connect') {
    const dest = classifyDestination(params.to, { kind: 'call' });
    if (!dest.ok) return xml(provider.buildHangupInstructions());
    const line = await loadLine(env, { lineId: params.lineId, calledNumber: formFrom });
    if (!line) return xml(provider.buildHangupInstructions());
    const usage = await getPhoneUsage(env, line.user_id);
    const caps = phoneUsageCaps(env);
    const timeLimit = Math.max(60, Math.min(usage.callSecondsRemaining || caps.callSecondsCap, caps.callSecondsCap));
    const actionUrl = new URL(request.url);
    actionUrl.search = '';
    actionUrl.searchParams.set('phase', 'dial-status');
    actionUrl.searchParams.set('line', line.id);
    actionUrl.searchParams.set('call', params.callId);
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

  if (params.phase === 'dial-status' || params.phase === 'status') {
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

  // Inbound PSTN: ring the subscriber's browser WebRTC client.
  const called = normalizeUsNumber(formTo) || normalizeUsNumber(params.to);
  const caller = String(formFrom || '').trim();
  const destCheck = caller ? classifyDestination(caller, { kind: 'call' }) : { ok: true };
  const line = await loadLine(env, { lineId: params.lineId, calledNumber: called });
  if (!line || line.provider_status !== 'success') return xml(provider.buildHangupInstructions());

  const sipUser = String(line.voice_sip_username || '').trim();
  if (!sipUser) return xml(provider.buildHangupInstructions());

  let call = await insertPhoneCall(env, line, {
    direction: 'inbound',
    peerNumber: destCheck.ok && destCheck.e164 ? destCheck.e164 : caller.slice(0, 32),
    status: 'ringing',
    providerCallId: event.callId || ''
  });

  const caps = phoneUsageCaps(env);
  const actionUrl = new URL(request.url);
  actionUrl.search = '';
  actionUrl.searchParams.set('phase', 'dial-status');
  actionUrl.searchParams.set('line', line.id);
  actionUrl.searchParams.set('call', call.id);
  actionUrl.searchParams.set('dir', 'in');

  return xml(
    provider.buildInboundCallInstructions({
      sipUri: provider.sipUri(sipUser),
      callerId: destCheck.ok && destCheck.e164 ? destCheck.e164 : caller,
      timeout: caps.inboundRingSeconds,
      actionUrl: actionUrl.toString()
    })
  );
}

export async function onRequestGet({ request, env }) {
  // TeXML apps can be set to GET; GET cannot carry a Telnyx signature.
  if (String(env.PHONE_PROVIDER || '').toLowerCase() !== 'mock') {
    return json({ error: 'Use POST for voice webhooks.' }, 405);
  }
  return onRequestPost({
    request: new Request(request.url, { method: 'POST', headers: request.headers, body: '' }),
    env
  });
}
