<script>
  import { createEventDispatcher, onDestroy, tick } from 'svelte';
  import { browser } from '$app/environment';
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { getVaultContext } from '$lib/vault-context.js';
  import { privateNumberEnabled } from '$lib/private-number-flag.js';
  import { androidApp } from '../../../app/android-app-mode.js';
  import {
    canAddDeviceAccount,
    deviceAccountName,
    MAX_DEVICE_ACCOUNTS,
    otherDeviceAccounts,
    providerName
  } from '../../../app/session/device-accounts.js';
  import Avatar from './Avatar.svelte';
  import EmailSignInForm from './EmailSignInForm.svelte';
  import ProviderMark from './ProviderMark.svelte';
  import {
    IconArchive,
    IconChevronLeft,
    IconChevronRight,
    IconCrown,
    IconDeviceMobile,
    IconLock,
    IconLogout,
    IconMail,
    IconNotes,
    IconPhone,
    IconPlus,
    IconSelector,
    IconSettings,
    IconShieldLock,
    IconSparkles
  } from '../icons.js';

  export let userName = '';
  export let userAvatar = '';
  export let planName = 'Free';
  export let accountCount = 0;
  export let accountLimit = 5;
  export let collapsed = false;

  const dispatch = createEventDispatcher();
  const vault = getVaultContext();
  const { state } = vault;

  let open = false;
  /** 'main' | 'add' | 'email' */
  let view = 'main';
  let switching = '';
  let adding = '';
  let error = '';
  let extraProviders = [];
  let providersLoaded = false;
  /** @type {HTMLElement | undefined} */
  let root;
  /** @type {HTMLElement | undefined} */
  let panel;
  /** @type {HTMLButtonElement | undefined} */
  let trigger;

  $: snap = $state ?? {};
  $: email = String(snap.accessEmail || '');
  $: provider = snap.accessProvider || 'google';
  $: others = otherDeviceAccounts(snap.deviceAccounts, email);
  $: roomForMore = canAddDeviceAccount(snap.deviceAccounts);
  $: paidPlan = String(planName || 'Free').trim().toLowerCase() !== 'free';
  $: capacity = accountLimit > 0 ? Math.min(100, Math.round((accountCount / accountLimit) * 100)) : 0;
  $: nearLimit = accountLimit > 0 && accountCount / accountLimit >= 0.8;
  $: planLabel = `${planName} plan · ${accountCount} of ${accountLimit}`;
  $: quickLinks = [
    { href: '/app', label: 'Library', icon: IconArchive },
    { href: '/app/temp-mail', label: 'Temp mail', icon: IconMail },
    // The Android app has no burner numbers (Google Play rules).
    ...($androidApp ? [] : [{ href: '/app/burner', label: 'Burner', icon: IconPhone }]),
    ...($privateNumberEnabled ? [{ href: '/app/number', label: 'My number', icon: IconDeviceMobile }] : []),
    { href: '/app/mfa', label: 'MFA', icon: IconShieldLock },
    { href: '/app/notes', label: 'Notes', icon: IconNotes }
  ];

  function items() {
    if (!panel) return [];
    return /** @type {HTMLElement[]} */ ([...panel.querySelectorAll('[data-am-item]')]).filter(
      (el) => !el.hasAttribute('disabled')
    );
  }

  async function focusFirst() {
    await tick();
    items()[0]?.focus();
  }

  function close({ focus = false } = {}) {
    open = false;
    view = 'main';
    error = '';
    if (focus) trigger?.focus();
  }

  function toggle() {
    if (open) {
      close();
      return;
    }
    open = true;
    view = 'main';
    error = '';
    void focusFirst();
  }

  function onDocPointer(event) {
    if (open && root && !root.contains(/** @type {Node} */ (event.target))) close();
  }

  function onKey(event) {
    if (!open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (view === 'email') {
        view = 'add';
        void focusFirst();
      } else if (view === 'add') {
        view = 'main';
        void focusFirst();
      } else {
        close({ focus: true });
      }
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    // Arrow keys belong to a text field while typing in it.
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
    const list = items();
    if (!list.length) return;
    event.preventDefault();
    const at = list.indexOf(/** @type {HTMLElement} */ (document.activeElement));
    const step = event.key === 'ArrowDown' ? 1 : -1;
    list[at === -1 ? (step === 1 ? 0 : list.length - 1) : (at + step + list.length) % list.length].focus();
  }

  function bindDoc(on) {
    if (!browser) return;
    const method = on ? 'addEventListener' : 'removeEventListener';
    document[method]('pointerdown', onDocPointer);
    document[method]('keydown', onKey);
  }

  $: bindDoc(open);
  onDestroy(() => bindDoc(false));

  async function switchTo(account) {
    if (switching || adding) return;
    switching = account.email;
    error = '';
    try {
      // Reloads into the other account's vault when it works.
      await vault.switchSignedInAccount(account.email);
    } catch (err) {
      error = err?.message || 'Could not switch accounts. Try again.';
      switching = '';
    }
  }

  async function showAdd() {
    view = 'add';
    error = '';
    void focusFirst();
    if (providersLoaded) return;
    providersLoaded = true;
    try {
      const response = await fetch('/api/auth/providers');
      const data = response.ok ? await response.json() : {};
      extraProviders = (data?.providers ?? []).filter((id) => ['apple', 'discord', 'microsoft'].includes(id));
    } catch {
      extraProviders = [];
    }
  }

  function showEmail() {
    view = 'email';
    error = '';
    void focusFirst();
  }

  function backToMain() {
    view = 'main';
    error = '';
    void focusFirst();
  }

  async function addWith(id) {
    if (adding || switching) return;
    adding = id;
    error = '';
    try {
      // Leaves for the provider's sign-in page.
      await vault.addSignedInAccount(id);
    } catch (err) {
      error = err?.message || 'Could not start sign-in. Try again.';
      adding = '';
    }
  }

  function act(event) {
    close();
    dispatch(event);
  }

  async function signOutAll() {
    close();
    await vault.signOutAllAccounts?.();
  }
</script>

<div class="am-root" class:collapsed bind:this={root}>
  <button
    bind:this={trigger}
    type="button"
    class="am-trigger"
    class:open
    class:premium={paidPlan}
    aria-haspopup="menu"
    aria-expanded={open}
    aria-label={collapsed ? `${userName}, account menu` : undefined}
    on:click={toggle}
  >
    <span class="am-trigger-avatar">
      <Avatar name={userName} src={userAvatar} size={32} />
      {#if paidPlan}<span class="am-trigger-crown" aria-hidden="true"><IconCrown size={9} stroke={2.4} /></span>{/if}
    </span>
    {#if !collapsed}
      <span class="am-trigger-text">
        <span class="am-trigger-name">{userName}</span>
        <span class="am-trigger-meta">{planLabel}</span>
      </span>
      <IconSelector size={16} stroke={1.8} class="am-trigger-chevron" />
    {/if}
  </button>

  {#if open}
    <div
      bind:this={panel}
      class="am-panel"
      role="menu"
      tabindex="-1"
      aria-label="Account"
      transition:fly={{ y: 8, duration: 180, easing: cubicOut }}
    >
      {#if view === 'email'}
        <div class="am-add-view">
          <button type="button" class="am-back" data-am-item role="menuitem" on:click={() => ((view = 'add'), (error = ''))}>
            <IconChevronLeft size={16} stroke={2} />
            Back
          </button>
          <p class="am-add-title">Sign in with email</p>
          <p class="am-add-sub">Use your own email and password. New here? Create a login with a code we email you.</p>
          <div class="am-email-form">
            <EmailSignInForm
              compact
              onSignIn={(details) => vault.signInWithEmail(details)}
              onSendCode={(address) => vault.requestEmailCode(address)}
              onVerify={(details) => vault.finishEmailSignIn(details)}
            />
          </div>
        </div>
      {:else if view === 'add'}
        <div class="am-add-view">
          <button type="button" class="am-back" data-am-item role="menuitem" on:click={backToMain}>
            <IconChevronLeft size={16} stroke={2} />
            Back
          </button>
          <p class="am-add-title">Add another account</p>
          <p class="am-add-sub">
            Sign in once and it stays on this device, so you can switch back here anytime.
          </p>
          {#if error}<p class="am-error" role="alert">{error}</p>{/if}
          <div class="am-providers">
            <button type="button" class="am-provider" data-am-item role="menuitem" disabled={Boolean(adding)} on:click={() => addWith('google')}>
              <ProviderMark provider="google" size={18} />
              <span>{adding === 'google' ? 'Opening Google…' : 'Continue with Google'}</span>
            </button>
            {#each extraProviders as id (id)}
              <button type="button" class="am-provider" data-am-item role="menuitem" disabled={Boolean(adding)} on:click={() => addWith(id)}>
                <ProviderMark provider={id} size={18} />
                <span>{adding === id ? `Opening ${providerName(id)}…` : `Continue with ${providerName(id)}`}</span>
              </button>
            {/each}
            <div class="am-or"><span>or</span></div>
            <button type="button" class="am-provider" data-am-item role="menuitem" disabled={Boolean(adding)} on:click={showEmail}>
              <ProviderMark provider="email" size={18} />
              <span>Continue with email</span>
            </button>
          </div>
          <p class="am-fine">Up to {MAX_DEVICE_ACCOUNTS} accounts stay signed in here for 30 days. Sign out of all of them from this menu.</p>
        </div>
      {:else}
        <div class="am-head">
          <span class="am-avatar-ring" class:premium={paidPlan}>
            <Avatar name={userName} src={userAvatar} size={46} />
          </span>
          <div class="am-id">
            <p class="am-name">{userName}</p>
            <p class="am-email" title={email || undefined}>{email || 'Username and PIN vault'}</p>
          </div>
        </div>
        <div class="am-meta">
          {#if email}
            <span class="am-via"><ProviderMark {provider} size={12} />Signed in with {providerName(provider)}</span>
          {:else}
            <span class="am-via"><IconLock size={12} stroke={2} />PIN protected</span>
          {/if}
          <span class="am-plan" class:premium={paidPlan}>
            {#if paidPlan}<IconCrown size={12} stroke={2.2} />{/if}
            {planName}
          </span>
        </div>

        <div class="am-capacity" class:warn={nearLimit}>
          <div class="am-capacity-row">
            <span>Vault</span>
            <span><strong>{accountCount}</strong> of {accountLimit} logins</span>
          </div>
          <div class="am-bar" role="progressbar" aria-label="Vault capacity" aria-valuemin="0" aria-valuemax={accountLimit} aria-valuenow={accountCount}>
            <i style="width:{capacity}%"></i>
          </div>
        </div>

        <div class="am-section">
          <p class="am-label">{others.length ? 'Switch account' : 'Accounts'}</p>
          {#if error}<p class="am-error" role="alert">{error}</p>{/if}
          {#each others as account (account.email)}
            <button
              type="button"
              class="am-account"
              data-am-item
              role="menuitem"
              disabled={Boolean(switching)}
              on:click={() => switchTo(account)}
            >
              <span class="am-account-avatar">
                <Avatar name={deviceAccountName(account)} src={account.picture} size={32} />
                <span class="am-account-provider"><ProviderMark provider={account.provider} size={10} /></span>
              </span>
              <span class="am-account-text">
                <span class="am-account-name">{deviceAccountName(account)}</span>
                <span class="am-account-email">{account.email}</span>
              </span>
              {#if switching === account.email}
                <span class="am-spinner" aria-label="Switching"></span>
              {:else}
                <IconChevronRight size={15} stroke={2} class="am-account-go" />
              {/if}
            </button>
          {/each}
          {#if roomForMore}
            <button type="button" class="am-add" data-am-item role="menuitem" disabled={Boolean(switching)} on:click={showAdd}>
              <span class="am-add-icon"><IconPlus size={15} stroke={2.2} /></span>
              <span class="am-add-text">
                <span>Add another account</span>
                {#if !others.length}<span class="am-add-hint">Switch between them without signing in again</span>{/if}
              </span>
            </button>
          {/if}
        </div>

        <div class="am-quick" aria-label="Go to">
          {#each quickLinks as link (link.href)}
            <a href={link.href} class="am-tile" data-am-item role="menuitem" on:click={() => close()}>
              <svelte:component this={link.icon} size={18} stroke={1.8} />
              <span>{link.label}</span>
            </a>
          {/each}
        </div>

        <div class="am-list">
          <a href="/app/settings" class="am-row" data-am-item role="menuitem" on:click={() => close()}>
            <span class="am-row-icon"><IconSettings size={16} stroke={1.8} /></span>
            <span class="am-row-text">Settings</span>
          </a>
          {#if !$androidApp}
            {#if paidPlan}
              <a href="/app/settings?tab=plan" class="am-row" data-am-item role="menuitem" on:click={() => close()}>
                <span class="am-row-icon gold"><IconCrown size={16} stroke={1.8} /></span>
                <span class="am-row-text">Manage plan</span>
              </a>
            {:else}
              <button type="button" class="am-row am-upgrade" data-am-item role="menuitem" on:click={() => act('upgrade')}>
                <span class="am-row-icon gold"><IconSparkles size={16} stroke={1.8} /></span>
                <span class="am-row-text">Upgrade to Premium</span>
              </button>
            {/if}
          {/if}
          <button type="button" class="am-row" data-am-item role="menuitem" on:click={() => act('lock')}>
            <span class="am-row-icon"><IconLock size={16} stroke={1.8} /></span>
            <span class="am-row-text">Lock vault</span>
          </button>
        </div>

        <div class="am-foot">
          <button type="button" class="am-row danger" data-am-item role="menuitem" on:click={() => act('signout')}>
            <span class="am-row-icon"><IconLogout size={16} stroke={1.8} /></span>
            <span class="am-row-text">Sign out</span>
          </button>
          {#if others.length}
            <button type="button" class="am-all" data-am-item role="menuitem" on:click={signOutAll}>Sign out of all</button>
          {/if}
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .am-root { position: relative; width: 100%; }

  /* Trigger: the profile chip at the bottom of the sidebar. */
  .am-trigger {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 10px;
    border: 1px solid transparent;
    border-radius: 14px;
    padding: 7px 8px;
    text-align: left;
    transition: background-color 160ms ease, border-color 160ms ease, box-shadow 160ms ease;
  }
  .am-trigger:hover,
  .am-trigger.open {
    border-color: color-mix(in oklab, var(--color-accent) 22%, var(--color-line));
    background: color-mix(in oklab, var(--color-accent) 7%, var(--color-paper-2));
  }
  .am-trigger.open { box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-accent) 12%, transparent); }
  .am-trigger:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  .collapsed .am-trigger { justify-content: center; padding: 6px 0; }
  .am-trigger-avatar { position: relative; display: inline-flex; flex: none; }
  .am-trigger-crown {
    position: absolute;
    right: -3px;
    bottom: -3px;
    display: grid;
    width: 16px;
    height: 16px;
    place-items: center;
    border: 2px solid var(--color-paper);
    border-radius: 999px;
    background: linear-gradient(135deg, #f9e08b, #d6a537);
    color: #3a2800;
  }
  .am-trigger-text { display: grid; min-width: 0; flex: 1; }
  .am-trigger-name {
    overflow: hidden;
    color: var(--color-ink);
    font-size: 13px;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .am-trigger-meta {
    overflow: hidden;
    color: var(--color-mute);
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .am-trigger.premium .am-trigger-meta { color: color-mix(in oklab, #e3b84a 70%, var(--color-mute)); }
  .am-root :global(.am-trigger-chevron) { flex: none; color: var(--color-mute); }

  /* Panel */
  .am-panel {
    position: absolute;
    bottom: calc(100% + 10px);
    left: 0;
    z-index: 50;
    width: 320px;
    max-height: min(88dvh, 720px);
    overflow-y: auto;
    overscroll-behavior: contain;
    border: 1px solid color-mix(in oklab, var(--color-accent) 20%, var(--color-line));
    border-radius: 22px;
    background:
      radial-gradient(130% 80% at 0% 0%, color-mix(in oklab, var(--color-accent) 15%, transparent), transparent 62%),
      radial-gradient(90% 60% at 100% 0%, color-mix(in oklab, #e3b84a 7%, transparent), transparent 70%),
      color-mix(in oklab, var(--color-paper) 94%, var(--color-paper-2));
    padding: 8px;
    box-shadow:
      0 28px 70px -24px color-mix(in oklab, #000 70%, transparent),
      0 10px 24px -12px color-mix(in oklab, #000 45%, transparent),
      inset 0 1px 0 color-mix(in oklab, #fff 6%, transparent);
    backdrop-filter: blur(16px) saturate(140%);
  }
  .collapsed .am-panel { left: 6px; }

  .am-head {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 10px 6px;
  }
  .am-avatar-ring {
    display: inline-flex;
    flex: none;
    border-radius: 999px;
    padding: 2px;
    background: linear-gradient(140deg, var(--color-accent), color-mix(in oklab, var(--color-accent) 35%, var(--color-paper-3)));
  }
  .am-avatar-ring.premium { background: conic-gradient(from 210deg, #f9e08b, #d6a537, var(--color-accent), #f9e08b); }
  .am-avatar-ring :global(span) { border: 2px solid var(--color-paper); }
  .am-id { min-width: 0; flex: 1; }
  .am-name {
    margin: 0;
    overflow: hidden;
    color: var(--color-ink);
    font-size: 15px;
    font-weight: 650;
    letter-spacing: -0.01em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .am-email {
    margin: 2px 0 0;
    overflow: hidden;
    color: var(--color-mute);
    font-size: 12.5px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .am-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 0 10px 8px;
  }
  .am-via {
    display: inline-flex;
    min-width: 0;
    align-items: center;
    gap: 6px;
    overflow: hidden;
    color: var(--color-mute);
    font-size: 11.5px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .am-plan {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 4px;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    padding: 3px 9px;
    color: var(--color-mute);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.02em;
  }
  .am-plan.premium {
    border-color: transparent;
    background: linear-gradient(135deg, #f9e08b, #d6a537);
    color: #3a2800;
    box-shadow: 0 4px 14px -6px #d6a537;
  }

  .am-capacity {
    margin: 0 10px 8px;
    border: 1px solid color-mix(in oklab, var(--color-line) 80%, transparent);
    border-radius: 14px;
    background: color-mix(in oklab, var(--color-paper-2) 70%, transparent);
    padding: 9px 12px;
  }
  .am-capacity-row {
    display: flex;
    justify-content: space-between;
    margin-bottom: 7px;
    color: var(--color-mute);
    font-size: 11.5px;
  }
  .am-capacity-row strong { color: var(--color-ink); font-weight: 650; }
  .am-bar {
    height: 6px;
    overflow: hidden;
    border-radius: 999px;
    background: color-mix(in oklab, var(--color-ink) 9%, transparent);
  }
  .am-bar i {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, color-mix(in oklab, var(--color-accent) 70%, #fff), var(--color-accent));
    transition: width 300ms ease;
  }
  .am-capacity.warn .am-bar i { background: linear-gradient(90deg, #f9e08b, #e0a030); }

  .am-section,
  .am-list,
  .am-foot {
    border-top: 1px solid color-mix(in oklab, var(--color-line) 80%, transparent);
    padding: 4px 0;
  }
  .am-label {
    margin: 4px 10px 4px;
    color: var(--color-mute);
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
  }
  .am-error {
    margin: 2px 8px 6px;
    border: 1px solid color-mix(in oklab, var(--color-danger, #e5484d) 45%, var(--color-line));
    border-radius: 10px;
    background: color-mix(in oklab, var(--color-danger, #e5484d) 10%, transparent);
    padding: 7px 10px;
    color: var(--color-ink);
    font-size: 12px;
    line-height: 1.4;
  }

  .am-account,
  .am-add,
  .am-row,
  .am-back,
  .am-provider {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 10px;
    border-radius: 12px;
    padding: 6px 10px;
    color: var(--color-ink);
    font-size: 13px;
    text-align: left;
    transition: background-color 140ms ease, transform 140ms ease;
  }
  .am-account:hover,
  .am-add:hover,
  .am-row:hover,
  .am-back:hover,
  .am-provider:hover,
  .am-account:focus-visible,
  .am-add:focus-visible,
  .am-row:focus-visible,
  .am-back:focus-visible,
  .am-provider:focus-visible,
  .am-tile:focus-visible,
  .am-all:focus-visible {
    outline: none;
    background: color-mix(in oklab, var(--color-accent) 11%, var(--color-paper-2));
  }
  .am-account:active,
  .am-row:active,
  .am-provider:active { transform: scale(0.99); }
  .am-account:disabled,
  .am-add:disabled,
  .am-provider:disabled { cursor: default; opacity: 0.6; }

  .am-account-avatar { position: relative; display: inline-flex; flex: none; }
  .am-account-provider {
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
  .am-account-text { display: grid; min-width: 0; flex: 1; }
  .am-account-name,
  .am-account-email {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .am-account-name { font-weight: 600; }
  .am-account-email { color: var(--color-mute); font-size: 11.5px; }
  .am-root :global(.am-account-go) { flex: none; color: var(--color-mute); }
  .am-spinner {
    width: 15px;
    height: 15px;
    flex: none;
    border: 2px solid color-mix(in oklab, var(--color-accent) 25%, transparent);
    border-top-color: var(--color-accent);
    border-radius: 999px;
    animation: am-spin 700ms linear infinite;
  }

  .am-add-icon {
    display: grid;
    width: 32px;
    height: 32px;
    flex: none;
    place-items: center;
    border: 1.5px dashed color-mix(in oklab, var(--color-accent) 55%, var(--color-line));
    border-radius: 999px;
    color: color-mix(in oklab, var(--color-accent) 80%, var(--color-ink));
  }
  .am-add-text { display: grid; min-width: 0; font-weight: 600; }
  .am-add-hint { color: var(--color-mute); font-size: 11.5px; font-weight: 400; }

  .am-quick {
    /* Three per row; a short last row stretches so there is never an empty gap. */
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    border-top: 1px solid color-mix(in oklab, var(--color-line) 80%, transparent);
    padding: 6px 2px;
  }
  .am-tile {
    flex: 1 1 calc(33.333% - 6px);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-height: 50px;
    border: 1px solid color-mix(in oklab, var(--color-line) 70%, transparent);
    border-radius: 14px;
    background: color-mix(in oklab, var(--color-paper-2) 55%, transparent);
    color: var(--color-ink);
    font-size: 11.5px;
    font-weight: 550;
    transition: background-color 140ms ease, border-color 140ms ease, transform 140ms ease;
  }
  .am-tile:hover {
    border-color: color-mix(in oklab, var(--color-accent) 45%, var(--color-line));
    background: color-mix(in oklab, var(--color-accent) 10%, var(--color-paper-2));
    transform: translateY(-1px);
  }
  .am-tile :global(svg) { color: color-mix(in oklab, var(--color-accent) 75%, var(--color-ink)); }

  .am-row-icon {
    display: grid;
    width: 28px;
    height: 28px;
    flex: none;
    place-items: center;
    border-radius: 10px;
    background: color-mix(in oklab, var(--color-ink) 6%, transparent);
    color: var(--color-ink-2, var(--color-ink));
  }
  .am-row-icon.gold {
    background: linear-gradient(135deg, color-mix(in oklab, #f9e08b 30%, transparent), color-mix(in oklab, #d6a537 22%, transparent));
    color: #e3b84a;
  }
  .am-row-text { flex: 1; font-weight: 550; }
  .am-upgrade .am-row-text {
    background: linear-gradient(90deg, #f3cf6b, #e0a030);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    font-weight: 700;
  }
  .am-row.danger { color: var(--color-danger, #e5484d); }
  .am-row.danger .am-row-icon {
    background: color-mix(in oklab, var(--color-danger, #e5484d) 12%, transparent);
    color: var(--color-danger, #e5484d);
  }
  .am-foot { display: flex; align-items: center; gap: 6px; padding-bottom: 2px; }
  .am-foot .am-row { flex: 1; }
  .am-all {
    flex: none;
    border-radius: 999px;
    padding: 6px 10px;
    color: var(--color-mute);
    font-size: 11.5px;
    font-weight: 600;
    white-space: nowrap;
  }
  .am-all:hover { color: var(--color-danger, #e5484d); }

  /* Add another account */
  .am-add-view { padding: 4px 4px 8px; }
  .am-back { width: auto; margin-bottom: 4px; padding: 6px 8px; color: var(--color-mute); font-size: 12.5px; }
  .am-add-title { margin: 4px 8px 2px; color: var(--color-ink); font-size: 16px; font-weight: 650; }
  .am-add-sub { margin: 0 8px 12px; color: var(--color-mute); font-size: 12.5px; line-height: 1.45; }
  .am-providers { display: grid; gap: 8px; padding: 0 4px; }
  .am-provider {
    justify-content: center;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    background: var(--color-paper);
    padding: 10px 14px;
    font-weight: 600;
  }
  .am-or {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 2px 6px;
    color: var(--color-mute);
    font-size: 11.5px;
  }
  .am-or::before,
  .am-or::after { height: 1px; flex: 1; background: var(--color-line); content: ''; }
  .am-email-form { padding: 0 6px; }
  .am-fine { margin: 12px 8px 0; color: var(--color-mute); font-size: 11px; line-height: 1.45; }

  @keyframes am-spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) {
    .am-spinner { animation-duration: 2s; }
    .am-tile:hover { transform: none; }
  }
</style>
