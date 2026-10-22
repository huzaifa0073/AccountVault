export const RECENTLY_ADDED_LIMIT = 6;
export const HIGHLIGHT_MS = 2400;

export function recencyMs(account) {
  const created = Date.parse(account?.createdAt || account?.createdAtRaw || '');
  if (Number.isFinite(created)) return created;
  const updated = Date.parse(account?.updatedAtRaw || account?.updatedAt || '');
  return Number.isFinite(updated) ? updated : 0;
}

/**
 * Newest first, using createdAt then updatedAt.
 * Pure: the library derives this from the same reactive accounts store.
 * @param {any[]} accounts
 * @param {{ limit?: number }} [options]
 */
export function recentlyAddedAccounts(accounts, { limit = RECENTLY_ADDED_LIMIT } = {}) {
  return [...(accounts || [])]
    .filter((account) => account && account.id)
    .sort((a, b) => recencyMs(b) - recencyMs(a) || String(a.id).localeCompare(String(b.id)))
    .slice(0, Math.max(0, Number(limit) || RECENTLY_ADDED_LIMIT));
}
