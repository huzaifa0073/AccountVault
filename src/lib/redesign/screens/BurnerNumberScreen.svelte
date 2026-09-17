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
  const MAX_RECEIVED_EMPTY_POLLS = 8;

  const vault = getVaultContext();
  const { state } = vault;

  let sidebarOpen = false;
  let paywallOpen = false;
  let importOpen = false;
  let toast = '';
  let busy = false;
  let buying = false;
  let error = '';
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
  let productsTimer;
  let lastProductQuery = '';
  let bootstrapped = false;
  let receivedEmptyAttempts = {};
  let checkingOrderIds = new Set();
  let successOrderId = '';
  let successTimer;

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
  $: selected = orders.find((n) => String(n.id) === String(selectedId)) || orders[0] || null;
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
  $: receivedWithoutSms =
    String(selected?.status || '').toUpperCase() === 'RECEIVED' && !hasSelectedSms;
  $: selectedRetrievalAttempts = Number(receivedEmptyAttempts[String(selected?.id)] || 0);
  $: retrievalFailed =
    receivedWithoutSms && selectedRetrievalAttempts >= MAX_RECEIVED_EMPTY_POLLS;
  $: waitingForSms =
    Boolean(selected?.id) &&
    !hasSelectedSms &&
    (!isTerminalStatus(selected?.status) || receivedWithoutSms) &&
    !retrievalFailed;
  $: canCancelSelected =
    Boolean(selected?.id) &&
    !isTerminalStatus(selected?.status) &&
    String(selected?.status || '').toUpperCase() !== 'RECEIVED';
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
    return () => stopPolling();
  });

  onDestroy(() => {
    stopPolling();
    if (productsTimer) window.clearTimeout(productsTimer);
    if (successTimer) window.clearTimeout(successTimer);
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

  function isTerminalStatus(status) {
    return ['CANCELED', 'CANCELLED', 'TIMEOUT', 'BANNED', 'FINISHED'].includes(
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
    return String(status || 'PENDING')
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }

  function statusTone(status) {
    const value = String(status || '').toUpperCase();
    if (value === 'RECEIVED' || value === 'FINISHED') return 'ok';
    if (value === 'CANCELED' || value === 'CANCELLED' || value === 'TIMEOUT' || value === 'BANNED') {
      return 'danger';
    }
    return 'neutral';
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
      messagePending:
        String(nextOrder.status || previous?.status || '').toUpperCase() === 'RECEIVED' &&
        sms.length === 0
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
    const response = await fetch('/api/phone/burner', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, ...credentials, ...payload })
    });
    const data = await response.json().catch(() => ({}));
    applyQuota(data);
    if (!response.ok) {
      if (data.code === 'premium_required') paywallOpen = true;
      const nextError = new Error(data.error || 'Burner numbers are unavailable.');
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
    error = '';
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
      if (selected?.id) await checkOrder(selected.id, { silent: true });
    } catch (err) {
      if (err.code === 'premium_required') {
        error = '';
        return;
      }
      error = err.message || 'Could not load burner numbers.';
    } finally {
      busy = false;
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
      error = err.message || 'Could not load services for that country.';
    }
  }

  async function refreshQuota() {
    busy = true;
    error = '';
    try {
      await burnerApi('quota');
      if (selected?.id && quota?.canBrowse) await checkOrder(selected.id, { silent: true });
      flash('Quota refreshed');
    } catch (err) {
      if (err.code === 'premium_required') {
        error = '';
        return;
      }
      error = err.message || 'Could not refresh quota.';
    } finally {
      busy = false;
    }
  }

  async function buyNumber() {
    if (!quota?.canBrowse) {
      openUpgrade();
      return;
    }
    if (!canBuy) {
      error = quota?.reason || 'Monthly burner quota reached.';
      return;
    }
    if (!country || !operator || !product || buying) return;
    buying = true;
    error = '';
    try {
      const data = await burnerApi('buy', { country, operator, product });
      upsertOrder(data.order);
      flash(data.warning || 'Number purchased');
    } catch (err) {
      error = err.message || 'Could not buy a number.';
    } finally {
      buying = false;
    }
  }

  async function checkOrder(orderId, { silent = false } = {}) {
    if (!orderId) return;
    const id = String(orderId);
    if (checkingOrderIds.has(id)) return;
    checkingOrderIds.add(id);
    if (!silent) {
      busy = true;
      error = '';
    }
    try {
      const data = await burnerApi('check', { id: orderId });
      if (data.order) {
        const previous = orders.find((row) => String(row.id) === id);
        const hadSms = Boolean(previous?.sms?.length);
        const receivedEmpty =
          String(data.order.status || '').toUpperCase() === 'RECEIVED' &&
          !data.order.sms?.length;
        if (receivedEmpty) {
          receivedEmptyAttempts = {
            ...receivedEmptyAttempts,
            [id]: Number(receivedEmptyAttempts[id] || 0) + 1
          };
        } else if (receivedEmptyAttempts[id]) {
          const nextAttempts = { ...receivedEmptyAttempts };
          delete nextAttempts[id];
          receivedEmptyAttempts = nextAttempts;
        }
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
      if (!silent) error = err.message || 'Could not check order status.';
    } finally {
      checkingOrderIds.delete(id);
      if (!silent) busy = false;
    }
  }

  function retryMessage(orderId) {
    const id = String(orderId || '');
    if (!id) return;
    receivedEmptyAttempts = { ...receivedEmptyAttempts, [id]: 0 };
    void checkOrder(id);
  }

  async function cancelOrder(orderId) {
    if (!orderId) return;
    busy = true;
    error = '';
    try {
      const data = await burnerApi('cancel', { id: orderId });
      if (data.order) upsertOrder(data.order);
      flash('Order canceled');
    } catch (err) {
      error = err.message || 'Could not cancel this number.';
    } finally {
      busy = false;
    }
  }

  async function finishOrder(orderId) {
    if (!orderId) return;
    busy = true;
    error = '';
    try {
      const data = await burnerApi('finish', { id: orderId });
      if (data.order) upsertOrder(data.order);
      flash('Order finished');
    } catch (err) {
      error = err.message || 'Could not finish this order.';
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
    class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-4"
  >
    <div class="flex min-w-0 items-center gap-2">
      <IconButton label="Open menu" class="lg:hidden" on:click={() => (sidebarOpen = true)}>
        <IconMenu2 size={18} stroke={1.7} />
      </IconButton>
      <div class="min-w-0">
        <h1 class="truncate text-[20px] font-semibold tracking-[-0.03em] text-ink">Burner number</h1>
        <p class="truncate text-[13px] text-mute">
          Premium includes 1 disposable number per month for SMS verification.
        </p>
      </div>
    </div>
    <div class="flex flex-wrap items-center gap-2">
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
        <IconRefresh size={16} stroke={1.7} />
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
      class="border-b border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-warn)_10%,transparent)] px-5 py-2 text-[12px] text-ink-2"
    >
      Burner numbers are a Premium perk — 1 number each calendar month.
      <button type="button" class="ml-1 font-medium text-ink underline" on:click={openUpgrade}>
        Upgrade
      </button>
    </div>
  {:else if quota && monthlyRemaining <= 0 && extraCredits <= 0}
    <div
      class="border-b border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-warn)_10%,transparent)] px-5 py-2 text-[12px] text-ink-2"
    >
      You’ve used your monthly quota and extra credits. Quota resets next month.
    </div>
  {:else if quota && monthlyRemaining <= 0 && extraCredits > 0}
    <div
      class="border-b border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-ok)_10%,transparent)] px-5 py-2 text-[12px] text-ink-2"
    >
      Monthly quota used. Extra credits will be spent for the next number.
    </div>
  {/if}

  {#if error}
    <div
      class="border-b border-[color-mix(in_oklab,var(--color-danger)_35%,var(--color-line))] bg-[color-mix(in_oklab,var(--color-danger)_10%,transparent)] px-5 py-2 text-[12px] text-danger"
      role="alert"
    >
      {error}
    </div>
  {/if}

  <div class="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[300px_minmax(0,1fr)]">
    <aside
      class="flex min-h-0 flex-col gap-4 overflow-y-auto border-r border-[var(--color-line)] bg-[var(--color-paper)] p-3 max-lg:border-b"
    >
      <section class="grid gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-3">
        <p class="text-[11px] font-medium uppercase tracking-[0.08em] text-mute-2">Buy a number</p>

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
                    <Badge tone={statusTone(item.status)}>{formatStatus(item.status)}</Badge>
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
                  <Badge tone={statusTone(selected.status)}>{formatStatus(selected.status)}</Badge>
                  {#if selected.expires}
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
                  {#if String(selected.status || '').toUpperCase() !== 'FINISHED'}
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
            {:else if receivedWithoutSms}
              <div
                class="mt-4 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-warn)_10%,transparent)] px-4 py-3"
                aria-live="polite"
              >
                {#if retrievalFailed}
                  <p class="text-[13px] font-medium text-ink">
                    SMS was reported as received, but the message could not be retrieved.
                  </p>
                  <Button class="mt-3" variant="secondary" size="sm" on:click={() => retryMessage(selected.id)}>
                    <IconRefresh size={15} stroke={1.7} />
                    Try again
                  </Button>
                {:else}
                  <p class="text-[13px] font-medium text-ink">SMS received — retrieving message…</p>
                  <p class="mt-1 text-[12px] text-mute">Keeping this page open will retry automatically.</p>
                {/if}
              </div>
            {:else if waitingForSms}
              <div
                class="mt-4 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-warn)_10%,transparent)] px-4 py-3"
              >
                <p class="text-[13px] font-medium text-ink">Waiting for SMS</p>
                <p class="mt-1 text-[12px] text-mute">Polling automatically…</p>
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
            {:else if receivedWithoutSms}
              <EmptyState
                title={retrievalFailed ? 'Message retrieval needs another try' : 'SMS received'}
                body={retrievalFailed
                  ? 'The provider reported the SMS, but did not return its message yet.'
                  : 'Retrieving the message now…'}
              >
                <svelte:fragment slot="icon"><IconMessage size={20} stroke={1.6} /></svelte:fragment>
                {#if retrievalFailed}
                  <Button variant="secondary" size="sm" on:click={() => retryMessage(selected.id)}>
                    <IconRefresh size={15} stroke={1.7} />
                    Try again
                  </Button>
                {/if}
              </EmptyState>
            {:else}
              <EmptyState
                title="Waiting for SMS"
                body={waitingForSms
                  ? 'Polling automatically… Tap Pull SMS anytime.'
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
