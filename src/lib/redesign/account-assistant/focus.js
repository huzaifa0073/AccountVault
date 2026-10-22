import { writable } from 'svelte/store';
import { HIGHLIGHT_MS } from './recently-added.js';

/** Shared highlight set so a save from the assistant lights up the library instantly. */
export const justAddedIds = writable(/** @type {string[]} */ ([]));

/** Ask the library to open a saved card. */
export const vaultFocusAccountId = writable('');

const highlightTimers = new Map();

export function markJustAdded(id) {
  const next = String(id || '');
  if (!next) return;
  justAddedIds.update((list) => [next, ...list.filter((item) => item !== next)].slice(0, 12));
  const previous = highlightTimers.get(next);
  if (previous) clearTimeout(previous);
  highlightTimers.set(
    next,
    setTimeout(() => {
      clearJustAdded(next);
      highlightTimers.delete(next);
    }, HIGHLIGHT_MS)
  );
}

export function clearJustAdded(id) {
  const target = String(id || '');
  justAddedIds.update((list) => (target ? list.filter((item) => item !== target) : []));
}

export function focusVaultAccount(id) {
  vaultFocusAccountId.set(String(id || ''));
}

export function isJustAdded(id, ids) {
  return Boolean(id) && Array.isArray(ids) && ids.includes(id);
}
