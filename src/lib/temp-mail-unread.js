import { writable } from 'svelte/store';

export const tempMailUnread = writable(0);

export function formatUnreadBadge(count) {
  const n = Math.max(0, Number(count) || 0);
  if (!n) return '';
  return n > 99 ? '99+' : String(n);
}
