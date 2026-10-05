<script>
  import { createEventDispatcher, onMount } from 'svelte';
  import { get } from 'svelte/store';
  import { afterNavigate } from '$app/navigation';
  import { getVaultContext } from '$lib/vault-context.js';
  import { formatUnreadBadge, tempMailUnread } from '$lib/temp-mail-unread.js';
  import { refreshSupportUnread, supportUnread } from '$lib/support-client.js';
  import { SUPPORT_POLL_MS, UNREAD_POLL_MS, startVisiblePoll } from '$lib/visible-poll.js';
  import { loadPrivateNumberFlag, privateNumberEnabled, visibleAppNav } from '$lib/private-number-flag.js';
  import { page } from '$app/stores';
  import { libraryFilterHref } from '../nav.js';
  import { fade } from 'svelte/transition';
  import Avatar from './Avatar.svelte';
  import IconButton from './IconButton.svelte';
  import LogoMark from './LogoMark.svelte';
  import Menu from './Menu.svelte';
  import MenuItem from './MenuItem.svelte';
  import ProgressBar from './ProgressBar.svelte';
  import ThemeToggle from './ThemeToggle.svelte';
  import { getRedesignTheme } from '../theme.js';
  import { displayPlatformLogo, platformLogoTileClass } from '../../../app/catalog.js';
  import { sidebarGreeting, vaultCreatedThisSession } from '../../../app/session/new-vault-greeting.js';
  import {
    IconArchive,
    IconCategory,
    IconCrown,
    IconDeviceGamepad2,
    IconDeviceMobile,
    IconDownload,
    IconGift,
    IconLayoutSidebar,
    IconLock,
    IconLogout,
    IconMail,
    IconNotes,
    IconPhone,
    IconSettings,
    IconShieldLock,
    IconSparkles,
    IconUpload,
    IconX
  } from '../icons.js';

  /** @type {{ id: string, label: string, count?: number, href?: string, icon?: any }[]} */
  export let nav = [];
  /** @type {{ id: string, label: string, count?: number }[]} */
  export let categories = [];
  /** @type {{ id: string, label: string, count?: number, logo?: string }[]} */
  export let platforms = [];
  export let activeCategory = '';
  export let activePlatform = '';
  export let userName = 'Hatchyyyyy';
  export let userAvatar = '';
  export let planName = 'Free';
  export let accountCount = 4;
  export let accountLimit = 5;
  export let collapsed = false;
  /** Controls the mobile drawer; desktop ignores it. */
  export let mobileOpen = false;

  const dispatch = createEventDispatcher();
  const vault = getVaultContext();
  const { theme, toggleTheme } = getRedesignTheme();

  let userMenuOpen = false;

  function drawerFocus(node, active) {
    let previous;
    const keydown = (event) => {
      if (!active) return;
      if (event.key === 'Escape') { mobileOpen = false; return; }
      if (event.key !== 'Tab') return;
      const items = [...node.querySelectorAll('a[href], button:not([disabled]), [tabindex="0"]')].filter((el) => el.getClientRects().length);
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    function update(next) {
      active = next;
      if (active) {
        previous = document.activeElement;
        requestAnimationFrame(() => node.querySelector('[aria-label="Close menu"]')?.focus());
      } else if (previous?.isConnected) { previous.focus(); previous = null; }
    }
    node.addEventListener('keydown', keydown);
    update(active);
    return { update, destroy() { node.removeEventListener('keydown', keydown); } };
  }

  // Track active nav in local state. Query-only library navigations
  // (/app ↔ /app?view=favorites) keep this page mounted, so we update
  // the highlight from afterNavigate + optimistic clicks instead of
  // relying on $page invalidating class bindings inside {#each}.
  let activeNavId = 'all';

  function navIdFromUrl(url) {
    if (!url) return activeNavId;
    const nextPath = url.pathname;
    const nextView = url.searchParams.get('view');
    if (nextPath === '/app' || nextPath === '/redesign/app') {
      return nextView === 'favorites' ? 'favorites' : 'all';
    }
    for (const item of nav) {
      if (!item?.href || item.id === 'all' || item.id === 'favorites') continue;
      const hrefPath = item.href.split('?')[0];
      if (nextPath === hrefPath || nextPath.startsWith(`${hrefPath}/`)) return item.id;
    }
    return '';
  }

  afterNavigate(({ to }) => {
    if (to?.url) activeNavId = navIdFromUrl(to.url);
  });

  // Direct assignment so Svelte invalidates class bindings on query changes.
  $: activeNavId = navIdFromUrl($page.url);
  $: planLabel = `${planName} plan · ${accountCount} of ${accountLimit}`;
  $: nearLimit = accountLimit > 0 && accountCount / accountLimit >= 0.8;
  // Paid members manage their plan instead of being asked to upgrade again.
  $: paidPlan = String(planName || 'Free').trim().toLowerCase() !== 'free';

  let newVault = false;
  onMount(() => {
    newVault = vaultCreatedThisSession();
  });
  $: greeting = sidebarGreeting(newVault);

  function onNavClick(item) {
    if (item?.id === 'all' || item?.id === 'favorites') {
      activeNavId = item.id;
    } else if (item?.id) {
      activeNavId = item.id;
    }
    mobileOpen = false;
  }

  $: urlCategory = $page.url.searchParams.get('category') || '';
  $: urlPlatform = $page.url.searchParams.get('platform') || '';
  $: onLibrary = $page.url.pathname === '/app' || $page.url.pathname === '/redesign/app';
  $: selectedCategory = onLibrary ? urlCategory || activeCategory : '';
  $: selectedPlatform = onLibrary ? urlPlatform || activePlatform : '';

  function filterActive(kind, id) {
    return kind === 'category' ? selectedCategory === id : selectedPlatform === id;
  }

  $: shownNav = visibleAppNav(nav, $privateNumberEnabled);

  onMount(() => {
    void loadPrivateNumberFlag();
    const pollUnread = async () => {
      const credentials = get(vault.state)?.mailCredentials || {};
      try {
        const response = await fetch('/api/mail/temp', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'unread', ...credentials })
        });
        if (!response.ok) return;
        const data = await response.json();
        if (Number.isFinite(Number(data.unreadCount))) tempMailUnread.set(Number(data.unreadCount));
      } catch {
        /* badge stays at the last known count */
      }
    };
    const stopUnread = startVisiblePoll(pollUnread, { intervalMs: UNREAD_POLL_MS, immediate: true });
    const stopSupport = startVisiblePoll(
      () => refreshSupportUnread(get(vault.state)?.mailCredentials || {}),
      { intervalMs: SUPPORT_POLL_MS, immediate: true }
    );
    return () => {
      stopUnread();
      stopSupport();
    };
  });

  function toggleFilter(kind, id) {
    if (kind === 'category') {
      activeCategory = selectedCategory === id ? '' : id;
    } else {
      activePlatform = selectedPlatform === id ? '' : id;
    }
    dispatch('filter', { kind, id });
    mobileOpen = false;
  }
</script>

{#if mobileOpen}
  <div
    class="fixed inset-0 z-40 bg-[color-mix(in_oklab,var(--color-ink)_40%,transparent)] lg:hidden"
    transition:fade={{ duration: 150 }}
    on:click={() => (mobileOpen = false)}
    on:keydown={(e) => e.key === 'Enter' && (mobileOpen = false)}
    role="presentation"
  ></div>
{/if}

<aside
  use:drawerFocus={mobileOpen}
  role={mobileOpen ? 'dialog' : undefined}
  aria-modal={mobileOpen ? 'true' : undefined}
  class="flex h-full shrink-0 flex-col transition-[width,box-shadow,transform] duration-200 lg:static lg:z-auto {collapsed
    ? 'lg:w-[72px]'
    : 'lg:w-[260px]'} {mobileOpen
    ? 'fixed inset-y-0 left-0 z-50 w-[280px] rounded-none border-r border-[var(--color-line)] bg-[var(--color-paper)]'
    : 'max-lg:hidden'} {$$props.class || ''}"
  aria-label="Vault navigation"
>
    <div
      class="flex gap-2 px-3 py-4 {collapsed
        ? 'flex-col items-center'
        : 'items-center justify-between'}"
    >
      <a href="/" class="flex min-w-0 items-center gap-2.5 px-1">
        <LogoMark size={28} />
        {#if !collapsed}
          <span class="min-w-0">
            <span class="block truncate text-[14px] font-semibold tracking-[-0.02em] text-ink">LoginScout</span>
            <span class="block truncate text-[11px] uppercase tracking-[0.08em] text-mute">Private library</span>
          </span>
        {/if}
      </a>
      <div class="flex shrink-0 items-center">
        {#if !collapsed}
          <ThemeToggle theme={$theme} size="sm" on:click={toggleTheme} />
        {/if}
        <IconButton
          label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          size="sm"
          class="max-lg:hidden"
          on:click={() => (collapsed = !collapsed)}
        >
          <IconLayoutSidebar size={17} stroke={1.7} />
        </IconButton>
        <IconButton label="Close menu" size="sm" class="lg:hidden" on:click={() => (mobileOpen = false)}>
          <IconX size={17} stroke={1.7} />
        </IconButton>
      </div>
    </div>

    {#if !collapsed}
      <p class="px-4 pb-3 text-[12px] text-mute">
        {greeting}, <span class="font-medium text-ink">{userName}</span>
      </p>
    {/if}

    <nav class="min-h-0 flex-1 overflow-y-auto px-2 pb-3" aria-label="Library">
      <ul class="space-y-0.5">
        {#each shownNav as item (item.id)}
          <li>
            <a
              href={item.href}
              title={collapsed ? item.label : ''}
              class="rd-nav-link flex w-full items-center gap-2.5 px-3 py-2 text-[13px] transition-[background-color,box-shadow,color,transform] duration-150 {item.id ===
              activeNavId
                ? 'rd-nav-link-active font-medium'
                : 'text-mute hover:bg-[var(--color-paper-2)] hover:text-ink-2'} {collapsed ? 'justify-center px-0' : ''}"
              aria-current={item.id === activeNavId ? 'page' : undefined}
              on:click={() => onNavClick(item)}
            >
              {#if item.icon}
                <svelte:component this={item.icon} size={17} stroke={1.7} class="shrink-0" />
              {/if}
              {#if !collapsed}
                <span class="min-w-0 flex-1 truncate">{item.label}</span>
                {#if item.id === 'temp-mail' && $tempMailUnread > 0}
                  <span class="inline-flex min-w-[1.15rem] shrink-0 items-center justify-center rounded-full bg-[#e11d48] px-1 text-[10px] font-bold leading-[1.15rem] text-white" aria-label="{formatUnreadBadge($tempMailUnread)} unread">{formatUnreadBadge($tempMailUnread)}</span>
                {:else if item.id === 'settings' && $supportUnread.count > 0}
                  <span class="inline-flex min-w-[1.15rem] shrink-0 items-center justify-center rounded-full bg-[#e11d48] px-1 text-[10px] font-bold leading-[1.15rem] text-white" aria-label="{formatUnreadBadge($supportUnread.count)} new support {$supportUnread.count === 1 ? 'reply' : 'replies'}">{formatUnreadBadge($supportUnread.count)}</span>
                {:else if item.count != null}
                  <span class="shrink-0 text-[12px] text-mute">{item.count}</span>
                {/if}
              {:else if item.id === 'temp-mail' && $tempMailUnread > 0}
                <span class="inline-flex min-w-[1.15rem] shrink-0 items-center justify-center rounded-full bg-[#e11d48] px-1 text-[10px] font-bold leading-[1.15rem] text-white" aria-label="{formatUnreadBadge($tempMailUnread)} unread">{formatUnreadBadge($tempMailUnread)}</span>
              {:else if item.id === 'settings' && $supportUnread.count > 0}
                <span class="inline-flex min-w-[1.15rem] shrink-0 items-center justify-center rounded-full bg-[#e11d48] px-1 text-[10px] font-bold leading-[1.15rem] text-white" aria-label="{formatUnreadBadge($supportUnread.count)} new support {$supportUnread.count === 1 ? 'reply' : 'replies'}">{formatUnreadBadge($supportUnread.count)}</span>
              {/if}
            </a>
          </li>
        {/each}
      </ul>

      {#if !collapsed && categories.length}
        <p class="mt-5 px-3 pb-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-mute-2">Categories</p>
        <ul class="space-y-0.5">
          {#each categories as item (item.id)}
            <li>
              <a
                href={libraryFilterHref($page.url, 'category', item.id)}
                class="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-left text-[13px] transition-colors duration-150 {filterActive(
                  'category',
                  item.id
                )
                  ? 'bg-[var(--color-paper-3)] font-medium text-ink'
                  : 'text-ink-2 hover:bg-[var(--color-paper-2)]'}"
                aria-current={filterActive('category', item.id) ? 'page' : undefined}
                on:click={() => toggleFilter('category', item.id)}
              >
                <IconCategory size={16} stroke={1.7} class="shrink-0 text-mute" />
                <span class="min-w-0 flex-1 truncate">{item.label}</span>
                {#if item.count != null}
                  <span class="shrink-0 text-[12px] text-mute">{item.count}</span>
                {/if}
              </a>
            </li>
          {/each}
        </ul>
      {/if}

      {#if !collapsed && platforms.length}
        <p class="mt-5 px-3 pb-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-mute-2">Platforms</p>
        <ul class="space-y-0.5">
          {#each platforms as item (item.id)}
            <li>
              <a
                href={libraryFilterHref($page.url, 'platform', item.id)}
                class="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-left text-[13px] transition-colors duration-150 {filterActive(
                  'platform',
                  item.id
                )
                  ? 'bg-[var(--color-paper-3)] font-medium text-ink'
                  : 'text-ink-2 hover:bg-[var(--color-paper-2)]'}"
                aria-current={filterActive('platform', item.id) ? 'page' : undefined}
                on:click={() => toggleFilter('platform', item.id)}
              >
                {#if item.logo}
                  <span
                    class="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-[4px] {platformLogoTileClass(item.logo, item.label)}"
                  >
                    <img
                      src={displayPlatformLogo(item.logo, item.label)}
                      alt=""
                      class="h-full w-full object-contain"
                    />
                  </span>
                {:else}
                  <IconDeviceGamepad2 size={16} stroke={1.7} class="shrink-0 text-mute" />
                {/if}
                <span class="min-w-0 flex-1 truncate">{item.label}</span>
                {#if item.count != null}
                  <span class="shrink-0 text-[12px] text-mute">{item.count}</span>
                {/if}
              </a>
            </li>
          {/each}
        </ul>
      {/if}

      {#if !collapsed}
        <div class="mt-5 space-y-0.5 border-t border-[var(--color-line)] pt-3">
          <button
            type="button"
            class="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-left text-[13px] text-ink-2 transition-colors duration-150 hover:bg-[var(--color-paper-2)]"
            on:click={() => dispatch('export')}
          >
            <IconDownload size={16} stroke={1.7} class="shrink-0 text-mute" />
            Export vault
          </button>
          <button
            type="button"
            class="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-left text-[13px] text-ink-2 transition-colors duration-150 hover:bg-[var(--color-paper-2)]"
            on:click={() => dispatch('import')}
          >
            <IconUpload size={16} stroke={1.7} class="shrink-0 text-mute" />
            Import vault
          </button>
          <button
            type="button"
            class="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-left text-[13px] text-ink-2 transition-colors duration-150 hover:bg-[var(--color-paper-2)]"
            on:click={() => dispatch('lock')}
          >
            <IconLock size={16} stroke={1.7} class="shrink-0 text-mute" />
            Lock vault
          </button>
          <button
            type="button"
            class="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-left text-[13px] text-ink-2 transition-colors duration-150 hover:bg-[var(--color-paper-2)]"
            on:click={() => dispatch('signout')}
          >
            <IconLogout size={16} stroke={1.7} class="shrink-0 text-mute" />
            Sign out
          </button>
        </div>
      {/if}
    </nav>

    {#if !collapsed}
      <div class="border-t border-[var(--color-line)] px-3 py-3.5">
        <div class="rd-plan-card relative overflow-hidden px-3.5 py-3.5">
          <span class="rd-mesh-flare" aria-hidden="true"></span>
          <div class="relative z-[1]">
            <ProgressBar
              value={accountCount}
              max={accountLimit}
              tone={nearLimit ? 'warn' : 'ink'}
              label="Vault capacity"
              caption="{accountCount} of {accountLimit}"
            />
            {#if paidPlan}
              <a
                href="/app/settings?tab=plan"
                class="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full border border-[var(--color-line)] px-3 py-2 text-[13px] font-medium text-ink transition-colors duration-150 hover:bg-[var(--color-paper-2)]"
                on:click={() => (mobileOpen = false)}
              >
                <IconCrown size={15} stroke={1.8} />
                Manage plan
              </a>
            {:else}
              <button
                type="button"
                class="rd-btn-primary mt-3 flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-medium transition-colors duration-150"
                on:click={() => dispatch('upgrade')}
              >
                <IconSparkles size={15} stroke={1.8} />
                Upgrade plan
              </button>
              <a
                href="/app/settings?tab=rewards"
                class="mt-2 flex items-center justify-center gap-1.5 text-[12px] font-medium text-ink-2 underline-offset-2 hover:underline"
                on:click={() => (mobileOpen = false)}
              >
                <IconGift size={14} stroke={1.8} />
                Get Premium free
              </a>
            {/if}
          </div>
        </div>
      </div>
    {/if}

    <div class="border-t border-[var(--color-line)] p-2">
      <Menu bind:open={userMenuOpen} placement="up" align="start" width="w-[228px]" class="w-full">
        <svelte:fragment slot="trigger">
          <button
            type="button"
            class="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-2 py-2 text-left transition-colors duration-150 hover:bg-[var(--color-paper-2)] {collapsed
              ? 'justify-center'
              : ''}"
            aria-haspopup="menu"
            aria-expanded={userMenuOpen}
            on:click={() => (userMenuOpen = !userMenuOpen)}
          >
            <Avatar name={userName} src={userAvatar} size={30} />
            {#if !collapsed}
              <span class="min-w-0 flex-1">
                <span class="block truncate text-[13px] font-medium text-ink">{userName}</span>
                <span class="block truncate text-[11px] text-mute">{planLabel}</span>
              </span>
            {/if}
          </button>
        </svelte:fragment>

        <MenuItem href="/app" label="Library" on:click={() => (userMenuOpen = false)}>
          <svelte:fragment slot="icon"><IconArchive size={15} stroke={1.7} /></svelte:fragment>
        </MenuItem>
        <MenuItem href="/app/temp-mail" label="Temp mail" on:click={() => (userMenuOpen = false)}>
          <svelte:fragment slot="icon"><IconMail size={15} stroke={1.7} /></svelte:fragment>
        </MenuItem>
        {#if $privateNumberEnabled}
          <MenuItem href="/app/number" label="My number" on:click={() => (userMenuOpen = false)}>
            <svelte:fragment slot="icon"><IconDeviceMobile size={15} stroke={1.7} /></svelte:fragment>
          </MenuItem>
        {/if}
        <MenuItem href="/app/burner" label="Burner number" on:click={() => (userMenuOpen = false)}>
          <svelte:fragment slot="icon"><IconPhone size={15} stroke={1.7} /></svelte:fragment>
        </MenuItem>
        <MenuItem href="/app/mfa" label="MFA" on:click={() => (userMenuOpen = false)}>
          <svelte:fragment slot="icon"><IconShieldLock size={15} stroke={1.7} /></svelte:fragment>
        </MenuItem>
        <MenuItem href="/app/notes" label="Notes" on:click={() => (userMenuOpen = false)}>
          <svelte:fragment slot="icon"><IconNotes size={15} stroke={1.7} /></svelte:fragment>
        </MenuItem>
        <MenuItem href="/app/settings" label="Settings" on:click={() => (userMenuOpen = false)}>
          <svelte:fragment slot="icon"><IconSettings size={15} stroke={1.7} /></svelte:fragment>
        </MenuItem>
        {#if paidPlan}
          <MenuItem href="/app/settings?tab=plan" label="Manage plan" on:click={() => (userMenuOpen = false)}>
            <svelte:fragment slot="icon"><IconCrown size={15} stroke={1.7} /></svelte:fragment>
          </MenuItem>
        {:else}
          <MenuItem
            label="Upgrade plan"
            on:click={() => {
              userMenuOpen = false;
              dispatch('upgrade');
            }}
          >
            <svelte:fragment slot="icon"><IconCrown size={15} stroke={1.7} /></svelte:fragment>
          </MenuItem>
        {/if}
        <MenuItem
          label="Lock vault"
          on:click={() => {
            userMenuOpen = false;
            dispatch('lock');
          }}
        >
          <svelte:fragment slot="icon"><IconLock size={15} stroke={1.7} /></svelte:fragment>
        </MenuItem>
        <MenuItem
          label="Sign out"
          danger
          on:click={() => {
            userMenuOpen = false;
            dispatch('signout');
          }}
        >
          <svelte:fragment slot="icon"><IconLogout size={15} stroke={1.7} /></svelte:fragment>
        </MenuItem>
      </Menu>
    </div>
</aside>
