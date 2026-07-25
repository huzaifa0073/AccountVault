import { writable, get } from 'svelte/store';
import { PANEL_TRANSITION_MS, SIDEBAR_KEY, THEME_KEY } from '../constants.js';
import { normalizeUrl } from '../catalog.js';

/** Read persisted sidebar open state. */
export function readSidebarOpen() {
  return localStorage.getItem(SIDEBAR_KEY) !== '0';
}

/** Persist sidebar open state. */
export function writeSidebarOpen(open) {
  localStorage.setItem(SIDEBAR_KEY, open ? '1' : '0');
}

/**
 * Toggle sidebar open and persist to localStorage.
 * @param {boolean} current
 * @returns {boolean}
 */
export function toggleSidebarOpen(current) {
  const next = !current;
  writeSidebarOpen(next);
  return next;
}

export function applyTheme(nextTheme) {
  document.documentElement.dataset.theme = nextTheme;
}

export function persistTheme(nextTheme) {
  localStorage.setItem(THEME_KEY, nextTheme);
  applyTheme(nextTheme);
  return nextTheme;
}

export function readInitialTheme() {
  return (
    localStorage.getItem(THEME_KEY) ??
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  );
}

export function openExternalLink(url) {
  const safeUrl = normalizeUrl(url);
  if (!safeUrl) return;
  window.open(safeUrl, '_blank', 'noopener,noreferrer');
}

export function hideBrokenCardIcon(event) {
  const image = event.currentTarget;
  const shell = image.closest('.library-card-icon, .account-hero-icon, .saved-account-icon');
  image.hidden = true;
  const fallback = shell?.querySelector('.library-card-icon-fallback');
  if (fallback) fallback.hidden = false;
  if (shell) shell.classList.add('brand-icon-broken');
}

export function hideBrokenPlatformLogo(event) {
  const image = event.currentTarget;
  image.hidden = true;
  const fallback = image.previousElementSibling;
  if (fallback) fallback.hidden = false;
}

/**
 * Side-panel open/close transition helpers (double-rAF open, timed close).
 * @param {{ transitionMs?: number }} [options]
 */
export function createPanelShell({ transitionMs = PANEL_TRANSITION_MS } = {}) {
  const sidePanelActive = writable(false);
  let panelCloseTimer;

  function beginPanelOpen() {
    clearTimeout(panelCloseTimer);
    if (get(sidePanelActive)) return;
    sidePanelActive.set(false);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        sidePanelActive.set(true);
      });
    });
  }

  function beginPanelClose(onClosed) {
    clearTimeout(panelCloseTimer);
    sidePanelActive.set(false);
    panelCloseTimer = setTimeout(() => {
      onClosed?.();
    }, transitionMs);
  }

  function isSidePanelActive() {
    return get(sidePanelActive);
  }

  return {
    sidePanelActive,
    beginPanelOpen,
    beginPanelClose,
    isSidePanelActive
  };
}
