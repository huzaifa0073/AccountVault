import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createFreeToken,
  FREE_TEMP_MAIL_ADOPT_GRACE_MS,
  FREE_TEMP_MAIL_TTL_MS,
  freeMailboxView,
  freeMessagesView,
  freeOwnerForToken,
  freeTempMailDailyCap,
  isFreeMailboxOwner,
  isValidFreeToken,
  randomFreeLocalPart,
  senderDomain
} from '../functions/_shared/free-temp-mail.js';
import { purgeExpiredTempMail } from '../functions/_shared/temp-mail.js';
import {
  clearFreeTempMail,
  formatRemaining,
  readFreeTempMail,
  writeFreeTempMail
} from '../src/lib/redesign/free-temp-mail-client.js';

const rows = [
  { id: 'b', from_addr: 'Shop <deals@store.example.com>', subject: 'Second', body_text: 'secret two', code: '222', received_at: '2026-09-24T10:02:00Z' },
  { id: 'a', from_addr: 'noreply@epicgames.com', subject: 'Your code', body_text: 'Code 123456', code: '123456', received_at: '2026-09-24T10:01:00Z' },
  { id: 'c', from_addr: 'x@riotgames.com', subject: 'Third', body_text: 'secret three', code: null, received_at: '2026-09-24T10:03:00Z' }
];

test('free inbox shows only the first email and locks the rest', () => {
  const view = freeMessagesView(rows);
  assert.equal(view[0].id, 'a');
  assert.equal(view[0].locked, false);
  assert.equal(view[0].code, '123456');
  assert.deepEqual(view[1], { id: 'b', locked: true, fromDomain: 'store.example.com', receivedAt: rows[0].received_at });
  assert.equal(view[2].fromDomain, 'riotgames.com');
});

test('locked emails never leak subject, body, or code', () => {
  const serialized = JSON.stringify(freeMessagesView(rows).filter((m) => m.locked));
  for (const secret of ['Second', 'secret two', '222', 'Third', 'secret three']) {
    assert.ok(!serialized.includes(secret), `leaked ${secret}`);
  }
});

test('mailbox view reports expiry and locked count', () => {
  const now = Date.parse('2026-09-24T10:05:00Z');
  const live = freeMailboxView({ address: 'scout-a@loginscout.com', expires_at: '2026-09-24T10:10:00Z' }, rows, now);
  assert.equal(live.expired, false);
  assert.equal(live.lockedCount, 2);
  const dead = freeMailboxView({ address: 'scout-a@loginscout.com', expires_at: '2026-09-24T10:00:00Z' }, [], now);
  assert.equal(dead.expired, true);
});

test('tokens are random, validated, and hashed into a free owner id', async () => {
  const token = createFreeToken();
  assert.ok(isValidFreeToken(token));
  assert.notEqual(token, createFreeToken());
  assert.ok(!isValidFreeToken('nope'));
  const owner = await freeOwnerForToken(token);
  assert.ok(isFreeMailboxOwner(owner));
  assert.ok(!owner.includes(token));
  assert.equal(owner, await freeOwnerForToken(token));
});

test('limits are tight and the daily cap is configurable', () => {
  assert.equal(FREE_TEMP_MAIL_TTL_MS, 15 * 60 * 1000);
  assert.equal(freeTempMailDailyCap({}), 300);
  assert.equal(freeTempMailDailyCap({ FREE_TEMP_MAIL_DAILY_CAP: '0' }), 0);
  assert.equal(freeTempMailDailyCap({ FREE_TEMP_MAIL_DAILY_CAP: '25' }), 25);
  assert.equal(freeTempMailDailyCap({ FREE_TEMP_MAIL_DAILY_CAP: 'junk' }), 300);
  assert.match(randomFreeLocalPart(), /^scout-[a-z2-9]{8}$/);
  assert.equal(senderDomain('nobody'), '');
});

test('purge keeps expired free inboxes for the adoption grace period', async () => {
  const calls = [];
  const env = {
    DB: {
      prepare(sql) {
        return { bind: (...args) => ({ run: async () => calls.push({ sql, args }) }) };
      }
    }
  };
  const before = Date.now();
  await purgeExpiredTempMail(env);
  assert.equal(calls.length, 3);
  // Vault-owned inboxes are reserved for their owner before they are deleted; free ones are not.
  assert.match(calls[0].sql, /INSERT OR IGNORE INTO temp_mail_released[\s\S]*user_id NOT LIKE 'free:%'/);
  for (const call of calls) {
    assert.match(call.sql, /user_id NOT LIKE 'free:%' OR expires_at < \?/);
    const cutoff = Date.parse(call.args.at(-1));
    assert.ok(Math.abs(before - FREE_TEMP_MAIL_ADOPT_GRACE_MS - cutoff) < 5000);
  }
});

function fakeDocument(execResult) {
  const doc = {
    activeElement: null,
    appended: [],
    body: { appendChild: (node) => doc.appended.push(node) },
    createElement: () => {
      const node = {
        style: {},
        setAttribute() {},
        focus() {},
        select() {},
        setSelectionRange() {},
        remove: () => (node.removed = true)
      };
      return node;
    },
    execCommand: (command) => {
      doc.command = command;
      doc.copiedValue = doc.appended.at(-1)?.value;
      if (execResult instanceof Error) throw execResult;
      return execResult;
    }
  };
  return doc;
}

test('copyText uses the Clipboard API when it works', async () => {
  const { copyText } = await import('../src/lib/redesign/components/copy-text.js');
  let written = '';
  const nav = { clipboard: { writeText: async (text) => (written = text) } };
  assert.equal(await copyText('scout-a@loginscout.com', { nav, doc: fakeDocument(false) }), true);
  assert.equal(written, 'scout-a@loginscout.com');
});

test('copyText falls back to execCommand when the Clipboard API is blocked or missing', async () => {
  const { copyText } = await import('../src/lib/redesign/components/copy-text.js');
  const blocked = { clipboard: { writeText: async () => { throw new Error('NotAllowedError'); } } };
  const doc = fakeDocument(true);
  assert.equal(await copyText('482913', { nav: blocked, doc }), true);
  assert.equal(doc.command, 'copy');
  assert.equal(doc.copiedValue, '482913');
  assert.equal(doc.appended[0].removed, true);
  assert.equal(await copyText('482913', { nav: {}, doc: fakeDocument(true) }), true);
});

test('copyText reports failure honestly', async () => {
  const { copyText } = await import('../src/lib/redesign/components/copy-text.js');
  const blocked = { clipboard: { writeText: async () => { throw new Error('denied'); } } };
  assert.equal(await copyText('x', { nav: blocked, doc: fakeDocument(false) }), false);
  assert.equal(await copyText('x', { nav: blocked, doc: fakeDocument(new Error('nope')) }), false);
  assert.equal(await copyText('', { nav: {}, doc: fakeDocument(true) }), false);
});

test('client storage round-trips and formats the countdown', () => {
  const store = new Map();
  const storage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: (key) => store.delete(key)
  };
  const token = createFreeToken();
  writeFreeTempMail({ token, address: 'scout-a@loginscout.com' }, storage);
  assert.deepEqual(readFreeTempMail(storage), { token, address: 'scout-a@loginscout.com' });
  clearFreeTempMail(storage);
  assert.equal(readFreeTempMail(storage), null);
  assert.equal(formatRemaining(754000), '12:34');
  assert.equal(formatRemaining(-5), '0:00');
});
