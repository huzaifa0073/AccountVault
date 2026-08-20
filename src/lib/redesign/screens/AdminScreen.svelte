<script>
  import { onDestroy, onMount } from 'svelte';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import Field from '../components/Field.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Label from '../components/Label.svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import PasswordField from '../components/PasswordField.svelte';
  import Select from '../components/Select.svelte';
  import Textarea from '../components/Textarea.svelte';
  import TempMailHtmlBody from '$components/TempMailHtmlBody.svelte';
  import {
    IconBrandGoogle,
    IconCopy,
    IconCreditCard,
    IconKey,
    IconLogout,
    IconMail,
    IconPhone,
    IconPlus,
    IconRefresh,
    IconSearch,
    IconShieldLock,
    IconSparkles,
    IconTrash,
    IconUsers,
    IconX
  } from '../icons.js';

  /** @type {'loading' | 'need_auth' | 'forbidden' | 'ready' | 'error'} */
  let phase = 'loading';
  let adminEmail = '';
  let adminName = '';
  let error = '';
  let notice = '';
  let busy = false;
  let numbersBusy = false;
  let query = '';
  let grantUserId = '';
  let grantPlan = 'premium';
  /** @type {null | { users?: number, paidSubscriptions?: number, totalAccounts?: number, burnerBuysThisMonth?: number, tempMailboxes?: number, burnerPeriod?: string }} */
  let stats = null;
  /** @type {any[]} */
  let users = [];
  let total = 0;

  /** @type {any[]} */
  let permanentMailboxes = [];
  let mailboxOwner = '';
  /** @type {null | { address?: string, messages?: any[], latestCode?: string }} */
  let inbox = null;
  let selectedAddress = '';
  let selectedMessageId = '';
  let inboxLoading = false;
  let inboxRequest = 0;

  /** @type {any[]} */
  let sharedAccounts = [];
  let editorOpen = false;
  let editorBusy = false;
  let editingId = '';
  let formTitle = '';
  let formPlatform = 'Instagram';
  let formCustomPlatform = '';
  let formCategory = 'Social';
  let formUsername = '';
  let formEmail = '';
  let formPassword = '';
  let formUrl = '';
  let formNotes = '';
  let confirmDeleteId = '';

  let creditBalance = 0;
  let ownerBypass = false;
  /** @type {{ id: string, credits: number }[]} */
  let creditPacks = [];
  /** @type {any[]} */
  let countries = [];
  /** @type {any[]} */
  let products = [];
  /** @type {any[]} */
  let orders = [];
  /** @type {any[]} */
  let creditBalances = [];
  /** @type {string[]} */
  let adminEmails = [];
  let numbersReady = false;
  let selectedCountry = 'usa';
  let selectedOperator = 'any';
  let selectedProduct = '';
  let selectedOrderId = '';
  let grantCreditsTo = '';
  let grantCreditsAmount = '1';
  let viewAdminId = '';
  let catalogTimer = 0;
  let pollTimer = 0;

  const planOptions = [
    { value: 'premium', label: 'Premium (comp)' },
    { value: 'pro', label: 'Pro (comp)' }
  ];
  const platformOptions = [
    { value: 'Instagram', label: 'Instagram' },
    { value: 'Discord', label: 'Discord' },
    { value: 'Gmail', label: 'Gmail' },
    { value: 'X / Twitter', label: 'X / Twitter' },
    { value: 'TikTok', label: 'TikTok' },
    { value: 'YouTube', label: 'YouTube' },
    { value: 'Facebook', label: 'Facebook' },
    { value: 'Telegram', label: 'Telegram' },
    { value: 'WhatsApp', label: 'WhatsApp' },
    { value: 'Snapchat', label: 'Snapchat' },
    { value: 'Threads', label: 'Threads' },
    { value: 'Reddit', label: 'Reddit' },
    { value: 'GitHub', label: 'GitHub' },
    { value: 'Other', label: 'Other' }
  ];
  const categoryOptions = [
    { value: 'Social', label: 'Social' },
    { value: 'Work', label: 'Work' },
    { value: 'Gaming', label: 'Gaming' }
  ];

  $: selectedMessage = (inbox?.messages || []).find((message) => String(message.id) === String(selectedMessageId)) || null;
  $: selectedOrder = orders.find((order) => String(order.id) === String(selectedOrderId)) || orders[0] || null;
  $: countryOptions = countries.map((country) => ({ value: country.slug, label: country.name }));
  $: currentCountry = countries.find((country) => country.slug === selectedCountry) || null;
  $: operatorOptions = [
    { value: 'any', label: 'Any (recommended)' },
    ...(currentCountry?.operators || []).filter((op) => op !== 'any').map((op) => ({ value: op, label: op }))
  ];
  $: productOptions = products.map((product) => ({
    value: product.slug,
    label: prettySlug(product.slug),
    detail: product.qty > 0 ? `${formatPrice(product.price)} · ${product.qty} left` : 'Out of stock'
  }));
  $: adminCreditOptions = [
    { value: '', label: 'Everyone' },
    ...adminEmails.map((email) => ({ value: email, label: email }))
  ];
  $: visibleOrders = viewAdminId
    ? orders.filter((order) => String(order.userId || '').toLowerCase() === viewAdminId.toLowerCase())
    : orders;
  $: viewedBalance = viewAdminId
    ? creditBalances.find((row) => String(row.userId || '').toLowerCase() === viewAdminId.toLowerCase()) || {
        userId: viewAdminId,
        balance: 0
      }
    : null;
  $: canBuyNumber = ownerBypass || creditBalance > 0;

  async function adminApi(action, payload = {}) {
    const response = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ action, ...payload })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const err = new Error(data.error || 'Admin request failed.');
      err.status = response.status;
      err.code = data.code;
      throw err;
    }
    return data;
  }

  function prettySlug(value) {
    return String(value || '')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }

  function formatPrice(value) {
    const amount = Number(value);
    return Number.isFinite(amount) ? `₽${amount.toFixed(amount >= 10 ? 0 : 2)}` : '—';
  }

  function isClosedStatus(value) {
    return ['CANCELED', 'CANCELLED', 'TIMEOUT', 'BANNED', 'FINISHED'].includes(String(value || '').toUpperCase());
  }

  function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function formatDateTime(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  function formatLimit(limit) {
    return limit == null ? '∞' : String(limit);
  }

  function planTone(user) {
    if (!user?.paid && user?.plan === 'free') return 'neutral';
    if (user?.complimentary) return 'warn';
    return 'ok';
  }

  function sameAddress(left, right) {
    return String(left || '').trim().toLowerCase() === String(right || '').trim().toLowerCase();
  }

  async function copyText(value, label = 'Copied') {
    try {
      await navigator.clipboard.writeText(String(value || ''));
      notice = label;
      error = '';
    } catch {
      error = 'Could not copy.';
    }
  }

  async function bootstrap() {
    phase = 'loading';
    error = '';
    try {
      const session = await fetch('/api/auth/session', { credentials: 'same-origin' }).then((r) => r.json());
      if (!session?.authenticated) {
        phase = 'need_auth';
        return;
      }
      const me = await fetch('/api/admin', { credentials: 'same-origin' }).then(async (r) => ({
        ok: r.ok,
        status: r.status,
        data: await r.json().catch(() => ({}))
      }));
      if (!me.ok) {
        phase = me.status === 403 ? 'forbidden' : 'need_auth';
        error = me.data?.error || 'Admin access denied.';
        adminEmail = session.email || '';
        return;
      }
      adminEmail = me.data.email || session.email || '';
      adminName = me.data.name || session.name || '';
      mailboxOwner = adminEmail;
      await reload();
      await Promise.all([loadNumbers(), loadSharedAccounts().catch(() => {})]);
      const numbers = new URLSearchParams(window.location.search).get('numbers');
      if (numbers === 'success') {
        notice = 'Credit purchase complete. Balance updates after Stripe webhook.';
        await loadCredits().catch(() => {});
        window.history.replaceState({}, '', '/admin');
      } else if (numbers === 'cancelled') {
        notice = 'Credit checkout cancelled.';
        window.history.replaceState({}, '', '/admin');
      }
      phase = 'ready';
    } catch (err) {
      phase = 'error';
      error = err?.message || 'Could not load admin dashboard.';
    }
  }

  async function loadPermanent(seed = true) {
    const data = await adminApi(seed ? 'ensurePermanentMailboxes' : 'listPermanentMailboxes');
    permanentMailboxes = data.mailboxes || [];
    return data;
  }

  async function reload() {
    busy = true;
    error = '';
    try {
      const data = await adminApi('listUsers', { query, limit: 200, offset: 0 });
      users = data.users || [];
      total = Number(data.total || 0);
      stats = data.stats || null;
      await loadPermanent(true);
      await loadSharedAccounts().catch(() => {});
    } catch (err) {
      error = err?.message || 'Could not load users.';
      if (err?.status === 401) phase = 'need_auth';
      if (err?.status === 403) phase = 'forbidden';
    } finally {
      busy = false;
    }
  }

  async function seedMailboxes() {
    busy = true;
    error = '';
    notice = '';
    try {
      const data = await loadPermanent(true);
      notice = `Seeded ${data.seeded || 0} Login Scout address(es).`;
    } catch (err) {
      error = err?.message || 'Could not seed permanent mailboxes.';
    } finally {
      busy = false;
    }
  }

  async function openInbox(address) {
    const next = String(address || '').trim().toLowerCase();
    if (!next) return;
    const requestId = ++inboxRequest;
    error = '';
    notice = '';
    selectedAddress = next;
    selectedMessageId = '';
    inboxLoading = true;
    if (!sameAddress(inbox?.address, next)) inbox = { address: next, messages: [] };
    try {
      const data = await adminApi('permanentInbox', { address: next, limit: 100 });
      if (requestId !== inboxRequest) return;
      inbox = data.mailbox || { address: next, messages: [] };
      selectedMessageId = inbox.messages?.[0]?.id != null ? String(inbox.messages[0].id) : '';
    } catch (err) {
      if (requestId !== inboxRequest) return;
      inbox = { address: next, messages: [] };
      error = err?.message || 'Could not load inbox.';
    } finally {
      if (requestId === inboxRequest) inboxLoading = false;
    }
  }

  function closeInbox() {
    inboxRequest += 1;
    inboxLoading = false;
    inbox = null;
    selectedAddress = '';
    selectedMessageId = '';
  }

  async function deleteMessage(message) {
    if (!message?.id || !selectedAddress) return;
    const label = message.subject || message.from || message.id;
    if (!window.confirm(`Delete this message?\n\n${label}`)) return;
    busy = true;
    error = '';
    notice = '';
    try {
      await adminApi('deletePermanentMessage', { messageId: message.id, address: selectedAddress });
      const remaining = (inbox?.messages || []).filter((item) => String(item.id) !== String(message.id));
      inbox = inbox
        ? {
            ...inbox,
            messages: remaining,
            latestCode: remaining.find((item) => item.code)?.code || null,
            latestMessage: remaining[0] || null
          }
        : null;
      selectedMessageId = remaining[0]?.id != null ? String(remaining[0].id) : '';
      permanentMailboxes = permanentMailboxes.map((box) =>
        box.address === selectedAddress
          ? {
              ...box,
              messageCount: Math.max(0, Number(box.messageCount || 0) - 1),
              latestSubject: remaining[0]?.subject || box.label || 'No messages yet',
              latestReceivedAt: remaining[0]?.receivedAt || null
            }
          : box
      );
      notice = 'Message deleted.';
    } catch (err) {
      error = err?.message || 'Delete failed.';
    } finally {
      busy = false;
    }
  }

  async function assignMailbox(address) {
    const owner = String(mailboxOwner || adminEmail || '').trim();
    if (!owner) {
      error = 'Enter an owner username or email.';
      return;
    }
    busy = true;
    error = '';
    notice = '';
    try {
      const data = await adminApi('assignPermanentMailbox', { address, userId: owner });
      notice = `Assigned ${data.mailbox?.address || address} to ${data.mailbox?.userId || owner}.`;
      await loadPermanent(false);
    } catch (err) {
      error = err?.message || 'Assign failed.';
    } finally {
      busy = false;
    }
  }

  async function grant(userId = grantUserId, plan = grantPlan) {
    const id = String(userId || '').trim();
    if (!id) {
      error = 'Enter a username or email to grant.';
      return;
    }
    busy = true;
    error = '';
    notice = '';
    try {
      const data = await adminApi('grant', { userId: id, plan });
      notice = `Granted ${data.grant?.plan || plan} to ${data.grant?.userId || id}.`;
      grantUserId = '';
      await reload();
    } catch (err) {
      error = err?.message || 'Grant failed.';
    } finally {
      busy = false;
    }
  }

  async function revoke(userId) {
    const id = String(userId || '').trim();
    if (!id) return;
    busy = true;
    error = '';
    notice = '';
    try {
      await adminApi('revoke', { userId: id });
      notice = `Revoked paid access for ${id}.`;
      await reload();
    } catch (err) {
      error = err?.message || 'Revoke failed.';
    } finally {
      busy = false;
    }
  }

  async function loadSharedAccounts() {
    const data = await adminApi('listSharedAccounts');
    sharedAccounts = data.accounts || [];
    return data;
  }

  function resetEditor() {
    editingId = '';
    formTitle = '';
    formPlatform = 'Instagram';
    formCustomPlatform = '';
    formCategory = 'Social';
    formUsername = '';
    formEmail = '';
    formPassword = '';
    formUrl = '';
    formNotes = '';
    confirmDeleteId = '';
  }

  function openNewAccount() {
    resetEditor();
    editorOpen = true;
  }

  function openEditAccount(account) {
    editingId = account.id;
    formTitle = account.title || '';
    const known = platformOptions.some((option) => option.value === account.platform);
    formPlatform = known ? account.platform : 'Other';
    formCustomPlatform = known ? '' : account.platform || '';
    formCategory = account.category || 'Social';
    formUsername = account.username || '';
    formEmail = account.email || '';
    formPassword = account.password || '';
    formUrl = account.url || '';
    formNotes = account.notes || '';
    confirmDeleteId = '';
    editorOpen = true;
  }

  function platformValue() {
    return formPlatform === 'Other' ? String(formCustomPlatform || '').trim() || 'Other' : formPlatform;
  }

  async function saveAccount() {
    editorBusy = true;
    error = '';
    notice = '';
    try {
      const data = await adminApi('saveSharedAccount', {
        account: {
          id: editingId || undefined,
          title: formTitle,
          platform: platformValue(),
          category: formCategory,
          username: formUsername,
          email: formEmail,
          password: formPassword,
          url: formUrl,
          notes: formNotes
        }
      });
      notice = editingId
        ? `Updated ${data.account?.title || 'account'}.`
        : `Saved ${data.account?.title || 'account'}.`;
      resetEditor();
      editorOpen = false;
      await loadSharedAccounts();
    } catch (err) {
      error = err?.message || 'Could not save account.';
    } finally {
      editorBusy = false;
    }
  }

  async function removeAccount(id) {
    if (!id) return;
    editorBusy = true;
    error = '';
    notice = '';
    try {
      await adminApi('deleteSharedAccount', { id });
      if (editingId === id) {
        resetEditor();
        editorOpen = false;
      }
      confirmDeleteId = '';
      notice = 'Account removed.';
      await loadSharedAccounts();
    } catch (err) {
      error = err?.message || 'Could not delete account.';
    } finally {
      editorBusy = false;
    }
  }

  async function loadCredits() {
    const data = await adminApi('numberCredits');
    creditBalance = Number(data.balance || 0);
    ownerBypass = !!data.ownerBypass;
    if (Array.isArray(data.packs) && data.packs.length) creditPacks = data.packs;
    return data;
  }

  async function loadCatalog({ productsOnly = false } = {}) {
    const data = await adminApi('numberCatalog', { country: selectedCountry, operator: selectedOperator });
    if (!productsOnly && Array.isArray(data.countries)) {
      countries = data.countries;
      if (!countries.some((country) => country.slug === selectedCountry) && countries[0]) {
        selectedCountry = countries[0].slug;
      }
    }
    if (Array.isArray(data.products)) {
      products = data.products;
      if (!products.some((product) => product.slug === selectedProduct) && products[0]) {
        selectedProduct = products[0].slug;
      }
    }
    return data;
  }

  function scheduleCatalog() {
    if (catalogTimer) window.clearTimeout(catalogTimer);
    catalogTimer = window.setTimeout(() => {
      loadCatalog({ productsOnly: true }).catch(() => {});
    }, 250);
  }

  function rememberOrder(order) {
    if (!order?.id) return;
    const id = String(order.id);
    orders = [order, ...orders.filter((item) => String(item.id) !== id)].slice(0, 40);
    if (!selectedOrderId) selectedOrderId = id;
  }

  async function loadOrders() {
    const data = await adminApi('listNumbers', { limit: 40 });
    orders = data.orders || [];
    creditBalance = Number(data.balance ?? creditBalance);
    ownerBypass = !!(data.ownerBypass ?? ownerBypass);
    if (Array.isArray(data.balances)) creditBalances = data.balances;
    if (Array.isArray(data.adminEmails)) adminEmails = data.adminEmails;
    if (orders[0] && !selectedOrderId) selectedOrderId = String(orders[0].id);
    return data;
  }

  async function loadNumbers() {
    try {
      await Promise.all([loadCredits(), loadCatalog(), loadOrders()]);
      numbersReady = true;
      if (!viewAdminId) viewAdminId = adminEmail;
    } catch (err) {
      error = err?.message || 'Could not load temp numbers.';
    }
  }

  async function checkoutPack(pack) {
    numbersBusy = true;
    error = '';
    notice = '';
    try {
      const data = await adminApi('checkoutNumberCredits', { pack });
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      throw new Error('Stripe checkout did not return a URL.');
    } catch (err) {
      error = err?.message || 'Could not start credit checkout.';
    } finally {
      numbersBusy = false;
    }
  }

  async function grantCredits() {
    const userId = String(grantCreditsTo || '').trim();
    const credits = Number(grantCreditsAmount);
    if (!userId) {
      error = 'Enter an admin email to grant credits.';
      return;
    }
    numbersBusy = true;
    error = '';
    notice = '';
    try {
      const data = await adminApi('grantNumberCredits', { userId, credits });
      notice = `Granted ${data.grant?.delta || credits} credit(s) to ${data.grant?.userId || userId}. Balance: ${data.grant?.balance ?? '—'}.`;
      grantCreditsTo = '';
      grantCreditsAmount = '1';
      viewAdminId = String(data.grant?.userId || userId).toLowerCase();
      await Promise.all([loadCredits(), loadOrders()]);
    } catch (err) {
      error = err?.message || 'Grant credits failed.';
    } finally {
      numbersBusy = false;
    }
  }

  async function buyNumber() {
    if (!canBuyNumber) {
      error = ownerBypass ? 'Choose a service first.' : 'Buy or request number credits before purchasing.';
      return;
    }
    numbersBusy = true;
    error = '';
    notice = '';
    try {
      const data = await adminApi('buyNumber', {
        country: selectedCountry,
        operator: selectedOperator,
        product: selectedProduct
      });
      if (data.order) {
        rememberOrder(data.order);
        selectedOrderId = String(data.order.id);
      }
      creditBalance = Number(data.credit?.balance ?? creditBalance);
      notice = data.credit?.bypass
        ? `Bought ${data.order?.phone || 'number'} (owner bypass — no credit spent).`
        : `Bought ${data.order?.phone || 'number'} (−1 credit).`;
    } catch (err) {
      error = err?.message || 'Could not buy number.';
      await loadCredits().catch(() => {});
    } finally {
      numbersBusy = false;
    }
  }

  async function refreshNumber(id, { silent = false } = {}) {
    const orderId = String(id || '').trim();
    if (!orderId) return;
    if (!silent) {
      numbersBusy = true;
      error = '';
    }
    try {
      const data = await adminApi('checkNumber', { id: orderId });
      if (data.order) rememberOrder(data.order);
    } catch (err) {
      if (!silent) error = err?.message || 'Could not refresh number.';
    } finally {
      if (!silent) numbersBusy = false;
    }
  }

  async function cancelNumber(id) {
    const orderId = String(id || '').trim();
    if (!orderId) return;
    numbersBusy = true;
    error = '';
    notice = '';
    try {
      const data = await adminApi('cancelNumber', { id: orderId });
      if (data.order) rememberOrder(data.order);
      if (data.credit?.balance != null) creditBalance = Number(data.credit.balance);
      notice = data.credit?.refunded
        ? `Number cancelled — 1 credit refunded (balance ${data.credit.balance}).`
        : 'Number cancelled.';
      await loadCredits();
    } catch (err) {
      error = err?.message || 'Cancel failed.';
    } finally {
      numbersBusy = false;
    }
  }

  async function finishNumber(id) {
    const orderId = String(id || '').trim();
    if (!orderId) return;
    numbersBusy = true;
    error = '';
    notice = '';
    try {
      const data = await adminApi('finishNumber', { id: orderId });
      if (data.order) rememberOrder(data.order);
      notice = 'Number finished.';
    } catch (err) {
      error = err?.message || 'Finish failed.';
    } finally {
      numbersBusy = false;
    }
  }

  async function signOut() {
    if (pollTimer) window.clearInterval(pollTimer);
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {
      /* ignore */
    }
    phase = 'need_auth';
    adminEmail = '';
    adminName = '';
    users = [];
    stats = null;
    permanentMailboxes = [];
    inboxRequest += 1;
    inboxLoading = false;
    inbox = null;
    selectedAddress = '';
    selectedMessageId = '';
    orders = [];
    selectedOrderId = '';
    numbersReady = false;
  }

  onMount(() => {
    pollTimer = window.setInterval(() => {
      if (selectedOrder?.id) refreshNumber(selectedOrder.id, { silent: true });
      else if (numbersReady && ownerBypass && !numbersBusy) loadOrders().catch(() => {});
    }, 3500);
    void bootstrap();
  });

  onDestroy(() => {
    if (pollTimer) window.clearInterval(pollTimer);
    if (catalogTimer) window.clearTimeout(catalogTimer);
  });

  $: if (numbersReady && selectedCountry) scheduleCatalog();
  $: if (numbersReady && selectedOperator) scheduleCatalog();
</script>

<svelte:head>
  <title>Admin · Login Scout</title>
</svelte:head>

<main class="rd-root min-h-[100dvh] bg-[var(--color-paper-2)] text-ink">
  <div class="mx-auto flex w-full max-w-[1500px] flex-col gap-5 px-4 py-6 sm:px-6">
    <header
      class="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-4"
    >
      <div class="flex min-w-0 items-center gap-3">
        <LogoMark size={34} />
        <div class="min-w-0">
          <p class="text-[11px] uppercase tracking-[0.08em] text-mute">Login Scout</p>
          <h1 class="truncate text-[18px] font-semibold tracking-[-0.02em]">Admin dashboard</h1>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        {#if adminEmail}
          <span class="truncate text-[12px] text-mute">{adminName || adminEmail}</span>
        {/if}
        <Button size="sm" variant="secondary" href="/app">Open app</Button>
        <Button size="sm" variant="ghost" on:click={signOut}>
          <IconLogout size={15} stroke={1.7} />
          Sign out
        </Button>
      </div>
    </header>

    {#if phase === 'loading'}
      <section
        class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-10 text-center text-[14px] text-mute"
      >
        Checking admin access…
      </section>
    {:else if phase === 'need_auth'}
      <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-8">
        <div class="mx-auto flex max-w-md flex-col items-center gap-3 text-center">
          <IconShieldLock size={28} stroke={1.7} class="text-mute" />
          <h2 class="text-[17px] font-semibold">Sign in with Google</h2>
          <p class="text-[13px] text-mute">
            Admin access uses your Google session and the <code class="text-ink">ADMIN_EMAILS</code> allowlist.
          </p>
          <Button href="/api/auth/google/start?next=/admin">
            <IconBrandGoogle size={16} stroke={1.7} />
            Continue with Google
          </Button>
        </div>
      </section>
    {:else if phase === 'forbidden'}
      <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-8">
        <div class="mx-auto flex max-w-md flex-col items-center gap-3 text-center">
          <IconShieldLock size={28} stroke={1.7} class="text-danger" />
          <h2 class="text-[17px] font-semibold">Not on the admin list</h2>
          <p class="text-[13px] text-mute">
            Signed in as <strong class="text-ink">{adminEmail || 'unknown'}</strong>. Add this email to
            <code class="text-ink">ADMIN_EMAILS</code> in Cloudflare Pages secrets.
          </p>
          {#if error}
            <p class="text-[12px] text-danger">{error}</p>
          {/if}
        </div>
      </section>
    {:else}
      {#if error}
        <p
          class="rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--color-danger)_30%,transparent)] bg-[color-mix(in_oklab,var(--color-danger)_10%,transparent)] px-3 py-2 text-[13px] text-danger"
        >
          {error}
        </p>
      {/if}
      {#if notice}
        <p
          class="rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--color-ok)_30%,transparent)] bg-[color-mix(in_oklab,var(--color-ok)_10%,transparent)] px-3 py-2 text-[13px] text-ok"
        >
          {notice}
        </p>
      {/if}

      <section class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
          <p class="flex items-center gap-1.5 text-[12px] text-mute"><IconUsers size={14} /> Users</p>
          <p class="mt-1 text-[22px] font-semibold tracking-[-0.03em]">{stats?.users ?? '—'}</p>
        </div>
        <div class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
          <p class="flex items-center gap-1.5 text-[12px] text-mute"><IconCreditCard size={14} /> Paid / comp</p>
          <p class="mt-1 text-[22px] font-semibold tracking-[-0.03em]">{stats?.paidSubscriptions ?? '—'}</p>
        </div>
        <div class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
          <p class="flex items-center gap-1.5 text-[12px] text-mute">Accounts stored</p>
          <p class="mt-1 text-[22px] font-semibold tracking-[-0.03em]">{stats?.totalAccounts ?? '—'}</p>
        </div>
        <div class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
          <p class="flex items-center gap-1.5 text-[12px] text-mute">
            Burner buys ({stats?.burnerPeriod || 'month'})
          </p>
          <p class="mt-1 text-[22px] font-semibold tracking-[-0.03em]">{stats?.burnerBuysThisMonth ?? '—'}</p>
          <p class="mt-1 text-[11px] text-mute">Temp mailboxes: {stats?.tempMailboxes ?? '—'}</p>
        </div>
      </section>

      <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
        <div class="mb-3 flex items-center gap-2">
          <IconSparkles size={16} stroke={1.7} />
          <h2 class="text-[15px] font-semibold">Grant complimentary plan</h2>
        </div>
        <div class="grid gap-3 md:grid-cols-[1.4fr_0.8fr_auto]">
          <Field label="Username or email" bind:value={grantUserId} placeholder="hatchenberg or user@email.com" />
          <div class="w-full">
            <p class="mb-1.5 text-[12px] font-medium text-mute">Plan</p>
            <Select options={planOptions} bind:value={grantPlan} />
          </div>
          <div class="flex items-end">
            <Button disabled={busy} on:click={() => grant()}>Grant free sub</Button>
          </div>
        </div>
        <p class="mt-2 text-[12px] text-mute">
          Writes an active complimentary subscription in D1 (no Stripe charge). You can also auto-grant via
          <code class="text-ink">FREE_PREMIUM_ALLOWLIST</code>.
        </p>
      </section>

      <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4 sm:p-5">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-2">
            <IconMail size={16} stroke={1.7} />
            <div class="min-w-0">
              <h2 class="text-[15px] font-semibold">Permanent addresses · @loginscout.com</h2>
              <p class="text-[12px] text-mute">
                Inbox for <code class="text-ink">main@</code> / <code class="text-ink">huz@</code> — pick an
                address, then browse messages.
              </p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" disabled={busy} on:click={seedMailboxes}>
              <IconRefresh size={15} stroke={1.7} />
              Seed / refresh
            </Button>
            {#if selectedAddress}
              <Button size="sm" variant="ghost" on:click={closeInbox}>
                <IconX size={15} stroke={1.7} />
                Close
              </Button>
            {/if}
          </div>
        </div>
        <div class="mb-3 grid gap-3 md:max-w-md">
          <Field label="Assign owner" bind:value={mailboxOwner} placeholder="khalidf@rolldle.io" />
        </div>
        <div
          class={selectedAddress
            ? 'xl:grid xl:h-[min(72vh,640px)] xl:grid-cols-[minmax(260px,320px)_minmax(240px,300px)_minmax(0,1fr)] min-h-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)]'
            : 'overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)]'}
        >
          <div class="min-h-0 {selectedAddress ? 'max-h-[42vh] overflow-y-auto xl:max-h-none' : ''}">
            <div
              class="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2 text-[10px] uppercase tracking-[0.06em] text-mute"
            >
              <span>Addresses</span>
              <span>Msgs</span>
            </div>
            {#each permanentMailboxes as box (box.address)}
              <div
                class="w-full min-w-0 px-3 py-3 border-b border-[var(--color-line)] last:border-b-0 hover:bg-[var(--color-paper-2)] {sameAddress(selectedAddress, box.address)
                  ? 'bg-[var(--color-paper-2)]'
                  : ''}"
              >
                <button type="button" class="w-full min-w-0 text-left" on:click={() => openInbox(box.address)}>
                  <div class="flex items-start justify-between gap-2">
                    <p class="min-w-0 break-all font-mono text-[13px] font-medium leading-snug text-ink">
                      {box.address}
                    </p>
                    <span class="shrink-0 pt-0.5 text-[12px] tabular-nums text-mute">{box.messageCount || 0}</span>
                  </div>
                  <span class="mt-1 block line-clamp-2 text-[11px] leading-snug text-mute [overflow-wrap:anywhere]">
                    {box.latestSubject || 'No messages yet'}
                  </span>
                </button>
                <div class="mt-1.5 flex items-center gap-1">
                  <IconButton label="Copy address" size="sm" disabled={busy} on:click={() => copyText(box.address, `Copied ${box.address}`)}>
                    <IconCopy size={14} stroke={1.7} />
                  </IconButton>
                  <IconButton label="Assign owner" size="sm" disabled={busy} on:click={() => assignMailbox(box.address)}>
                    <IconKey size={14} stroke={1.7} />
                  </IconButton>
                </div>
              </div>
            {:else}
              <p class="px-3 py-8 text-center text-[13px] text-mute">No permanent addresses yet. Click Seed / refresh.</p>
            {/each}
          </div>

          {#if selectedAddress}
            <div class="flex min-h-0 min-w-0 flex-col overflow-hidden border-t border-[var(--color-line)] xl:border-t-0 xl:border-l">
              <div
                class="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2"
              >
                <p class="break-all text-[12px] font-semibold leading-snug text-ink">{selectedAddress}</p>
                <span class="text-[11px] text-mute">{inbox?.messages?.length || 0}</span>
              </div>
              <div class="max-h-[36vh] min-h-0 flex-1 overflow-y-auto xl:max-h-none">
                {#if inboxLoading}
                  <p class="px-3 py-8 text-center text-[13px] text-mute">Loading messages…</p>
                {:else}
                  {#each inbox?.messages || [] as message (message.id)}
                    <div class="flex items-start border-b border-[var(--color-line)] last:border-b-0 {String(selectedMessageId) === String(message.id) ? 'bg-[var(--color-paper-2)]' : 'hover:bg-[var(--color-paper-2)]'}">
                      <div class="min-w-0 flex-1 px-3 py-3">
                        <button
                          type="button"
                          class="w-full text-left"
                          on:click={() => (selectedMessageId = String(message.id))}
                        >
                          <p class="text-[13px] font-semibold leading-snug text-ink [overflow-wrap:anywhere]">
                            {message.subject || '(no subject)'}
                          </p>
                          <p class="mt-1 break-all text-[12px] text-mute">{message.from || 'Unknown sender'}</p>
                          <p class="mt-0.5 text-[11px] text-mute">{formatDateTime(message.receivedAt)}</p>
                        </button>
                        {#if message.code}
                          <button
                            type="button"
                            class="mt-1.5 text-[11px] font-medium text-ok"
                            on:click={() => copyText(message.code, `Copied code ${message.code}`)}
                          >
                            {message.code}
                          </button>
                        {/if}
                      </div>
                      <div class="flex shrink-0 items-start gap-0.5 pt-2 pr-1.5">
                        <IconButton label="Delete message" size="sm" disabled={busy} on:click={() => deleteMessage(message)}>
                          <IconTrash size={14} stroke={1.7} />
                        </IconButton>
                      </div>
                    </div>
                  {:else}
                    <p class="px-3 py-10 text-center text-[13px] text-mute">No messages yet for this address.</p>
                  {/each}
                {/if}
              </div>
            </div>

            <div class="flex min-h-0 min-w-0 flex-col overflow-hidden border-t border-[var(--color-line)] xl:border-t-0 xl:border-l">
              {#if inboxLoading}
                <p class="px-4 py-8 text-center text-[13px] text-mute">Loading inbox…</p>
              {:else if selectedMessage}
                <div class="border-b border-[var(--color-line)] px-4 py-3">
                  <h3 class="text-[16px] font-semibold leading-snug text-ink [overflow-wrap:anywhere]">
                    {selectedMessage.subject || '(no subject)'}
                  </h3>
                  <p class="mt-1 text-[13px] text-mute [overflow-wrap:anywhere]">
                    From {selectedMessage.from || 'unknown'} · {formatDateTime(selectedMessage.receivedAt)}
                  </p>
                  {#if selectedMessage.code}
                    <div class="mt-2">
                      <p class="text-[11px] font-medium uppercase tracking-[0.06em] text-mute">
                        Verification code · click to copy
                      </p>
                      <button
                        type="button"
                        class="mt-1 flex items-center gap-2 font-mono text-[28px] font-semibold tracking-[0.12em] text-ink"
                        on:click={() => copyText(selectedMessage.code, `Copied code ${selectedMessage.code}`)}
                      >
                        {selectedMessage.code}
                      </button>
                    </div>
                  {/if}
                </div>
                <div class="min-h-0 flex-1 overflow-y-auto bg-white">
                  <TempMailHtmlBody html={selectedMessage.html || ''} text={selectedMessage.body || ''} />
                </div>
              {:else if (inbox?.messages || []).length}
                <p class="px-4 py-8 text-center text-[13px] text-mute">Select a message to read it here.</p>
              {:else}
                <p class="px-4 py-8 text-center text-[13px] text-mute">No messages in this inbox.</p>
              {/if}
            </div>
          {/if}
        </div>
      </section>

      <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4 sm:p-5">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-2">
            <IconKey size={16} stroke={1.7} />
            <div class="min-w-0">
              <h2 class="text-[15px] font-semibold">Login Scout accounts</h2>
              <p class="text-[12px] text-mute">
                Shared logins for the team — Instagram, Discord, Gmail, and anything else Login Scout uses.
              </p>
            </div>
          </div>
          <Button size="sm" on:click={openNewAccount}>
            <IconPlus size={15} stroke={1.7} />
            Add login
          </Button>
        </div>

        {#if editorOpen}
          <div class="mb-4 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-4">
            <div class="mb-3 flex items-center justify-between gap-2">
              <p class="text-[13px] font-medium text-ink">{editingId ? 'Edit login' : 'New shared login'}</p>
            </div>
            <div class="grid gap-3 sm:grid-cols-2">
              <Field label="Title" bind:value={formTitle} placeholder="Login Scout Instagram" />
              <div>
                <p class="mb-1.5 text-[12px] font-medium text-mute">Platform</p>
                <Select options={platformOptions} bind:value={formPlatform} />
              </div>
              {#if formPlatform === 'Other'}
                <Field label="Custom platform" bind:value={formCustomPlatform} placeholder="LinkedIn" />
              {/if}
              <div>
                <p class="mb-1.5 text-[12px] font-medium text-mute">Category</p>
                <Select options={categoryOptions} bind:value={formCategory} />
              </div>
              <Field label="Username" bind:value={formUsername} placeholder="@loginscout" />
              <Field label="Email" bind:value={formEmail} placeholder="main@loginscout.com" />
              <div class="sm:col-span-2">
                <Label>Password</Label>
                <PasswordField bind:value={formPassword} placeholder="Password" />
              </div>
              <Field label="Profile / login URL" bind:value={formUrl} placeholder="https://instagram.com/loginscout" />
              <div class="sm:col-span-2">
                <Label>Notes</Label>
                <Textarea rows={3} placeholder="2FA, recovery, who owns this…" bind:value={formNotes} />
              </div>
            </div>
            <div class="mt-4 flex flex-wrap gap-2">
              <Button disabled={editorBusy} on:click={saveAccount}>{editingId ? 'Update login' : 'Save login'}</Button>
              <Button variant="secondary" disabled={editorBusy} on:click={() => (editorOpen = false)}>Cancel</Button>
              {#if editingId}
                {#if confirmDeleteId === editingId}
                  <Button variant="danger" disabled={editorBusy} on:click={() => removeAccount(editingId)}>
                    This deletes the shared login for every admin.
                  </Button>
                {:else}
                  <Button variant="ghost" disabled={editorBusy} on:click={() => (confirmDeleteId = editingId)}>
                    Delete
                  </Button>
                {/if}
              {/if}
            </div>
          </div>
        {/if}

        <div class="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)]">
          {#each sharedAccounts as account (account.id)}
            <div class="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--color-line)] px-3 py-3 last:border-b-0">
              <div class="min-w-0">
                <p class="truncate text-[13px] font-medium text-ink">{account.title || account.platform}</p>
                <p class="mt-1 text-[12px] text-mute">{account.platform} · {account.category}</p>
                <div class="mt-2 flex flex-wrap gap-1.5">
                  {#if account.username}
                    <Button size="sm" variant="ghost" on:click={() => copyText(account.username, `Copied ${account.username}`)}>
                      {account.username}
                    </Button>
                  {/if}
                  {#if account.email}
                    <Button size="sm" variant="ghost" on:click={() => copyText(account.email, `Copied ${account.email}`)}>
                      {account.email}
                    </Button>
                  {/if}
                  {#if account.password}
                    <Button size="sm" variant="ghost" on:click={() => copyText(account.password, 'Copied password')}>
                      Password
                    </Button>
                  {/if}
                </div>
              </div>
              <div class="flex flex-wrap gap-1.5">
                <Button size="sm" variant="secondary" on:click={() => openEditAccount(account)}>Edit</Button>
                <IconButton label={`Remove ${account.title || account.platform}`} on:click={() => removeAccount(account.id)}>
                  <IconTrash size={15} stroke={1.7} />
                </IconButton>
              </div>
            </div>
          {:else}
            <p class="px-3 py-8 text-center text-[13px] text-mute">
              No shared accounts yet. Save Instagram, Discord, or any Login Scout login here.
            </p>
          {/each}
        </div>
      </section>

      <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4 sm:p-5">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-2">
            <IconPhone size={16} stroke={1.7} />
            <div class="min-w-0">
              <h2 class="text-[15px] font-semibold">Temp numbers · 5sim</h2>
              <p class="text-[12px] text-mute">
                {creditBalance} credit{creditBalance === 1 ? '' : 's'}
                {#if ownerBypass}· owner bypass{/if}
              </p>
            </div>
          </div>
        </div>
        <div class="mb-4 flex flex-wrap items-center gap-2">
          <p class="text-[12px] font-medium text-mute">Buy credits (Stripe)</p>
          {#each creditPacks as pack (pack.id)}
            <Button size="sm" variant="secondary" disabled={numbersBusy} on:click={() => checkoutPack(pack.id)}>
              {pack.credits} credit{pack.credits === 1 ? '' : 's'}
            </Button>
          {:else}
            <p class="text-[12px] text-mute">
              Requires one-time Stripe prices <code class="text-ink">STRIPE_PRICE_NUMBER_CREDIT_1/5/10</code>.
            </p>
          {/each}
        </div>
        <div class="mb-4 grid gap-3 sm:grid-cols-[1.6fr_auto]">
          <div>
            <p class="mb-1.5 text-[12px] font-medium text-mute">View admin</p>
            <Select options={adminCreditOptions} bind:value={viewAdminId} ariaLabel="View admin credits and SMS" />
          </div>
          <div class="flex items-end">
            {#if viewedBalance}
              <Badge tone="ok">{viewedBalance.balance} credit{viewedBalance.balance === 1 ? '' : 's'}</Badge>
            {:else}
              <Badge tone="neutral">{creditBalance} credit{creditBalance === 1 ? '' : 's'}</Badge>
            {/if}
          </div>
        </div>
        <div class="mb-4 grid gap-3 sm:grid-cols-[1.4fr_0.6fr_auto]">
          <Field label="Grant credits to" bind:value={grantCreditsTo} placeholder="Pick an admin email" />
          <Field label="Amount" bind:value={grantCreditsAmount} placeholder="1" />
          <div class="flex items-end">
            <Button size="sm" disabled={numbersBusy} on:click={grantCredits}>Grant</Button>
          </div>
        </div>
        <div class="mb-4 grid gap-3 md:grid-cols-4">
          <div>
            <p class="mb-1.5 text-[12px] font-medium text-mute">Country</p>
            <Select options={countryOptions} bind:value={selectedCountry} searchable searchPlaceholder="Search country" />
          </div>
          <div>
            <p class="mb-1.5 text-[12px] font-medium text-mute">Operator</p>
            <Select options={operatorOptions} bind:value={selectedOperator} />
          </div>
          <div>
            <p class="mb-1.5 text-[12px] font-medium text-mute">Service</p>
            <Select options={productOptions} bind:value={selectedProduct} searchable searchPlaceholder="Search service" />
          </div>
          <div class="flex items-end">
            <Button disabled={numbersBusy || !selectedProduct} on:click={buyNumber}>
              {ownerBypass ? 'Buy number (free for owner)' : 'Buy number (−1 credit)'}
            </Button>
          </div>
        </div>
        <div class="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)]">
          <div
            class="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2 text-[10px] uppercase tracking-[0.06em] text-mute"
          >
            <span>Recent numbers</span>
            <span>SMS / code</span>
          </div>
          {#each visibleOrders as order (order.id)}
            <div class="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--color-line)] px-3 py-3 last:border-b-0 {String(selectedOrderId) === String(order.id) ? 'bg-[var(--color-paper-2)]' : ''}">
              <button type="button" class="min-w-0 flex-1 text-left" on:click={() => (selectedOrderId = String(order.id))}>
                <p class="font-mono text-[13px] font-medium text-ink">{order.phone || order.id}</p>
                <p class="mt-1 text-[11px] text-mute">
                  {prettySlug(order.product)} · {order.country || '—'} · {order.status || 'unknown'}
                  {#if order.userId}· {order.userId}{/if}
                </p>
                {#if order.latestCode}
                  <p class="mt-1 font-mono text-[16px] font-semibold tracking-[0.08em]">{order.latestCode}</p>
                {/if}
              </button>
              <div class="flex flex-wrap items-center gap-1">
                {#if order.phone}
                  <IconButton label="Copy number" size="sm" on:click={() => copyText(order.phone, `Copied ${order.phone}`)}>
                    <IconCopy size={14} stroke={1.7} />
                  </IconButton>
                {/if}
                {#if order.latestCode}
                  <Button size="sm" variant="ghost" on:click={() => copyText(order.latestCode, `Copied code ${order.latestCode}`)}>
                    {order.latestCode}
                  </Button>
                {/if}
                <IconButton label="Refresh" size="sm" disabled={numbersBusy} on:click={() => refreshNumber(order.id)}>
                  <IconRefresh size={14} stroke={1.7} />
                </IconButton>
                {#if !isClosedStatus(order.status)}
                  <IconButton label="Cancel number" size="sm" disabled={numbersBusy} on:click={() => cancelNumber(order.id)}>
                    <IconX size={14} stroke={1.7} />
                  </IconButton>
                  <IconButton label="Finish number" size="sm" disabled={numbersBusy} on:click={() => finishNumber(order.id)}>
                    <IconSparkles size={14} stroke={1.7} />
                  </IconButton>
                {/if}
              </div>
            </div>
          {:else}
            <p class="px-3 py-8 text-center text-[13px] text-mute">
              {viewAdminId ? `No numbers for ${viewAdminId}.` : 'No numbers yet.'}
            </p>
          {/each}
        </div>
      </section>

      <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-[15px] font-semibold">Users · {total}</h2>
          <div class="flex flex-wrap items-center gap-2">
            <div class="relative">
              <IconSearch
                size={15}
                stroke={1.7}
                class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute"
              />
              <input
                class="h-9 w-[220px] rounded-full border border-[var(--color-line)] bg-[var(--color-paper-2)] pl-9 pr-3 text-[13px] outline-none focus:border-[var(--color-mute-2)]"
                placeholder="Search users"
                bind:value={query}
                on:keydown={(e) => e.key === 'Enter' && reload()}
              />
            </div>
            <Button size="sm" variant="secondary" disabled={busy} on:click={reload}>
              <IconRefresh size={15} stroke={1.7} />
              Refresh
            </Button>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full min-w-[860px] border-separate border-spacing-0 text-left text-[13px]">
            <thead class="text-[11px] uppercase tracking-[0.06em] text-mute">
              <tr>
                <th class="border-b border-[var(--color-line)] px-2 py-2 font-medium">User</th>
                <th class="border-b border-[var(--color-line)] px-2 py-2 font-medium">Plan</th>
                <th class="border-b border-[var(--color-line)] px-2 py-2 font-medium">Accounts</th>
                <th class="border-b border-[var(--color-line)] px-2 py-2 font-medium">Burner</th>
                <th class="border-b border-[var(--color-line)] px-2 py-2 font-medium">Mail</th>
                <th class="border-b border-[var(--color-line)] px-2 py-2 font-medium">Joined</th>
                <th class="border-b border-[var(--color-line)] px-2 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {#each users as user (user.userId)}
                <tr class="align-top hover:bg-[var(--color-paper-2)]">
                  <td class="border-b border-[var(--color-line)] px-2 py-3">
                    <p class="font-medium text-ink">{user.userId}</p>
                    <p class="text-[11px] text-mute">{user.authKind}</p>
                  </td>
                  <td class="border-b border-[var(--color-line)] px-2 py-3">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <Badge tone={planTone(user)}>{user.paid ? user.plan : 'free'}</Badge>
                      {#if user.complimentary}
                        <Badge tone="warn">comp</Badge>
                      {/if}
                    </div>
                    <p class="mt-1 text-[11px] text-mute">{user.status}</p>
                  </td>
                  <td class="border-b border-[var(--color-line)] px-2 py-3">
                    {user.accountCount} / {formatLimit(user.accountLimit)}
                  </td>
                  <td class="border-b border-[var(--color-line)] px-2 py-3">{user.burnerBuysThisMonth}</td>
                  <td class="border-b border-[var(--color-line)] px-2 py-3">{user.mailboxCount}</td>
                  <td class="border-b border-[var(--color-line)] px-2 py-3 text-mute">{formatDate(user.createdAt)}</td>
                  <td class="border-b border-[var(--color-line)] px-2 py-3">
                    <div class="flex flex-wrap gap-1.5">
                      {#if user.paid}
                        <Button size="sm" variant="secondary" disabled={busy} on:click={() => revoke(user.userId)}
                          >Revoke</Button
                        >
                      {:else}
                        <Button size="sm" variant="secondary" disabled={busy} on:click={() => grant(user.userId, 'premium')}
                          >Premium</Button
                        >
                        <Button size="sm" variant="ghost" disabled={busy} on:click={() => grant(user.userId, 'pro')}
                          >Pro</Button
                        >
                      {/if}
                    </div>
                  </td>
                </tr>
              {:else}
                <tr>
                  <td colspan="7" class="px-2 py-8 text-center text-mute">No users found.</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </section>
    {/if}
  </div>
</main>
