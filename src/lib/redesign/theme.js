import { getContext } from 'svelte';
import { writable } from 'svelte/store';

const fallbackTheme = writable(/** @type {'light' | 'dark'} */ ('light'));

/** @returns {{ theme: import('svelte/store').Writable<'light' | 'dark'>, toggleTheme: () => void }} */
export function getRedesignTheme() {
  const ctx = getContext('rd-theme');
  if (ctx) return ctx;
  return {
    theme: fallbackTheme,
    toggleTheme: () => fallbackTheme.update((t) => (t === 'light' ? 'dark' : 'light'))
  };
}
