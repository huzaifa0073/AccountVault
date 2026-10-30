<script>
  import { createEventDispatcher, onMount, tick } from 'svelte';
  import { readable } from 'svelte/store';
  import { goto } from '$app/navigation';
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { formatUnreadBadge } from '$lib/temp-mail-unread.js';
  import { supportUnread } from '$lib/support-client.js';
  import { privateNumberEnabled } from '$lib/private-number-flag.js';
  import { androidApp } from '../../../app/android-app-mode.js';
  import { getVaultContext } from '$lib/vault-context.js';
  import {
    canAddDeviceAccount,
    deviceAccountName,
    otherDeviceAccounts,
    providerName
  } from '../../../app/session/device-accounts.js';
  import Avatar from './Avatar.svelte';
  import ProviderMark from './ProviderMark.svelte';
  import EmailSignInForm from './EmailSignInForm.svelte';
  import ProgressBar from './ProgressBar.svelte';
  import ThemeToggle from './ThemeToggle.svelte';
  import { getRedesignTheme } from '../theme.js';
  import { backLayer } from '../back-layers.js';
  import {
    IconChevronRight,
    IconCrown,
    IconDeviceMobile,
    IconDownload,
    IconGift,
    IconLock,
    IconLogout,
    IconPhone,
    IconPlus,
    IconSettings,
    IconSparkles,
    IconStar,
    IconUpload
  } from '../icons.js';

  export let open = false;
  export let userName = '';
  export let userAvatar = '';
  export let planName = 'Free';
  export let accountCount = 0;
  export let accountLimit = 5;

  const dispatch = createEventDispatcher();
  const { theme, toggleTheme } = getRedesignTheme();
  const vault = getVaultContext();
  const vaultState = vault?.state ?? readable({});

  // Accounts signed in on this device: switch to one, or add another.
  $: vaultSnap = $vaultState ?? {};
  $: signedInEmail = String(vaultSnap.accessEmail || '');
  $: otherAccounts = otherDeviceAccounts(vaultSnap.deviceAccounts, signedInEmail);
  $: roomForMore = canAddDeviceAccount(vaultSnap.deviceAccounts);
  let addOpen = false;
  let emailOpen = false;
  let switching = '';
  let adding = '';
  let accountError = '';
  let extraProviders = [];
  let providersLoaded = false;

  async function switchTo(account) {
    if (switching || adding || !vault) return;
    switching = account.email;
    accountError = '';
    try {
      // Reloads into the other account's vault when it works.
      await vault.switchSignedInAccount(account.email);
    } catch (err) {
      accountError = err?.message || 'Could not switch accounts. Try again.';
      switching = '';
    }
  }

  async function toggleAdd() {
    addOpen = !addOpen;
    accountError = '';
    if (!addOpen || providersLoaded) return;
    providersLoaded = true;
    try {
      const response = await fetch('/api/auth/providers');
      const data = response.ok ? await response.json() : {};
      extraProviders = (data?.providers ?? []).filter((id) => ['apple', 'discord', 'microsoft'].includes(id));
    } catch {
      extraProviders = [];
    }
  }

  async function addWith(id) {
    if (adding || switching || !vault) return;
    adding = id;
    accountError = '';
    try {
      // Leaves for the provider's sign-in page.
      await vault.addSignedInAccount(id);
    } catch (err) {
      accountError = err?.message || 'Could not start sign-in. Try again.';
      adding = '';
    }
  }

  function signOutAll() {
    closeThen(() => void vault?.signOutAllAccounts?.());
  }

  $: paidPlan = String(planName || 'Free').trim().toLowerCase() !== 'free';
  $: nearLimit = accountLimit > 0 && accountCount / accountLimit >= 0.8;
  $: settingsBadge = $supportUnread.count > 0 ? formatUnreadBadge($supportUnread.count) : '';

  $: shortcuts = [
    { href: '/app?view=favorites', label: 'Favorites', icon: IconStar },
    // The Android app has no burner numbers (Google Play rules).
    ...($androidApp ? [] : [{ href: '/app/burner', label: 'Burner number', icon: IconPhone }]),
    ...($privateNumberEnabled ? [{ href: '/app/number', label: 'My number', icon: IconDeviceMobile }] : []),
    { href: '/app/settings', label: 'Settings', icon: IconSettings, badge: settingsBadge }
  ];

  let sheet;
  let dragY = 0;
  let dragStart = null;

  // Android Back closes the sheet instead of leaving the page.
  const layer = backLayer(() => {
    open = false;
  });
  $: layer.sync(open);

  function close() {
    open = false;
  }

  // Rotating a tablet to the desktop layout hides the sheet, so close it too
  // (otherwise the page behind would stay inert).
  onMount(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const onChange = () => {
      if (desktop.matches) open = false;
    };
    desktop.addEventListener('change', onChange);
    return () => desktop.removeEventListener('change', onChange);
  });

  /** Close, wait until the sheet's history entry is gone, then run `next`. */
  function closeThen(next) {
    layer.closeThen(next);
    open = false;
  }

  function act(event) {
    closeThen(() => dispatch(event));
  }

  function go(event) {
    const href = event.currentTarget.getAttribute('href');
    if (!href || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    closeThen(() => void goto(href));
  }

  // Swipe down on the grab area to dismiss, like a native sheet.
  function onPointerDown(event) {
    // Capturing the pointer would swallow taps on the theme button in this area.
    if (event.target.closest('button, a')) return;
    dragStart = event.clientY;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }
  function onPointerMove(event) {
    if (dragStart == null) return;
    dragY = Math.max(0, event.clientY - dragStart);
  }
  function onPointerUp() {
    if (dragStart == null) return;
    const dismiss = dragY > 90;
    dragStart = null;
    dragY = 0;
    if (dismiss) close();
  }

  function onKeydown(event) {
    if (open && event.key === 'Escape') close();
  }

  $: if (open) void tick().then(() => sheet?.focus());
</script>

<svelte:window on:keydown={onKeydown} />

{#if open}
  <div class="rd-sheet-backdrop lg:hidden" transition:fade={{ duration: 200 }} on:click={close} role="presentation"></div>
  <div
    bind:this={sheet}
    class="rd-sheet lg:hidden"
    role="dialog"
    aria-modal="true"
    aria-label="More"
    tabindex="-1"
    style="transform: translateY({dragY}px); transition: {dragStart == null ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none'}"
    transition:fly={{ y: 420, duration: 320, easing: cubicOut, opacity: 1 }}
  >
    <div
      class="rd-sheet-grab"
      on:pointerdown={onPointerDown}
      on:pointermove={onPointerMove}
      on:pointerup={onPointerUp}
      on:pointercancel={onPointerUp}
      role="presentation"
    >
      <span class="rd-sheet-handle" aria-hidden="true"></span>
      <div class="flex items-center gap-3 px-5 pb-4 pt-1">
        <Avatar name={userName} src={userAvatar} size={44} />
        <div class="min-w-0 flex-1">
          <p class="truncate text-[16px] font-semibold tracking-[-0.02em] text-ink">{userName}</p>
          <p class="truncate text-[13px] text-mute">{planName} plan{signedInEmail ? ` · ${signedInEmail}` : ''}</p>
        </div>
        <ThemeToggle theme={$theme} on:click={toggleTheme} />
      </div>
    </div>

    <div class="rd-sheet-body">
      <div class="rd-sheet-card px-4 py-4">
        <ProgressBar
          value={accountCount}
          max={accountLimit}
          tone={nearLimit ? 'warn' : 'ink'}
          label="Vault capacity"
          caption="{accountCount} of {accountLimit}"
        />
        <!-- The Android app shows no Upgrade or Manage plan (Google Play rules). -->
        {#if $androidApp}
          <!-- Capacity only. -->
        {:else if paidPlan}
          <a href="/app/settings?tab=plan" class="rd-sheet-pill mt-3" on:click={go}>
            <IconCrown size={16} stroke={1.8} />
            Manage plan
          </a>
        {:else}
          <div class="mt-3 grid grid-cols-2 gap-2">
            <button type="button" class="rd-btn-primary rd-sheet-pill" on:click={() => act('upgrade')}>
              <IconSparkles size={16} stroke={1.8} />
              Upgrade
            </button>
            <a href="/app/settings?tab=rewards" class="rd-sheet-pill rd-sheet-pill-ghost" on:click={go}>
              <IconGift size={16} stroke={1.8} />
              Get it free
            </a>
          </div>
        {/if}
      </div>

      <div class="rd-sheet-card mt-3 overflow-hidden">
        {#if accountError}<p class="rd-sheet-error" role="alert">{accountError}</p>{/if}
        {#each otherAccounts as account (account.email)}
          <button type="button" class="rd-sheet-row" disabled={Boolean(switching)} on:click={() => switchTo(account)}>
            <span class="rd-sheet-acct">
              <Avatar name={deviceAccountName(account)} src={account.picture} size={32} />
              <span class="rd-sheet-acct-provider"><ProviderMark provider={account.provider} size={10} /></span>
            </span>
            <span class="min-w-0 flex-1 leading-tight">
              <span class="block truncate font-medium">{deviceAccountName(account)}</span>
              <span class="block truncate text-[12px] text-mute">{account.email}</span>
            </span>
            {#if switching === account.email}
              <span class="rd-sheet-spinner" aria-label="Switching"></span>
            {:else}
              <span class="text-[12px] font-semibold text-mute">Switch</span>
            {/if}
          </button>
        {/each}
        {#if roomForMore}
          <button type="button" class="rd-sheet-row" aria-expanded={addOpen} on:click={toggleAdd}>
            <span class="rd-sheet-add"><IconPlus size={16} stroke={2.2} /></span>
            <span class="flex-1">Add another account</span>
            <IconChevronRight size={16} stroke={1.7} class="text-mute-2 transition-transform duration-150 {addOpen ? 'rotate-90' : ''}" />
          </button>
          {#if addOpen}
            <div class="rd-sheet-providers">
              <button type="button" class="rd-sheet-provider" disabled={Boolean(adding)} on:click={() => addWith('google')}>
                <ProviderMark provider="google" size={18} />
                {adding === 'google' ? 'Opening Google…' : 'Continue with Google'}
              </button>
              {#each extraProviders as id (id)}
                <button type="button" class="rd-sheet-provider" disabled={Boolean(adding)} on:click={() => addWith(id)}>
                  <ProviderMark provider={id} size={18} />
                  {adding === id ? `Opening ${providerName(id)}…` : `Continue with ${providerName(id)}`}
                </button>
              {/each}
              {#if emailOpen}
                <div class="rd-sheet-email">
                  <EmailSignInForm
                    compact
                    onSignIn={(details) => vault.signInWithEmail(details)}
                    onSendCode={(address) => vault.requestEmailCode(address)}
                    onVerify={(details) => vault.finishEmailSignIn(details)}
                  />
                </div>
              {:else}
                <button type="button" class="rd-sheet-provider" disabled={Boolean(adding)} on:click={() => (emailOpen = true)}>
                  <ProviderMark provider="email" size={18} />
                  Continue with email
                </button>
              {/if}
              <p class="text-[12px] leading-snug text-mute">It stays signed in on this device, so you can switch back here anytime.</p>
            </div>
          {/if}
        {/if}
      </div>

      <div class="mt-3 grid grid-cols-2 gap-2">
        {#each shortcuts as item (item.href)}
          <a href={item.href} class="rd-sheet-tile" on:click={go}>
            <span class="rd-sheet-tile-icon">
              <svelte:component this={item.icon} size={20} stroke={1.8} />
              {#if item.badge}<span class="rd-sheet-badge">{item.badge}</span>{/if}
            </span>
            <span class="min-w-0 leading-tight">{item.label}</span>
          </a>
        {/each}
      </div>

      <div class="rd-sheet-card mt-3 overflow-hidden">
        <button type="button" class="rd-sheet-row" on:click={() => act('export')}>
          <IconDownload size={19} stroke={1.7} class="text-mute" />
          <span class="flex-1">Export vault</span>
          <IconChevronRight size={16} stroke={1.7} class="text-mute-2" />
        </button>
        <button type="button" class="rd-sheet-row" on:click={() => act('import')}>
          <IconUpload size={19} stroke={1.7} class="text-mute" />
          <span class="flex-1">Import vault</span>
          <IconChevronRight size={16} stroke={1.7} class="text-mute-2" />
        </button>
        <button type="button" class="rd-sheet-row" on:click={() => act('lock')}>
          <IconLock size={19} stroke={1.7} class="text-mute" />
          <span class="flex-1">Lock vault</span>
          <IconChevronRight size={16} stroke={1.7} class="text-mute-2" />
        </button>
        <button type="button" class="rd-sheet-row rd-sheet-row-danger" on:click={() => act('signout')}>
          <IconLogout size={19} stroke={1.7} />
          <span class="flex-1">Sign out</span>
        </button>
        {#if otherAccounts.length}
          <button type="button" class="rd-sheet-row rd-sheet-row-danger" on:click={signOutAll}>
            <IconLogout size={19} stroke={1.7} />
            <span class="flex-1">Sign out of all accounts</span>
          </button>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .rd-sheet-backdrop {
    position: fixed;
    inset: 0;
    z-index: 60;
    background: color-mix(in oklab, #000 45%, transparent);
    backdrop-filter: blur(2px);
  }

  .rd-sheet {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 61;
    display: flex;
    flex-direction: column;
    max-height: 88dvh;
    border-radius: 26px 26px 0 0;
    border-top: 1px solid var(--color-line);
    background: var(--color-paper);
    box-shadow: 0 -18px 50px color-mix(in oklab, #000 28%, transparent);
    outline: none;
    overscroll-behavior: contain;
  }

  /* Phones only; `display: flex` above would beat the lg:hidden utility. */
  @media (min-width: 1024px) {
    .rd-sheet,
    .rd-sheet-backdrop {
      display: none;
    }
  }

  .rd-sheet-grab {
    flex-shrink: 0;
    touch-action: none;
    cursor: grab;
  }

  .rd-sheet-handle {
    display: block;
    width: 40px;
    height: 5px;
    margin: 10px auto 12px;
    border-radius: 999px;
    background: color-mix(in oklab, var(--color-ink) 22%, transparent);
  }

  .rd-sheet-body {
    min-height: 0;
    overflow-y: auto;
    padding: 0 16px calc(20px + env(safe-area-inset-bottom));
    overscroll-behavior: contain;
  }

  .rd-sheet-card {
    border-radius: 18px;
    border: 1px solid var(--color-line);
    background: var(--color-paper-2);
  }

  .rd-sheet-pill {
    display: flex;
    width: 100%;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 44px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 600;
    -webkit-tap-highlight-color: transparent;
    transition: transform 120ms ease;
  }

  .rd-sheet-pill:not(.rd-btn-primary) {
    border: 1px solid var(--color-line);
    background: var(--color-paper);
    color: var(--color-ink);
  }

  .rd-sheet-pill:active,
  .rd-sheet-tile:active {
    transform: scale(0.97);
  }

  .rd-sheet-tile {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 56px;
    padding: 0 14px;
    border-radius: 16px;
    border: 1px solid var(--color-line);
    background: var(--color-paper-2);
    color: var(--color-ink);
    font-size: 14px;
    font-weight: 500;
    -webkit-tap-highlight-color: transparent;
    transition: transform 120ms ease;
  }

  /* An odd last tile (no My number) fills the row instead of sitting alone. */
  .rd-sheet-tile:last-child:nth-child(odd) {
    grid-column: 1 / -1;
  }

  .rd-sheet-tile-icon {
    position: relative;
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: 11px;
    color: var(--color-ink);
    background: color-mix(in oklab, var(--color-accent) 20%, transparent);
  }

  .rd-sheet-badge {
    position: absolute;
    top: -5px;
    right: -6px;
    min-width: 17px;
    height: 17px;
    padding: 0 4px;
    border-radius: 999px;
    border: 2px solid var(--color-paper-2);
    background: #e11d48;
    color: #fff;
    font-size: 10px;
    font-weight: 700;
    line-height: 13px;
    text-align: center;
  }

  .rd-sheet-row {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 12px;
    min-height: 52px;
    padding: 0 16px;
    font-size: 15px;
    color: var(--color-ink);
    text-align: left;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 120ms ease;
  }

  .rd-sheet-row:disabled { opacity: 0.6; }

  .rd-sheet-acct { position: relative; display: inline-flex; flex: none; }

  .rd-sheet-acct-provider {
    position: absolute;
    right: -4px;
    bottom: -4px;
    display: grid;
    width: 17px;
    height: 17px;
    place-items: center;
    border: 1.5px solid var(--color-paper);
    border-radius: 999px;
    background: var(--color-paper);
  }

  .rd-sheet-add {
    display: grid;
    width: 32px;
    height: 32px;
    flex: none;
    place-items: center;
    border: 1.5px dashed color-mix(in oklab, var(--color-accent) 55%, var(--color-line));
    border-radius: 999px;
    color: color-mix(in oklab, var(--color-accent) 80%, var(--color-ink));
  }

  .rd-sheet-providers {
    display: grid;
    gap: 8px;
    border-top: 1px solid var(--color-line);
    padding: 12px 16px 14px;
  }

  .rd-sheet-provider {
    display: flex;
    min-height: 46px;
    align-items: center;
    justify-content: center;
    gap: 10px;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    background: var(--color-paper);
    color: var(--color-ink);
    font-size: 15px;
    font-weight: 600;
  }

  .rd-sheet-provider:disabled { opacity: 0.6; }

  .rd-sheet-email {
    border-top: 1px solid var(--color-line);
    padding-top: 10px;
  }

  .rd-sheet-error {
    margin: 12px 16px 4px;
    border: 1px solid color-mix(in oklab, var(--color-danger) 45%, var(--color-line));
    border-radius: 12px;
    background: color-mix(in oklab, var(--color-danger) 10%, transparent);
    padding: 8px 12px;
    font-size: 13px;
  }

  .rd-sheet-spinner {
    width: 16px;
    height: 16px;
    flex: none;
    border: 2px solid color-mix(in oklab, var(--color-accent) 25%, transparent);
    border-top-color: var(--color-accent);
    border-radius: 999px;
    animation: rd-sheet-spin 700ms linear infinite;
  }

  @keyframes rd-sheet-spin { to { transform: rotate(360deg); } }

  .rd-sheet-row + .rd-sheet-row {
    border-top: 1px solid var(--color-line);
  }

  .rd-sheet-row:active {
    background: var(--color-paper-3);
  }

  .rd-sheet-row-danger {
    color: var(--color-danger);
  }
</style>
