import { getContext } from 'svelte';

/** @returns {{ theme: import('svelte/store').Writable<'light' | 'dark'>, toggleTheme: () => void }} */
export function getRedesignTheme() {
  const ctx = getContext('rd-theme');
  if (!ctx) {
    throw new Error('Redesign theme context missing — mount under /redesign layout');
  }
  return ctx;
}
