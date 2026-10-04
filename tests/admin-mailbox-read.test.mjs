import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  LEGACY_READ_KEY,
  READ_KEY,
  formatListDate,
  formatMessageCount,
  isRead,
  loadReadMap,
  markAllMailboxesRead,
  markAllRead,
  markRead,
  persistReadMap,
  reconcileInboxRead,
  sortMailboxMessages,
  syncInboxSnapshot,
  totalUnread,
  unreadCount
} from '../src/lib/redesign/admin-mailbox-read.js';

function memoryStore(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (key) => (Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
    },
    removeItem: (key) => {
      delete data[key];
    }
  };
}

test('capped mailbox previews display as 20+', () => {
  assert.equal(formatMessageCount(20, false), '20');
  assert.equal(formatMessageCount(20, true), '20+');
  assert.equal(formatMessageCount(0, true), '0+');
});

test('unread badges count only unread messages and hide at zero', () => {
  const address = 'main@loginscout.com';
  const messages = [
    { id: 'a', receivedAt: '2026-09-08T12:00:00.000Z' },
    { id: 'b', receivedAt: '2026-09-08T13:00:00.000Z' },
    { id: 'c', receivedAt: '2026-09-08T14:00:00.000Z' }
  ];
  let map = {};
  assert.equal(unreadCount({ map, address, messageCount: 3, messages }), 3);
  map = markRead(map, address, 'b');
  assert.equal(unreadCount({ map, address, messageCount: 3, messages }), 2);
  map = markAllRead(map, address, messages.map((message) => message.id), messages.length);
  assert.equal(unreadCount({ map, address, messageCount: 3, messages }), 0);
  assert.equal(unreadCount({ map, address, messageCount: 3 }), 0);
});

test('opening one message decreases the unread count immediately', () => {
  const address = 'huz@loginscout.com';
  const messages = [{ id: '1' }, { id: '2' }, { id: '3' }];
  let map = markRead({}, address, '1');
  assert.equal(unreadCount({ map, address, messages }), 2);
  assert.equal(isRead(map, address, '1'), true);
  assert.equal(isRead(map, address, '2'), false);
});

test('mark all as read never deletes message ids from the mailbox list', () => {
  const mailboxes = [
    { address: 'a@loginscout.com', messageCount: 6 },
    { address: 'b@loginscout.com', messageCount: 2 }
  ];
  const selected = [{ id: 'keep-1' }, { id: 'keep-2' }];
  const map = markAllMailboxesRead({}, mailboxes, 'a@loginscout.com', selected);
  assert.equal(unreadCount({ map, address: 'a@loginscout.com', messageCount: 6, messages: selected }), 0);
  assert.equal(unreadCount({ map, address: 'b@loginscout.com', messageCount: 2 }), 0);
  assert.deepEqual(
    selected.map((message) => message.id),
    ['keep-1', 'keep-2']
  );
});

test('mark all as read on an unopened inbox stays read after messages load', () => {
  const address = 'main@loginscout.com';
  const messages = [
    { id: 'new', receivedAt: '2026-09-08T16:00:00.000Z' },
    { id: 'old-1', receivedAt: '2026-09-07T16:00:00.000Z' },
    { id: 'old-2', receivedAt: '2026-09-06T16:00:00.000Z' }
  ];
  let map = markAllRead({}, address, [], 2);
  map = reconcileInboxRead(map, address, messages);
  assert.equal(isRead(map, address, 'new'), false);
  assert.equal(isRead(map, address, 'old-1'), true);
  assert.equal(isRead(map, address, 'old-2'), true);
  assert.equal(unreadCount({ map, address, messages }), 1);
});

test('reading one message does not mark unrelated oldest messages as read', () => {
  const address = 'main@loginscout.com';
  const messages = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  let map = markRead({}, address, 'a');
  map = reconcileInboxRead(map, address, messages);
  assert.equal(isRead(map, address, 'a'), true);
  assert.equal(isRead(map, address, 'b'), false);
  assert.equal(isRead(map, address, 'c'), false);
  assert.equal(unreadCount({ map, address, messages }), 2);
});

test('unloaded inboxes still show unread after new mail arrives', () => {
  const address = 'main@loginscout.com';
  const map = markAllRead({}, address, ['old-1', 'old-2'], 2);
  assert.equal(unreadCount({ map, address, messageCount: 2 }), 0);
  assert.equal(unreadCount({ map, address, messageCount: 5 }), 3);
});

test('read state persists in localStorage across reload and migrates session data', () => {
  const local = memoryStore();
  const session = memoryStore({
    [LEGACY_READ_KEY]: JSON.stringify({ 'Main@loginscout.com': ['msg-1'] })
  });
  const migrated = loadReadMap({ local, session });
  assert.equal(isRead(migrated, 'main@loginscout.com', 'msg-1'), true);
  assert.ok(local.getItem(READ_KEY));

  const next = markRead(migrated, 'main@loginscout.com', 'msg-2');
  persistReadMap(next, { local });
  const reloaded = loadReadMap({ local, session: memoryStore() });
  assert.equal(isRead(reloaded, 'main@loginscout.com', 'msg-2'), true);
  assert.equal(unreadCount({ map: reloaded, address: 'main@loginscout.com', messageCount: 2 }), 0);
});

test('unread messages sort above read messages without changing dates', () => {
  const address = 'main@loginscout.com';
  const olderUnread = { id: 'old', receivedAt: '2026-09-01T10:00:00.000Z', subject: 'old unread' };
  const newerRead = { id: 'new', receivedAt: '2026-09-08T10:00:00.000Z', subject: 'new read' };
  const map = markRead({}, address, 'new');
  const sorted = sortMailboxMessages([newerRead, olderUnread], map, address);
  assert.deepEqual(
    sorted.map((message) => message.id),
    ['old', 'new']
  );
  assert.equal(sorted[0].receivedAt, olderUnread.receivedAt);
  assert.equal(sorted[1].receivedAt, newerRead.receivedAt);
});

test('list dates stay compact and use the real timestamp', () => {
  const now = new Date('2026-09-08T18:00:00.000Z');
  const today = formatListDate('2026-09-08T13:04:00.000Z', now);
  const earlier = formatListDate('2026-01-02T13:04:00.000Z', now);
  assert.match(today, /\d/);
  assert.match(earlier, /Jan/);
  assert.equal(formatListDate('', now), '—');
});

test('INBOXES total is unread across all inboxes, not the inbox count', () => {
  const mailboxes = [
    { address: 'main@loginscout.com', messageCount: 4 },
    { address: 'huz@loginscout.com', messageCount: 2 }
  ];
  const selected = [
    { id: 'm1' },
    { id: 'm2' },
    { id: 'm3' },
    { id: 'm4' }
  ];
  let map = markRead({}, 'main@loginscout.com', 'm1');
  map = markAllRead(map, 'huz@loginscout.com', [], 2);
  assert.equal(unreadCount({ map, address: 'main@loginscout.com', messageCount: 4, messages: selected }), 3);
  assert.equal(unreadCount({ map, address: 'huz@loginscout.com', messageCount: 2 }), 0);
  assert.equal(totalUnread(map, mailboxes, 'main@loginscout.com', selected), 3);
  assert.notEqual(totalUnread(map, mailboxes, 'main@loginscout.com', selected), mailboxes.length);
});

test('new mail on an unopened inbox increases unread without a page refresh', () => {
  const address = 'huz@loginscout.com';
  let map = syncInboxSnapshot(
    markAllRead({}, address, ['old-1', 'old-2'], 2),
    address,
    [{ id: 'old-1' }, { id: 'old-2' }],
    2
  );
  assert.equal(unreadCount({ map, address, messageCount: 2 }), 0);
  assert.equal(unreadCount({ map, address, messageCount: 5 }), 3);
});

test('deleting messages never makes unread negative or resurrect stale read ids', () => {
  const address = 'main@loginscout.com';
  const loaded = [
    { id: 'keep' },
    { id: 'gone' }
  ];
  let map = markRead({}, address, 'gone');
  map = markRead(map, address, 'keep');
  map = syncInboxSnapshot(map, address, loaded, 2);
  assert.equal(unreadCount({ map, address, messageCount: 2, messages: loaded }), 0);

  const afterDelete = [{ id: 'keep' }];
  map = syncInboxSnapshot(map, address, afterDelete, 1);
  assert.equal(isRead(map, address, 'gone'), false);
  assert.equal(unreadCount({ map, address, messageCount: 1, messages: afterDelete }), 0);
  assert.equal(unreadCount({ map, address, messageCount: 0 }), 0);
});

test('selected inbox unread stays in sync with the message list after open and mark all', () => {
  const address = 'main@loginscout.com';
  const messages = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  let map = syncInboxSnapshot({}, address, messages, 3);
  assert.equal(unreadCount({ map, address, messageCount: 3, messages }), 3);
  map = markAllRead(map, address, messages.map((message) => message.id), 3);
  assert.equal(unreadCount({ map, address, messageCount: 3, messages }), 0);
  map = syncInboxSnapshot(map, address, [{ id: 'd' }, ...messages], 4);
  assert.equal(isRead(map, address, 'd'), false);
  assert.equal(unreadCount({ map, address, messageCount: 4, messages: [{ id: 'd' }, ...messages] }), 1);
});

test('mailbox sidebar header counts unread mail, not inboxes', () => {
  const source = readFileSync(new URL('../src/lib/redesign/components/AdminMailbox.svelte', import.meta.url), 'utf8');
  assert.match(source, /data-inbox-total=\{totalUnread\}/);
  assert.match(source, /totalUnread > 0/);
  assert.doesNotMatch(source, /<span>\{mailboxes\.length\}<\/span>/);
});

test('admin mailbox exposes string-safe copy actions for verification codes', () => {
  const source = readFileSync(new URL('../src/lib/redesign/components/AdminMailbox.svelte', import.meta.url), 'utf8');
  assert.match(source, /navigator\.clipboard\?\.writeText/);
  assert.match(source, /String\(value \?\? ''\)/);
  assert.match(source, /aria-label="Copy verification code"/);
  assert.match(source, /Copy verification code/);
  assert.match(source, /Couldn’t copy code\./);
  assert.match(source, /copyStatus = 'Copied'/);
  assert.doesNotMatch(source, /Number\(.*code/);
});

test('admin mailbox polls for live unread updates without resetting the open message', () => {
  const source = readFileSync(new URL('../src/lib/redesign/screens/AdminScreen.svelte', import.meta.url), 'utf8');
  assert.match(source, /startVisiblePoll/);
  assert.match(source, /ADMIN_POLL_MS/);
  assert.match(source, /refreshMailboxesSilent/);
  assert.match(source, /refreshSelectedInbox\(\{ silent: true \}\)/);
  assert.match(source, /if \(selectedMessageId && !ids\.has\(String\(selectedMessageId\)\)\) selectedMessageId = ''/);
});
