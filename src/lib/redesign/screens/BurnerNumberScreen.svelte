<script>
  import { onDestroy, onMount, tick } from 'svelte';
  import { getVaultContext } from '$lib/vault-context.js';
  import AppShell from '../components/AppShell.svelte';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import CopyButton from '../components/CopyButton.svelte';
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
  /** A hung provider call must not leave the page on "Loading…" forever. */
  const BURNER_REQUEST_TIMEOUT_MS = 25000;

  const vault = getVaultContext();
  const { state } = vault;

  let sidebarOpen = false;
  let paywallOpen = false;
  let importOpen = false;
  let toast = '';
  /** @type {'ok' | 'info' | 'danger'} */
  let toastTone = 'ok';
  let toastTimer;
  let confirmCancelId = '';
  let confirmCancelTimer;
  let lastCloseCheckAt = 0;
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
  /** Set when the first load (allowance + countries) failed, so the page can say so. */
  let loadFailed = false;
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
  // Only say "Quota used" once the server has actually returned the allowance.
  $: buyLabel = buying
    ? 'Buying…'
    : quota == null
      ? loadFailed
        ? 'Unavailable'
        : 'Loading…'
      : quota.canBuy
        ? 'Buy number'
        : 'Quota used';
  $: quotaNote =
    quota == null
      ? loadFailed
        ? 'Couldn’t load your allowance. Tap Refresh to try again.'
        : 'Loading your allowance…'
      : !quota.canBrowse
        ? 'Premium includes 1 number each month.'
        : monthlyRemaining > 0
          ? 'Your monthly allowance is used first, then extra credits.'
          : extraCredits > 0
            ? 'Your next number uses 1 extra credit.'
            : 'No credits left. Your monthly allowance resets next month.';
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
  // The timer ran out with no code, but 5sim hasn't closed the number yet.
  // Closing it is what triggers the refund, so the screen keeps asking briefly.
  $: selectedExpiresAt = selected?.expires ? new Date(selected.expires).getTime() : NaN;
  $: awaitingClose =
    Boolean(selected?.id) &&
    selectedExpired &&
    !hasSelectedSms &&
    !isTerminalStatus(selectedStatus) &&
    Number.isFinite(selectedExpiresAt) &&
    countdownNow - selectedExpiresAt < 5 * 60_000;
  // A code has arrived and the number is still open: it can be finished, not canceled.
  $: codeActive = hasSelectedSms && !isTerminalStatus(selectedStatus) && !selectedExpired;
  // 5sim refuses to cancel a number once a code has arrived.
  $: canCancelSelected =
    Boolean(selected?.id) &&
    !hasSelectedSms &&
    !isTerminalStatus(selectedStatus) &&
    !selectedExpired;
  // Canceling can't be undone, so Cancel asks once. The question goes away if
  // the user switches numbers or a code arrives while it's open.
  $: confirmingCancel = Boolean(confirmCancelId) && confirmCancelId === String(selected?.id || '') && canCancelSelected;
  $: cancelRefundNote =
    selected?.spendSource === 'credit'
      ? 'You’ll get your credit back.'
      : selected?.spendSource === 'quota'
        ? 'You’ll get your monthly number back.'
        : 'You’ll get a refund.';
  $: productQuery = `${country}::${operator}`;
  $: if (bootstrapped && productQuery && productQuery !== lastProductQuery) {
    lastProductQuery = productQuery;
    scheduleProductsReload();
  }

  onMount(() => {
    const saved = readToolStore(STORE_KEY, { orders: [] });
    orders = Array.isArray(saved.orders) ? saved.orders.filter((row) => row?.id) : [];
    const activeOrder = orders.find((order) => !isTerminalStatus(orderStatus(order)) && secondsUntilExpiration(order.expires, Date.now()) !== 0);
    if (activeOrder) selectedId = String(activeOrder.id);
    startSession();
    pollTimer = window.setInterval(() => {
      if (document.hidden || checkingOrderIds.size) return;
      if (waitingForSms && selected?.id && quota?.canBrowse) {
        void checkOrder(selected.id, { silent: true });
      } else if (awaitingClose && selected?.id && Date.now() - lastCloseCheckAt >= 15000) {
        // 5sim closes an expired number shortly after the timer ends. Keep
        // asking for a few minutes so the refund shows up without a reload.
        lastCloseCheckAt = Date.now();
        void checkOrder(selected.id, { silent: true });
      }
    }, 8000);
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
    if (toastTimer) window.clearTimeout(toastTimer);
    if (confirmCancelTimer) window.clearTimeout(confirmCancelTimer);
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

  /** @param {string} message @param {'ok' | 'info' | 'danger'} [tone] */
  function flash(message, tone = 'ok') {
    toast = message;
    toastTone = tone;
    if (toastTimer) window.clearTimeout(toastTimer);
    // Longer messages stay up long enough to read.
    toastTimer = window.setTimeout(() => (toast = ''), Math.min(6000, 2000 + message.length * 35));
  }

  function cancelMessage(refund) {
    if (refund?.refunded) {
      return refund.source === 'credit'
        ? 'Number canceled. Your credit was returned.'
        : 'Number canceled. Your monthly number was returned.';
    }
    if (refund?.pending) return 'Number canceled. Tap Refresh in a minute to see your balance.';
    return 'Number canceled.';
  }

  function refundedSentence(source) {
    return source === 'credit' ? 'Your credit was returned.' : 'Your monthly number was returned.';
  }

  /** Remembers the refund on the saved number so its panel can say so later. */
  function markRefunded(orderId, source) {
    const id = String(orderId);
    if (!orders.some((row) => String(row.id) === id)) return;
    orders = orders.map((row) => (String(row.id) === id ? { ...row, refundedTo: source || 'quota' } : row));
    persist();
  }

  /** Refunds the server made for numbers that closed while the page was away. */
  function announceCatchUpRefunds(refunds) {
    for (const refund of refunds) markRefunded(refund.orderId, refund.source);
    flash(
      refunds.length === 1
        ? `A number closed without a code. ${refundedSentence(refunds[0].source)}`
        : `${refunds.length} numbers closed without a code, so they were refunded.`
    );
  }

  /** What a manual check found when no new message arrived. */
  function noNewMessage(order) {
    if (order?.sms?.length) return 'No new messages.';
    const status = orderStatus(order);
    if (isTerminalStatus(status)) return 'No code arrived on this number.';
    return 'No code yet. We’ll keep checking automatically.';
  }

  async function copyToClipboard(text, type, id) {
    if (!text) return;
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(text);
    } catch {
      flash('Couldn’t copy. Please select and copy the text.', 'danger');
      return;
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
    if (value === 'CANCELED' || value === 'CANCELLED' || value === 'BANNED') {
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
    const fallback = action === 'check' ? 'Couldn’t check for a code right now. Try again.'
      : action === 'cancel' ? 'Couldn’t cancel this number. Try again.'
      : ['buy', 'products', 'bootstrap'].includes(action) ? 'New numbers are temporarily unavailable. Try again.'
      : 'Couldn’t refresh this information. Try again.';
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), BURNER_REQUEST_TIMEOUT_MS) : null;
    let response;
    let data;
    try {
      response = await fetch('/api/phone/burner', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, ...credentials, ...payload }),
        ...(controller ? { signal: controller.signal } : {})
      });
      data = await response.json().catch(() => null);
    } catch {
      throw new Error(fallback);
    } finally {
      if (timer) clearTimeout(timer);
    }
    // A non-JSON reply (HTML error page, proxy page) is a failure even on 200.
    if (!data || typeof data !== 'object') {
      if (response.ok) throw new Error(fallback);
      data = {};
    }
    applyQuota(data);
    if (!response.ok) {
      if (data.code === 'premium_required') paywallOpen = true;
      const nextError = new Error(data.error || fallback);
      nextError.code = data.code || '';
      nextError.order = data.order || null;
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
    loadFailed = false;
    try {
      const data = await burnerApi('bootstrap', { country, operator });
      if (data.refunds?.length) announceCatchUpRefunds(data.refunds);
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
      loadFailed = true;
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
    // If the first load never finished, Refresh retries all of it (allowance + countries).
    if (!bootstrapped && (loadFailed || quota == null)) {
      await startSession();
      return;
    }
    busy = true;
    error = '';
    try {
      const data = await burnerApi('quota');
      if (data.refunds?.length) announceCatchUpRefunds(data.refunds);
      else flash('Balance updated');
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
      flash(data.warning || `Number ready. Enter it on ${productLabel(data.order?.product || product)} to get your code.`);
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
        const previousCount = previous?.sms?.length || 0;
        upsertOrder(data.order);
        const count = data.order.sms?.length || 0;
        if (data.refund?.refunded) {
          markRefunded(id, data.refund.source);
          flash(`This number closed without a code. ${refundedSentence(data.refund.source)}`);
        } else if (count > previousCount) {
          if (!previousCount) {
            successOrderId = id;
            if (successTimer) window.clearTimeout(successTimer);
            successTimer = window.setTimeout(() => (successOrderId = ''), 1800);
          }
          flash(previousCount ? 'New message received' : 'Code received');
        } else if (!silent) {
          flash(noNewMessage(orders.find((row) => String(row.id) === id)), 'info');
        }
      }
    } catch (err) {
      if (String(selectedId) === id) smsFetchError = err.message || 'Couldn’t check for a code. Try again.';
    } finally {
      checkingOrderIds.delete(id);
      if (!silent) busy = false;
    }
  }

  async function askToCancel(orderId) {
    activationError = '';
    confirmCancelId = String(orderId);
    if (confirmCancelTimer) window.clearTimeout(confirmCancelTimer);
    // Unanswered, the question goes away on its own.
    confirmCancelTimer = window.setTimeout(() => (confirmCancelId = ''), 8000);
    // The Cancel button is gone now; put focus on the safe choice.
    await tick();
    /** @type {HTMLButtonElement | null} */ (document.querySelector('.cancel-confirm .number-actions button:last-of-type'))?.focus();
  }

  function keepNumber() {
    confirmCancelId = '';
    if (confirmCancelTimer) window.clearTimeout(confirmCancelTimer);
  }

  async function cancelOrder(orderId) {
    if (!orderId) return;
    keepNumber();
    busy = true;
    activationError = '';
    try {
      const data = await burnerApi('cancel', { id: orderId });
      if (data.order) {
        upsertOrder(data.order);
        if (['CANCELED', 'CANCELLED'].includes(data.order.status)) selectedId = '';
      }
      smsFetchError = '';
      if (data.refund?.refunded) markRefunded(orderId, data.refund.source);
      flash(cancelMessage(data.refund));
    } catch (err) {
      // The number changed on 5sim's side (a code arrived, or it closed).
      // Show its real state instead of an error.
      if (err.code === 'order_has_sms' || err.code === 'order_closed') {
        if (err.order) upsertOrder(err.order);
        else void checkOrder(orderId, { silent: true });
        flash(err.message, 'info');
      } else {
        activationError = err.message || 'Couldn’t cancel this number. Try again.';
      }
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
      flash('Marked as finished. This number won’t get more texts.');
    } catch (err) {
      if (err.code === 'order_no_sms' || err.code === 'order_closed') {
        void checkOrder(orderId, { silent: true });
        flash(err.message, 'info');
      } else {
        activationError = err.message || 'Couldn’t finish this number. Try again.';
      }
    } finally {
      busy = false;
    }
  }

  function forgetOrder(orderId) {
    orders = orders.filter((row) => String(row.id) !== String(orderId));
    if (String(selectedId) === String(orderId)) selectedId = orders[0] ? String(orders[0].id) : '';
    persist();
    flash('Removed from your list');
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
  <header class="burner-header">
    <IconButton label="Open menu" class="lg:hidden" on:click={() => (sidebarOpen = true)}>
      <IconMenu2 size={20} stroke={1.8} />
    </IconButton>
    <div><h1>Burner number</h1><p>Disposable numbers for SMS verification</p></div>
  </header>

  <div class="burner-scroll" inert={sidebarOpen}>
    <div class="burner-content">
      <div class="quota-bar" aria-label="Burner balance">
        <div class="balances">
          <span>Monthly <strong>{quota == null ? '—' : `${monthlyRemaining}/${monthlyLimit}`}</strong></span>
          <span>Credits <strong>{quota == null ? '—' : extraCredits}</strong></span>
        </div>
        <Button variant="ghost" size="sm" disabled={busy || buying} on:click={refreshQuota}>
          <IconRefresh size={16} stroke={1.7} /> Refresh
        </Button>
      </div>
      {#if error}<p class="inline-error" role="alert">{error}</p>{/if}

      <div class="burner-grid" class:has-selection={Boolean(selected)}>
        {#if selected}
          <section class="number-panel" aria-label="Selected burner number">
            <div class="panel-eyebrow">
              <span><IconPhone size={16} stroke={1.7} />{canCancelSelected || codeActive ? 'Active number' : 'Number details'}</span>
              <Badge tone={statusTone(displaySelectedStatus)}>{formatStatus(displaySelectedStatus)}</Badge>
            </div>
            <div class="phone-row">
              <h2>{selected.phone || 'Assigning number…'}</h2>
              <button class="copy-action" type="button" aria-label="Copy number" on:click={() => copyToClipboard(selected.phone, 'phone', selected.id)}>
                {#if copiedPhoneId === String(selected.id)}<IconCheck size={18} />{:else}<IconCopy size={18} />{/if}
                <span>{copiedPhoneId === String(selected.id) ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div class="number-meta">
              <p>{productLabel(selected.product)}{#if selected.country} · {productLabel(selected.country)}{/if}</p>
              {#if expiresInSeconds != null && !isTerminalStatus(selectedStatus)}
                <span class="countdown" class:soon={expiresInSeconds <= 300} class:urgent={expiresInSeconds <= 60}>
                  <IconClock size={15} /> <strong>{formatCountdown(expiresInSeconds)}</strong> remaining
                </span>
              {/if}
            </div>

            <div class="sms-panel" class:sms-arrived={successOrderId === String(selected.id)} class:received={hasSelectedSms}>
              {#if hasSelectedSms}
                <div class="sms-title"><IconCheck size={18} /><h3>SMS received</h3></div>
                {#if selected.latestCode}
                  <p class="code-label">Verification code</p>
                  <button class="verification-code" type="button" aria-label="Copy verification code" on:click={() => copyToClipboard(selected.latestCode, 'code', selected.id)}>
                    <strong>{selected.latestCode}</strong>
                    <span>{#if copiedCodeId === String(selected.id)}<IconCheck size={18} /> Copied{:else}<IconCopy size={18} /> Copy{/if}</span>
                  </button>
                {/if}
                <ul class="sms-messages">
                  {#each selected.sms as msg, index (`${selected.id}-${index}-${msg.createdAt || ''}`)}
                    <li>
                      <div class="message-meta"><strong>{msg.sender || 'Message'}</strong><time>{formatTime(msg.createdAt)}</time></div>
                      <p>{msg.text || msg.code || 'No message text.'}</p>
                      {#if msg.code && msg.code !== selected.latestCode}<CopyButton value={msg.code} label={`Copy code ${msg.code}`} />{/if}
                    </li>
                  {/each}
                </ul>
              {:else if smsFetchError}
                <div class="sms-title error-tone"><IconMessage size={20} /><h3>Couldn’t check SMS right now.</h3></div>
                <p>Your number is still selected. Try checking again.</p>
              {:else if waitingForSms}
                <div class="sms-title"><span class="waiting-dot"></span><h3>Waiting for SMS</h3></div>
                <p>We’re checking automatically. Your code will appear here.</p>
              {:else}
                <div class="sms-title"><IconMessage size={20} /><h3>{selectedExpired ? 'Number expired' : formatStatus(selectedStatus)}</h3></div>
                <p>
                  No code arrived on this number.
                  {#if selected.refundedTo}{refundedSentence(selected.refundedTo)}{:else if awaitingClose}You’ll get it back automatically once it closes.{/if}
                </p>
              {/if}
            </div>
            {#if hasSelectedSms && smsFetchError}<p class="inline-error" role="alert">Couldn’t check for new messages. Your saved code is still here.</p>{/if}
            {#if activationError}<p class="inline-error" role="alert">{activationError}</p>{/if}
            {#if codeActive}<p class="action-note">A code arrived, so this number can’t be canceled. It closes by itself when the timer runs out.</p>{/if}
            {#if confirmingCancel}
              <div class="cancel-confirm" role="group" aria-labelledby="cancel-confirm-title">
                <p><strong id="cancel-confirm-title">Cancel this number?</strong> It stops working right away. {cancelRefundNote}</p>
                <!-- "Keep it" sits where Cancel was, so a double-click can't cancel by accident. -->
                <div class="number-actions">
                  <Button variant="danger" disabled={busy || buying} on:click={() => cancelOrder(selected.id)}><IconX size={16} />Yes, cancel</Button>
                  <Button variant="secondary" disabled={busy || buying} on:click={keepNumber}>Keep it</Button>
                </div>
              </div>
            {:else}
            <div class="number-actions">
              <Button variant={hasSelectedSms ? 'secondary' : 'primary'} disabled={busy || buying} on:click={() => checkOrder(selected.id)}>
                <IconRefresh size={16} />{busy ? 'Checking…' : smsFetchError ? 'Try again' : hasSelectedSms ? 'Check for more' : 'Check now'}
              </Button>
              {#if canCancelSelected}
                <Button variant="secondary" disabled={busy || buying} on:click={() => askToCancel(selected.id)}><IconX size={16} />Cancel</Button>
              {:else if !codeActive}
                <Button variant="ghost" disabled={busy || buying} on:click={() => forgetOrder(selected.id)}><IconTrash size={16} />Remove</Button>
              {/if}
              {#if codeActive}
                <Button variant="ghost" disabled={busy || buying} on:click={() => finishOrder(selected.id)}>Mark finished</Button>
              {/if}
            </div>
            {/if}
          </section>
        {/if}

        <section class="recent-panel" aria-label="Recent numbers">
          <div class="section-heading"><h2>Recent numbers</h2><span>{orders.length}</span></div>
          {#if orders.length}
            <ul class="recent-list">
              {#each orders as item (item.id)}
                {@const status = orderStatus(item)}
                {@const remaining = secondsUntilExpiration(item.expires, countdownNow)}
                <li>
                  <button type="button" class:selected={String(item.id) === String(selectedId)} aria-pressed={String(item.id) === String(selectedId)} on:click={() => { selectedId = String(item.id); smsFetchError = ''; activationError = ''; void checkOrder(item.id, { silent: true }); }}>
                    <span class="recent-identity"><strong>{item.phone || `Order ${item.id}`}</strong><span>{productLabel(item.product)} · {formatStatus(status)}</span></span>
                    <span class="recent-state">{#if item.latestCode}<strong>{item.latestCode}</strong>{:else if remaining > 0 && !isTerminalStatus(status)}{formatCountdown(remaining)}{:else}—{/if}<IconChevronRight size={16} /></span>
                  </button>
                </li>
              {/each}
            </ul>
          {:else}<p class="quiet-empty">Your numbers and messages will appear here.</p>{/if}
        </section>

        <section class="buy-panel" aria-label="Buy a number">
          <div class="section-heading"><h2>{selected ? 'Buy another number' : 'Get a burner number'}</h2><IconPlus size={18} /></div>
          <p class="buy-intro">Choose where and what you need to verify.</p>
          {#if purchaseError}<p class="inline-error" role="alert">{purchaseError}</p>{/if}
          <div class="buy-fields">
            <div><Label>Country</Label><Select bind:value={country} options={countryOptions} searchable placeholder={countryOptions.length ? 'Choose country' : loadFailed ? 'Countries didn’t load' : 'Loading countries…'} ariaLabel="Country" /></div>
            <div><Label>Service</Label><Select bind:value={product} options={productOptions} searchable placeholder="Choose service" ariaLabel="Service" /></div>
            <button type="button" class="advanced-toggle" aria-expanded={advancedOpen} aria-controls="burner-operator" on:click={() => (advancedOpen = !advancedOpen)}>
              <IconChevronDown size={15} class={advancedOpen ? 'rotate-180' : ''} />Advanced options
            </button>
            {#if advancedOpen}<div id="burner-operator"><Label>Operator</Label><Select bind:value={operator} options={operatorOptions} ariaLabel="Operator" /></div>{/if}
            {#if selectedProduct}<div class="availability"><span>Approx. {formatMoney(selectedProduct.price)}</span><span>{selectedProduct.qty > 0 ? `${selectedProduct.qty.toLocaleString()} available` : 'Availability may vary'}</span></div>{/if}
            {#if quota && !quota.canBrowse}
              <Button block on:click={openUpgrade}>Upgrade to Premium</Button>
            {:else}
              <Button block disabled={!canBuy} on:click={buyNumber}><IconPlus size={16} />{buyLabel}</Button>
            {/if}
          </div>
          <p class="quota-note">{quotaNote}</p>
        </section>
      </div>
    </div>
  </div>
</AppShell>

<PaywallDialog
  bind:open={paywallOpen}
  reason="Unlock real burner numbers with Premium."
  busy={snap.billingBusy}
  message={snap.billingMessage}
  on:close={() => {
    paywallOpen = false;
    vault.closeUpgrade();
  }}
  on:checkout={(e) => vault.beginCheckout('premium', e.detail)}
/>
<ImportVaultDialog bind:open={importOpen} />
<Toast message={toast} tone={toastTone} />


<style>
  .burner-header { display:flex; align-items:center; gap:12px; padding:20px 24px 12px; flex-shrink:0; }
  h1 { font-size:22px; font-weight:650; letter-spacing:-.035em; color:var(--color-ink); }
  .burner-header p, .buy-intro { font-size:13px; color:var(--color-mute); margin-top:3px; }
  .burner-scroll { flex:1; min-height:0; overflow:auto; overscroll-behavior:contain; }
  .burner-content { max-width:1200px; margin:auto; padding:0 24px calc(88px + env(safe-area-inset-bottom)); }
  .quota-bar { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:8px 0 14px; border-bottom:1px solid var(--color-line); margin-bottom:20px; }
  .balances { display:flex; flex-wrap:wrap; gap:20px; color:var(--color-mute); font-size:13px; }
  .balances strong { color:var(--color-ink); margin-left:6px; font-size:15px; font-variant-numeric:tabular-nums; }
  .burner-grid { display:grid; grid-template-columns:minmax(0,1fr) minmax(260px,.65fr); gap:20px; align-items:start; }
  .number-panel, .buy-panel, .recent-panel { min-width:0; border:1px solid var(--color-line); border-radius:var(--radius-lg); background:var(--color-paper); padding:20px; }
  .number-panel { grid-column:1; grid-row:1; }
  .buy-panel { grid-column:2; grid-row:1 / span 2; }
  .recent-panel { grid-column:1; grid-row:2; }
  .burner-grid:not(.has-selection) .buy-panel { grid-column:1; grid-row:1; }
  .burner-grid:not(.has-selection) .recent-panel { grid-column:2; grid-row:1; }
  .panel-eyebrow { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; }
  .panel-eyebrow > span { display:flex; align-items:center; gap:7px; color:var(--color-mute); font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.08em; }
  .phone-row { display:flex; flex-wrap:wrap; align-items:center; gap:8px 16px; margin-top:18px; }
  .phone-row h2 { font-size:clamp(22px,2.6vw,34px); font-weight:650; line-height:1.25; letter-spacing:-.04em; overflow-wrap:anywhere; font-variant-numeric:tabular-nums; color:var(--color-ink); }
  .copy-action { display:flex; align-items:center; justify-content:center; gap:6px; min-height:44px; padding:8px 10px; border-radius:var(--radius-sm); color:var(--color-mute); font-size:12px; }
  .copy-action:hover { background:var(--color-paper-2); color:var(--color-ink); }
  .number-meta { display:flex; flex-wrap:wrap; justify-content:space-between; gap:10px; color:var(--color-mute); font-size:13px; margin:8px 0 20px; }
  .countdown { display:flex; align-items:center; gap:5px; font-size:12px; font-variant-numeric:tabular-nums; }
  .countdown strong { font-size:14px; }
  .countdown.soon { color:var(--color-warn); }
  .countdown.urgent { color:var(--color-danger); }
  .sms-panel { background:var(--color-paper-2); border:1px solid var(--color-line); border-radius:var(--radius-md); padding:20px; }
  .sms-title { display:flex; align-items:center; gap:9px; color:var(--color-ink); }
  .sms-title h3 { font-size:14px; font-weight:600; }
  .sms-panel > p { font-size:13px; color:var(--color-mute); margin-top:8px; line-height:1.6; }
  .waiting-dot { width:8px; height:8px; border-radius:50%; background:var(--color-warn); flex-shrink:0; }
  .received { border-color:color-mix(in oklab,var(--color-ok) 30%,var(--color-line)); }
  .received .sms-title { color:var(--color-ok); }
  .sms-panel > .code-label { margin-top:18px; font-size:11px; }
  .verification-code { display:flex; width:100%; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; text-align:left; padding:8px 0 16px; color:var(--color-ink); }
  .verification-code > strong { font-family:var(--font-mono,monospace); font-size:clamp(26px,3vw,38px); letter-spacing:.1em; overflow-wrap:anywhere; }
  .verification-code > span { display:flex; gap:6px; align-items:center; font-size:12px; min-height:44px; }
  .sms-messages { padding:0; list-style:none; }
  .sms-messages li { border-top:1px solid var(--color-line); padding-top:12px; margin-top:8px; }
  .message-meta { display:flex; flex-wrap:wrap; justify-content:space-between; gap:6px; color:var(--color-mute); font-size:11px; }
  .sms-messages p { font-size:13px; line-height:1.65; overflow-wrap:anywhere; color:var(--color-ink); margin-top:6px; }
  .number-actions { display:flex; flex-wrap:wrap; gap:8px; margin-top:16px; }
  .action-note { font-size:12px; line-height:1.55; color:var(--color-mute); margin-top:12px; }
  .cancel-confirm { margin-top:16px; padding:14px; border:1px solid color-mix(in oklab,var(--color-danger) 35%,var(--color-line)); border-radius:var(--radius-md); background:color-mix(in oklab,var(--color-danger) 6%,var(--color-paper)); }
  .cancel-confirm p { font-size:13px; line-height:1.55; color:var(--color-ink); }
  .cancel-confirm .number-actions { margin-top:12px; }
  .section-heading { display:flex; align-items:center; justify-content:space-between; gap:10px; color:var(--color-mute); font-size:12px; }
  .section-heading h2 { font-size:14px; font-weight:600; color:var(--color-ink); }
  .buy-fields { display:grid; gap:14px; margin-top:20px; }
  .advanced-toggle { display:flex; align-items:center; gap:7px; min-height:44px; text-align:left; color:var(--color-mute); font-size:12px; }
  .availability { display:flex; flex-wrap:wrap; justify-content:space-between; gap:4px 12px; font-size:11px; color:var(--color-mute); }
  .quota-note { font-size:12px; line-height:1.6; color:var(--color-mute); margin-top:12px; }
  .recent-list { list-style:none; padding:0; margin:10px -8px -8px; }
  .recent-list li + li { border-top:1px solid var(--color-line); }
  .recent-list button { display:flex; align-items:center; justify-content:space-between; width:100%; min-height:64px; gap:10px; text-align:left; padding:10px 8px; border-radius:var(--radius-sm); }
  .recent-list button:hover, .recent-list button.selected { background:var(--color-paper-2); }
  .recent-identity { display:grid; gap:3px; min-width:0; font-size:12px; color:var(--color-mute); }
  .recent-identity strong { font-size:13px; font-weight:550; color:var(--color-ink); overflow-wrap:anywhere; }
  .recent-state { display:flex; align-items:center; gap:6px; font-size:12px; font-variant-numeric:tabular-nums; color:var(--color-mute); flex-shrink:0; }
  .quiet-empty { padding:24px 0 8px; font-size:13px; color:var(--color-mute); }
  .inline-error, .error-tone { color:var(--color-danger); }
  .inline-error { font-size:13px; margin:12px 0; }
  button { transition:background-color 160ms ease,color 160ms ease,transform 160ms ease; }
  button:active { transform:translateY(1px); }
  button:focus-visible { outline:2px solid var(--color-focus); outline-offset:3px; }
  .sms-arrived { animation:sms-arrived 300ms ease-out; }
  @keyframes sms-arrived { from { opacity:.6; transform:translateY(3px); } to { opacity:1; transform:translateY(0); } }
  @media(max-width:1100px) { .burner-grid { grid-template-columns:minmax(0,1fr); } .number-panel,.buy-panel,.recent-panel,.burner-grid:not(.has-selection) .buy-panel,.burner-grid:not(.has-selection) .recent-panel { grid-column:1; grid-row:auto; } .number-panel { order:0; } .recent-panel { order:1; } .buy-panel { order:2; } .burner-grid:not(.has-selection) .buy-panel { order:0; } }
  @media(max-width:1023px) { .burner-scroll { margin-bottom:calc(68px + env(safe-area-inset-bottom)); } }
  @media(max-width:639px) {
    .burner-header { padding:14px 12px 8px; gap:8px; } h1 { font-size:19px; } .burner-header p { font-size:11px; }
    .burner-content { padding:0 12px calc(22px + env(safe-area-inset-bottom)); }
    .burner-scroll { margin-bottom:calc(68px + env(safe-area-inset-bottom)); }
    .quota-bar { margin-bottom:12px; padding-bottom:8px; gap:6px; } .balances { gap:12px; font-size:12px; }
    .burner-grid { gap:12px; } .number-panel,.buy-panel,.recent-panel { padding:16px; } .sms-panel { padding:14px; }
    .phone-row { margin-top:14px; gap:4px; justify-content:space-between; } .phone-row h2 { font-size:25px; }
    .copy-action { padding:6px; } .copy-action span { display:none; }
    .number-actions { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); }
    .number-actions :global(button) { width:100%; min-height:44px; padding-inline:8px; gap:6px; font-size:13px; white-space:nowrap; }
    .recent-state { font-size:11px; }
  }
  @media(prefers-reduced-motion:reduce) { .sms-arrived { animation:none; } button { transition:none; } }
</style>
