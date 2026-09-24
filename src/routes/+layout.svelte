<script>
  import '$lib/redesign/app.css';
  import { browser } from '$app/environment';
  import { beforeNavigate } from '$app/navigation';
  import { page, updated } from '$app/stores';
  import { onMount, setContext } from 'svelte';
  import { writable } from 'svelte/store';
  import { installDeployReload } from '$lib/deploy-reload.js';
  import { isVaultPath } from '$lib/seo.js';
  import SalesAssistant from '$redesign/components/SalesAssistant.svelte';
  import {
    persistAppearancePrefs,
    readAppearancePrefs,
    resolveAppearanceMode
  } from '$lib/redesign/appearance.js';

  if (browser) {
    installDeployReload();
    // Present as soon as the app module runs. Reveal CSS hides content only
    // when a node is also `reveal-ready`, so this class alone cannot blank the page.
    document.documentElement.classList.add('rd-js');
  }

  const theme = writable(/** @type {'light' | 'dark'} */ ('dark'));
  setContext('rd-theme', {
    theme,
    toggleTheme: () => {
      theme.update((current) => {
        const next = current === 'dark' ? 'light' : 'dark';
        if (browser) {
          try {
            persistAppearancePrefs({ ...readAppearancePrefs(), mode: next });
          } catch {
            /* Theme still toggles in memory if storage is blocked. */
          }
        }
        return next;
      });
    }
  });

  onMount(() => {
    try {
      theme.set(resolveAppearanceMode(readAppearancePrefs()));
    } catch {
      /* Keep the prerendered dark default. */
    }
  });

  beforeNavigate(({ willUnload, to }) => {
    if ($updated && !willUnload && to?.url) {
      location.href = to.url.href;
    }
  });

  $: if (browser && $updated) {
    location.reload();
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
