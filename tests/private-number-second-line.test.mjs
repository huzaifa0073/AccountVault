import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { onRequestPost as inbound } from '../functions/api/phone/inbound.js';
import { onRequestPost as lineApi } from '../functions/api/phone/line.js';
import { onRequestPost as voice } from '../functions/api/phone/voice.js';
import {
  classifyDestination,
  isEmergencyNumber,
  isStartKeyword,
  isStopKeyword
} from '../functions/_shared/phone-guards.js';
import { ensurePhoneLineTables } from '../functions/_shared/phone-line.js';
import {
  buildTelnyxConnectDestTexml,
  buildTelnyxInboundDialTexml,
  parseTelnyxMessageStatus,
  parseTelnyxVoiceCallback
} from '../functions/_shared/phone-provider.js';
import { consumeOutboundSms, getPhoneUsage, phoneUsageCaps } from '../functions/_shared/phone-usage.js';

class D1TestDatabase {
  constructor() {
    this.database = new DatabaseSync(':memory:');
  }

  exec(sql) {
    this.database.exec(sql);
  }

  prepare(sql) {
    const database = this.database;
    let values = [];
    return {
      bind(...nextValues) {
        values = nextValues;
        return this;
      },
      async first() {
        return database.prepare(sql).get(...values) || null;
      },
      async all() {
        return { results: database.prepare(sql).all(...values) };
      },
      async run() {
        const result = database.prepare(sql).run(...values);
        return { meta: { changes: Number(result.changes || 0) } };
      }
    };
  }

  async batch(statements) {
    this.database.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      this.database.exec('COMMIT');
      return results;
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }
}

const USER = 'number-test';
const AUTH_HASH = 'c'.repeat(64);

function testEnv(extra = {}) {
  const DB = new D1TestDatabase();
  DB.exec(
    `CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
     INSERT INTO vault_users (username, auth_hash) VALUES ('${USER}', '${AUTH_HASH}');`
  );
  return { DB, PHONE_PROVIDER: 'mock', PRIVATE_NUMBER_ALLOWLIST: USER, ...extra };
}

async function callLine(env, action, payload = {}) {
  const response = await lineApi({
    request: new Request('https://vault.example/api/phone/line', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, username: USER, authHash: AUTH_HASH, ...payload })
    }),
    env
  });
  return { status: response.status, body: await response.json() };
}

function inboundEvent({
  id = 'msg-1',
  to = '+14155551000',
  from = '+13125550001',
  text = 'Your code is 482913',
  eventType = 'message.received'
} = {}) {
  return JSON.stringify({
    data: {
      event_type: eventType,
      id: `evt-${id}`,
      occurred_at: '2026-09-25T10:00:00.000+00:00',
      payload: {
        id,
        from: { phone_number: from },
        to: [{ phone_number: to, status: eventType === 'message.received' ? 'webhook_delivered' : 'delivered' }],
        text,
        received_at: '2026-09-25T10:00:00.000+00:00',
        type: 'SMS',
        media: []
      }
    }
  });
}

async function postInbound(env, body) {
  const response = await inbound({
    request: new Request('https://vault.example/api/phone/inbound', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body
    }),
    env
  });
  return { status: response.status, body: await response.json() };
}

async function claimNumber(env) {
  const search = await callLine(env, 'search', { areaCode: '415' });
  const phoneNumber = search.body.numbers[0].phoneNumber;
  const claimed = await callLine(env, 'claim', { phoneNumber });
  assert.equal(claimed.status, 200);
  return phoneNumber;
}

test('destination guards block 911, short codes, premium, and international numbers', () => {
  assert.equal(isEmergencyNumber('911'), true);
  assert.equal(isEmergencyNumber('933'), true);
  assert.equal(classifyDestination('911', { kind: 'call' }).code, 'emergency_blocked');
  assert.equal(classifyDestination('+1911', { kind: 'call' }).code, 'emergency_blocked');
  assert.equal(classifyDestination('411').code, 'short_code_blocked');
  assert.equal(classifyDestination('24242').code, 'short_code_blocked');
  assert.equal(classifyDestination('+19005551212').code, 'premium_blocked');
  assert.equal(classifyDestination('+44 20 7946 0958').code, 'international_blocked');
  assert.equal(classifyDestination('(312) 555-0001').e164, '+13125550001');
  assert.equal(isStopKeyword('STOP'), true);
  assert.equal(isStopKeyword('stop!'), true);
  assert.equal(isStartKeyword('START'), true);
  assert.equal(isStopKeyword('please stop texting'), false);
});

test('monthly SMS caps are configurable and block the next send', async () => {
  const env = testEnv({ PHONE_MONTHLY_SMS_CAP: '2' });
  await ensurePhoneLineTables(env);
  const caps = phoneUsageCaps(env);
  assert.equal(caps.smsCap, 2);
  assert.equal(caps.callMinutesCap, 60);

  assert.equal((await consumeOutboundSms(env, USER)).ok, true);
  assert.equal((await consumeOutboundSms(env, USER)).ok, true);
  const blocked = await consumeOutboundSms(env, USER);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, 'sms_cap');
  assert.equal((await getPhoneUsage(env, USER)).smsSent, 2);
});

test('a subscriber can send a text, see it in the thread with inbound replies, and hit the cap', async () => {
  const env = testEnv({ PHONE_MONTHLY_SMS_CAP: '1' });
  const phoneNumber = await claimNumber(env);
  const peer = '+13125550001';

  const sent = await callLine(env, 'send', { to: peer, text: 'On my way' });
  assert.equal(sent.status, 200);
  assert.equal(sent.body.message.direction, 'outbound');
  assert.equal(sent.body.message.text, 'On my way');
  assert.equal(sent.body.usage.smsSent, 1);

  const blocked = await callLine(env, 'send', { to: peer, text: 'Another' });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.code, 'sms_cap');

  await postInbound(env, inboundEvent({ id: 'reply-1', to: phoneNumber, from: peer, text: 'See you' }));
  const thread = await callLine(env, 'thread', { peer });
  assert.equal(thread.status, 200);
  assert.equal(thread.body.messages.length, 2);
  const outbound = thread.body.messages.find((message) => message.direction === 'outbound');
  const inbound = thread.body.messages.find((message) => message.direction === 'inbound');
  assert.equal(outbound.text, 'On my way');
  assert.equal(inbound.text, 'See you');

  const threads = await callLine(env, 'threads');
  assert.equal(threads.body.threads.length, 1);
  assert.equal(threads.body.threads[0].peer, peer);
});

test('STOP replies opt the sender out and START restores them', async () => {
  const env = testEnv();
  const phoneNumber = await claimNumber(env);
  const peer = '+13125550001';

  await postInbound(env, inboundEvent({ id: 'stop-1', to: phoneNumber, from: peer, text: 'STOP' }));
  const denied = await callLine(env, 'send', { to: peer, text: 'Hi again' });
  assert.equal(denied.status, 403);
  assert.equal(denied.body.code, 'opted_out');

  await postInbound(env, inboundEvent({ id: 'start-1', to: phoneNumber, from: peer, text: 'START' }));
  const allowed = await callLine(env, 'send', { to: peer, text: 'Welcome back' });
  assert.equal(allowed.status, 200);
});

test('outbound SMS and calls reject 911 and non-US/CA destinations', async () => {
  const env = testEnv();
  await claimNumber(env);
  assert.equal((await callLine(env, 'send', { to: '911', text: 'help' })).body.code, 'emergency_blocked');
  assert.equal((await callLine(env, 'dial', { to: '911' })).body.code, 'emergency_blocked');
  assert.equal((await callLine(env, 'send', { to: '+442079460958', text: 'hi' })).body.code, 'international_blocked');
  assert.equal((await callLine(env, 'dial', { to: '24242' })).body.code, 'short_code_blocked');
});

test('delivery status webhooks update outbound messages', async () => {
  const env = testEnv();
  await claimNumber(env);
  const sent = await callLine(env, 'send', { to: '+13125550001', text: 'Status check' });
  const id = sent.body.message.id;
  const body = inboundEvent({
    id,
    to: '+13125550001',
    from: '+14155551000',
    text: 'Status check',
    eventType: 'message.finalized'
  });
  const parsed = parseTelnyxMessageStatus(body);
  assert.equal(parsed[0].id, id);
  assert.equal(parsed[0].status, 'delivered');
  const updated = await postInbound(env, body);
  assert.equal(updated.body.updated, 1);
});

test('per-minute SMS rate limits reject bursts', async () => {
  const env = testEnv({ PHONE_SMS_PER_MINUTE: '1' });
  await claimNumber(env);
  assert.equal((await callLine(env, 'send', { to: '+13125550001', text: 'one' })).status, 200);
  const second = await callLine(env, 'send', { to: '+13125550001', text: 'two' });
  assert.equal(second.status, 429);
  assert.equal(second.body.code, 'sms_rate');
});

test('voice TeXML rings the subscriber SIP URI and logs a missed inbound call', async () => {
  const env = testEnv();
  const phoneNumber = await claimNumber(env);
  const profile = await callLine(env, 'profile');
  assert.equal(profile.body.voiceEnabled, true);
  const token = await callLine(env, 'voiceToken');
  assert.equal(token.status, 200);
  assert.ok(token.body.token);

  const inboundCall = await voice({
    request: new Request(`https://vault.example/api/phone/voice?phase=inbound`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: `CallSid=CA-in-1&From=%2B13125550001&To=${encodeURIComponent(phoneNumber)}`
    }),
    env
  });
  assert.equal(inboundCall.status, 200);
  const xml = await inboundCall.text();
  assert.match(xml, /<Dial /);
  assert.match(xml, /<Sip>/);
  assert.match(xml, /sip:mock-sip-/);

  const line = await env.DB.prepare('SELECT id FROM phone_lines WHERE phone_number = ?').bind(phoneNumber).first();
  const call = await env.DB.prepare('SELECT * FROM phone_calls WHERE line_id = ?').bind(line.id).first();
  assert.equal(call.direction, 'inbound');
  assert.equal(call.status, 'ringing');

  const done = await voice({
    request: new Request(
      `https://vault.example/api/phone/voice?phase=dial-status&line=${line.id}&call=${call.id}&dir=in`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: 'CallSid=CA-in-1&DialCallStatus=no-answer&DialCallDuration=0&From=%2B13125550001&To=' + encodeURIComponent(phoneNumber)
      }
    ),
    env
  });
  assert.equal(done.status, 200);
  const missed = await env.DB.prepare('SELECT * FROM phone_calls WHERE id = ?').bind(call.id).first();
  assert.equal(missed.status, 'missed');
});

test('outbound dial is capped, creates a click-to-call, and connect TeXML dials the destination', async () => {
  const env = testEnv({ PHONE_MONTHLY_CALL_MINUTES_CAP: '1' });
  await claimNumber(env);
  await env.DB.prepare(
    `INSERT INTO phone_usage (user_id, period, outbound_sms, call_seconds, updated_at)
     VALUES (?, strftime('%Y-%m', 'now'), 0, 60, ?)`
  )
    .bind(USER, new Date().toISOString())
    .run();
  const capped = await callLine(env, 'dial', { to: '+13125550001' });
  assert.equal(capped.status, 429);
  assert.equal(capped.body.code, 'call_cap');

  const fresh = testEnv();
  const phoneNumber = await claimNumber(fresh);
  const dialed = await callLine(fresh, 'dial', { to: '+13125550001' });
  assert.equal(dialed.status, 200);
  assert.equal(dialed.body.call.direction, 'outbound');
  assert.equal(dialed.body.call.peer, '+13125550001');

  const connect = await voice({
    request: new Request(
      `https://vault.example/api/phone/voice?phase=connect&line=${dialed.body.call.id}&call=${dialed.body.call.id}&to=%2B13125550001`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: `CallSid=CA-out-1&From=${encodeURIComponent(phoneNumber)}&To=sip%3Amock@sip.example.test`
      }
    ),
    env: fresh
  });
  const connectXml = await connect.text();
  assert.match(connectXml, /<Number>\+13125550001<\/Number>/);
  assert.match(connectXml, /callerId=/);
});

test('voice webhooks require a valid signature when Telnyx is the provider', async () => {
  const env = testEnv({
    PHONE_PROVIDER: 'telnyx',
    TELNYX_API_KEY: 'key',
    TELNYX_MESSAGING_PROFILE_ID: 'profile',
    TELNYX_PUBLIC_KEY: 'not-a-real-key',
    TELNYX_VOICE_CONNECTION_ID: 'conn',
    TELNYX_TEXML_APP_ID: 'texml',
    TELNYX_ACCOUNT_SID: 'acct'
  });
  const response = await voice({
    request: new Request('https://vault.example/api/phone/voice?phase=inbound', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'CallSid=CA1&From=%2B13125550001&To=%2B14155551000'
    }),
    env
  });
  assert.equal(response.status, 401);
});

test('TeXML builders stay XML-escaped and parse form callbacks', () => {
  const inboundXml = buildTelnyxInboundDialTexml({
    sipUri: 'sip:gencred@sip.telnyx.com',
    callerId: '+13125550001',
    timeout: 30,
    actionUrl: 'https://loginscout.com/api/phone/voice?phase=dial-status&line=a&call=b'
  });
  assert.match(inboundXml, /sip:gencred@sip.telnyx.com/);
  const connectXml = buildTelnyxConnectDestTexml({
    destination: '+13125550001',
    callerId: '+14155551000',
    timeLimit: 120
  });
  assert.match(connectXml, /timeLimit="120"/);
  const event = parseTelnyxVoiceCallback(
    'CallSid=CA1&DialCallStatus=no-answer&DialCallDuration=0&From=%2B13125550001&To=%2B14155551000',
    'application/x-www-form-urlencoded'
  );
  assert.equal(event.status, 'missed');
  assert.equal(event.from, '+13125550001');
});

test('lapsed subscribers can still read texts but cannot send or call', async () => {
  const env = testEnv({ PRIVATE_NUMBER_ALLOWLIST: '' });
  env.PRIVATE_NUMBER_ALLOWLIST = USER;
  const phoneNumber = await claimNumber(env);
  env.PRIVATE_NUMBER_ALLOWLIST = '';
  await env.DB.prepare(
    `UPDATE phone_number_subscriptions SET status = 'canceled' WHERE user_id = ?`
  )
    .bind(USER)
    .run();
  // No subscription row if allowlist-only; mark the line lapsed by clearing entitlement via profile.
  await env.DB.prepare(
    `INSERT INTO phone_number_subscriptions (user_id, status, cancel_at_period_end, updated_at)
     VALUES (?, 'canceled', 0, ?)
     ON CONFLICT(user_id) DO UPDATE SET status = 'canceled'`
  )
    .bind(USER, new Date().toISOString())
    .run();

  const profile = await callLine(env, 'profile');
  assert.equal(profile.body.access.entitled, false);
  assert.equal(profile.body.line.state, 'lapsed');
  assert.equal((await callLine(env, 'send', { to: '+13125550001', text: 'nope' })).status, 403);
  assert.equal((await callLine(env, 'dial', { to: '+13125550001' })).status, 403);
  await postInbound(env, inboundEvent({ id: 'grace-1', to: phoneNumber }));
  assert.equal((await callLine(env, 'messages')).body.messages.length, 1);
});
