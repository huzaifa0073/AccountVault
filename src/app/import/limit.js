/**
 * How many more accounts the current plan can accept.
 * Unlimited plans (non-finite limit) return Infinity.
 * @param {number} accountCount
 * @param {number} accountLimit
 */
export function remainingImportSlots(accountCount, accountLimit) {
  const count = Math.max(0, Number(accountCount) || 0);
  if (!Number.isFinite(accountLimit)) return Infinity;
  return Math.max(0, accountLimit - count);
}

/**
 * Refuse a batch that would pass the plan cap. Callers must not save a prefix.
 * @param {number} incomingCount
 * @param {number} accountCount
 * @param {number} accountLimit
 */
export function planImportBatch(incomingCount, accountCount, accountLimit) {
  const room = remainingImportSlots(accountCount, accountLimit);
  const count = Math.max(0, Number(incomingCount) || 0);
  if (Number.isFinite(room) && count > room) {
    return { ok: false, room, truncated: count - room };
  }
  return { ok: true, room, truncated: 0 };
}

/**
 * Keep at most `room` selected, non-duplicate rows.
 * Extra rows stay in the list so the user can swap which ones to keep.
 * @param {Array<{ selected?: boolean, duplicate?: boolean }>} items
 * @param {number} room
 */
export function limitImportSelection(items, room) {
  const finite = Number.isFinite(room);
  let kept = 0;
  let trimmed = 0;
  const next = (Array.isArray(items) ? items : []).map((item) => {
    if (item?.duplicate) return { ...item, selected: false, blockedByLimit: false };
    if (!item?.selected) return { ...item, blockedByLimit: false };
    if (!finite || kept < room) {
      if (finite) kept += 1;
      return { ...item, blockedByLimit: false };
    }
    trimmed += 1;
    return { ...item, selected: false, blockedByLimit: true };
  });
  const selectable = next.filter((item) => !item.duplicate).length;
  return {
    items: next,
    room: finite ? room : Infinity,
    trimmed,
    overLimit: finite && selectable > room
  };
}
