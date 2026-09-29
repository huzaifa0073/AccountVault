import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { onRequestPost as inbound } from '../functions/api/phone/inbound.js';
import { onRequestPost as lineApi } from '../functions/api/phone/line.js';
import { onRequestGet as voiceGet, onRequestPost as voice } from '../functions/api/phone/voice.js';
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
import {
  billCallDuration,
  consumeOutboundSms,
  consumeSmsRateLimit,
  getPhoneUsage,
  phoneUsageCaps,
  refundSmsRateLimit
} from '../functions/_shared/phone-usage.js';
import {
  INBOUND_TOKEN_VERSION,
  signCallInstructionToken,
  signInboundInstructionToken,
  signInboundInstructionTokenAt,
  verifyInboundInstructionToken
} from '../functions/_shared/phone-voice-auth.js';

class D1TestDatabase {
  constructor() {
    this.database = new DatabaseSync(':memory:');
    this._batchQueue = Promise.resolve();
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
    const run = this._batchQueue.then(async () => {
      this.database.exec('BEGIN');
      try {
        const results = [];
        for (const statement of statements) results.push(await statement.run());
        this.database.exec('COMMIT');
        return results;
      } catch (error) {
        try {
          this.database.exec('ROLLBACK');
        } catch {
          // already rolled back
        }
        throw error;
      }
    });
    this._batchQueue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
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

test('destination guards block 911, short codes, premium, Caribbean NANP, and toll-free', () => {
  assert.equal(isEmergencyNumber('911'), true);
  assert.equal(isEmergencyNumber('933'), true);
  assert.equal(classifyDestination('911', { kind: 'call' }).code, 'emergency_blocked');
  assert.equal(classifyDestination('+1911', { kind: 'call' }).code, 'emergency_blocked');
  assert.equal(classifyDestination('411').code, 'short_code_blocked');
  assert.equal(classifyDestination('24242').code, 'short_code_blocked');
  assert.equal(classifyDestination('+19005551212').code, 'premium_blocked');
  assert.equal(classifyDestination('+44 20 7946 0958').code, 'international_blocked');
  assert.equal(classifyDestination('+12425550100').code, 'international_blocked');
  assert.equal(classifyDestination('+18765550100').code, 'international_blocked');
  assert.equal(classifyDestination('+18095550100').code, 'international_blocked');
  assert.equal(classifyDestination('+18295550100').code, 'international_blocked');
  assert.equal(classifyDestination('+18495550100').code, 'international_blocked');
  assert.equal(classifyDestination('+16645550100').code, 'international_blocked');
  assert.equal(classifyDestination('+18005551212').code, 'toll_free_blocked');
  assert.equal(classifyDestination('+18885551212', { kind: 'call' }).code, 'toll_free_blocked');
  assert.equal(classifyDestination('(312) 555-0001').e164, '+13125550001');
  assert.equal(classifyDestination('+14165550100').e164, '+14165550100');
  assert.equal(isStopKeyword('STOP'), true);
  assert.equal(isStopKeyword('stop!'), true);
  assert.equal(isStopKeyword('STOP?'), true);
  assert.equal(isStartKeyword('START'), true);
  assert.equal(isStartKeyword('start?'), true);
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
  assert.equal((await callLine(env, 'send', { to: '+12425550100', text: 'hi' })).body.code, 'international_blocked');
  assert.equal((await callLine(env, 'dial', { to: '+18765550100' })).body.code, 'international_blocked');
  assert.equal((await callLine(env, 'send', { to: '+18005551212', text: 'hi' })).body.code, 'toll_free_blocked');
  assert.equal((await callLine(env, 'dial', { to: '+18885551212' })).body.code, 'toll_free_blocked');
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

  const vtok = await signInboundInstructionToken(env);
  const inboundCall = await voice({
    request: new Request(`https://vault.example/api/phone/voice?phase=inbound&vtok=${vtok}`, {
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
  assert.match(xml, /timeLimit="/);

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

  const connectToken = await signCallInstructionToken(fresh, dialed.body.call.id);
  const connect = await voice({
    request: new Request(
      `https://vault.example/api/phone/voice?phase=connect&call=${dialed.body.call.id}&vtok=${encodeURIComponent(connectToken)}&to=%2B12425550100`,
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
  assert.doesNotMatch(connectXml, /\+12425550100/);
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
  assert.match(await response.text(), /<Hangup/);
});

test('TeXML builders stay XML-escaped and parse form callbacks', () => {
  const inboundXml = buildTelnyxInboundDialTexml({
    sipUri: 'sip:gencred@sip.telnyx.com',
    callerId: '+13125550001',
    timeout: 30,
    actionUrl: 'https://loginscout.com/api/phone/voice?phase=dial-status&line=a&call=b',
    timeLimit: 180
  });
  assert.match(inboundXml, /sip:gencred@sip.telnyx.com/);
  const inboundLimited = buildTelnyxInboundDialTexml({
    sipUri: 'sip:gencred@sip.telnyx.com',
    timeout: 30,
    timeLimit: 180
  });
  assert.match(inboundLimited, /timeLimit="180"/);
  const inboundShort = buildTelnyxInboundDialTexml({
    sipUri: 'sip:gencred@sip.telnyx.com',
    timeLimit: 30
  });
  assert.match(inboundShort, /<Hangup/);
  assert.doesNotMatch(inboundShort, /<Dial /);
  const connectShort = buildTelnyxConnectDestTexml({
    destination: '+13125550001',
    timeLimit: 45
  });
  assert.match(connectShort, /<Hangup/);
  assert.doesNotMatch(connectShort, /<Dial /);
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

test('ensurePhoneLineTables upgrades a PR #32-shaped database without rolling back', async () => {
  const env = testEnv();
  env.DB.exec(`
    CREATE TABLE phone_number_subscriptions (
      user_id TEXT PRIMARY KEY,
      stripe_customer_id TEXT,
      stripe_subscription_id TEXT UNIQUE,
      status TEXT NOT NULL DEFAULT 'inactive',
      current_period_end INTEGER,
      cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE phone_lines (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      provider TEXT NOT NULL,
      provider_order_id TEXT NOT NULL DEFAULT '',
      provider_status TEXT NOT NULL DEFAULT 'ordering',
      status TEXT NOT NULL DEFAULT 'active',
      lapsed_at TEXT,
      release_after TEXT,
      released_at TEXT,
      last_alert_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE phone_messages (
      id TEXT PRIMARY KEY,
      line_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      from_number TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL DEFAULT '',
      code TEXT NOT NULL DEFAULT '',
      kind TEXT NOT NULL DEFAULT 'sms',
      media_count INTEGER NOT NULL DEFAULT 0,
      received_at TEXT NOT NULL,
      read_at TEXT
    );
    CREATE INDEX idx_phone_messages_line ON phone_messages(line_id, received_at DESC);
    INSERT INTO phone_messages (id, line_id, user_id, from_number, body, received_at)
    VALUES ('old-msg', 'line-1', '${USER}', '+13125550001', 'hello', '2026-01-01T00:00:00.000Z');
  `);

  await ensurePhoneLineTables(env);

  const usageInsert = await env.DB.prepare(
    `INSERT INTO phone_usage (user_id, period, outbound_sms, call_seconds, updated_at) VALUES (?, '2026-01', 0, 0, ?)`
  )
    .bind(USER, new Date().toISOString())
    .run();
  assert.equal(Number(usageInsert.meta.changes), 1);

  const cols = await env.DB.prepare(`PRAGMA table_info(phone_messages)`).all();
  const names = (cols.results || []).map((col) => col.name);
  assert.ok(names.includes('peer_number'));
  assert.ok(names.includes('to_number'));
  assert.ok(names.includes('direction'));

  const msg = await env.DB.prepare(`SELECT peer_number FROM phone_messages WHERE id = 'old-msg'`).first();
  assert.equal(msg.peer_number, '+13125550001');

  const idx = await env.DB.prepare(
    `SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_phone_messages_peer'`
  ).first();
  assert.equal(idx?.name, 'idx_phone_messages_peer');

  const lineCols = await env.DB.prepare(`PRAGMA table_info(phone_lines)`).all();
  const lineNames = (lineCols.results || []).map((col) => col.name);
  assert.ok(lineNames.includes('voice_sip_username'));
});

test('env caps fail closed: 0, negative, and NaN disable sending instead of using 100/60', async () => {
  assert.equal(phoneUsageCaps({}).smsCap, 100);
  assert.equal(phoneUsageCaps({}).callMinutesCap, 60);
  assert.equal(phoneUsageCaps({ PHONE_MONTHLY_SMS_CAP: '0' }).smsCap, 0);
  assert.equal(phoneUsageCaps({ PHONE_MONTHLY_SMS_CAP: '-3' }).smsCap, 0);
  assert.equal(phoneUsageCaps({ PHONE_MONTHLY_SMS_CAP: 'nope' }).smsCap, 0);
  assert.equal(phoneUsageCaps({ PHONE_MONTHLY_CALL_MINUTES_CAP: '0' }).callMinutesCap, 0);
  assert.equal(phoneUsageCaps({ PHONE_MONTHLY_CALL_MINUTES_CAP: '-1' }).callMinutesCap, 0);
  assert.equal(phoneUsageCaps({ PHONE_MONTHLY_CALL_MINUTES_CAP: 'NaN' }).callMinutesCap, 0);
  assert.equal(phoneUsageCaps({ PHONE_SMS_PER_MINUTE: '0' }).smsPerMinute, 0);
  assert.equal(phoneUsageCaps({ PHONE_SMS_PER_MINUTE: '-5' }).smsPerMinute, 0);
  assert.equal(phoneUsageCaps({ PHONE_INBOUND_RING_SECONDS: '0' }).inboundRingSeconds, 10);
  assert.equal(phoneUsageCaps({ PHONE_INBOUND_RING_SECONDS: 'nope' }).inboundRingSeconds, 10);

  const env = testEnv({ PHONE_MONTHLY_SMS_CAP: '-3' });
  await ensurePhoneLineTables(env);
  const blocked = await consumeOutboundSms(env, USER);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, 'sms_cap');
});

test('STOP without + and STOP? opt out; subscriber optin cannot clear it', async () => {
  const env = testEnv();
  const phoneNumber = await claimNumber(env);
  const peer = '+13125550001';

  await postInbound(env, inboundEvent({ id: 'stop-q', to: phoneNumber, from: '3125550001', text: 'STOP?' }));
  const denied = await callLine(env, 'send', { to: peer, text: 'Hi again' });
  assert.equal(denied.status, 403);
  assert.equal(denied.body.code, 'opted_out');

  const optin = await callLine(env, 'optin', { peer });
  assert.equal(optin.status, 403);
  assert.equal(optin.body.code, 'opt_in_forbidden');
  const stillDenied = await callLine(env, 'send', { to: peer, text: 'still blocked' });
  assert.equal(stillDenied.status, 403);

  await postInbound(env, inboundEvent({ id: 'start-q', to: phoneNumber, from: '13125550001', text: 'START?' }));
  const allowed = await callLine(env, 'send', { to: peer, text: 'Welcome back' });
  assert.equal(allowed.status, 200);
});

test('unique-recipient cap is atomic under concurrent sends', async () => {
  const env = testEnv({
    PHONE_SMS_UNIQUE_RECIPIENTS_DAY: '3',
    PHONE_SMS_PER_MINUTE: '60',
    PHONE_MONTHLY_SMS_CAP: '100'
  });
  await ensurePhoneLineTables(env);
  const results = await Promise.all(
    Array.from({ length: 12 }, (_, i) => consumeSmsRateLimit(env, USER, `+1312555${String(1000 + i).slice(-4)}`))
  );
  assert.equal(results.filter((row) => row.ok).length, 3);
  assert.equal(results.filter((row) => row.code === 'sms_bulk_blocked').length, 9);
});

test('connect TeXML ignores ?to=, rejects unknown and reused call ids, and requires vtok', async () => {
  const env = testEnv();
  await claimNumber(env);
  const dialed = await callLine(env, 'dial', { to: '+13125550001' });
  const callId = dialed.body.call.id;

  const unsigned = await voice({
    request: new Request(`https://vault.example/api/phone/voice?phase=connect&call=${callId}&to=%2B12425550100`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'CallSid=CA-x&From=%2B14155551000&To=sip%3Amock@sip.example.test'
    }),
    env
  });
  assert.equal(unsigned.status, 401);
  assert.match(await unsigned.text(), /<Hangup/);

  const unknownId = crypto.randomUUID();
  const unknownToken = await signCallInstructionToken(env, unknownId);
  const unknown = await voice({
    request: new Request(
      `https://vault.example/api/phone/voice?phase=connect&call=${unknownId}&vtok=${encodeURIComponent(unknownToken)}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: 'CallSid=CA-x&From=%2B14155551000&To=sip%3Amock@sip.example.test'
      }
    ),
    env
  });
  assert.equal(unknown.status, 200);
  assert.match(await unknown.text(), /<Hangup/);

  const token = await signCallInstructionToken(env, callId);
  const first = await voice({
    request: new Request(
      `https://vault.example/api/phone/voice?phase=connect&call=${callId}&vtok=${encodeURIComponent(token)}&to=%2B18005551212`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: 'CallSid=CA-x&From=%2B14155551000&To=sip%3Amock@sip.example.test'
      }
    ),
    env
  });
  const firstXml = await first.text();
  assert.match(firstXml, /<Number>\+13125550001<\/Number>/);
  assert.doesNotMatch(firstXml, /8005551212/);

  const replay = await voice({
    request: new Request(
      `https://vault.example/api/phone/voice?phase=connect&call=${callId}&vtok=${encodeURIComponent(token)}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: 'CallSid=CA-x&From=%2B14155551000&To=sip%3Amock@sip.example.test'
      }
    ),
    env
  });
  assert.match(await replay.text(), /<Hangup/);
});

test('TeXML instruction fetch accepts GET with HMAC token; status events still need a signature', async () => {
  const env = testEnv();
  const phoneNumber = await claimNumber(env);
  const vtok = await signInboundInstructionToken(env);

  const missing = await voiceGet({
    request: new Request(
      `https://vault.example/api/phone/voice?phase=inbound&CallSid=CA-get&From=%2B13125550001&To=${encodeURIComponent(phoneNumber)}`
    ),
    env
  });
  assert.equal(missing.status, 401);
  assert.match(await missing.text(), /<Hangup/);

  const ok = await voiceGet({
    request: new Request(
      `https://vault.example/api/phone/voice?phase=inbound&vtok=${vtok}&CallSid=CA-get&From=%2B13125550001&To=${encodeURIComponent(phoneNumber)}`
    ),
    env
  });
  assert.equal(ok.status, 200);
  assert.match(await ok.text(), /<Sip>/);

  const telnyx = testEnv({
    PHONE_PROVIDER: 'telnyx',
    TELNYX_API_KEY: 'key',
    TELNYX_MESSAGING_PROFILE_ID: 'profile',
    TELNYX_PUBLIC_KEY: 'not-a-real-key',
    TELNYX_VOICE_CONNECTION_ID: 'conn',
    TELNYX_TEXML_APP_ID: 'texml',
    TELNYX_ACCOUNT_SID: 'acct',
    PHONE_VOICE_HMAC_SECRET: 'voice-secret'
  });
  const inboundTok = await signInboundInstructionToken(telnyx);
  const unsignedStatus = await voice({
    request: new Request('https://vault.example/api/phone/voice?phase=status', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'CallSid=CA1&CallStatus=completed&CallDuration=12'
    }),
    env: telnyx
  });
  assert.equal(unsignedStatus.status, 401);

  const inboundWithTok = await voiceGet({
    request: new Request(`https://vault.example/api/phone/voice?phase=inbound&vtok=${inboundTok}&CallSid=CA-in&From=%2B13125550001&To=%2B14155551000`),
    env: telnyx
  });
  assert.equal(inboundWithTok.status, 200);
  assert.match(await inboundWithTok.text(), /<Hangup/);
});

test('inbound hangup when monthly call minutes are spent, and timeLimit matches remaining', async () => {
  const env = testEnv({ PHONE_MONTHLY_CALL_MINUTES_CAP: '1' });
  const phoneNumber = await claimNumber(env);
  await env.DB.prepare(
    `INSERT INTO phone_usage (user_id, period, outbound_sms, call_seconds, updated_at)
     VALUES (?, strftime('%Y-%m', 'now'), 0, 60, ?)`
  )
    .bind(USER, new Date().toISOString())
    .run();
  const vtok = await signInboundInstructionToken(env);
  const refused = await voice({
    request: new Request(`https://vault.example/api/phone/voice?phase=inbound&vtok=${vtok}`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: `CallSid=CA-cap&From=%2B13125550001&To=${encodeURIComponent(phoneNumber)}`
    }),
    env
  });
  assert.match(await refused.text(), /<Hangup/);

  const fresh = testEnv({ PHONE_MONTHLY_CALL_MINUTES_CAP: '2' });
  const freshNumber = await claimNumber(fresh);
  await fresh.DB.prepare(
    `INSERT INTO phone_usage (user_id, period, outbound_sms, call_seconds, updated_at)
     VALUES (?, strftime('%Y-%m', 'now'), 0, 60, ?)`
  )
    .bind(USER, new Date().toISOString())
    .run();
  const freshTok = await signInboundInstructionToken(fresh);
  const limited = await voice({
    request: new Request(`https://vault.example/api/phone/voice?phase=inbound&vtok=${freshTok}`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: `CallSid=CA-lim&From=%2B13125550001&To=${encodeURIComponent(freshNumber)}`
    }),
    env: fresh
  });
  assert.match(await limited.text(), /timeLimit="60"/);

  const short = testEnv({ PHONE_MONTHLY_CALL_MINUTES_CAP: '2' });
  const shortNumber = await claimNumber(short);
  await short.DB.prepare(
    `INSERT INTO phone_usage (user_id, period, outbound_sms, call_seconds, updated_at)
     VALUES (?, strftime('%Y-%m', 'now'), 0, 90, ?)`
  )
    .bind(USER, new Date().toISOString())
    .run();
  const shortTok = await signInboundInstructionToken(short);
  const hungup = await voice({
    request: new Request(`https://vault.example/api/phone/voice?phase=inbound&vtok=${shortTok}`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: `CallSid=CA-short&From=%2B13125550001&To=${encodeURIComponent(shortNumber)}`
    }),
    env: short
  });
  const hungupXml = await hungup.text();
  assert.match(hungupXml, /<Hangup/);
  assert.doesNotMatch(hungupXml, /timeLimit=/);
});

test('concurrent status callbacks do not double-count call minutes', async () => {
  const env = testEnv({ PHONE_MONTHLY_CALL_MINUTES_CAP: '10' });
  const phoneNumber = await claimNumber(env);
  const line = await env.DB.prepare('SELECT * FROM phone_lines WHERE phone_number = ?').bind(phoneNumber).first();
  await env.DB.prepare(
    `INSERT INTO phone_calls (id, line_id, user_id, direction, peer_number, status, provider_call_id, started_at, billed_seconds, duration_seconds)
     VALUES ('call-bill', ?, ?, 'inbound', '+13125550001', 'ringing', 'CA-bill', ?, 0, 0)`
  )
    .bind(line.id, USER, new Date().toISOString())
    .run();
  const call = await env.DB.prepare(`SELECT * FROM phone_calls WHERE id = 'call-bill'`).first();
  await Promise.all([billCallDuration(env, call, 90), billCallDuration(env, call, 90)]);
  const usage = await getPhoneUsage(env, USER);
  assert.equal(usage.callSeconds, 90);
  const billed = await env.DB.prepare(`SELECT billed_seconds FROM phone_calls WHERE id = 'call-bill'`).first();
  assert.equal(billed.billed_seconds, 90);

  await billCallDuration(env, { ...call, billed_seconds: 90 }, 20_000);
  const capped = await getPhoneUsage(env, USER);
  assert.ok(capped.callSeconds <= 10 * 60);
});

test('inbound vtok is non-expiring per version and secret; other versions fail', async () => {
  const env = testEnv();
  const current = await signInboundInstructionToken(env);
  assert.match(current, /^1\.[0-9a-f]{64}$/);
  assert.equal(await verifyInboundInstructionToken(env, current), true);

  const otherVersion = await signInboundInstructionTokenAt(env, { version: INBOUND_TOKEN_VERSION + 1 });
  assert.equal(await verifyInboundInstructionToken(env, otherVersion), false);
  assert.equal(await verifyInboundInstructionToken(env, '1.deadbeef'), false);
  assert.equal(await verifyInboundInstructionToken(env, 'deadbeef'), false);

  const rotated = testEnv({ PHONE_VOICE_HMAC_SECRET: 'other-secret' });
  assert.equal(await verifyInboundInstructionToken(rotated, current), false);

  const phoneNumber = await claimNumber(env);
  const rejected = await voiceGet({
    request: new Request(
      `https://vault.example/api/phone/voice?phase=inbound&vtok=${otherVersion}&CallSid=CA-old&From=%2B13125550001&To=${encodeURIComponent(phoneNumber)}`
    ),
    env
  });
  assert.equal(rejected.status, 401);
  assert.match(await rejected.text(), /<Hangup/);
});

test('rate-limit and unique-recipient slots are refunded when send fails', async () => {
  const capEnv = testEnv({
    PHONE_MONTHLY_SMS_CAP: '1',
    PHONE_SMS_PER_MINUTE: '6',
    PHONE_SMS_UNIQUE_RECIPIENTS_DAY: '5'
  });
  await claimNumber(capEnv);
  assert.equal((await callLine(capEnv, 'send', { to: '+13125550001', text: 'one' })).status, 200);
  const blocked = await callLine(capEnv, 'send', { to: '+13125550002', text: 'two' });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.code, 'sms_cap');
  const unique = await capEnv.DB.prepare(
    `SELECT COUNT(*) AS total FROM phone_sms_recipients WHERE user_id = ?`
  )
    .bind(USER)
    .first();
  assert.equal(Number(unique.total), 1);
  const minute = await capEnv.DB.prepare(
    `SELECT count FROM phone_rate_limits WHERE user_id = ? AND bucket = 'sms'`
  )
    .bind(USER)
    .first();
  assert.equal(Number(minute.count), 1);

  const failEnv = testEnv({
    PHONE_SMS_PER_MINUTE: '1',
    PHONE_SMS_UNIQUE_RECIPIENTS_DAY: '3',
    PHONE_MOCK_FAIL_SMS: '1'
  });
  await claimNumber(failEnv);
  const failed = await callLine(failEnv, 'send', { to: '+13125550001', text: 'nope' });
  assert.equal(failed.status, 502);
  failEnv.PHONE_MOCK_FAIL_SMS = '';
  const recovered = await callLine(failEnv, 'send', { to: '+13125550001', text: 'ok' });
  assert.equal(recovered.status, 200);
});

test('unique-recipient refund keeps the slot when another send to the same recipient succeeded', async () => {
  const env = testEnv({
    PHONE_SMS_PER_MINUTE: '60',
    PHONE_SMS_UNIQUE_RECIPIENTS_DAY: '1'
  });
  await claimNumber(env);
  const peer = '+13125550001';
  const overlapping = await consumeSmsRateLimit(env, USER, peer);
  assert.equal(overlapping.ok, true);
  assert.equal(overlapping.uniqueInserted, true);

  const sent = await callLine(env, 'send', { to: peer, text: 'ok' });
  assert.equal(sent.status, 200);

  await refundSmsRateLimit(env, USER, overlapping);
  const unique = await env.DB.prepare(
    `SELECT COUNT(*) AS total FROM phone_sms_recipients WHERE user_id = ? AND peer_number = ?`
  )
    .bind(USER, peer)
    .first();
  assert.equal(Number(unique.total), 1);

  const other = await consumeSmsRateLimit(env, USER, '+13125550002');
  assert.equal(other.ok, false);
  assert.equal(other.code, 'sms_bulk_blocked');
});

test('migration 0001 applies on an empty database', () => {
  const db = new DatabaseSync(':memory:');
  const sql = readFileSync(new URL('../migrations/0001_phone_second_line.sql', import.meta.url), 'utf8');
  db.exec(sql);
  const peer = db.prepare(`PRAGMA table_info(phone_messages)`).all();
  assert.ok(peer.some((col) => col.name === 'peer_number'));
  const usage = db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'phone_usage'`).get();
  assert.equal(usage.name, 'phone_usage');
  const idx = db.prepare(`SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_phone_messages_peer'`).get();
  assert.equal(idx.name, 'idx_phone_messages_peer');
});

