<script>
  import { onDestroy, onMount } from 'svelte';
  import { getVaultContext } from '$lib/vault-context.js';
  import AppShell from '../components/AppShell.svelte';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import CopyButton from '../components/CopyButton.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Input from '../components/Input.svelte';
  import Label from '../components/Label.svelte';
  import Modal from '../components/Modal.svelte';
  import Toast from '../components/Toast.svelte';
  import { copyText } from '../components/copy-text.js';
  import ImportVaultDialog from '../panels/ImportVaultDialog.svelte';
  import PaywallDialog from '../panels/PaywallDialog.svelte';
  import { appNav, categoryGroups, platformGroups } from '../nav.js';
  import { formatMoney, PRIVATE_NUMBER_MONTHLY_PRICE } from '../pricing.js';
  import {
    IconAlertTriangle,
    IconCheck,
    IconCopy,
    IconDeviceMobile,
    IconMenu2,
    IconMessage,
    IconRefresh,
    IconSearch,
    IconTrash
  } from '../icons.js';

  const POLL_MS = 8000;
  const PURCHASE_CHECKS = 8;

  const vault = getVaultContext();
  const { state } = vault;

  let sidebarOpen = false;
  let paywallOpen = false;
  let importOpen = false;
  let toast = '';
  let loading = true;
  let loadError = '';
  /** @type {null | { configured: boolean, access: any, line: any, unread: number }} */
  let profile = null;
  /** @type {any[]} */
  let messages = [];
  let areaCode = '';
  let searching = false;
  let searched = false;
  let searchError = '';
  /** @type {{ phoneNumber: string, locality?: string, region?: string }[]} */
  let numbers = [];
  let claimingNumber = '';
  let checkoutBusy = false;
  let checkoutError = '';
  let portalBusy = false;
  let releaseOpen = false;
  let releaseConfirm = '';
  let releaseBusy = false;
  let releaseError = '';
  let copied = false;
  let purchaseChecksLeft = 0;
  let pollTimer;
  let copyTimer;
  let toastTimer;
  let purchaseTimer;

  $: snap = $state ?? {};
  $: vaultAccounts = snap.accounts ?? [];
  $: nav = appNav(vaultAccounts);
  $: accountCount = vaultAccounts.length;
  $: accountLimit = Number.isFinite(snap.accountLimit) ? snap.accountLimit : 100;
  $: planName = snap.currentPlan?.name || 'Free';
  $: userName = snap.currentProfileName || 'Vault';
  $: userAvatar = snap.currentProfileAvatar || '';
  $: credentials = snap.mailCredentials || { username: '', authHash: '' };
  $: if (snap.upgradeOpen) paywallOpen = true;
  $: access = profile?.access || null;
  $: line = profile?.line || null;
  $: lineState = line?.state || 'none';
  $: priceLabel = formatMoney(PRIVATE_NUMBER_MONTHLY_PRICE);
  $: releaseReady = Boolean(line) && lastTenDigits(releaseConfirm) === lastTenDigits(line?.phoneNumber);
  $: finishingPurchase = purchaseChecksLeft > 0 && !access?.entitled;

  onMount(() => {
    const params = new URLSearchParams(window.location.search);
    const billing = params.get('billing');
    if (billing) {
      params.delete('billing');
      const query = params.toString();
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
    }
    if (billing === 'success') purchaseChecksLeft = PURCHASE_CHECKS;
    if (billing === 'cancelled') flash('Checkout canceled. You weren’t charged.');

    void loadProfile().then(() => {
      if (purchaseChecksLeft > 0) schedulePurchaseCheck();
    });
    pollTimer = window.setInterval(() => {
      if (document.hidden || !line) return;
      if (lineState === 'activating') void loadProfile({ silent: true });
      else void loadMessages({ silent: true });
    }, POLL_MS);
  });

  onDestroy(() => {
    if (pollTimer) window.clearInterval(pollTimer);
    if (copyTimer) window.clearTimeout(copyTimer);
    if (toastTimer) window.clearTimeout(toastTimer);
    if (purchaseTimer) window.clearTimeout(purchaseTimer);
  });

  function flash(message) {
    toast = message;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => (toast = ''), 2400);
  }

  function lastTenDigits(value) {
    return String(value || '').replace(/\D/g, '').slice(-10);
  }

  function displayNumber(e164) {
    const digits = lastTenDigits(e164);
    if (digits.length !== 10) return String(e164 || '');
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  function formatDate(value) {
    const date = new Date(value || '');
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  }

  function formatTime(value) {
    const date = new Date(value || '');
    if (Number.isNaN(date.getTime())) return '';
    const sameDay = date.toDateString() === new Date().toDateString();
    return sameDay
      ? date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
      : date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  function stateBadge(value) {
    if (value === 'active') return { tone: 'ok', label: 'Active' };
    if (value === 'activating') return { tone: 'warn', label: 'Setting up' };
    if (value === 'lapsed') return { tone: 'danger', label: 'Ending' };
    return { tone: 'neutral', label: value };
  }

  async function api(action, payload = {}) {
    const response = await fetch('/api/phone/line', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, ...credentials, ...payload })
    }).catch(() => {
      throw new Error('Couldn’t reach LoginScout. Check your connection and try again.');
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || 'Something went wrong. Try again.');
      error.code = data.code || '';
      throw error;
    }
    return data;
  }

  async function loadProfile({ silent = false } = {}) {
    if (!silent) loadError = '';
    try {
      const hadLine = Boolean(line);
      const wasActivating = lineState === 'activating';
      profile = await api('profile');
      if (profile.line) {
        if (!hadLine || wasActivating || !silent) await loadMessages({ silent: true });
        if (wasActivating && profile.line.state === 'active') flash('Your number is ready');
      } else {
        messages = [];
      }
    } catch (error) {
      if (!silent) loadError = error.message;
    } finally {
      loading = false;
    }
  }

  function schedulePurchaseCheck() {
    if (purchaseTimer) window.clearTimeout(purchaseTimer);
    if (purchaseChecksLeft <= 0 || access?.entitled) {
      purchaseChecksLeft = 0;
      return;
    }
    purchaseTimer = window.setTimeout(async () => {
      purchaseChecksLeft -= 1;
      await loadProfile({ silent: true });
      schedulePurchaseCheck();
    }, 2500);
  }

  async function loadMessages({ silent = false } = {}) {
    try {
      const data = await api('messages', { markRead: !document.hidden });
      const before = new Set(messages.map((message) => message.id));
      const arrived = messages.length && data.messages.some((message) => !before.has(message.id));
      messages = data.messages;
      if (profile && data.line) profile = { ...profile, line: data.line, unread: 0 };
      if (arrived) flash('New text received');
      else if (!silent) flash('Inbox is up to date');
    } catch (error) {
      if (!silent) flash(error.message);
    }
  }

  async function search() {
    if (searching) return;
    searching = true;
    searchError = '';
    try {
      const data = await api('search', { areaCode });
      numbers = Array.isArray(data.numbers) ? data.numbers : [];
      searched = true;
    } catch (error) {
      searchError = error.message;
    } finally {
      searching = false;
    }
  }

  async function claim(phoneNumber) {
    if (claimingNumber) return;
    claimingNumber = phoneNumber;
    searchError = '';
    try {
      const data = await api('claim', { phoneNumber });
      profile = { ...profile, line: data.line, unread: 0 };
      messages = [];
      numbers = [];
      searched = false;
      flash(data.line?.state === 'active' ? 'Your number is ready' : 'Setting up your number…');
    } catch (error) {
      searchError = error.message;
      if (error.code === 'reserve_failed' || error.code === 'order_failed') {
        numbers = numbers.filter((row) => row.phoneNumber !== phoneNumber);
      }
    } finally {
      claimingNumber = '';
    }
  }

  async function startCheckout() {
    if (checkoutBusy) return;
    checkoutBusy = true;
    checkoutError = '';
    try {
      const data = await api('checkout');
      if (!data.url) throw new Error('Checkout is unavailable right now. Try again.');
      window.location.href = data.url;
    } catch (error) {
      checkoutError = error.message;
      checkoutBusy = false;
    }
  }

  async function openPortal() {
    if (portalBusy) return;
    portalBusy = true;
    try {
      const response = await fetch('/api/billing/portal', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...credentials, returnTo: 'number' })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) throw new Error(data.error || 'Billing is unavailable right now.');
      window.location.href = data.url;
    } catch (error) {
      flash(error.message);
      portalBusy = false;
    }
  }

  async function copyNumber() {
    if (!line) return;
    const ok = await copyText(line.phoneNumber);
    if (!ok) {
      flash('Couldn’t copy. Select the number to copy it.');
      return;
    }
    copied = true;
    if (copyTimer) window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => (copied = false), 1500);
    flash('Number copied');
  }

  function openRelease() {
    releaseConfirm = '';
    releaseError = '';
    releaseOpen = true;
  }

  function closeRelease() {
    if (releaseBusy) return;
    releaseOpen = false;
  }

  async function release() {
    if (!releaseReady || releaseBusy) return;
    releaseBusy = true;
    releaseError = '';
    try {
      const data = await api('release', { confirm: releaseConfirm });
      profile = { ...profile, line: null, unread: 0, access: data.access || profile?.access };
      messages = [];
      releaseOpen = false;
      flash('Number released');
    } catch (error) {
      releaseError = error.message;
    } finally {
      releaseBusy = false;
    }
  }
</script>

<AppShell
  {nav}
  categories={categoryGroups(vaultAccounts)}
  platforms={platformGroups(vaultAccounts)}
  bind:sidebarOpen
  {userName}
  {userAvatar}
  {planName}
  {accountCount}
  {accountLimit}
  on:upgrade={() => {
    vault.openUpgrade();
    paywallOpen = true;
  }}
  on:lock={() => vault.lockVault()}
  on:export={() => vault.exportEncryptedBackup()}
  on:import={() => (importOpen = true)}
  on:signout={() => vault.signOutAccount()}
>
  <header class="number-header">
    <IconButton label="Open menu" class="lg:hidden" on:click={() => (sidebarOpen = true)}>
      <IconMenu2 size={20} stroke={1.8} />
    </IconButton>
    <div><h1>My number</h1><p>A private US number that stays yours</p></div>
  </header>

  <div class="number-scroll" inert={sidebarOpen}>
    <div class="number-content">
      {#if loading}
        <p class="quiet" aria-live="polite">Loading your number…</p>
      {:else if loadError && !profile}
        <section class="panel">
          <p class="inline-error" role="alert">{loadError}</p>
          <Button variant="secondary" on:click={() => loadProfile()}><IconRefresh size={16} />Try again</Button>
        </section>
      {:else if profile && !profile.configured}
        <section class="panel intro">
          <span class="intro-icon"><IconDeviceMobile size={22} stroke={1.7} /></span>
          <h2>Private numbers are almost here</h2>
          <p>Soon you’ll be able to get a US number that stays yours and receives texts from any app or person.</p>
        </section>
      {:else if line}
        {@const badge = stateBadge(lineState)}
        <section class="panel" aria-label="Your private number">
          <div class="panel-eyebrow">
            <span><IconDeviceMobile size={16} stroke={1.7} />Your private number</span>
            <Badge tone={badge.tone}>{badge.label}</Badge>
          </div>
          <div class="phone-row">
            <h2>{line.display}</h2>
            <button class="copy-action" type="button" aria-label="Copy number" on:click={copyNumber}>
              {#if copied}<IconCheck size={18} />{:else}<IconCopy size={18} />{/if}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <p class="meta">Yours since {formatDate(line.createdAt)} · Receives texts only</p>
          {#if lineState === 'activating'}
            <p class="notice"><span class="waiting-dot"></span>Setting up your number. This usually takes less than a minute.</p>
          {:else if lineState === 'lapsed'}
            <div class="notice warn" role="status">
              <IconAlertTriangle size={18} stroke={1.8} />
              <p><strong>Your private number add-on has ended.</strong> This number will be released on {formatDate(line.releaseAfter)}. Renew before then to keep it.</p>
              <Button size="sm" disabled={checkoutBusy} on:click={startCheckout}>{checkoutBusy ? 'Opening…' : 'Renew'}</Button>
            </div>
            {#if checkoutError}<p class="inline-error" role="alert">{checkoutError}</p>{/if}
          {:else if access?.cancelAtPeriodEnd && access?.currentPeriodEnd}
            <p class="notice">Your add-on ends on {formatDate(access.currentPeriodEnd * 1000)}. After that you have {access.graceDays} days to renew before the number is released.</p>
          {/if}
        </section>

        <section class="panel" aria-label="Inbox">
          <div class="section-heading">
            <h2>Inbox</h2>
            <Button variant="ghost" size="sm" on:click={() => loadMessages()}><IconRefresh size={16} stroke={1.7} />Refresh</Button>
          </div>
          {#if messages.length}
            <ul class="messages">
              {#each messages as message (message.id)}
                <li class:unread={message.unread}>
                  <div class="message-meta">
                    <strong>{message.fromDisplay || 'Unknown sender'}</strong>
                    <time datetime={message.receivedAt}>{formatTime(message.receivedAt)}</time>
                  </div>
                  {#if message.code}
                    <div class="code-row">
                      <span class="code">{message.code}</span>
                      <CopyButton value={message.code} label={`Copy code ${message.code}`} />
                    </div>
                  {/if}
                  <p>{message.text || (message.mediaCount ? 'Picture message. Pictures aren’t shown yet.' : 'Empty message.')}</p>
                </li>
              {/each}
            </ul>
          {:else}
            <div class="empty-inbox">
              <IconMessage size={20} stroke={1.6} />
              <p>No texts yet. Give this number out and texts will show up here within seconds.</p>
            </div>
          {/if}
        </section>

        <section class="panel" aria-label="Manage your number">
          <div class="section-heading"><h2>Manage</h2></div>
          <div class="manage-row">
            {#if access?.subscribed}
              <Button variant="secondary" disabled={portalBusy} on:click={openPortal}>{portalBusy ? 'Opening…' : 'Manage billing'}</Button>
            {/if}
            <Button variant="ghost" on:click={openRelease}><IconTrash size={16} stroke={1.7} />Release number</Button>
          </div>
          <p class="fine">Releasing gives the number back right away and deletes its texts. You can’t get it back. Releasing doesn’t cancel your add-on; do that in billing.</p>
        </section>
      {:else if access?.entitled}
        <section class="panel" aria-label="Choose your number">
          <h2 class="panel-title">Choose your number</h2>
          <p class="lead">Enter an area code, or leave it empty to see numbers from anywhere in the US.</p>
          <form class="search-row" on:submit|preventDefault={search}>
            <div class="area-field">
              <Label forId="area-code">Area code</Label>
              <Input id="area-code" type="tel" bind:value={areaCode} placeholder="e.g. 415" maxlength={3} autocomplete="off" />
            </div>
            <Button type="submit" disabled={searching}><IconSearch size={16} stroke={1.7} />{searching ? 'Searching…' : 'Search'}</Button>
          </form>
          {#if searchError}<p class="inline-error" role="alert">{searchError}</p>{/if}
          {#if numbers.length}
            <ul class="number-list">
              {#each numbers as option (option.phoneNumber)}
                <li>
                  <span class="option-identity">
                    <strong>{displayNumber(option.phoneNumber)}</strong>
                    {#if option.locality || option.region}<span>{[option.locality, option.region].filter(Boolean).join(', ')}</span>{/if}
                  </span>
                  <Button size="sm" variant="secondary" disabled={Boolean(claimingNumber)} on:click={() => claim(option.phoneNumber)}>
                    {claimingNumber === option.phoneNumber ? 'Setting up…' : 'Choose'}
                  </Button>
                </li>
              {/each}
            </ul>
          {:else if searched && !searching}
            <p class="quiet">No numbers are available in that area code right now. Try a nearby one.</p>
          {/if}
          <p class="fine">You can choose {access.claimsLeft} more {access.claimsLeft === 1 ? 'number' : 'numbers'} in the next 30 days.</p>
        </section>
      {:else}
        <section class="panel intro" aria-label="Get a private number">
          <span class="intro-icon"><IconDeviceMobile size={22} stroke={1.7} /></span>
          <p class="eyebrow">Add-on · works with any plan</p>
          <h2>Get a private number</h2>
          <p class="price"><strong>{priceLabel}</strong>/month · Cancel anytime</p>
          <ul class="benefits">
            <li><IconCheck size={16} stroke={2} />A real US number that stays yours while you’re subscribed</li>
            <li><IconCheck size={16} stroke={2} />Texts from any app or person show up in your inbox here</li>
            <li><IconCheck size={16} stroke={2} />Verification codes are pulled out so you can copy them in one tap</li>
            <li><IconCheck size={16} stroke={2} />Your real number stays private</li>
          </ul>
          {#if finishingPurchase}
            <p class="notice"><span class="waiting-dot"></span>Finishing your purchase…</p>
          {:else}
            <Button disabled={checkoutBusy} on:click={startCheckout}>{checkoutBusy ? 'Opening checkout…' : `Get my number · ${priceLabel}/mo`}</Button>
          {/if}
          {#if checkoutError}<p class="inline-error" role="alert">{checkoutError}</p>{/if}
          <p class="fine">Receives texts only for now. You can’t send texts or make calls from it. Some apps don’t accept internet-based numbers; for those, use a <a href="/app/burner">burner number</a>.</p>
        </section>
      {/if}
    </div>
  </div>
</AppShell>

<Modal open={releaseOpen} title="Release this number?" subtitle="This can’t be undone." on:close={closeRelease}>
  <p class="modal-copy">Your texts will be deleted and the number goes back to the carrier. Someone else may get it later.</p>
  <Label forId="release-confirm">Type {line?.display || 'your number'} to confirm</Label>
  <Input id="release-confirm" type="tel" bind:value={releaseConfirm} placeholder={line?.display || ''} autocomplete="off" />
  {#if releaseError}<p class="inline-error" role="alert">{releaseError}</p>{/if}
  <svelte:fragment slot="footer">
    <div class="modal-actions">
      <Button variant="ghost" disabled={releaseBusy} on:click={closeRelease}>Keep number</Button>
      <Button variant="danger" disabled={!releaseReady || releaseBusy} on:click={release}>{releaseBusy ? 'Releasing…' : 'Release number'}</Button>
    </div>
  </svelte:fragment>
</Modal>

<PaywallDialog
  bind:open={paywallOpen}
  reason="Upgrade to Premium for more accounts, cloud sync and burner numbers."
  busy={snap.billingBusy}
  on:close={() => {
    paywallOpen = false;
    vault.closeUpgrade();
  }}
  on:checkout={(e) => vault.beginCheckout(e.detail)}
/>
<ImportVaultDialog bind:open={importOpen} />
<Toast message={toast} />

<style>
  .number-header { display:flex; align-items:center; gap:12px; padding:20px 24px 12px; flex-shrink:0; }
  h1 { font-size:22px; font-weight:650; letter-spacing:-.035em; color:var(--color-ink); }
  .number-header p { font-size:13px; color:var(--color-mute); margin-top:3px; }
  .number-scroll { flex:1; min-height:0; overflow:auto; overscroll-behavior:contain; }
  .number-content { max-width:760px; margin:auto; padding:8px 24px calc(88px + env(safe-area-inset-bottom)); display:grid; gap:16px; }
  .panel { min-width:0; border:1px solid var(--color-line); border-radius:var(--radius-lg); background:var(--color-paper); padding:20px; }
  .panel-eyebrow { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; }
  .panel-eyebrow > span, .eyebrow { display:flex; align-items:center; gap:7px; color:var(--color-mute); font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.08em; }
  .phone-row { display:flex; flex-wrap:wrap; align-items:center; gap:8px 16px; margin-top:18px; }
  .phone-row h2 { font-size:clamp(24px,3vw,34px); font-weight:650; line-height:1.25; letter-spacing:-.04em; font-variant-numeric:tabular-nums; color:var(--color-ink); overflow-wrap:anywhere; }
  .copy-action { display:flex; align-items:center; justify-content:center; gap:6px; min-height:44px; padding:8px 10px; border-radius:var(--radius-sm); color:var(--color-mute); font-size:12px; }
  .copy-action:hover { background:var(--color-paper-2); color:var(--color-ink); }
  .meta { color:var(--color-mute); font-size:13px; margin-top:6px; }
  .notice { display:flex; align-items:center; gap:10px; margin-top:16px; padding:12px 14px; border-radius:var(--radius-md); background:var(--color-paper-2); border:1px solid var(--color-line); font-size:13px; line-height:1.55; color:var(--color-ink); }
  .notice.warn { align-items:flex-start; flex-wrap:wrap; border-color:color-mix(in oklab,var(--color-danger) 30%,var(--color-line)); }
  .notice.warn :global(svg) { color:var(--color-danger); flex-shrink:0; margin-top:2px; }
  .notice.warn p { flex:1; min-width:200px; }
  .waiting-dot { width:8px; height:8px; border-radius:50%; background:var(--color-warn); flex-shrink:0; animation:pulse 1.4s ease-in-out infinite; }
  @keyframes pulse { 50% { opacity:.35; } }
  .section-heading { display:flex; align-items:center; justify-content:space-between; gap:10px; }
  .section-heading h2, .panel-title { font-size:15px; font-weight:600; color:var(--color-ink); }
  .messages { list-style:none; padding:0; margin-top:8px; }
  .messages li { border-top:1px solid var(--color-line); padding:14px 0 4px 12px; margin-left:-12px; position:relative; }
  .messages li:first-child { border-top:0; }
  .messages li.unread::before { content:''; position:absolute; left:0; top:21px; width:6px; height:6px; border-radius:50%; background:var(--color-ok); }
  .message-meta { display:flex; flex-wrap:wrap; justify-content:space-between; gap:6px; font-size:12px; color:var(--color-mute); }
  .message-meta strong { color:var(--color-ink); font-weight:600; font-variant-numeric:tabular-nums; }
  .messages p { font-size:14px; line-height:1.6; color:var(--color-ink); margin-top:6px; overflow-wrap:anywhere; white-space:pre-wrap; }
  .code-row { display:flex; align-items:center; gap:6px; margin-top:8px; }
  .code { font-family:var(--font-mono,monospace); font-size:22px; font-weight:600; letter-spacing:.1em; color:var(--color-ink); }
  .empty-inbox { display:flex; align-items:flex-start; gap:10px; padding:18px 0 4px; color:var(--color-mute); font-size:13px; line-height:1.6; }
  .empty-inbox :global(svg) { flex-shrink:0; margin-top:1px; }
  .manage-row { display:flex; flex-wrap:wrap; gap:8px; margin-top:14px; }
  .fine { font-size:12px; line-height:1.6; color:var(--color-mute); margin-top:14px; }
  .fine a { color:var(--color-ink); text-decoration:underline; text-underline-offset:2px; }
  .lead { font-size:13px; line-height:1.6; color:var(--color-mute); margin-top:6px; }
  .search-row { display:flex; align-items:flex-end; gap:10px; margin-top:18px; }
  .area-field { width:160px; }
  .number-list { list-style:none; padding:0; margin:14px 0 0; }
  .number-list li { display:flex; align-items:center; justify-content:space-between; gap:12px; min-height:60px; padding:8px 0; border-top:1px solid var(--color-line); }
  .option-identity { display:grid; gap:2px; min-width:0; }
  .option-identity strong { font-size:15px; font-weight:600; color:var(--color-ink); font-variant-numeric:tabular-nums; }
  .option-identity span { font-size:12px; color:var(--color-mute); }
  .intro { display:grid; justify-items:start; gap:10px; padding:28px; }
  .intro h2 { font-size:22px; font-weight:650; letter-spacing:-.03em; color:var(--color-ink); }
  .intro > p:not(.eyebrow):not(.fine):not(.notice):not(.inline-error) { font-size:14px; line-height:1.6; color:var(--color-mute); }
  .intro-icon { display:grid; place-items:center; width:44px; height:44px; border-radius:var(--radius-md); background:var(--color-paper-2); border:1px solid var(--color-line); color:var(--color-ink); }
  .price strong { font-size:20px; font-weight:650; color:var(--color-ink); }
  .benefits { list-style:none; padding:0; margin:4px 0 8px; display:grid; gap:8px; }
  .benefits li { display:flex; align-items:flex-start; gap:8px; font-size:14px; line-height:1.5; color:var(--color-ink); }
  .benefits :global(svg) { color:var(--color-ok); flex-shrink:0; margin-top:3px; }
  .quiet { font-size:13px; color:var(--color-mute); padding:14px 0 0; }
  .inline-error { color:var(--color-danger); font-size:13px; margin:12px 0; }
  .modal-copy { font-size:13px; line-height:1.6; color:var(--color-mute); margin-bottom:14px; }
  .modal-actions { display:flex; justify-content:flex-end; gap:8px; }
  button:focus-visible { outline:2px solid var(--color-focus); outline-offset:3px; }
  @media(max-width:1023px) { .number-scroll { margin-bottom:calc(68px + env(safe-area-inset-bottom)); } }
  @media(max-width:639px) {
    .number-header { padding:14px 12px 8px; gap:8px; } h1 { font-size:19px; } .number-header p { font-size:11px; }
    .number-content { padding:4px 12px calc(22px + env(safe-area-inset-bottom)); gap:12px; }
    .panel { padding:16px; } .intro { padding:20px; }
    .phone-row { margin-top:14px; justify-content:space-between; } .phone-row h2 { font-size:25px; }
    .copy-action span { display:none; }
    .search-row { flex-wrap:wrap; } .area-field { flex:1; width:auto; }
  }
  @media(prefers-reduced-motion:reduce) { .waiting-dot { animation:none; } }
</style>
