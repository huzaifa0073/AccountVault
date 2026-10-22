<script>
  import { createEventDispatcher } from 'svelte';
  import { page } from '$app/stores';
  import { formatUnreadBadge, tempMailUnread } from '$lib/temp-mail-unread.js';
  import { supportUnread } from '$lib/support-client.js';
  import { IconArchive, IconLayoutGrid, IconMail, IconNotes, IconShieldLock } from '../icons.js';

  /** True while the More sheet is open, so More reads as the active tab. */
  export let moreOpen = false;

  const dispatch = createEventDispatcher();

  const tabs = [
    { id: 'accounts', label: 'Accounts', href: '/app', icon: IconArchive },
    { id: 'mail', label: 'Mail', href: '/app/temp-mail', icon: IconMail },
    { id: 'mfa', label: '2FA', href: '/app/mfa', icon: IconShieldLock },
    { id: 'notes', label: 'Notes', href: '/app/notes', icon: IconNotes }
  ];

  /** Pages reached from the More sheet light up the More tab. */
  function tabForPath(pathname) {
    if (pathname === '/app') return 'accounts';
    for (const tab of tabs) {
      if (tab.id !== 'accounts' && (pathname === tab.href || pathname.startsWith(`${tab.href}/`))) return tab.id;
    }
    return 'more';
  }

  $: current = moreOpen ? 'more' : tabForPath($page.url.pathname);
  $: mailBadge = $tempMailUnread > 0 ? formatUnreadBadge($tempMailUnread) : '';
  $: moreBadge = $supportUnread.count > 0 ? formatUnreadBadge($supportUnread.count) : '';
</script>

<nav class="rd-tabbar lg:hidden" aria-label="App">
  {#each tabs as tab (tab.id)}
    <a
      href={tab.href}
      class="rd-tab"
      class:rd-tab-active={current === tab.id}
      aria-current={current === tab.id ? 'page' : undefined}
      data-sveltekit-noscroll
    >
      <span class="rd-tab-icon">
        <svelte:component this={tab.icon} size={22} stroke={current === tab.id ? 2 : 1.7} />
        {#if tab.id === 'mail' && mailBadge}
          <span class="rd-tab-badge" aria-label="{mailBadge} unread">{mailBadge}</span>
        {/if}
      </span>
      <span class="rd-tab-label">{tab.label}</span>
    </a>
  {/each}
  <button
    type="button"
    class="rd-tab"
    class:rd-tab-active={current === 'more'}
    aria-haspopup="dialog"
    aria-expanded={moreOpen}
    on:click={() => dispatch('more')}
  >
    <span class="rd-tab-icon">
      <IconLayoutGrid size={22} stroke={current === 'more' ? 2 : 1.7} />
      {#if moreBadge}
        <span class="rd-tab-badge" aria-label="{moreBadge} new support replies">{moreBadge}</span>
      {/if}
    </span>
    <span class="rd-tab-label">More</span>
  </button>
</nav>

<style>
  .rd-tabbar {
    position: relative;
    z-index: 30;
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    flex-shrink: 0;
    padding: 6px 6px calc(6px + env(safe-area-inset-bottom));
    border-top: 1px solid color-mix(in oklab, var(--color-line) 80%, transparent);
    background: color-mix(in oklab, var(--color-paper) 86%, transparent);
    backdrop-filter: blur(20px) saturate(1.4);
    -webkit-backdrop-filter: blur(20px) saturate(1.4);
    transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
    user-select: none;
    -webkit-user-select: none;
  }

  .rd-tab {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    min-height: 54px;
    border-radius: 14px;
    color: var(--color-mute);
    -webkit-tap-highlight-color: transparent;
    transition: color 160ms ease;
  }

  .rd-tab:active .rd-tab-icon {
    transform: scale(0.9);
  }

  .rd-tab-icon {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 30px;
    border-radius: 999px;
    transition:
      background-color 220ms ease,
      transform 160ms ease;
  }

  .rd-tab-active {
    color: var(--color-ink);
  }

  .rd-tab-active .rd-tab-icon {
    background: color-mix(in oklab, var(--color-accent) 22%, transparent);
    animation: rd-tab-pop 260ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .rd-tab-label {
    font-size: 11px;
    font-weight: 500;
    letter-spacing: -0.01em;
    line-height: 1;
  }

  .rd-tab-active .rd-tab-label {
    font-weight: 600;
  }

  .rd-tab-badge {
    position: absolute;
    top: -2px;
    right: 8px;
    min-width: 17px;
    height: 17px;
    padding: 0 4px;
    border-radius: 999px;
    border: 2px solid var(--color-paper);
    background: #e11d48;
    color: #fff;
    font-size: 10px;
    font-weight: 700;
    line-height: 13px;
    text-align: center;
  }

  @keyframes rd-tab-pop {
    from {
      transform: scaleX(0.6);
      opacity: 0.4;
    }
    to {
      transform: scaleX(1);
      opacity: 1;
    }
  }

  /* `display: grid` above would beat the lg:hidden utility; desktop has the sidebar. */
  @media (min-width: 1024px) {
    .rd-tabbar {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .rd-tab-active .rd-tab-icon {
      animation: none;
    }
  }

  /* Lilly's launcher sits above the tab bar, and steps away while the More sheet is up. */
  @media (max-width: 1023px) {
    :global(body:has(.rd-tabbar):not(:has(.rd-mobile-overlay)) .sales-widget:not(.sales-widget-open)) {
      bottom: calc(76px + env(safe-area-inset-bottom)) !important;
    }
    :global(body:has(.rd-sheet) .sales-widget:not(.sales-widget-open)) {
      display: none !important;
    }
    :global(body:has(.rd-tabbar) .rd-toast) {
      bottom: calc(84px + env(safe-area-inset-bottom));
    }
    /* Typing: the keyboard covers the bottom, so the tab bar steps aside like a native app's. */
    :global(html[data-keyboard]) .rd-tabbar {
      display: none;
    }
    :global(html[data-keyboard] body:has(.rd-tabbar) .rd-toast) {
      bottom: 12px;
    }
  }
</style>
