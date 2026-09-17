<script>
  import { onDestroy, onMount } from 'svelte';
  import { getVaultContext } from '$lib/vault-context.js';
  import AppShell from '../components/AppShell.svelte';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import CopyButton from '../components/CopyButton.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Label from '../components/Label.svelte';
  import Select from '../components/Select.svelte';
  import Toast from '../components/Toast.svelte';
  import ImportVaultDialog from '../panels/ImportVaultDialog.svelte';
  import PaywallDialog from '../panels/PaywallDialog.svelte';
  import { appNav, categoryGroups, platformGroups } from '../nav.js';
  import { readToolStore, writeToolStore } from '../tool-storage.js';
  import {
    IconCheck,
    IconChevronDown,
    IconChevronRight,
    IconClock,
    IconCopy,
    IconFlame,
    IconMenu2,
    IconMessage,
    IconPhone,
    IconPlus,
    IconRefresh,
    IconTrash,
    IconX
  } from '../icons.js';

  const STORE_KEY = 'account-vault.burner.orders.v1';
  const DEFAULT_COUNTRY = 'usa';
  const DEFAULT_OPERATOR = 'any';
  const DEFAULT_PRODUCT = 'telegram';

  const vault = getVaultContext();
  const { state } = vault;

  let sidebarOpen = false;
  let paywallOpen = false;
  let importOpen = false;
  let toast = '';
  let busy = false;
  let buying = false;
  let error = '';
  let purchaseError = '';
  let smsFetchError = '';
  let activationError = '';
  /** @type {null | { plan?: string, period?: string, limit?: number, used?: number, remaining?: number, extraCredits?: number, canBuy?: boolean, canBrowse?: boolean, reason?: string }} */
  let quota = null;
  /** @type {{ slug: string, name: string, operators?: string[] }[]} */
  let countries = [];
  /** @type {{ slug: string, price?: number, qty?: number }[]} */
  let products = [];
  let country = DEFAULT_COUNTRY;
  let operator = DEFAULT_OPERATOR;
  let product = DEFAULT_PRODUCT;
  /** @type {any[]} */
  let orders = [];
  let selectedId = '';
  let pollTimer;
  let countdownTimer;
  let countdownNow = Date.now();
  let productsTimer;
  let lastProductQuery = '';
  let bootstrapped = false;
  let checkingOrderIds = new Set();
  let successOrderId = '';
  let successTimer;
  let advancedOpen = false;
  let copiedPhoneId = '';
  let copiedCodeId = '';
  let copyPhoneTimer;
  let copyCodeTimer;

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
  $: extraCredits = Number(quota?.extraCredits || 0);
  $: monthlyRemaining = Number(quota?.remaining || 0);
  $: monthlyLimit = Number(quota?.limit || 0);
  $: canBuy = Boolean(quota?.canBuy) && Boolean(product) && !buying && !busy;
  $: buyLabel = buying ? 'Buying…' : quota?.canBuy ? 'Buy number' : 'Quota used';
  $: selected = orders.find((n) => String(n.id) === String(selectedId)) || null;
  $: selectedCountry = countries.find((row) => row.slug === country) || null;
  $: operatorOptions = [
    { value: 'any', label: 'Any (recommended)' },
    ...((selectedCountry?.operators?.length
      ? selectedCountry.operators
      : ['virtual51', 'virtual21', 'virtual8', 'virtual40', 'virtual60', 'virtual4']
    ).map((op) => ({ value: op, label: op })))
  ];
  $: countryOptions = countries.map((row) => ({ value: row.slug, label: row.name }));
  $: productOptions = products.map((row) => ({
    value: row.slug,
    label: productLabel(row.slug),
    detail:
      row.price > 0
        ? `${formatMoney(row.price)}${row.qty > 0 ? ` · ${row.qty} left` : ''}`
        : row.qty > 0
          ? `${row.qty} left`
          : ''
  }));
  $: selectedProduct = products.find((row) => row.slug === product) || null;
  $: hasSelectedSms = Boolean(selected?.sms?.length);
  $: selectedStatus = displayStatus(selected?.status, selected?.sms);
  $: expiresInSeconds = secondsUntilExpiration(selected?.expires, countdownNow);
  $: selectedExpired = expiresInSeconds === 0 || ['TIMEOUT', 'EXPIRED'].includes(selectedStatus);
  $: displaySelectedStatus =
    selectedExpired && !hasSelectedSms && !isTerminalStatus(selectedStatus)
      ? 'EXPIRED'
      : selectedStatus;
  $: waitingForSms =
    Boolean(selected?.id) &&
    !hasSelectedSms &&
    !isTerminalStatus(selectedStatus) &&
    !selectedExpired;
  $: canCancelSelected =
    Boolean(selected?.id) &&
    !isTerminalStatus(selectedStatus) &&
    !selectedExpired;
  $: productQuery = `${country}::${operator}`;
  $: if (bootstrapped && productQuery && productQuery !== lastProductQuery) {
    lastProductQuery = productQuery;
    scheduleProductsReload();
  }

  onMount(() => {
    const saved = readToolStore(STORE_KEY, { orders: [] });
    orders = Array.isArray(saved.orders) ? saved.orders.filter((row) => row?.id) : [];
    if (orders[0]) selectedId = String(orders[0].id);
    startSession();
    pollTimer = window.setInterval(() => {
      if (waitingForSms && selected?.id && quota?.canBrowse) {
        void checkOrder(selected.id, { silent: true });
      }
    }, 3500);
    countdownTimer = window.setInterval(() => {
      countdownNow = Date.now();
    }, 1000);
    return () => stopPolling();
  });

  onDestroy(() => {
    stopPolling();
    if (countdownTimer) window.clearInterval(countdownTimer);
    if (productsTimer) window.clearTimeout(productsTimer);
    if (successTimer) window.clearTimeout(successTimer);
    if (copyPhoneTimer) window.clearTimeout(copyPhoneTimer);
    if (copyCodeTimer) window.clearTimeout(copyCodeTimer);
  });

  function stopPolling() {
    if (pollTimer) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function persist() {
    writeToolStore(STORE_KEY, { orders: orders.slice(0, 20) });
  }

  function flash(message) {
    toast = message;
    setTimeout(() => (toast = ''), 2200);
  }

  async function copyToClipboard(text, type, id) {
    if (!text) return;
    try {
      await navigator.clipboard?.writeText(text);
    } catch {
      /* ignore */
    }
    if (type === 'phone') {
      copiedPhoneId = String(id);
      if (copyPhoneTimer) window.clearTimeout(copyPhoneTimer);
      copyPhoneTimer = window.setTimeout(() => (copiedPhoneId = ''), 1500);
      flash('Phone number copied');
    } else {
      copiedCodeId = String(id);
      if (copyCodeTimer) window.clearTimeout(copyCodeTimer);
      copyCodeTimer = window.setTimeout(() => (copiedCodeId = ''), 1500);
      flash('Verification code copied');
    }
  }

  function isTerminalStatus(status) {
    return ['CANCELED', 'CANCELLED', 'TIMEOUT', 'BANNED', 'FINISHED', 'EXPIRED'].includes(
      String(status || '').toUpperCase()
    );
  }

  function formatMoney(value) {
    const amount = Number(value);
    if (!Number.isFinite(amount)) return '—';
    return `${amount.toFixed(2)} ₽`;
  }

  function productLabel(slug) {
    return String(slug || '')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }

  function formatStatus(status) {
    const val = String(status || '').toUpperCase();
    if (val === 'WAITING') return 'Waiting for SMS';
    if (val === 'RECEIVED') return 'SMS received';
    if (val === 'EXPIRED' || val === 'TIMEOUT') return 'Expired';
    return val
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }

  function statusTone(status) {
    const value = String(status || '').toUpperCase();
    if (value === 'RECEIVED' || value === 'FINISHED') return 'ok';
    if (value === 'CANCELED' || value === 'CANCELLED' || value === 'TIMEOUT' || value === 'BANNED' || value === 'EXPIRED') {
      return 'danger';
    }
    if (value === 'WAITING') return 'warn';
    return 'neutral';
  }

  function displayStatus(status, sms) {
    const value = String(status || '').toUpperCase();
    if (['CANCELED', 'CANCELLED', 'TIMEOUT', 'BANNED', 'FINISHED', 'EXPIRED'].includes(value)) return value;
    return sms?.length ? 'RECEIVED' : 'WAITING';
  }

  function orderStatus(order) {
    const status = displayStatus(order?.status, order?.sms);
    if (!isTerminalStatus(status) && !order?.sms?.length && secondsUntilExpiration(order?.expires) === 0) {
      return 'EXPIRED';
    }
    return status;
  }

  function secondsUntilExpiration(value, now = countdownNow) {
    if (!value) return null;
    const expiresAt = new Date(value).getTime();
    if (!Number.isFinite(expiresAt)) return null;
    return Math.max(0, Math.ceil((expiresAt - now) / 1000));
  }

  function formatCountdown(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function formatTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString();
  }

  function upsertOrder(nextOrder) {
    if (!nextOrder?.id) return;
    const id = String(nextOrder.id);
    const previous = orders.find((row) => String(row.id) === id) || null;
    const incomingSms = Array.isArray(nextOrder.sms) ? nextOrder.sms : [];
    const previousSms = Array.isArray(previous?.sms) ? previous.sms : [];
    const sms = incomingSms.length ? incomingSms : previousSms;
    const latestSms = sms[0] || nextOrder.latestSms || previous?.latestSms || null;
    const mergedOrder = {
      ...previous,
      ...nextOrder,
      sms,
      latestSms,
      latestCode: latestSms?.code || nextOrder.latestCode || previous?.latestCode || '',
      status: displayStatus(nextOrder.status || previous?.status, sms),
      messagePending: false
    };
    const others = orders.filter((row) => String(row.id) !== id);
    orders = [mergedOrder, ...others].slice(0, 20);
    selectedId = id;
    persist();
  }

  function applyQuota(data) {
    if (data?.quota) quota = data.quota;
  }

  async function burnerApi(action, payload = {}) {
    const fallback = action === 'check' ? 'Couldn’t check for SMS right now. Try again.'
      : action === 'cancel' ? 'Couldn’t cancel this number. Try again.'
      : ['buy', 'products', 'bootstrap'].includes(action) ? 'New numbers are temporarily unavailable. Try again.'
      : 'Couldn’t refresh this information. Try again.';
    const response = await fetch('/api/phone/burner', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, ...credentials, ...payload })
    }).catch(() => { throw new Error(fallback); });
    const data = await response.json().catch(() => ({}));
    applyQuota(data);
    if (!response.ok) {
      if (data.code === 'premium_required') paywallOpen = true;
      const nextError = new Error(data.error || fallback);
      nextError.code = data.code || '';
      throw nextError;
    }
    return data;
  }

  function openUpgrade() {
    vault.openUpgrade();
    paywallOpen = true;
  }

  function syncOperatorForCountry() {
    const available = countries.find((row) => row.slug === country)?.operators || [];
    if (!available.length) {
      operator = 'any';
      return;
    }
    if (operator !== 'any' && !available.includes(operator)) operator = 'any';
  }

  async function startSession() {
    busy = true;
    purchaseError = '';
    try {
      const data = await burnerApi('bootstrap', { country, operator });
      countries = Array.isArray(data.countries) ? data.countries : [];
      products = Array.isArray(data.products) ? data.products : [];
      if (data.premiumRequired) {
        bootstrapped = false;
        return;
      }
      if (!countries.some((row) => row.slug === country) && countries[0]) {
        country = countries.find((row) => row.slug === DEFAULT_COUNTRY)?.slug || countries[0].slug;
      }
      syncOperatorForCountry();
      if (!products.some((row) => row.slug === product)) {
        product =
          products.find((row) => row.slug === DEFAULT_PRODUCT)?.slug || products[0]?.slug || product;
      }
      lastProductQuery = `${country}::${operator}`;
      bootstrapped = true;
    } catch (err) {
      if (err.code === 'premium_required') {
        error = '';
        return;
      }
      purchaseError = err.message || 'New numbers are temporarily unavailable.';
    } finally {
      busy = false;
      if (selected?.id) void checkOrder(selected.id, { silent: true });
    }
  }

  function scheduleProductsReload() {
    syncOperatorForCountry();
    if (productsTimer) window.clearTimeout(productsTimer);
    productsTimer = window.setTimeout(() => {
      productsTimer = null;
      void reloadProducts();
    }, 220);
  }

  async function reloadProducts() {
    if (!quota?.canBrowse) return;
    purchaseError = '';
    const requestedCountry = country;
    const requestedOperator = operator;
    try {
      const data = await burnerApi('products', {
        country: requestedCountry,
        operator: requestedOperator
      });
      if (country !== requestedCountry || operator !== requestedOperator) return;
      products = Array.isArray(data.products) ? data.products : [];
      if (!products.some((row) => row.slug === product)) {
        product = products[0]?.slug || product;
      }
    } catch (err) {
      if (err.code === 'premium_required') return;
      purchaseError = err.message || 'Could not load services for that country.';
    }
  }

  async function refreshQuota() {
    busy = true;
    error = '';
    try {
      await burnerApi('quota');
      flash('Quota refreshed');
    } catch (err) {
      if (err.code === 'premium_required') {
        error = '';
        return;
      }
      error = err.message || 'Could not refresh quota.';
    } finally {
      busy = false;
      if (selected?.id) void checkOrder(selected.id, { silent: true });
    }
  }

  async function buyNumber() {
    if (!quota?.canBrowse) {
      openUpgrade();
      return;
    }
    if (!canBuy) {
      purchaseError = quota?.reason || 'Monthly burner quota reached.';
      return;
    }
    if (!country || !operator || !product || buying) return;
    buying = true;
    purchaseError = '';
    try {
      const data = await burnerApi('buy', { country, operator, product });
      upsertOrder(data.order);
      flash(data.warning || 'Number purchased');
    } catch (err) {
      purchaseError = err.message || 'Could not buy a number.';
    } finally {
      buying = false;
    }
  }

  async function checkOrder(orderId, { silent = false } = {}) {
    if (!orderId) return;
    const id = String(orderId);
    if (checkingOrderIds.has(id)) return;
    checkingOrderIds.add(id);
    smsFetchError = '';
    if (!silent) {
      busy = true;
      error = '';
    }
    try {
      const data = await burnerApi('check', { id: orderId });
      if (data.order) {
        const previous = orders.find((row) => String(row.id) === id);
        const hadSms = Boolean(previous?.sms?.length);
        upsertOrder(data.order);
        if (!silent) flash('Checked for SMS');
        if (!hadSms && data.order.sms?.length) {
          successOrderId = id;
          if (successTimer) window.clearTimeout(successTimer);
          successTimer = window.setTimeout(() => (successOrderId = ''), 1800);
          flash('New SMS received');
        }
      }
    } catch (err) {
      if (String(selectedId) === id) smsFetchError = err.message || 'Couldn’t check for SMS. Try again.';
    } finally {
      checkingOrderIds.delete(id);
      if (!silent) busy = false;
    }
  }

  async function cancelOrder(orderId) {
    if (!orderId) return;
    busy = true;
    activationError = '';
    try {
      const data = await burnerApi('cancel', { id: orderId });
      if (data.order) {
        upsertOrder(data.order);
        if (['CANCELED', 'CANCELLED'].includes(data.order.status)) selectedId = '';
      }
      smsFetchError = '';
      flash('Order canceled');
    } catch (err) {
      activationError = err.message || 'Could not cancel this number.';
    } finally {
      busy = false;
    }
  }

  async function finishOrder(orderId) {
    if (!orderId) return;
    busy = true;
    activationError = '';
    try {
      const data = await burnerApi('finish', { id: orderId });
      if (data.order) upsertOrder(data.order);
      flash('Order finished');
    } catch (err) {
      activationError = err.message || 'Could not finish this order.';
    } finally {
      busy = false;
    }
  }

  function forgetOrder(orderId) {
    orders = orders.filter((row) => String(row.id) !== String(orderId));
    if (String(selectedId) === String(orderId)) selectedId = orders[0] ? String(orders[0].id) : '';
    persist();
    flash('Removed from history');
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
  <header
    class="flex items-center justify-between gap-2 border-b border-[var(--color-line)] bg-[var(--color-paper)] px-3 py-2.5 lg:px-5 lg:py-4"
  >
    <div class="flex min-w-0 items-center gap-2">
      <IconButton label="Open menu" class="lg:hidden shrink-0" on:click={() => (sidebarOpen = true)}>
        <IconMenu2 size={20} stroke={1.8} />
      </IconButton>
      <div class="min-w-0">
        <div class="flex items-center gap-1.5">
          <IconFlame size={18} stroke={1.8} class="text-[var(--color-accent)] shrink-0 lg:hidden" />
          <h1 class="truncate text-[17px] font-semibold tracking-[-0.02em] text-ink lg:text-[20px]">Burner number</h1>
        </div>
        <p class="hidden lg:block truncate text-[13px] text-mute">
          Premium includes 1 disposable number per month for SMS verification.
        </p>
      </div>
    </div>

    <!-- Mobile compact quota controls -->
    <div class="flex items-center gap-1.5 lg:hidden">
      <div
        class="flex items-center gap-1 rounded-full border border-[var(--color-line)] bg-[var(--color-paper-2)] px-2.5 py-1 text-[11px] font-medium text-ink"
        title="Monthly burner quota"
      >
        <span class="text-mute-2">Monthly</span>
        <span class="font-semibold">{quota == null ? '—' : !quota.canBrowse ? 'Free' : `${monthlyRemaining}/${monthlyLimit}`}</span>
        {#if quota?.canBrowse && extraCredits > 0}
          <span class="text-mute-2">·</span>
          <span class="font-semibold text-ink">+{extraCredits} cr</span>
        {/if}
      </div>
      <IconButton label="Refresh quota" size="sm" disabled={busy || buying} on:click={refreshQuota}>
        <IconRefresh size={15} stroke={1.8} class={busy ? 'animate-spin' : ''} />
      </IconButton>
    </div>

    <!-- Desktop full quota controls -->
    <div class="hidden lg:flex flex-wrap items-center gap-2">
      <div
        class="rounded-full border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 py-2 text-right"
        title="Premium monthly burner quota"
      >
        <p class="text-[10px] font-medium uppercase tracking-[0.08em] text-mute-2">Monthly</p>
        <p class="text-[13px] font-semibold text-ink">
          {quota == null ? '—' : !quota.canBrowse ? 'Premium' : `${monthlyRemaining}/${monthlyLimit}`}
        </p>
      </div>
      {#if quota?.canBrowse}
        <div
          class="rounded-full border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 py-2 text-right"
          title="Extra burner credits granted or purchased"
        >
          <p class="text-[10px] font-medium uppercase tracking-[0.08em] text-mute-2">Credits</p>
          <p class="text-[13px] font-semibold text-ink">{extraCredits}</p>
        </div>
      {/if}
      <Button variant="secondary" disabled={busy || buying} on:click={refreshQuota}>
        <IconRefresh size={16} stroke={1.7} class={busy ? 'animate-spin' : ''} />
        Refresh
      </Button>
      {#if !quota?.canBrowse}
        <Button on:click={openUpgrade}>
          <IconPlus size={16} stroke={1.9} />
          Upgrade to Premium
        </Button>
      {:else}
        <Button disabled={!canBuy} on:click={buyNumber}>
          <IconPlus size={16} stroke={1.9} />
          {buyLabel}
        </Button>
      {/if}
    </div>
  </header>

  {#if !quota?.canBrowse}
    <div
      class="border-b border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-warn)_10%,transparent)] px-3 py-2 text-[12px] text-ink-2 lg:px-5"
    >
      Burner numbers are a Premium perk — 1 number each calendar month.
      <button type="button" class="ml-1 font-medium text-ink underline" on:click={openUpgrade}>
        Upgrade
      </button>
    </div>
  {:else if quota && monthlyRemaining <= 0 && extraCredits <= 0}
    <div
      class="border-b border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-warn)_10%,transparent)] px-3 py-2 text-[12px] text-ink-2 lg:px-5"
    >
      You’ve used your monthly quota and extra credits. Quota resets next month.
    </div>
  {:else if quota && monthlyRemaining <= 0 && extraCredits > 0}
    <div
      class="border-b border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-ok)_10%,transparent)] px-3 py-2 text-[12px] text-ink-2 lg:px-5"
    >
      Monthly quota used. Extra credits will be spent for the next number.
    </div>
  {/if}

  {#if error}
    <div
      class="border-b border-[color-mix(in_oklab,var(--color-danger)_35%,var(--color-line))] bg-[color-mix(in_oklab,var(--color-danger)_10%,transparent)] px-3 py-2 text-[12px] text-danger lg:px-5"
      role="alert"
    >
      {error}
    </div>
  {/if}

  {#if selected && (smsFetchError || activationError)}
    <div role="alert" class="px-3 py-2 text-[12px] text-danger lg:px-5">
      {activationError || smsFetchError}
      {#if smsFetchError && !activationError}
        <button type="button" class="ml-2 underline" disabled={busy} on:click={() => checkOrder(selected.id)}>Try again</button>
      {/if}
    </div>
  {/if}

  <!-- MOBILE VIEW (max-lg: single scrollable column) -->
  <div class="block min-h-0 flex-1 overflow-y-auto px-3 py-3 space-y-3 pb-28 lg:hidden">
    {#if selected}
      <!-- 1. ACTIVE NUMBER (Primary Section) -->
      <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-3.5 shadow-sm">
        <div class="flex items-center justify-between gap-2 border-b border-[var(--color-line)] pb-2.5">
          <div class="flex items-center gap-1.5 text-mute">
            <IconFlame size={15} stroke={1.8} class="text-[var(--color-accent)]" />
            <span class="text-[11px] font-semibold uppercase tracking-[0.08em] text-mute">
              {waitingForSms ? 'Active number' : hasSelectedSms ? 'Verified number' : 'Selected number'}
            </span>
          </div>
          <Badge tone={statusTone(displaySelectedStatus)}>
            {formatStatus(displaySelectedStatus)}
          </Badge>
        </div>

        <div class="mt-3 flex items-center justify-between gap-2">
          <div class="min-w-0 flex-1">
            <p class="font-mono text-[22px] font-bold tracking-tight text-ink">
              {selected.phone || 'Waiting for assignment…'}
            </p>
            <p class="mt-0.5 text-[12px] text-mute">
              {productLabel(selected.product)}
              {#if selected.country}
                · {productLabel(selected.country)}
              {/if}
              {#if selected.price != null}
                · {formatMoney(selected.price)}
              {/if}
            </p>
          </div>
          {#if selected.phone}
            <button
              type="button"
              class="flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-1.5 text-[12px] font-semibold text-ink transition-all active:scale-95 hover:bg-[var(--color-paper-3)]"
              aria-label="Copy phone number"
              on:click={() => copyToClipboard(selected.phone, 'phone', selected.id)}
            >
              {#if copiedPhoneId === String(selected.id)}
                <IconCheck size={14} stroke={2} class="text-ok" />
                <span class="text-ok">Copied!</span>
              {:else}
                <IconCopy size={14} stroke={1.8} class="text-mute" />
                <span>Copy</span>
              {/if}
            </button>
          {/if}
        </div>

        <div class="mt-2.5 flex items-center justify-between gap-2 rounded-[var(--radius-md)] bg-[var(--color-paper-2)] px-3 py-2 text-[12px]">
          <span class="text-mute flex items-center gap-1.5">
            <IconClock size={14} stroke={1.7} />
            Time remaining:
          </span>
          <span class="font-medium {selectedExpired ? 'text-danger font-semibold' : expiresInSeconds != null && expiresInSeconds <= 300 ? 'text-warn font-semibold' : 'text-ink'}">
            {#if selectedExpired}
              Expired
            {:else if isTerminalStatus(selectedStatus)}
              {formatStatus(selectedStatus)}
            {:else if expiresInSeconds != null}
              Expires in {formatCountdown(expiresInSeconds)}
            {:else if selected.expires}
              Expires {selected.expires}
            {:else}
              Active
            {/if}
          </span>
        </div>

        <div class="mt-3 grid grid-cols-2 gap-2">
          <Button
            variant="secondary"
            size="md"
            block
            disabled={busy || checkingOrderIds.has(String(selected.id))}
            on:click={() => checkOrder(selected.id)}
          >
            <IconRefresh size={15} stroke={1.8} class={checkingOrderIds.has(String(selected.id)) || busy ? 'animate-spin' : ''} />
            {checkingOrderIds.has(String(selected.id)) ? 'Checking…' : 'Check SMS'}
          </Button>

          {#if canCancelSelected}
            <Button
              variant="danger"
              size="md"
              block
              disabled={busy || buying}
              on:click={() => cancelOrder(selected.id)}
            >
              <IconX size={15} stroke={1.8} />
              Cancel
            </Button>
          {:else if hasSelectedSms && selectedStatus !== 'FINISHED'}
            <Button
              variant="secondary"
              size="md"
              block
              disabled={busy || buying}
              on:click={() => finishOrder(selected.id)}
            >
              <IconCheck size={15} stroke={1.8} />
              Mark finished
            </Button>
          {:else}
            <Button
              variant="ghost"
              size="md"
              block
              disabled={busy || buying}
              on:click={() => forgetOrder(selected.id)}
            >
              <IconTrash size={15} stroke={1.8} />
              Remove
            </Button>
          {/if}
        </div>

        <!-- SMS INBOX IN ACTIVE NUMBER CARD -->
        {#if hasSelectedSms}
          <div
            class="mt-3 rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--color-ok)_35%,var(--color-line))] bg-[color-mix(in_oklab,var(--color-ok)_9%,var(--color-paper-2))] p-3.5 {successOrderId === String(selected.id) ? 'sms-arrived' : ''}"
            aria-live="polite"
          >
            <div class="flex items-center justify-between gap-2 border-b border-[color-mix(in_oklab,var(--color-ok)_25%,transparent)] pb-2">
              <div class="flex items-center gap-1.5 text-ok">
                <IconCheck size={16} stroke={2} />
                <span class="text-[12px] font-semibold uppercase tracking-[0.06em]">SMS received</span>
              </div>
              {#if selected.sms?.[0]?.createdAt}
                <span class="text-[11px] text-mute">{formatTime(selected.sms[0].createdAt)}</span>
              {/if}
            </div>

            {#if selected.latestCode}
              <div class="mt-3 flex items-center justify-between gap-2 rounded-[var(--radius-sm)] bg-[var(--color-paper)] p-3 border border-[var(--color-line)]">
                <div>
                  <p class="text-[10px] font-semibold uppercase tracking-[0.08em] text-mute-2">Verification code</p>
                  <p class="mt-0.5 font-mono text-[26px] font-bold tracking-[0.18em] text-ink">
                    {selected.latestCode}
                  </p>
                </div>
                <button
                  type="button"
                  class="flex items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 py-2 text-[12px] font-semibold text-ink transition-all active:scale-95 hover:bg-[var(--color-paper-3)]"
                  aria-label="Copy verification code"
                  on:click={() => copyToClipboard(selected.latestCode, 'code', selected.id)}
                >
                  {#if copiedCodeId === String(selected.id)}
                    <IconCheck size={14} stroke={2} class="text-ok" />
                    <span class="text-ok">Copied!</span>
                  {:else}
                    <IconCopy size={14} stroke={1.8} class="text-mute" />
                    <span>Copy</span>
                  {/if}
                </button>
              </div>
            {/if}

            {#if selected.sms?.[0]?.text}
              <div class="mt-2.5">
                <p class="text-[11px] font-medium uppercase tracking-[0.06em] text-mute">Message</p>
                <p class="mt-1 rounded-[var(--radius-sm)] bg-[var(--color-paper)]/60 p-2.5 text-[13px] leading-relaxed text-ink-2 border border-[var(--color-line)]/60">
                  "{selected.sms[0].text}"
                </p>
              </div>
            {/if}

            {#if selected.sms && selected.sms.length > 1}
              <div class="mt-3 space-y-2 border-t border-[var(--color-line)]/50 pt-2">
                <p class="text-[11px] font-semibold text-mute">Older messages ({selected.sms.length - 1})</p>
                {#each selected.sms.slice(1) as olderMsg}
                  <div class="rounded bg-[var(--color-paper)]/40 p-2 text-[12px] border border-[var(--color-line)]/40">
                    <div class="flex justify-between text-[11px] text-mute">
                      <span>{olderMsg.sender || 'SMS'}</span>
                      <span>{formatTime(olderMsg.createdAt)}</span>
                    </div>
                    <p class="mt-1 text-ink-2">{olderMsg.text}</p>
                    {#if olderMsg.code}
                      <div class="mt-1.5 flex items-center gap-2">
                        <span class="font-mono font-bold text-ink">{olderMsg.code}</span>
                        <button
                          type="button"
                          class="text-[11px] font-medium text-[var(--color-accent)] underline"
                          on:click={() => copyToClipboard(olderMsg.code, 'code', selected.id)}
                        >
                          Copy
                        </button>
                      </div>
                    {/if}
                  </div>
                {/each}
              </div>
            {/if}
          </div>
        {:else if waitingForSms}
          <div class="mt-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-warn)_8%,transparent)] p-3">
            <div class="flex items-center gap-2">
              <span class="relative flex h-2 w-2">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-warn opacity-75"></span>
                <span class="relative inline-flex rounded-full h-2 w-2 bg-warn"></span>
              </span>
              <p class="text-[13px] font-medium text-ink">Waiting for SMS</p>
            </div>
            <p class="mt-1 text-[12px] text-mute">Checking automatically... You can also tap Check SMS anytime.</p>
          </div>
        {:else if selectedExpired}
          <div class="mt-3 rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--color-danger)_30%,var(--color-line))] bg-[color-mix(in_oklab,var(--color-danger)_6%,transparent)] p-3">
            <p class="text-[13px] font-medium text-danger">Activation expired</p>
            <p class="mt-0.5 text-[12px] text-mute">This number expired before an SMS arrived.</p>
          </div>
        {/if}
      </section>
    {/if}

    <!-- 2. BUY A NUMBER (Compact mobile form) -->
    <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-3.5">
      <div class="flex items-center justify-between pb-2">
        <p class="text-[11px] font-bold uppercase tracking-[0.08em] text-mute-2">Buy a number</p>
        {#if purchaseError}<p role="alert" class="text-[12px] text-danger">{purchaseError}</p>{/if}
        {#if selectedProduct}
          <span class="text-[11px] font-medium text-mute">
            Approx. {formatMoney(selectedProduct.price)}
          </span>
        {/if}
      </div>

      <div class="space-y-2.5">
        <div>
          <Label>Country</Label>
          <Select
            bind:value={country}
            options={countryOptions}
            searchable
            placeholder="Choose country"
            ariaLabel="Country"
          />
        </div>

        <div>
          <Label>Service</Label>
          <Select
            bind:value={product}
            options={productOptions}
            searchable
            placeholder="Choose service"
            ariaLabel="Service"
          />
        </div>

        <!-- Collapsible Operator option -->
        <div class="pt-0.5">
          <button
            type="button"
            class="flex items-center gap-1.5 text-[12px] font-medium text-mute hover:text-ink transition-colors"
            on:click={() => (advancedOpen = !advancedOpen)}
          >
            <IconChevronDown size={14} class="transition-transform duration-150 {advancedOpen ? 'rotate-180' : ''}" />
            <span>Advanced options {operator !== 'any' ? `(${operator})` : ''}</span>
          </button>

          {#if advancedOpen}
            <div class="mt-2 pl-2 border-l-2 border-[var(--color-line)]">
              <Label>Operator</Label>
              <Select
                bind:value={operator}
                options={operatorOptions}
                placeholder="Any"
                ariaLabel="Operator"
              />
            </div>
          {/if}
        </div>

        <div class="pt-1">
          {#if !quota?.canBrowse}
            <Button block size="md" on:click={openUpgrade}>Upgrade to Premium</Button>
          {:else}
            <Button block size="md" disabled={!canBuy || buying} on:click={buyNumber}>
              {#if !buying}
                <IconPlus size={16} stroke={1.9} />
              {/if}
              {buying ? 'Buying…' : quota?.canBuy ? 'Get Number' : 'Quota used'}
            </Button>
          {/if}
        </div>

        <p class="text-[11px] text-mute text-center">
          Premium includes 1 number / month. Extra credits are used after monthly quota.
        </p>
      </div>
    </section>

    <!-- 3. RECENT NUMBERS (Compact mobile list) -->
    <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-3.5">
      <div class="flex items-center justify-between pb-2">
        <p class="text-[11px] font-bold uppercase tracking-[0.08em] text-mute-2">Recent numbers</p>
        {#if orders.length}
          <span class="text-[11px] text-mute tabular-nums">{orders.length}</span>
        {/if}
      </div>

      {#if orders.length}
        <ul class="divide-y divide-[var(--color-line)]">
          {#each orders as item (item.id)}
            {@const status = orderStatus(item)}
            {@const isSelected = String(item.id) === String(selected?.id)}
            <li>
              <button
                type="button"
                class="flex w-full items-center justify-between gap-2.5 py-2.5 text-left transition-colors duration-150 {isSelected ? 'font-medium' : 'opacity-90 hover:opacity-100'} active:bg-[var(--color-paper-2)]"
                on:click={() => {
                  selectedId = String(item.id);
                  void checkOrder(item.id, { silent: true });
                }}
              >
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5">
                    <IconPhone size={13} stroke={1.7} class="shrink-0 text-mute" />
                    <span class="truncate font-mono text-[13px] text-ink font-medium">
                      {item.phone || `Order ${item.id}`}
                    </span>
                    {#if isSelected}
                      <span class="inline-block h-1.5 w-1.5 rounded-full bg-[var(--color-accent)]" title="Selected"></span>
                    {/if}
                  </div>
                  <div class="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span class="text-mute font-medium">{productLabel(item.product)}</span>
                    <span class="text-mute-2">·</span>
                    <Badge tone={statusTone(status)} class="!text-[10px] !px-1.5 !py-0">
                      {formatStatus(status)}
                    </Badge>
                    {#if item.latestCode}
                      <span class="font-mono font-bold text-ink rounded bg-[var(--color-paper-3)] px-1.5 py-0.2 text-[11px]">
                        {item.latestCode}
                      </span>
                    {/if}
                  </div>
                </div>

                <IconChevronRight size={16} stroke={1.7} class="shrink-0 text-mute-2" />
              </button>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="py-4 text-center text-[13px] text-mute">No burner numbers yet.</p>
      {/if}
    </section>
  </div>

  <!-- DESKTOP VIEW (lg+ unchanged 2-column layout) -->
  <div class="hidden min-h-0 flex-1 grid-cols-[300px_minmax(0,1fr)] overflow-hidden lg:grid">
    <aside
      class="flex min-h-0 flex-col gap-4 overflow-y-auto border-r border-[var(--color-line)] bg-[var(--color-paper)] p-3"
    >
      <section class="grid gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-3">
        <p class="text-[11px] font-medium uppercase tracking-[0.08em] text-mute-2">Buy a number</p>
        {#if purchaseError}<p role="alert" class="mt-2 text-[12px] text-danger">{purchaseError}</p>{/if}

        <div>
          <Label>Country</Label>
          <Select
            bind:value={country}
            options={countryOptions}
            searchable
            placeholder="Choose country"
            ariaLabel="Country"
          />
        </div>

        <div>
          <Label>Operator</Label>
          <Select
            bind:value={operator}
            options={operatorOptions}
            placeholder="Any"
            ariaLabel="Operator"
          />
        </div>

        <div>
          <Label>Service</Label>
          <Select
            bind:value={product}
            options={productOptions}
            searchable
            placeholder="Choose service"
            ariaLabel="Service"
          />
        </div>

        {#if selectedProduct}
          <p class="text-[12px] text-mute">
            Approx. {formatMoney(selectedProduct.price)}
            {#if selectedProduct.qty > 0}
              · {selectedProduct.qty} available
            {/if}
          </p>
        {/if}

        {#if !quota?.canBrowse}
          <Button block on:click={openUpgrade}>Upgrade to Premium</Button>
        {:else}
          <Button block disabled={!canBuy} on:click={buyNumber}>
            <IconPlus size={16} stroke={1.9} />
            {buyLabel}
          </Button>
        {/if}
        <p class="text-[11px] text-mute">
          Premium includes 1 number / month. Extra credits are used after monthly quota.
        </p>
      </section>

      <div>
        <p class="px-2 pb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-mute-2">
          Recent
        </p>
        {#if orders.length}
          <ul class="grid gap-1">
            {#each orders as item (item.id)}
              <li>
                <button
                  type="button"
                  class="w-full rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors duration-150 {String(
                    item.id
                  ) === String(selected?.id)
                    ? 'bg-[var(--color-paper-3)]'
                    : 'hover:bg-[var(--color-paper-2)]'}"
                  on:click={() => {
                    selectedId = String(item.id);
                    void checkOrder(item.id, { silent: true });
                  }}
                >
                  <span class="flex items-center gap-1.5">
                    <IconPhone size={14} stroke={1.7} class="shrink-0 text-mute" />
                    <span class="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">
                      {item.phone || `Order ${item.id}`}
                    </span>
                  </span>
                  <span class="mt-1 flex flex-wrap items-center gap-1.5">
                    <Badge tone={statusTone(orderStatus(item))}>
                      {formatStatus(orderStatus(item))}
                    </Badge>
                    <span class="text-[11px] text-mute">{productLabel(item.product)}</span>
                    {#if item.latestCode}
                      <span class="text-[11px] text-mute">Code {item.latestCode}</span>
                    {/if}
                  </span>
                </button>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="px-2 py-6 text-[13px] text-mute">No burner numbers yet.</p>
        {/if}
      </div>
    </aside>

    <div class="min-h-0 flex-1 overflow-y-auto px-5 py-5">
      {#if selected}
        <div class="mx-auto grid max-w-3xl gap-4">
          <div
            class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5"
          >
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div class="flex items-center gap-2 text-mute">
                  <IconFlame size={16} stroke={1.7} />
                  <span class="text-[12px] uppercase tracking-[0.08em]">Active line</span>
                </div>
                <p class="mt-2 text-[28px] font-semibold tracking-[-0.04em] text-ink">
                  {selected.phone || 'Waiting for assignment…'}
                </p>
                <p class="mt-1 text-[13px] text-mute">
                  {productLabel(selected.product)}
                  {#if selected.country}
                    · {productLabel(selected.country)}
                  {/if}
                  {#if selected.price != null}
                    · {formatMoney(selected.price)}
                  {/if}
                </p>
                <div class="mt-2 flex flex-wrap items-center gap-2">
                  <Badge tone={statusTone(displaySelectedStatus)}>{formatStatus(displaySelectedStatus)}</Badge>
                  {#if expiresInSeconds != null && !isTerminalStatus(selectedStatus)}
                    <span class="text-[12px] {expiresInSeconds <= 300 ? 'text-warn' : 'text-mute'}">
                      {selectedExpired ? 'Expired' : `Expires in ${formatCountdown(expiresInSeconds)}`}
                    </span>
                  {:else if selected.expires && !isTerminalStatus(selectedStatus)}
                    <span class="text-[12px] text-mute">Expires {selected.expires}</span>
                  {/if}
                </div>
              </div>
              <div class="flex flex-wrap gap-2">
                <CopyButton value={selected.phone || ''} label="Copy number" />
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busy || buying}
                  on:click={() => checkOrder(selected.id)}
                >
                  <IconRefresh size={15} stroke={1.7} />
                  Check SMS
                </Button>
                {#if canCancelSelected}
                  <Button
                    variant="danger"
                    size="sm"
                    disabled={busy || buying}
                    on:click={() => cancelOrder(selected.id)}
                  >
                    <IconX size={15} stroke={1.7} />
                    Cancel
                  </Button>
                {:else}
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy || buying}
                    on:click={() => forgetOrder(selected.id)}
                  >
                    <IconTrash size={15} stroke={1.7} />
                    Remove
                  </Button>
                {/if}
              </div>
            </div>

            {#if selected.sms?.length}
              <div
                class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--color-ok)_35%,var(--color-line))] bg-[color-mix(in_oklab,var(--color-ok)_9%,var(--color-paper-2))] px-4 py-3 {successOrderId === String(selected.id) ? 'sms-arrived' : ''}"
                aria-live="polite"
              >
                <div>
                  <p class="text-[11px] font-medium uppercase tracking-[0.08em] text-mute-2">
                    SMS received
                  </p>
                  {#if selected.latestCode}
                    <p class="mt-1 font-mono text-[22px] tracking-[0.18em] text-ink">
                      {selected.latestCode}
                    </p>
                  {:else}
                    <p class="mt-1 text-[13px] text-ink-2">The message is ready in your inbox.</p>
                  {/if}
                </div>
                <div class="flex flex-wrap gap-2">
                  {#if selected.latestCode}
                    <CopyButton value={selected.latestCode} label="Copy code" />
                  {/if}
                  {#if selectedStatus !== 'FINISHED'}
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busy || buying}
                      on:click={() => finishOrder(selected.id)}
                    >
                      Mark finished
                    </Button>
                  {/if}
                </div>
              </div>
            {:else if waitingForSms}
              <div
                class="mt-4 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-warn)_10%,transparent)] px-4 py-3"
              >
                <p class="text-[13px] font-medium text-ink">Waiting for SMS</p>
                <p class="mt-1 text-[12px] text-mute">We’ll check automatically. You can also check now.</p>
              </div>
            {/if}
          </div>

          <div>
            <div class="mb-2 flex items-center justify-between gap-2">
              <h2 class="text-[14px] font-medium text-ink">Inbox</h2>
              <Button
                variant="ghost"
                size="sm"
                disabled={busy || buying}
                on:click={() => checkOrder(selected.id)}
              >
                <IconMessage size={15} stroke={1.7} />
                Pull SMS
              </Button>
            </div>
            {#if selected.sms?.length}
              <ul class="grid gap-2">
                {#each selected.sms as msg, index (`${selected.id}-${index}-${msg.code || ''}-${msg.createdAt || ''}`)}
                  <li
                    class="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-3"
                  >
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <span class="text-[13px] font-medium text-ink">{msg.sender || 'SMS'}</span>
                      <span class="text-[11px] text-mute">{formatTime(msg.createdAt)}</span>
                    </div>
                    <p class="mt-1.5 text-[13px] leading-relaxed text-ink-2">
                      {msg.text || 'No message text.'}
                    </p>
                    {#if msg.code}
                      <div class="mt-2 flex items-center gap-2">
                        <span
                          class="rounded-[var(--radius-sm)] bg-[var(--color-paper-3)] px-2.5 py-1 font-mono text-[15px] tracking-[0.18em] text-ink"
                          >{msg.code}</span
                        >
                        <CopyButton value={msg.code} label="Copy code" />
                      </div>
                    {/if}
                  </li>
                {/each}
              </ul>
            {:else}
              <EmptyState
                title={selectedExpired ? 'Expired' : isTerminalStatus(selectedStatus) ? formatStatus(selectedStatus) : 'Waiting for SMS'}
                body={waitingForSms
                  ? 'We’ll check automatically. Tap Pull SMS anytime.'
                  : selectedExpired
                    ? 'This activation expired before an SMS arrived.'
                    : 'No SMS on this order.'}
              >
                <svelte:fragment slot="icon"><IconMessage size={20} stroke={1.6} /></svelte:fragment>
              </EmptyState>
            {/if}
          </div>
        </div>
      {:else}
        <EmptyState
          title={!quota?.canBrowse ? 'Premium feature' : 'Get a burner number'}
          body={!quota?.canBrowse
            ? 'Upgrade to Premium to unlock 1 disposable SMS number each month.'
            : quota?.canBuy
              ? 'Choose a country and service, then buy a disposable number to receive verification texts.'
              : 'You’ve used this month’s burner number and extra credits. Come back next month for another.'}
        >
          <svelte:fragment slot="icon"><IconPhone size={20} stroke={1.6} /></svelte:fragment>
          {#if !quota?.canBrowse}
            <Button on:click={openUpgrade}>Upgrade to Premium</Button>
          {:else if quota?.canBuy}
            <Button disabled={!canBuy} on:click={buyNumber}>
              <IconPlus size={16} stroke={1.9} />
              Buy number
            </Button>
          {/if}
        </EmptyState>
      {/if}
    </div>
  </div>
</AppShell>

<PaywallDialog
  bind:open={paywallOpen}
  reason="Unlock real burner numbers with Premium."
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
  .sms-arrived {
    animation: sms-arrived 520ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  @keyframes sms-arrived {
    0% {
      transform: scale(0.985);
      box-shadow: 0 0 0 0 color-mix(in oklab, var(--color-ok) 34%, transparent);
    }
    55% {
      transform: scale(1);
      box-shadow: 0 0 0 5px color-mix(in oklab, var(--color-ok) 12%, transparent);
    }
    100% {
      box-shadow: 0 0 0 0 transparent;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .sms-arrived {
      animation: none;
    }
  }
</style>
