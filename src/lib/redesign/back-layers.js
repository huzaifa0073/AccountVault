import { onDestroy } from 'svelte';
import { browser } from '$app/environment';
import { createBackStack } from '../../app/back-stack.js';

/** @type {ReturnType<typeof createBackStack> | null} */
let stack = null;

/**
 * Phone Back closes this popup instead of leaving the page. Call during component setup.
 * @param {() => boolean | void} onBack close the popup; return false to stay open
 * @param {() => boolean} [when] only take part when this is true at open time
 */
export function backLayer(onBack, when) {
  if (!browser) return { sync() {}, closeThen: (next) => next(), dispose() {} };
  stack ??= createBackStack(window);
  const layer = stack.layer(onBack, when);
  onDestroy(layer.dispose);
  return layer;
}

/** Phones and small tablets, where the tab bar and Back-to-close apply. */
export const isCompactScreen = () => browser && window.matchMedia('(max-width: 1023px)').matches;
