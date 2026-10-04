export const READ_KEY = 'loginscout.admin.mailbox.read.v2';
export const LEGACY_READ_KEY = 'loginscout.admin.mailbox.read.v1';

function storageGet(store, key) {
  try {
    return store?.getItem?.(key) ?? null;
  } catch {
    return null;
  }
}

function storageSet(store, key, value) {
  try {
    store?.setItem?.(key, value);
    return true;
  } catch {
    return false;
  }
}

export function normalizeAddress(address) {
  return String(address || '').trim().toLowerCase();
}

export function normalizeId(id) {
  return String(id ?? '').trim();
}

export function emptyInboxRead() {
  return { ids: [], readThrough: 0, knownIds: [], knownCount: 0 };
}

function uniqueIds(ids) {
  const seen = new Set();
  const next = [];
  for (const value of ids || []) {
    const id = normalizeId(value);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    next.push(id);
  }
  return next;
}

function asInboxRead(value) {
  if (Array.isArray(value)) {
    const ids = uniqueIds(value);
    return { ids, readThrough: ids.length, knownIds: [], knownCount: 0 };
  }
  if (value && typeof value === 'object') {
    const ids = uniqueIds(value.ids || value.readIds || []);
    const knownIds = uniqueIds(value.knownIds || []);
    const knownCount = Math.max(0, Number(value.knownCount || 0) || 0, knownIds.length);
    const readThrough = Math.max(0, Number(value.readThrough || 0) || 0, ids.length);
    return { ids, readThrough, knownIds, knownCount };
  }
  return emptyInboxRead();
}

function sameIdList(left, right) {
  if (left === right) return true;
  if (!left || !right || left.length !== right.length) return false;
  return left.every((id, index) => id === right[index]);
}

function inboxStateEqual(left, right) {
  return (
    sameIdList(left.ids, right.ids) &&
    sameIdList(left.knownIds, right.knownIds) &&
    left.readThrough === right.readThrough &&
    left.knownCount === right.knownCount
  );
}

export function parseReadMap(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  /** @type {Record<string, { ids: string[], readThrough: number }>} */
  const map = {};
  for (const [address, value] of Object.entries(raw)) {
    const key = normalizeAddress(address);
    if (!key) continue;
    map[key] = asInboxRead(value);
  }
  return map;
}

export function loadReadMap({ local, session } = {}) {
  const localStore = local ?? (typeof localStorage === 'undefined' ? null : localStorage);
  const sessionStore = session ?? (typeof sessionStorage === 'undefined' ? null : sessionStorage);

  const current = storageGet(localStore, READ_KEY);
  if (current) {
    try {
      return parseReadMap(JSON.parse(current));
    } catch {
      /* Fall through to legacy. */
    }
  }

  const legacyRaw = storageGet(localStore, LEGACY_READ_KEY) || storageGet(sessionStore, LEGACY_READ_KEY);
  if (!legacyRaw) return {};
  try {
    const migrated = parseReadMap(JSON.parse(legacyRaw));
    persistReadMap(migrated, { local: localStore });
    return migrated;
  } catch {
    return {};
  }
}

export function persistReadMap(map, { local } = {}) {
  const localStore = local ?? (typeof localStorage === 'undefined' ? null : localStorage);
  return storageSet(localStore, READ_KEY, JSON.stringify(map || {}));
}

export function isRead(map, address, id) {
  const key = normalizeAddress(address);
  const item = normalizeId(id);
  if (!key || !item) return false;
  return (map?.[key]?.ids || []).includes(item);
}

export function markRead(map, address, id) {
  const key = normalizeAddress(address);
  const item = normalizeId(id);
  if (!key || !item) return map || {};
  const current = map?.[key] || emptyInboxRead();
  if (current.ids.includes(item)) return map || {};
  return {
    ...map,
    [key]: {
      ...current,
      ids: [...current.ids, item],
      readThrough: Math.max(current.readThrough, current.ids.length + 1)
    }
  };
}

export function markAllRead(map, address, messageIds = [], messageCount = 0) {
  const key = normalizeAddress(address);
  if (!key) return map || {};
  const current = map?.[key] || emptyInboxRead();
  const extra = uniqueIds(messageIds).filter((id) => !current.ids.includes(id));
  const readThrough = Math.max(
    current.readThrough,
    current.ids.length + extra.length,
    Number(messageCount || 0) || 0
  );
  const nextState = {
    ...current,
    ids: extra.length ? [...current.ids, ...extra] : current.ids,
    knownIds: uniqueIds([...(current.knownIds || []), ...uniqueIds(messageIds)]),
    readThrough,
    knownCount: Math.max(current.knownCount || 0, Number(messageCount || 0) || 0, readThrough)
  };
  if (inboxStateEqual(current, nextState)) return map || {};
  return {
    ...map,
    [key]: nextState
  };
}

export function reconcileInboxRead(map, address, messages = []) {
  const list = Array.isArray(messages) ? messages : [];
  const key = normalizeAddress(address);
  const current = map?.[key] || emptyInboxRead();
  if (!key || !list.length || current.readThrough <= current.ids.length) return map || {};
  const unreadNew = Math.max(0, list.length - current.readThrough);
  return markAllRead(
    map,
    address,
    list.slice(unreadNew).map((message) => message.id),
    current.readThrough
  );
}

export function syncInboxSnapshot(map, address, messages = [], messageCount = 0) {
  const key = normalizeAddress(address);
  if (!key) return map || {};
  const list = Array.isArray(messages) ? messages : [];
  let next = list.length ? reconcileInboxRead(map, address, list) : map || {};
  const current = next[key] || emptyInboxRead();
  const liveIds = uniqueIds(list.map((message) => message.id));
  const total = Math.max(0, Number(messageCount || 0) || 0, liveIds.length);
  const fullSnapshot = liveIds.length === total;
  const prunedIds = fullSnapshot ? current.ids.filter((id) => liveIds.includes(id)) : current.ids;
  const knownIds = fullSnapshot ? liveIds : uniqueIds([...(current.knownIds || []), ...liveIds]);
  const knownCount = fullSnapshot ? total : Math.max(current.knownCount || 0, liveIds.length, total);
  const nextState = {
    ...current,
    ids: prunedIds,
    knownIds,
    knownCount,
    readThrough: fullSnapshot ? Math.max(prunedIds.length, Math.min(current.readThrough, total)) : Math.max(current.readThrough, prunedIds.length)
  };
  if (inboxStateEqual(current, nextState)) return next;
  return { ...next, [key]: nextState };
}

/** Preview lists cap at 20; show `20+` instead of a fake exact total. */
export function formatMessageCount(count, capped = false) {
  const n = Math.max(0, Number(count) || 0);
  return capped ? `${n}+` : String(n);
}

export function unreadCount({ map, address, messageCount = 0, messages = null, messageCountCapped = false }) {
  const total = Math.max(0, Number(messageCount || 0) || 0);
  const current = map?.[normalizeAddress(address)] || emptyInboxRead();
  if (Array.isArray(messages)) {
    const exact = messages.filter((message) => !isRead(map, address, message?.id)).length;
    const accounted = Math.max(messages.length, current.readThrough || 0, current.knownCount || 0);
    return exact + Math.max(0, total - accounted);
  }
  const knownIds = current.knownIds || [];
  const knownCount = Math.max(0, Number(current.knownCount || 0) || 0, knownIds.length);
  if (knownIds.length) {
    const knownUnread = knownIds.filter((id) => !(current.ids || []).includes(id)).length;
    const arrived = Math.max(0, total - knownCount);
    const removed = Math.max(0, knownCount - total);
    return Math.max(0, knownUnread - removed + arrived);
  }
  const accounted = Math.max((current.ids || []).length, current.readThrough || 0);
  const remaining = Math.max(0, total - accounted);
  if (messageCountCapped && remaining > 0 && accounted < total) return remaining;
  return remaining;
}

export function totalUnread(map, mailboxes, selectedAddress, selectedMessages) {
  return (mailboxes || []).reduce((sum, box) => {
    const selected = normalizeAddress(box?.address) === normalizeAddress(selectedAddress);
    return (
      sum +
      unreadCount({
        map,
        address: box?.address,
        messageCount: box?.messageCount,
        messageCountCapped: box?.messageCountCapped,
        messages: selected ? selectedMessages : null
      })
    );
  }, 0);
}

export function markAllMailboxesRead(map, mailboxes, selectedAddress, selectedMessages) {
  let next = map || {};
  for (const box of mailboxes || []) {
    const address = box?.address;
    const selected = normalizeAddress(address) === normalizeAddress(selectedAddress);
    next = markAllRead(
      next,
      address,
      selected ? (selectedMessages || []).map((message) => message.id) : [],
      box?.messageCount
    );
  }
  return next;
}

export function receivedAtMs(value) {
  const ms = new Date(value || 0).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

export function sortMailboxMessages(messages, map, address) {
  return [...(messages || [])].sort((left, right) => {
    const leftRead = isRead(map, address, left?.id) ? 1 : 0;
    const rightRead = isRead(map, address, right?.id) ? 1 : 0;
    if (leftRead !== rightRead) return leftRead - rightRead;
    return receivedAtMs(right?.receivedAt) - receivedAtMs(left?.receivedAt);
  });
}

export function formatListDate(value, now = new Date()) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) {
    return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: sameYear ? undefined : 'numeric'
  });
}
