<script>
  import '$lib/redesign/app.css';
  import { browser } from '$app/environment';
  import { afterNavigate, beforeNavigate } from '$app/navigation';
  import { page, updated } from '$app/stores';
  import { onMount, setContext } from 'svelte';
  import { writable } from 'svelte/store';
  import { installDeployReload, reloadWhenIdle, safeNavigate } from '$lib/deploy-reload.js';
  import { captureFirstTouch } from '$lib/attribution.js';
  import { captureReferral } from '$lib/referral.js';
  import { isVaultPath } from '$lib/seo.js';
  import SalesAssistant from '$redesign/components/SalesAssistant.svelte';
  import { installKeyboardFlag } from '../app/keyboard-flag.js';
  import {
    APPEARANCE_KEY,
    persistAppearancePrefs,
    readAppearancePrefs,
    resolveAppearanceMode
  } from '$lib/redesign/appearance.js';

  if (browser) {
    installDeployReload();
    // Remember where this visitor first came from (UTM tags, ad click type, referring site).
    captureFirstTouch({ href: window.location.href, referrer: document.referrer });
    // Remember a friend's invite code (?ref=) until this visitor signs up.
    captureReferral({ href: window.location.href });
    // Present as soon as the app module runs. Reveal CSS hides content only
    // when a node is also `reveal-ready`, so this class alone cannot blank the page.
    document.documentElement.classList.add('rd-js');
    // <html data-keyboard> while a phone keyboard is up (hides the tab bar and Lilly's button).
    installKeyboardFlag(window);
  }

  // Start from what app.html's inline script already applied to <html>, so
  // hydration matches the saved theme instead of flashing the prerendered dark.
  const theme = writable(
    /** @type {'light' | 'dark'} */ (
      browser && document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
    )
  );
  setContext('rd-theme', {
    theme,
    toggleTheme: () => {
      theme.update((current) => {
        const next = current === 'dark' ? 'light' : 'dark';
        if (browser) {
          try {
            // A manual pick replaces "system" until the user changes it again.
            persistAppearancePrefs({ ...readAppearancePrefs(), mode: next });
          } catch {
            /* Theme still toggles in memory if storage is blocked. */
          }
        }
        return next;
      });
    }
  });

  // <html data-theme> drives page-level CSS (body background, :root[data-theme]
  // rules). Keep it in lockstep with the store on every change, not just at boot.
  // The vault shell (/app, /admin, ...) owns <html data-theme> through VaultAppProvider.
  $: if (browser && !vaultShell) applyDocumentTheme($theme);

  function syncFromPrefs() {
    try {
      theme.set(resolveAppearanceMode(readAppearancePrefs()));
    } catch {
      /* Keep the theme app.html applied. */
    }
  }

  // Coming back from the vault, pick up any theme change made in vault settings.
  afterNavigate(({ from }) => {
    if (from?.url && isVaultPath(from.url.pathname) && !isVaultPath(location.pathname)) syncFromPrefs();
  });

  onMount(() => {
    /** @type {MediaQueryList | null} */
    let systemMq = null;
    syncFromPrefs();
    try {
      systemMq = window.matchMedia('(prefers-color-scheme: dark)');
      systemMq.addEventListener('change', onSystemChange);
    } catch {
      systemMq = null;
    }
    // Other tabs (or the vault settings screen) changing the theme.
    window.addEventListener('storage', onStorage);

    function onSystemChange() {
      try {
        if (readAppearancePrefs().mode === 'system') syncFromPrefs();
      } catch {
        /* ignore */
      }
    }
    function onStorage(event) {
      if (event.key === APPEARANCE_KEY || event.key === 'account-vault.theme.v1') syncFromPrefs();
    }
    return () => {
      systemMq?.removeEventListener('change', onSystemChange);
      window.removeEventListener('storage', onStorage);
    };
  });

  /** @param {'light' | 'dark'} next */
  function applyDocumentTheme(next) {
    const root = document.documentElement;
    if (root.dataset.theme !== next) root.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'dark' ? '#040b01' : '#f6f8f6');
  }

  // A newer version is live: load it on the next click, as a full page load,
  // but only once that page answers (not Cloudflare's mid-deploy 500).
  beforeNavigate(({ willUnload, to, cancel }) => {
    if ($updated && !willUnload && to?.url && to.url.origin === location.origin) {
      cancel();
      void safeNavigate(to.url.href);
    }
  });

  // Never force-reload a tab someone is using (it could wipe what they are typing).
  let updateQueued = false;
  $: if (browser && $updated && !updateQueued) {
    updateQueued = true;
    reloadWhenIdle();
  }

  $: vaultShell = isVaultPath($page.url.pathname);
</script>

{#if vaultShell}
  <slot />
{:else}
  <div
    class="rd-root min-h-[100dvh]"
    class:dark={$theme === 'dark'}
    data-accent="forest"
    data-radius="soft"
    data-surface="solid"
    data-background="none"
    data-cta="accent"
    data-mode={$theme}
  >
    <div class="rd-atmosphere" aria-hidden="true"></div>
    <slot />
    <SalesAssistant />
  </div>
{/if}
