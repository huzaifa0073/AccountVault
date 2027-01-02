<script>
  import { onDestroy, onMount } from 'svelte';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import Field from '../components/Field.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Label from '../components/Label.svelte';
  import Modal from '../components/Modal.svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import PasswordField from '../components/PasswordField.svelte';
  import Select from '../components/Select.svelte';
  import Textarea from '../components/Textarea.svelte';
  import AdminNumbers from '../components/AdminNumbers.svelte';
  import AdminUserList from '../components/AdminUserList.svelte';
  import AdminSharedAccountCard from '../components/AdminSharedAccountCard.svelte';
  import AdminMailbox from '../components/AdminMailbox.svelte';
  import MailboxAppearanceDialog from '../components/MailboxAppearanceDialog.svelte';
  import TempMailComposeModal from '../components/TempMailComposeModal.svelte';
  import AdminSupportSummary from '../components/support/AdminSupportSummary.svelte';
  import AdminPasswordSignIn from '../components/AdminPasswordSignIn.svelte';
  import AdminEmergencyLogins from '../components/AdminEmergencyLogins.svelte';
  import AdminMailboxApiKeys from '../components/AdminMailboxApiKeys.svelte';
  import AdminHubFeed from '../components/AdminHubFeed.svelte';
  import AdminProjectBar from '../components/AdminProjectBar.svelte';
  import AdminProjectKeys from '../components/AdminProjectKeys.svelte';
  import AdminGrowth from '../components/AdminGrowth.svelte';
  import ThemeToggle from '../components/ThemeToggle.svelte';
  import { getRedesignTheme } from '../theme.js';
  import { adminSupportUnread } from '$lib/support-client.js';
  import { ADMIN_POLL_MS, NUMBER_POLL_MS, startVisiblePoll } from '$lib/visible-poll.js';
  import {
    IconBrandGoogle,
    IconCreditCard,
    IconExternalLink,
    IconKey,
    IconLogout,
    IconPhone,
    IconPlus,
    IconRefresh,
    IconSearch,
    IconShieldLock,
    IconSparkles,
    IconTrash,
    IconUsers
  } from '../icons.js';

  /** @type {'loading' | 'need_auth' | 'forbidden' | 'ready' | 'error'} */
  let phase = 'loading';
  let adminEmail = '';
  /** Signed in with an emergency email + password login rather than Google. */
  let adminDelegated = false;
  let adminName = '';
  let error = '';
  let notice = '';
  let numbersError = '';
  let numbersNotice = '';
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
  let userOffset = 0;
  let userView = 'active';
  let userPlanFilter = '';

  async function loadUserPage(offset = 0) {
    userOffset = offset;
    await reload();
  }

  async function archiveUsers(userIds, archived) {
    busy = true;
    error = '';
    try {
      const result = await adminApi('archiveUsers', { userIds, archived });
      notice = `${result.count} users ${archived ? 'archived' : 'restored'}. No account data was deleted.`;
      userOffset = 0;
      await reload();
      return true;
    } catch (err) {
      error = err?.message || 'Could not update the user list.';
      return false;
    } finally { busy = false; }
  }

  /** Permanent delete for deletion requests; the server checks `confirm` matches too. */
  async function deleteUser(userId, confirm) {
    busy = true;
    error = '';
    notice = '';
    try {
      const { deleted } = await adminApi('deleteUser', { userId, confirm });
      const extras = [
        deleted?.cancelledSubscriptions?.length ? `${deleted.cancelledSubscriptions.length} subscriptions cancelled` : '',
        deleted?.releasedNumbers ? `${deleted.releasedNumbers} numbers released` : ''
      ].filter(Boolean);
      notice = `Deleted ${deleted?.userId || userId} and all their data${extras.length ? ` (${extras.join(', ')})` : ''}.`;
      await reload();
      return true;
    } catch (err) {
      error = err?.message || 'Could not delete that account.';
      return false;
    } finally { busy = false; }
  }

  /** @type {any[]} */
  let permanentMailboxes = [];
  let mailboxOwner = '';
  let createMailboxOpen = false;
  let newMailboxLocal = '';
  let newMailboxName = '';
  let newMailboxOwner = '';
  let deleteMailboxAddress = '';
  let appearanceAddress = '';
  /** @type {null | { address?: string, messages?: any[], latestCode?: string }} */
  let inbox = null;
  let selectedAddress = '';
  let selectedMessageId = '';
  let inboxLoading = false;
  let inboxRequest = 0;
  /** @type {'inbox' | 'sent'} */
  let mailView = 'inbox';
  /** @type {any[]} */
  let sentMessages = [];
  let sentLoading = false;
  let selectedSentId = '';
  let sentRequest = 0;
  let composeOpen = false;
  let composeFrom = '';
  /** @type {null | { to?: string, subject?: string, body?: string, isReplyOrForward?: boolean }} */
  let composeInitial = null;

  /** Built-in project: the rest of this dashboard (users, mailboxes, numbers) belongs to it. */
  const MAIN_PROJECT = { id: 'loginscout', name: 'LoginScout', url: 'https://loginscout.com' };
  /** @type {{ id: string, name: string, url?: string }[]} */
  let projects = [MAIN_PROJECT];
  /** Kept in the address bar as ?project=, so a refresh or bookmark opens the same project. */
  let projectId = MAIN_PROJECT.id;
  /** @type {AdminProjectBar} */
  let projectBar;
  $: onMainProject = projectId === MAIN_PROJECT.id;
  $: project = projects.find((item) => item.id === projectId) || { id: projectId, name: 'Project', url: '' };
  $: projectOptions = projects.map((item) => ({ value: item.id, label: item.name }));

  /** Every project's logins; `projectAccounts` is the selected project's.
   * @type {any[]} */
  let sharedAccounts = [];
  /** @type {'loading' | 'ready' | 'error'} */
  let accountsPhase = 'loading';
  let accountsRequest = 0;
  let accountsError = '';
  let accountsNotice = '';
  /** Alerts and changes from agents, in every project.
   * @type {any[]} */
  let hubEvents = [];
  /** @type {Record<string, number>} Unread per project. */
  let hubUnread = {};
  let feedOpen = false;
  const FEED_PAGE = 60;
  /** How many of the newest events to ask for. "Show older" raises it until the feed is closed. */
  let feedLimit = FEED_PAGE;
  let hubOlder = false;
  $: onFeedToggle(feedOpen);
  /** Agent keys of every project, without the secret. Empty for emergency logins.
   * @type {any[]} */
  let projectKeys = [];
  $: hubUnreadTotal = Object.values(hubUnread).reduce((sum, count) => sum + count, 0);
  $: emergencyProjects = hubEvents.filter((event) => event.level === 'emergency' && !event.read).map((event) => event.projectId);
  $: projectAccounts = sharedAccounts.filter((account) => account.projectId === projectId);
  $: loginCounts = sharedAccounts.reduce((counts, account) => {
    counts[account.projectId] = (counts[account.projectId] || 0) + 1;
    return counts;
  }, {});
  let accountSearch = '';
  $: accountSearchTerm = accountSearch.trim().toLowerCase();
  $: visibleSharedAccounts = projectAccounts.filter((account) =>
    !accountSearchTerm || [account.title, account.platform, account.category, account.username, account.email]
      .some((value) => String(value || '').toLowerCase().includes(accountSearchTerm))
  );
  let editorOpen = false;
  let editorDetailsOpen = false;
  let editorBusy = false;
  let editingId = '';
  /** The login as it was when Edit was pressed, so a save never replaces a newer version unseen.
   * @type {null | { updatedAt: string, projectId: string }} */
  let editingFrom = null;
  let formProjectId = MAIN_PROJECT.id;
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
  let mailboxPollBusy = false;
  let stopAdminPolls = () => {};
  const adminEtags = new Map();
  const ADMIN_READ_ACTIONS = new Set([
    'listUsers',
    'stats',
    'listPermanentMailboxes',
    'listSharedAccounts',
    'listNumbers',
    'numberCredits',
    'permanentInbox',
    'signupSources'
  ]);

  const planOptions = [
    { value: 'premium', label: 'Premium (comp)' },
    { value: 'pro', label: 'Pro (comp)' }
  ];
  const platformOptions = [
    { value: 'Instagram', label: 'Instagram' },
    { value: 'Discord', label: 'Discord' },
    { value: 'Gmail', label: 'Gmail' },
    { value: 'Google', label: 'Google' },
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
    { value: 'Amazon', label: 'Amazon' },
    { value: 'Other', label: 'Other' }
  ];
  const categoryOptions = [
    { value: 'Social', label: 'Social' },
    { value: 'Work', label: 'Work' },
    { value: 'Gaming', label: 'Gaming' }
  ];

  $: selectedMessage = (inbox?.messages || []).find((message) => String(message.id) === String(selectedMessageId)) || null;
  $: selectedSent = sentMessages.find((message) => String(message.id) === String(selectedSentId)) || null;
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

  /** Last body per read request, so a 304 "unchanged" still returns real data. */
  const adminBodies = new Map();
  const ADMIN_TIMEOUT_MS = 20_000;

  async function adminFetch(action, payload, { useEtag }) {
    const cacheKey = `${action}:${JSON.stringify(payload)}`;
    const headers = { 'content-type': 'application/json' };
    if (useEtag && ADMIN_READ_ACTIONS.has(action) && adminEtags.has(cacheKey) && adminBodies.has(cacheKey)) {
      headers['if-none-match'] = adminEtags.get(cacheKey);
    }
    // No request may hang the dashboard: give up after 20s with a clear error.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ADMIN_TIMEOUT_MS);
    let response;
    try {
      response = await fetch('/api/admin', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
        body: JSON.stringify({ action, ...payload }),
        signal: controller.signal
      });
    } catch (cause) {
      const err = new Error(
        controller.signal.aborted ? 'The server took too long to answer. Try again.' : 'Could not reach LoginScout. Check your connection.'
      );
      err.status = 0;
      err.code = controller.signal.aborted ? 'timeout' : 'network';
      err.cause = cause;
      throw err;
    } finally {
      clearTimeout(timer);
    }
    return { response, cacheKey };
  }

  async function adminApi(action, payload = {}) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const { response, cacheKey } = await adminFetch(action, payload, { useEtag: attempt === 0 });
      const etag = response.headers.get('etag');
      if (response.status === 304) {
        const body = adminBodies.get(cacheKey);
        if (body) return { ...body, unchanged: true };
        continue; // Lost our copy: ask again without If-None-Match.
      }
      const data = await response.json().catch(() => ({}));
      if (response.status === 429 && attempt === 0) {
        // Rare backstop limit: wait the few seconds the server asks for, once.
        const wait = Math.min(Math.max(Number(data.retryAfter || response.headers.get('retry-after')) || 2, 1), 5);
        await new Promise((resolve) => setTimeout(resolve, wait * 1000));
        continue;
      }
      if (!response.ok) {
        const err = new Error(
          response.status === 429 ? 'The admin dashboard is busy. Give it a few seconds and try again.' : data.error || 'Admin request failed.'
        );
        err.status = response.status;
        err.code = data.code;
        throw err;
      }
      if (ADMIN_READ_ACTIONS.has(action)) {
        if (etag) adminEtags.set(cacheKey, etag);
        adminBodies.set(cacheKey, data);
      }
      return data;
    }
    throw Object.assign(new Error('Admin request failed. Try again.'), { status: 0 });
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
      return true;
    } catch {
      error = 'Could not copy.';
      return false;
    }
  }

  /** Copy on a shared login: the card itself says "Copied" or shows what went wrong. */
  async function copyCredential(value) {
    try {
      await navigator.clipboard.writeText(String(value || ''));
      return true;
    } catch {
      return false;
    }
  }

  /** GET with a time limit, so the access check itself can never hang the page. */
  async function getJson(url, timeoutMs = ADMIN_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { credentials: 'same-origin', signal: controller.signal });
      return { ok: response.ok, status: response.status, data: await response.json().catch(() => ({})) };
    } finally {
      clearTimeout(timer);
    }
  }

  async function bootstrap() {
    phase = 'loading';
    error = '';
    let me;
    try {
      // Ask the admin API directly: it accepts a Google admin or an emergency email + password login.
      me = await getJson('/api/admin');
    } catch {
      phase = 'error';
      error = 'Could not reach the admin server. Check your connection and try again.';
      return;
    }
    if (!me.ok) {
      if (me.status !== 401 && me.status !== 403) {
        phase = 'error';
        error = me.data?.error || 'Admin is temporarily unavailable. Try again in a minute.';
        return;
      }
      const session = await getJson('/api/auth/session', 8_000).catch(() => ({ data: {} }));
      phase = me.status === 403 ? 'forbidden' : 'need_auth';
      error = me.status === 403 ? me.data?.error || 'Admin access denied.' : '';
      adminEmail = session?.data?.email || '';
      return;
    }
    adminEmail = me.data.email || '';
    adminName = me.data.name || '';
    adminDelegated = Boolean(me.data.delegated);
    mailboxOwner = adminEmail;
    // Access is confirmed: show the dashboard now. Each section fills in on its
    // own, so one slow request (e.g. the 5sim catalog) can't hold the page.
    phase = 'ready';
    void loadDashboard();
  }

  async function loadDashboard() {
    // reload() also loads the shared accounts.
    await Promise.allSettled([reload({ seedMailboxes: true }), loadNumbers()]);
    void prefetchInboxes();
    const numbers = new URLSearchParams(window.location.search).get('numbers');
    if (numbers === 'success') {
      notice = 'Credit purchase complete. Balance updates after Stripe webhook.';
      await loadCredits().catch(() => {});
      clearNumbersParam();
    } else if (numbers === 'cancelled') {
      notice = 'Credit checkout cancelled.';
      clearNumbersParam();
    }
  }

  function clearNumbersParam() {
    const url = new URL(window.location.href);
    url.searchParams.delete('numbers');
    window.history.replaceState(window.history.state, '', url.pathname + url.search);
  }

  async function loadPermanent(seed = false) {
    const data = await adminApi(seed ? 'ensurePermanentMailboxes' : 'listPermanentMailboxes');
    if (data.unchanged) return data;
    permanentMailboxes = data.mailboxes || [];
    return data;
  }

  async function reload({ seedMailboxes = false } = {}) {
    busy = true;
    error = '';
    // On its own, so a slow or failed user list never holds back the logins.
    const accounts = loadSharedAccounts().catch(() => {});
    try {
      const data = await adminApi('listUsers', { query, limit: 50, offset: userOffset, view: userView, planFilter: userPlanFilter });
      if (!data.unchanged) {
        users = data.users || [];
        total = Number(data.total || 0);
        stats = data.stats || null;
      }
      await loadPermanent(seedMailboxes);
      await accounts;
    } catch (err) {
      error = err?.message || 'Could not load users.';
      await onAccessEnded(err);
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
      notice = `Mailboxes refreshed${data.seeded ? `; restored ${data.seeded} default address(es)` : ''}.`;
      if (selectedAddress) await refreshSelectedInbox({ silent: true });
    } catch (err) {
      error = err?.message || 'Could not refresh permanent mailboxes.';
    } finally {
      busy = false;
    }
  }

  /** address -> last loaded mailbox, so switching back shows it instantly. */
  const inboxCache = new Map();
  let inboxRefreshing = false;

  function rememberInbox(mailbox) {
    const key = String(mailbox?.address || '').trim().toLowerCase();
    if (key) inboxCache.set(key, mailbox);
    return mailbox;
  }

  async function fetchInbox(address) {
    const data = await adminApi('permanentInbox', { address, limit: 50 });
    return rememberInbox(data.mailbox || { address, messages: [] });
  }

  async function refreshSelectedInbox({ silent = false } = {}) {
    const next = String(selectedAddress || '').trim().toLowerCase();
    if (!next) return;
    const requestId = inboxRequest;
    try {
      const nextInbox = await fetchInbox(next);
      if (requestId !== inboxRequest || !sameAddress(selectedAddress, next)) return;
      inbox = nextInbox;
      const ids = new Set((nextInbox.messages || []).map((message) => String(message.id)));
      if (selectedMessageId && !ids.has(String(selectedMessageId))) selectedMessageId = '';
    } catch (err) {
      if (silent || requestId !== inboxRequest) return;
      error = err?.message || 'Could not load inbox.';
    }
  }

  /** Quietly load the other mailboxes once, so the first switch is instant too. */
  let prefetched = false;
  async function prefetchInboxes() {
    if (prefetched) return;
    prefetched = true;
    for (const box of permanentMailboxes.slice(0, 8)) {
      const address = String(box.address || '').toLowerCase();
      if (!address || inboxCache.has(address) || !Number(box.messageCount || 0)) continue;
      if (phase !== 'ready' || (typeof document !== 'undefined' && document.hidden)) return;
      await fetchInbox(address).catch(() => {});
    }
  }

  /** Server-side read state: optimistic in the UI, then saved. */
  async function markRead({ address = '', id = '', all = false } = {}) {
    const target = all ? '' : String(address || '').trim().toLowerCase();
    const touches = (box) => all || sameAddress(box.address, target);
    const clear = (mailbox) =>
      mailbox
        ? {
            ...mailbox,
            messages: (mailbox.messages || []).map((message) =>
              !id || String(message.id) === String(id) ? { ...message, unread: false } : message
            )
          }
        : mailbox;
    if (inbox && touches(inbox)) inbox = clear(inbox);
    for (const [key, mailbox] of inboxCache) if (touches({ address: key })) inboxCache.set(key, clear(mailbox));
    permanentMailboxes = permanentMailboxes.map((box) =>
      touches(box)
        ? { ...box, unreadCount: id ? Math.max(0, Number(box.unreadCount || 0) - 1) : 0, unreadCapped: id ? box.unreadCapped : false }
        : box
    );
    try {
      await adminApi('markPermanentRead', all ? {} : { address: target, messageId: id || undefined });
    } catch (err) {
      error = err?.message || 'Could not mark mail as read.';
    }
  }

  async function refreshMailboxesSilent() {
    if (phase !== 'ready' || busy || inboxLoading || mailboxPollBusy) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    mailboxPollBusy = true;
    const requestId = inboxRequest;
    const address = selectedAddress;
    try {
      const data = await adminApi('listPermanentMailboxes');
      if (phase !== 'ready' || busy) return;
      if (!data.unchanged) permanentMailboxes = data.mailboxes || [];
      const selected = (data.unchanged ? permanentMailboxes : data.mailboxes || permanentMailboxes).find((box) =>
        sameAddress(box.address, address)
      );
      const latest = selected?.latestReceivedAt || '';
      const currentLatest = inbox?.messages?.[0]?.receivedAt || inbox?.latestMessage?.receivedAt || '';
      if (
        address &&
        latest &&
        latest !== currentLatest &&
        sameAddress(selectedAddress, address) &&
        requestId === inboxRequest &&
        !inboxLoading
      ) {
        await refreshSelectedInbox({ silent: true });
      }
    } catch {
      /* Keep the last good mailbox snapshot; the next poll retries. */
    } finally {
      mailboxPollBusy = false;
    }
  }

  async function refreshOpenNumbers() {
    if (!numbersReady || numbersBusy) return;
    const open = orders
      .filter((order) => !isClosedStatus(order.status) && String(order.status || '').toUpperCase() !== 'RECEIVED')
      .slice(0, 3);
    for (const order of open) {
      if (typeof document !== 'undefined' && document.hidden) return;
      await refreshNumber(order.id, { silent: true });
    }
  }

  async function openInbox(address) {
    const next = String(address || '').trim().toLowerCase();
    if (!next) return;
    const requestId = ++inboxRequest;
    error = '';
    notice = '';
    if (!sameAddress(selectedAddress, next)) {
      sentMessages = [];
      selectedSentId = '';
    }
    selectedAddress = next;
    selectedMessageId = '';
    if (mailView === 'sent') void loadSent(next);
    // Show what we already have immediately; only blank when there's nothing yet.
    const cached = inboxCache.get(next);
    if (cached) {
      inbox = cached;
      inboxLoading = false;
      inboxRefreshing = true;
    } else {
      if (!sameAddress(inbox?.address, next)) inbox = { address: next, messages: [] };
      inboxLoading = true;
    }
    try {
      const fresh = await fetchInbox(next);
      if (requestId !== inboxRequest) return;
      inbox = fresh;
    } catch (err) {
      if (requestId !== inboxRequest) return;
      if (!cached) inbox = { address: next, messages: [] };
      error = err?.message || 'Could not load inbox.';
    } finally {
      if (requestId === inboxRequest) {
        inboxLoading = false;
        inboxRefreshing = false;
      }
    }
  }

  function closeInbox() {
    inboxRequest += 1;
    sentRequest += 1;
    inboxLoading = false;
    inboxRefreshing = false;
    sentLoading = false;
    inbox = null;
    selectedAddress = '';
    selectedMessageId = '';
    sentMessages = [];
    selectedSentId = '';
  }

  async function loadSent(address = selectedAddress) {
    const next = String(address || '').trim().toLowerCase();
    if (!next) return;
    const requestId = ++sentRequest;
    sentLoading = true;
    try {
      const data = await adminApi('permanentSent', { address: next, limit: 100 });
      if (requestId !== sentRequest || !sameAddress(selectedAddress, next)) return;
      sentMessages = data.sent || [];
      if (selectedSentId && !sentMessages.some((message) => String(message.id) === String(selectedSentId))) {
        selectedSentId = '';
      }
    } catch (err) {
      if (requestId === sentRequest) error = err?.message || 'Could not load sent messages.';
    } finally {
      if (requestId === sentRequest) sentLoading = false;
    }
  }

  function setMailView(view) {
    mailView = view === 'sent' ? 'sent' : 'inbox';
    if (mailView === 'sent') void loadSent();
  }

  function openCompose(initial = null) {
    composeFrom = selectedAddress || permanentMailboxes[0]?.address || '';
    composeInitial = initial;
    composeOpen = true;
  }

  function replyTo(message) {
    if (!message) return;
    const quoted = String(message.body || '').trim();
    const when = message.receivedAt ? new Date(message.receivedAt).toLocaleDateString() : 'earlier';
    const subject = String(message.subject || '').trim();
    openCompose({
      to: message.from || '',
      subject: /^re:/i.test(subject) ? subject : `Re: ${subject || '(no subject)'}`,
      body: quoted ? `\n\nOn ${when}, ${message.from || 'sender'} wrote:\n> ${quoted.split('\n').join('\n> ')}` : '',
      isReplyOrForward: true
    });
  }

  /** Adapter so the shared compose modal talks to the admin API. */
  function composeApi(action, payload = {}) {
    if (action === 'outbound-status') return adminApi('outboundStatus');
    if (action === 'send') return adminApi('sendPermanentMail', payload);
    return Promise.reject(new Error('Unsupported mail action.'));
  }

  async function handleComposeSent(event) {
    const from = String(event.detail?.from || '').trim().toLowerCase();
    error = '';
    notice = from ? `Message sent from ${from}.` : 'Message sent.';
    if (!from) return;
    if (!sameAddress(selectedAddress, from)) await openInbox(from);
    mailView = 'sent';
    selectedSentId = String(event.detail?.id || '');
    await loadSent(from);
  }

  async function deleteSent(message) {
    if (!message?.id || !selectedAddress) return;
    const label = message.subject || message.to || message.id;
    if (!window.confirm(`Remove this message from Sent?\n\n${label}\n\nThis only clears it from the Sent folder. It does not unsend it.`)) return;
    busy = true;
    error = '';
    notice = '';
    try {
      await adminApi('deletePermanentSent', { address: selectedAddress, messageId: message.id });
      sentMessages = sentMessages.filter((item) => String(item.id) !== String(message.id));
      if (String(selectedSentId) === String(message.id)) selectedSentId = '';
      notice = 'Removed from Sent.';
    } catch (err) {
      error = err?.message || 'Could not remove the sent message.';
    } finally {
      busy = false;
    }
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
        ? rememberInbox({
            ...inbox,
            messages: remaining,
            latestCode: remaining.find((item) => item.code)?.code || null,
            latestMessage: remaining[0] || null
          })
        : null;
      if (String(selectedMessageId) === String(message.id)) selectedMessageId = '';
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

  async function createMailbox() {
    busy = true;
    error = '';
    notice = '';
    try {
      const data = await adminApi('createPermanentMailbox', {
        localPart: newMailboxLocal,
        displayName: newMailboxName,
        userId: newMailboxOwner
      });
      permanentMailboxes = data.mailboxes || [];
      createMailboxOpen = false;
      newMailboxLocal = '';
      newMailboxName = '';
      await openInbox(data.mailbox.address);
      notice = `Created ${data.mailbox.address}.`;
    } catch (err) {
      error = err?.message || 'Could not create mailbox.';
    } finally {
      busy = false;
    }
  }

  $: appearanceBox = appearanceAddress
    ? permanentMailboxes.find((box) => sameAddress(box.address, appearanceAddress)) || null
    : null;

  async function saveMailboxAppearance(detail) {
    busy = true;
    error = '';
    notice = '';
    try {
      const data = await adminApi('updateMailboxAppearance', detail);
      permanentMailboxes = data.mailboxes || permanentMailboxes;
      appearanceAddress = '';
      notice = `Updated the logo for ${detail.address}.`;
    } catch (err) {
      error = err?.message || 'Could not save the logo.';
    } finally {
      busy = false;
    }
  }

  async function deleteMailbox() {
    if (!deleteMailboxAddress) return;
    busy = true;
    error = '';
    notice = '';
    try {
      const data = await adminApi('deletePermanentMailbox', { address: deleteMailboxAddress });
      permanentMailboxes = data.mailboxes || [];
      if (sameAddress(selectedAddress, deleteMailboxAddress)) closeInbox();
      notice = `Deleted ${deleteMailboxAddress}.`;
      deleteMailboxAddress = '';
    } catch (err) {
      error = err?.message || 'Could not delete mailbox.';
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

  /** While a deploy rolls out, an older server may answer without a project: those logins are LoginScout's. */
  function withProject(account) {
    return { ...account, projectId: account.projectId || MAIN_PROJECT.id };
  }

  /** Loads the projects, their logins and the notifications. Only the newest request is applied. */
  async function loadSharedAccounts() {
    const request = ++accountsRequest;
    let data;
    try {
      data = await adminApi('listSharedAccounts', { events: feedLimit });
    } catch (err) {
      if (request === accountsRequest && accountsPhase !== 'ready') accountsPhase = 'error';
      throw err;
    }
    if (request !== accountsRequest) return data;
    projects = data.projects?.length ? data.projects : [MAIN_PROJECT];
    sharedAccounts = (data.accounts || []).map(withProject);
    hubEvents = data.events || [];
    hubUnread = data.unread || {};
    hubOlder = Boolean(data.older);
    projectKeys = data.keys || [];
    accountsPhase = 'ready';
    if (!projects.some((item) => item.id === projectId)) selectProject(MAIN_PROJECT.id);
    return data;
  }

  function retryAccounts() {
    accountsPhase = 'loading';
    loadSharedAccounts().catch(() => {});
  }

  function selectProject(id) {
    if (id === projectId) return;
    projectId = id;
    accountSearch = '';
    accountsError = '';
    accountsNotice = '';
    if (editingId) {
      resetEditor();
      editorOpen = false;
    }
    // A new login being typed goes to the project you are now looking at.
    formProjectId = id;
    syncAddress();
    window.scrollTo({ top: 0 });
  }

  /** Keeps ?project= right. Also runs after Back, which on phones is how a dialog closes. */
  function syncAddress() {
    const url = new URL(window.location.href);
    if (phase !== 'ready' || !/^\/admin\/?$/.test(url.pathname)) return;
    if (projectId === MAIN_PROJECT.id) url.searchParams.delete('project');
    else url.searchParams.set('project', projectId);
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url.pathname + url.search);
  }

  /** Shows what an action did at once; the reload after it only confirms it. */
  function updateEvents(ids, change) {
    for (const event of hubEvents) {
      if (ids.includes(event.id) && !event.read) hubUnread[event.projectId] = Math.max(0, (hubUnread[event.projectId] || 0) - 1);
    }
    hubUnread = hubUnread;
    hubEvents = hubEvents.map((event) => (ids.includes(event.id) ? { ...event, ...change, read: true } : event));
  }

  async function markHubRead(ids) {
    await adminApi('markHubEventsRead', { ids });
    updateEvents(ids, {});
    await loadSharedAccounts().catch(() => {});
  }

  function onFeedToggle(isOpen) {
    if (isOpen || feedLimit === FEED_PAGE) return;
    feedLimit = FEED_PAGE;
    loadSharedAccounts().catch(() => {});
  }

  async function showOlderEvents() {
    const before = feedLimit;
    // More than is listed now, so there is always something new to show.
    feedLimit = hubEvents.length + FEED_PAGE;
    try {
      await loadSharedAccounts();
    } catch (err) {
      feedLimit = before;
      throw err;
    }
  }

  function showKeys(keys) {
    projectKeys = keys;
    // Also replaces a refresh that started before the change.
    loadSharedAccounts().catch(() => {});
  }

  async function undoHubEvent(id) {
    await adminApi('undoHubEvent', { id });
    updateEvents([id], { undone: true, canUndo: false });
    await loadSharedAccounts().catch(() => {
      throw new Error('Undone. The login on the page is still the old one: reload the page to see the change.');
    });
  }

  async function saveProject(input) {
    const { project: saved } = await adminApi('saveProject', { project: input });
    // Show it now; the reload below only confirms it.
    projects = input.id ? projects.map((item) => (item.id === saved.id ? saved : item)) : [...projects, saved];
    if (!input.id) selectProject(saved.id);
    await loadSharedAccounts().catch(() => {});
  }

  async function deleteProject(id, discardDeleted) {
    await adminApi('deleteProject', { id, discardDeleted });
    projects = projects.filter((item) => item.id !== id);
    if (projectId === id) selectProject(MAIN_PROJECT.id);
    await loadSharedAccounts().catch(() => {});
  }

  function resetEditor() {
    editingId = '';
    editingFrom = null;
    formProjectId = projectId;
    formTitle = '';
    formPlatform = 'Instagram';
    formCustomPlatform = '';
    formCategory = 'Social';
    formUsername = '';
    formEmail = '';
    formPassword = '';
    formUrl = '';
    formNotes = '';
    editorDetailsOpen = false;
    confirmDeleteId = '';
  }

  function openNewAccount() {
    resetEditor();
    accountsError = '';
    editorOpen = true;
  }

  /** What was typed stays for the next "Add login", but its error makes no sense without the form. */
  function cancelEditor() {
    editorOpen = false;
    accountsError = '';
  }

  function focusSharedEditor(node) {
    const focus = () => {
      node.querySelector('input')?.focus({ preventScroll: true });
      node.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    };
    focus();
    return { update: focus };
  }

  function openEditAccount(account) {
    accountsError = '';
    editingId = account.id;
    editingFrom = { updatedAt: account.updatedAt, projectId: account.projectId };
    formProjectId = account.projectId;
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
    editorDetailsOpen = Boolean(formUrl || formNotes);
    confirmDeleteId = '';
    editorOpen = true;
  }

  function platformValue() {
    return formPlatform === 'Other' ? String(formCustomPlatform || '').trim() || 'Other' : formPlatform;
  }

  async function saveAccount() {
    if (editorBusy) return;
    const platform = platformValue();
    if (formPlatform === 'Other' && (!formCustomPlatform || !String(formCustomPlatform).trim())) {
      accountsError = 'Enter a custom platform name, or pick Google / Gmail from the list.';
      return;
    }
    editorBusy = true;
    accountsError = '';
    accountsNotice = '';
    const wasEditing = Boolean(editingId);
    const target = formProjectId;
    try {
      const data = await adminApi('saveSharedAccount', {
        account: {
          id: editingId || undefined,
          baseUpdatedAt: editingFrom?.updatedAt,
          projectId: target,
          title: formTitle || platform,
          platform,
          category: formCategory,
          username: formUsername,
          email: formEmail,
          password: formPassword,
          url: formUrl,
          notes: formNotes
        }
      });
      const saved = withProject(data.account);
      // Show it now, so an old password is never on screen even if the reload below fails.
      sharedAccounts = [saved, ...sharedAccounts.filter((account) => account.id !== saved.id)];
      const savedIn = projects.find((item) => item.id === saved.projectId)?.name || 'another project';
      if (saved.projectId !== target) accountsError = `Saved ${saved.title}, but in ${savedIn}. Reload the page, then move it.`;
      else accountsNotice = saved.projectId === projectId ? `${wasEditing ? 'Updated' : 'Saved'} ${saved.title}.` : `Saved ${saved.title} in ${savedIn}.`;
      resetEditor();
      editorOpen = false;
      accountSearch = '';
      await loadSharedAccounts().catch(() => {});
    } catch (err) {
      if (err?.code === 'stale' || err?.code === 'deleted') await explainConflict();
      else accountsError = err?.message || 'Could not save account.';
    } finally {
      editorBusy = false;
    }
  }

  /** Someone else changed or deleted the login being edited. Keep what was typed; a second save replaces theirs. */
  async function explainConflict() {
    const loaded = await loadSharedAccounts().catch(() => null);
    if (!loaded) {
      accountsError = 'This login changed while you were editing. Check your connection and save again.';
      return;
    }
    const latest = (loaded.accounts || []).map(withProject).find((account) => account.id === editingId);
    if (!latest) {
      editingId = '';
      editingFrom = null;
      accountsError = 'This login was deleted while you were editing. Save again to add it back.';
      return;
    }
    if (formProjectId === editingFrom?.projectId) formProjectId = latest.projectId;
    editingFrom = { updatedAt: latest.updatedAt, projectId: latest.projectId };
    accountsError = 'An agent or another admin changed this login while you were editing. Its card now shows their version. Save again to replace it with yours.';
  }

  /** The editor's own Delete button. */
  async function removeAccount(id) {
    accountsError = '';
    try {
      await deleteLogin(id);
    } catch (err) {
      accountsError = err?.message || 'Could not delete account.';
    }
  }

  /** Throws with a message to show. */
  async function deleteLogin(id) {
    editorBusy = true;
    accountsNotice = '';
    try {
      await adminApi('deleteSharedAccount', { id });
      if (editingId === id) {
        resetEditor();
        editorOpen = false;
      }
      confirmDeleteId = '';
      accountsNotice = 'Login deleted.';
      sharedAccounts = sharedAccounts.filter((account) => account.id !== id);
      await loadSharedAccounts().catch(() => {});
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
    if (data.unchanged) return data;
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
    numbersError = '';
    numbersNotice = '';
    try {
      const data = await adminApi('checkoutNumberCredits', { pack });
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      throw new Error('Stripe checkout did not return a URL.');
    } catch (err) {
      numbersError = err?.message || 'Could not start credit checkout.';
    } finally {
      numbersBusy = false;
    }
  }

  async function grantCredits() {
    const userId = String(grantCreditsTo || '').trim();
    const credits = Number(grantCreditsAmount);
    if (!userId) {
      numbersError = 'Enter an admin email to grant credits.';
      numbersNotice = '';
      return;
    }
    numbersBusy = true;
    numbersError = '';
    numbersNotice = '';
    try {
      const data = await adminApi('grantNumberCredits', { userId, credits });
      numbersNotice = `Granted ${data.grant?.delta || credits} credit(s) to ${data.grant?.userId || userId}. Balance: ${data.grant?.balance ?? '—'}.`;
      grantCreditsTo = '';
      grantCreditsAmount = '1';
      viewAdminId = String(data.grant?.userId || userId).toLowerCase();
      await Promise.all([loadCredits(), loadOrders()]);
    } catch (err) {
      numbersError = err?.message || 'Grant credits failed.';
    } finally {
      numbersBusy = false;
    }
  }

  async function buyNumber() {
    if (!canBuyNumber) {
      numbersNotice = '';
      numbersError = ownerBypass
        ? 'Choose a service first.'
        : 'You have 0 credits. Buy a credit pack or grant credits before purchasing a number.';
      return;
    }
    numbersBusy = true;
    numbersError = '';
    numbersNotice = '';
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
      numbersNotice = data.credit?.bypass
        ? `Bought ${data.order?.phone || 'number'} (owner bypass — no credit spent).`
        : `Bought ${data.order?.phone || 'number'} (−1 credit).`;
    } catch (err) {
      numbersError = err?.message || 'Could not buy number.';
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
      numbersError = '';
    }
    try {
      const previous = orders.find((order) => String(order.id) === orderId);
      const data = await adminApi('checkNumber', { id: orderId });
      if (data.order) {
        const arrived = !previous?.sms?.length && Boolean(data.order.sms?.length || data.order.latestCode);
        rememberOrder(data.order);
        if (arrived) {
          numbersNotice = `SMS received · ${data.order.phone || 'number'}${data.order.latestCode ? ` · Code: ${data.order.latestCode}` : ''}`;
        }
      }
    } catch (err) {
      if (!silent) numbersError = err?.message || 'Could not refresh number.';
    } finally {
      if (!silent) numbersBusy = false;
    }
  }

  async function cancelNumber(id) {
    const orderId = String(id || '').trim();
    if (!orderId) return;
    numbersBusy = true;
    numbersError = '';
    numbersNotice = '';
    try {
      const data = await adminApi('cancelNumber', { id: orderId });
      if (data.order) rememberOrder(data.order);
      if (data.credit?.balance != null) creditBalance = Number(data.credit.balance);
      numbersNotice = data.credit?.refunded
        ? `Number cancelled — 1 credit refunded (balance ${data.credit.balance}).`
        : 'Number cancelled.';
      await loadCredits();
    } catch (err) {
      numbersError = err?.message || 'Cancel failed.';
    } finally {
      numbersBusy = false;
    }
  }

  async function removeNumber(id) {
    const orderId = String(id || '').trim();
    if (!orderId) return;
    numbersBusy = true;
    numbersError = '';
    numbersNotice = '';
    try {
      await adminApi('removeNumber', { id: orderId });
      orders = orders.filter((order) => String(order.id) !== orderId);
      if (String(selectedOrderId) === orderId) selectedOrderId = '';
      numbersNotice = 'Removed from history.';
    } catch (err) {
      numbersError = err?.message || 'Could not remove that number.';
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

  // Same theme context as the vault (VaultAppProvider): persists and updates <html data-theme>.
  const { theme: adminTheme, toggleTheme: toggleAdminTheme } = getRedesignTheme();

  async function signOut() {
    // Polls stay registered (they skip work unless phase is 'ready'), so signing in
    // again on this page, e.g. with an emergency login, resumes them.
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {
      /* ignore */
    }
    clearAdmin();
    phase = 'need_auth';
  }

  /**
   * Signed out or switched account elsewhere: show that instead of an old page with "nothing new".
   * A login or email being written keeps the page; saving or sending it explains the problem.
   */
  async function onAccessEnded(err) {
    if ((err?.status !== 401 && err?.status !== 403) || phase !== 'ready' || editorOpen || composeOpen) return;
    clearAdmin();
    await bootstrap();
  }

  /** Nothing from the hub, passwords least of all, stays in memory once access has ended. */
  function clearAdmin() {
    adminEmail = '';
    adminName = '';
    adminDelegated = false;
    users = [];
    stats = null;
    accountsRequest += 1;
    accountsPhase = 'loading';
    sharedAccounts = [];
    hubEvents = [];
    hubUnread = {};
    hubOlder = false;
    projectKeys = [];
    feedOpen = false;
    projects = [MAIN_PROJECT];
    resetEditor();
    editorOpen = false;
    composeOpen = false;
    composeInitial = null;
    createMailboxOpen = false;
    deleteMailboxAddress = '';
    appearanceAddress = '';
    permanentMailboxes = [];
    inboxRequest += 1;
    inboxLoading = false;
    inboxRefreshing = false;
    inbox = null;
    inboxCache.clear();
    adminBodies.clear();
    adminEtags.clear();
    prefetched = false;
    selectedAddress = '';
    selectedMessageId = '';
    orders = [];
    selectedOrderId = '';
    numbersReady = false;
  }

  onMount(() => {
    projectId = new URLSearchParams(window.location.search).get('project') || MAIN_PROJECT.id;
    formProjectId = projectId;
    const stopMail = startVisiblePoll(() => refreshMailboxesSilent(), { intervalMs: ADMIN_POLL_MS });
    const stopNumbers = startVisiblePoll(() => refreshOpenNumbers(), { intervalMs: NUMBER_POLL_MS });
    // Agents work in the background: their logins and alerts appear here without a refresh.
    const stopHub = startVisiblePoll(
      async () => {
        if (phase !== 'ready' || editorBusy) return;
        try {
          await loadSharedAccounts();
        } catch (err) {
          await onAccessEnded(err);
          throw err;
        }
      },
      { intervalMs: ADMIN_POLL_MS }
    );
    stopAdminPolls = () => {
      stopMail();
      stopNumbers();
      stopHub();
    };
    void bootstrap();
    return () => stopAdminPolls();
  });

  onDestroy(() => {
    stopAdminPolls();
    if (catalogTimer) window.clearTimeout(catalogTimer);
  });

  $: if (numbersReady && selectedCountry) scheduleCatalog();
  $: if (numbersReady && selectedOperator) scheduleCatalog();
</script>

<svelte:window on:popstate={syncAddress} />

<svelte:head>
  <title>{phase === 'ready' && hubUnreadTotal ? `(${hubUnreadTotal}) ` : ''}{phase === 'ready' && !onMainProject ? `${project.name} · Admin` : 'Admin · LoginScout'}</title>
</svelte:head>

<main class="admin-canvas rd-root min-h-[100dvh] text-ink">
  <div class="admin-content mx-auto flex w-full max-w-[1500px] flex-col gap-5 px-4 py-6 sm:px-6">
    <header
      class="admin-surface flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-4"
    >
      <div class="flex min-w-0 items-center gap-3">
        <LogoMark size={34} />
        <div class="min-w-0">
          <p class="text-[11px] uppercase tracking-[0.08em] text-mute">{phase === 'ready' ? 'Admin hub' : 'LoginScout'}</p>
          <h1 class="truncate text-[18px] font-semibold tracking-[-0.02em]">{phase === 'ready' ? project.name : 'Admin dashboard'}</h1>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        {#if adminEmail}
          <span class="truncate text-[12px] text-mute">{adminName || adminEmail}</span>
        {/if}
        {#if phase === 'ready' && adminDelegated}
          <span class="rounded-full border border-[var(--color-line)] px-2 py-0.5 text-[11px] font-semibold text-mute" title="Signed in with an emergency email + password login">Emergency login</span>
        {/if}
        {#if phase === 'ready' && onMainProject}
          <a
            href="/admin/support"
            class="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--color-line)] px-3.5 text-sm font-medium text-ink hover:bg-[var(--color-paper-3)]"
          >
            Support tickets
            {#if $adminSupportUnread}
              <span class="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-[#e11d48] px-1.5 text-[11px] font-bold leading-5 text-white">{$adminSupportUnread}</span>
            {/if}
          </a>
        {/if}
        <ThemeToggle theme={$adminTheme} size="sm" on:click={toggleAdminTheme} />
        {#if onMainProject}
          <Button size="sm" variant="secondary" href="/app">Open app</Button>
        {/if}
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
          <Button href={`/api/auth/google/start?next=${encodeURIComponent(onMainProject ? '/admin' : `/admin?project=${encodeURIComponent(projectId)}`)}`}>
            <IconBrandGoogle size={16} stroke={1.7} />
            Continue with Google
          </Button>
          <AdminPasswordSignIn idPrefix="admin-page" on:signedIn={() => bootstrap()} />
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
          <AdminPasswordSignIn idPrefix="admin-forbidden" on:signedIn={() => bootstrap()} />
        </div>
      </section>
    {:else if phase === 'error'}
      <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-8">
        <div class="mx-auto flex max-w-md flex-col items-center gap-3 text-center" role="alert">
          <IconRefresh size={26} stroke={1.7} class="text-mute" />
          <h2 class="text-[17px] font-semibold">Couldn't open the admin dashboard</h2>
          <p class="text-[13px] text-mute">{error || 'Something went wrong. Try again.'}</p>
          <Button on:click={() => bootstrap()}>Try again</Button>
        </div>
      </section>
    {:else}
      <AdminProjectBar
        bind:this={projectBar}
        {projects}
        selectedId={projectId}
        mainId={MAIN_PROJECT.id}
        counts={loginCounts}
        unread={hubUnread}
        emergencies={emergencyProjects}
        ready={accountsPhase === 'ready'}
        locked={editorBusy}
        onselect={selectProject}
        onsave={saveProject}
        ondelete={deleteProject}
        onfeed={() => (feedOpen = true)}
      />

      <AdminHubFeed
        bind:open={feedOpen}
        events={hubEvents}
        older={hubOlder}
        {projects}
        locked={editorBusy}
        onolder={showOlderEvents}
        onread={markHubRead}
        onundo={undoHubEvent}
        onproject={selectProject}
      />

      <section class="shared-accounts-section rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4 sm:p-5" aria-labelledby="shared-accounts-heading">
        <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div class="flex min-w-0 items-start gap-2.5">
            <span class="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--color-line)] bg-[var(--color-paper-2)] text-ink">
              <IconKey size={15} stroke={1.7} />
            </span>
            <div class="min-w-0">
              <h2 id="shared-accounts-heading" class="text-[15px] font-semibold tracking-[-0.01em]">{project.name} accounts
                {#if project.url && !onMainProject}
                  <a class="ml-1 inline-flex align-[-2px] text-mute hover:text-ink" href={project.url} target="_blank" rel="noreferrer" aria-label={`Open the ${project.name} website`} title={project.url}>
                    <IconExternalLink size={14} stroke={1.8} />
                  </a>
                {/if}
              </h2>
              <p class="mt-0.5 text-[12px] leading-snug text-mute">
                Shared logins for this project only. Click any credential to copy it.
              </p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
          {#if !onMainProject && accountsPhase === 'ready'}
            <button
              type="button"
              class="inline-flex h-11 shrink-0 items-center rounded-xl border border-[var(--color-line)] px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-[var(--color-paper-2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
              on:click={() => projectBar.edit(project)}
            >
              Edit project
            </button>
          {/if}
          <button
            type="button"
            class="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[var(--color-ink)] px-4 text-[13px] font-semibold text-[var(--color-paper)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
            disabled={editorBusy || accountsPhase !== 'ready'}
            aria-expanded={editorOpen}
            aria-controls="shared-account-editor"
            on:click={openNewAccount}
          >
            <IconPlus size={15} stroke={1.8} />
            Add login
          </button>
          </div>
        </div>

        {#if accountsNotice}
          <p class="mb-3 text-[13px] text-ok" role="status">{accountsNotice}</p>
        {/if}
        {#if accountsError && !editorOpen}
          <p class="mb-3 text-[13px] text-danger" role="alert">{accountsError}</p>
        {/if}

        {#if projectAccounts.length}
        <div class="shared-account-toolbar">
          <div class="relative w-full sm:max-w-sm">
            <IconSearch size={16} stroke={1.7} class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
            <input
              type="search"
              aria-label="Search shared accounts"
              placeholder="Find a login, platform, or email"
              bind:value={accountSearch}
              class="h-10 w-full rounded-xl border border-[var(--color-line)] bg-[var(--color-paper-2)] pl-9 pr-3 text-[13px] text-ink placeholder:text-mute focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
            />
          </div>
          <p class="text-[12px] text-mute" role="status">{accountSearchTerm ? `${visibleSharedAccounts.length} of ` : ''}{projectAccounts.length} login{projectAccounts.length === 1 ? '' : 's'}</p>
        </div>
        {/if}

        <div class="shared-workspace" class:with-editor={editorOpen}>
        {#if editorOpen}
          <form id="shared-account-editor" use:focusSharedEditor={editingId} class="shared-editor rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper-2)] p-4" on:submit|preventDefault={saveAccount}>
            <div class="mb-3 flex items-center justify-between gap-2">
              <h3 class="text-[14px] font-semibold text-ink">{editingId ? 'Edit login' : `New ${project.name} login`}</h3>
            </div>
            <div class="grid gap-3">
              {#if projects.length > 1}
                <div>
                  <p class="mb-1.5 text-[12px] font-medium text-mute">Project</p>
                  <Select options={projectOptions} bind:value={formProjectId} ariaLabel="Project this login belongs to" />
                </div>
              {/if}
              <Field id="shared-title" label="Title (optional)" bind:value={formTitle} placeholder={`${project.name} Instagram`} />
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <p class="mb-1.5 text-[12px] font-medium text-mute">Platform</p>
                  <Select options={platformOptions} bind:value={formPlatform} searchable searchPlaceholder="Search platform" ariaLabel="Shared login platform" />
                </div>
                <div>
                  <p class="mb-1.5 text-[12px] font-medium text-mute">Category</p>
                  <Select options={categoryOptions} bind:value={formCategory} ariaLabel="Shared login category" />
                </div>
              </div>
              {#if formPlatform === 'Other'}
                <Field id="shared-custom-platform" label="Custom platform" bind:value={formCustomPlatform} placeholder="LinkedIn" />
              {/if}
              <Field id="shared-username" label="Username" bind:value={formUsername} placeholder="@username" />
              <Field id="shared-email" label="Email" bind:value={formEmail} placeholder="name@example.com" />
              <div>
                <Label forId="shared-password">Password</Label>
                <PasswordField id="shared-password" autocomplete="new-password" bind:value={formPassword} placeholder="Password" />
              </div>
              <details class="shared-editor-details" bind:open={editorDetailsOpen}>
                <summary class="text-[12px] font-medium text-mute">Link and notes (optional)</summary>
                <div class="mt-3 grid gap-3">
                  <Field id="shared-url" label="Profile / login URL" bind:value={formUrl} placeholder="https://instagram.com/username" />
                  <div>
                    <Label forId="shared-notes">Notes</Label>
                    <Textarea id="shared-notes" rows={2} placeholder="2FA, recovery, who owns this…" bind:value={formNotes} />
                  </div>
                </div>
              </details>
            </div>
            {#if accountsError}
              <p class="mt-3 text-[13px] text-danger" role="alert">{accountsError}</p>
            {/if}
            <div class="mt-4 flex flex-wrap gap-2">
              <Button type="submit" disabled={editorBusy}>
                {editorBusy ? 'Saving…' : editingId ? 'Update login' : 'Save login'}
              </Button>
              <Button variant="secondary" disabled={editorBusy} on:click={cancelEditor}>Cancel</Button>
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
          </form>
        {/if}

        {#if visibleSharedAccounts.length}
          <div class="shared-account-grid">
            {#each visibleSharedAccounts as account (account.id)}
              <AdminSharedAccountCard
                {account}
                onCopy={copyCredential}
                editDisabled={editorBusy}
                deleteDisabled={editorBusy}
                on:edit={() => openEditAccount(account)}
                onDelete={() => deleteLogin(account.id)}
              />
            {/each}
          </div>
        {:else}
          <div class="shared-account-empty rounded-2xl border border-dashed border-[var(--color-line)] px-4 py-10 text-center">
            {#if accountsPhase === 'loading'}
              <p class="text-[13px] text-mute">Loading logins…</p>
            {:else if accountsPhase === 'error'}
              <p class="mb-3 text-[13px] font-medium text-ink" role="alert">Couldn't load your projects and logins.</p>
              <Button size="sm" variant="secondary" on:click={retryAccounts}>Try again</Button>
            {:else if projectAccounts.length}
              <p class="text-[13px] font-medium text-ink">No matching logins</p>
              <p class="mb-3 mt-1 text-[12px] text-mute">Try a different name, platform, or email.</p>
              <Button size="sm" variant="secondary" on:click={() => (accountSearch = '')}>Clear search</Button>
            {:else}
              <p class="text-[13px] font-medium text-ink">No {project.name} logins yet</p>
              <p class="mt-1 text-[12px] text-mute">Add its social media and other accounts here. They stay separate from your other projects.</p>
            {/if}
          </div>
        {/if}
        </div>
      </section>

      {#if !adminDelegated && accountsPhase === 'ready'}
        <AdminProjectKeys {project} allKeys={projectKeys} onkeys={showKeys} />
      {/if}

      <!-- LoginScout's own dashboard. Hidden, not removed, on other projects so drafts and one-time keys survive a switch. -->
      <div class="main-project" style:display={onMainProject ? 'contents' : 'none'}>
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

      {#if !adminDelegated}
        <AdminEmergencyLogins />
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

      <AdminGrowth />

      <AdminSupportSummary />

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

      <AdminMailbox
        mailboxes={permanentMailboxes}
        {selectedAddress}
        {inbox}
        {inboxLoading}
        {inboxRefreshing}
        {selectedMessageId}
        {selectedMessage}
        bind:mailboxOwner
        {busy}
        {mailView}
        {sentMessages}
        {sentLoading}
        {selectedSentId}
        {selectedSent}
        {formatDateTime}
        on:seed={seedMailboxes}
        on:compose={() => openCompose()}
        on:reply={(event) => replyTo(event.detail)}
        on:view={(event) => setMailView(event.detail)}
        on:selectSent={(event) => (selectedSentId = String(event.detail || ''))}
        on:deleteSent={(event) => deleteSent(event.detail)}
        on:createRequest={() => {
          newMailboxOwner = mailboxOwner || adminEmail;
          createMailboxOpen = true;
        }}
        on:deleteRequest={(event) => (deleteMailboxAddress = event.detail)}
        on:appearanceRequest={(event) => (appearanceAddress = event.detail)}
        on:close={closeInbox}
        on:open={(event) => openInbox(event.detail)}
        on:assign={(event) => assignMailbox(event.detail)}
        on:delete={(event) => deleteMessage(event.detail)}
        on:select={(event) => (selectedMessageId = String(event.detail || ''))}
        on:markRead={(event) => markRead(event.detail)}
        on:copy={(event) => copyText(event.detail?.value, event.detail?.label)}
      />

      {#if !adminDelegated}
        <AdminMailboxApiKeys mailboxes={permanentMailboxes} />
      {/if}

      <TempMailComposeModal
        bind:open={composeOpen}
        mailboxes={permanentMailboxes}
        defaultFrom={composeFrom}
        initialData={composeInitial}
        tempMailApi={composeApi}
        on:sent={handleComposeSent}
      />

      <Modal open={createMailboxOpen} title="New permanent mailbox" subtitle="Create a @loginscout.com inbox for an existing user." on:close={() => (createMailboxOpen = false)}>
        <form class="grid gap-4" on:submit|preventDefault={createMailbox}>
          <div>
            <label for="new-mailbox-local" class="mb-1.5 block text-[12px] font-medium text-mute">Address</label>
            <div class="flex min-w-0 items-center rounded-xl border border-[var(--color-line)] bg-[var(--color-paper-2)] focus-within:border-[var(--color-accent)]">
              <input id="new-mailbox-local" class="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-[13px] text-ink outline-none" bind:value={newMailboxLocal} required pattern="[A-Za-z0-9][A-Za-z0-9._-]*" maxlength="64" placeholder="billing" autocomplete="off" />
              <span class="shrink-0 pr-3 text-[13px] text-mute">@loginscout.com</span>
            </div>
          </div>
          <Field label="Display name (optional)" bind:value={newMailboxName} placeholder="Customer support" />
          <div>
            <label for="new-mailbox-owner" class="mb-1.5 block text-[12px] font-medium text-mute">Owner username or email</label>
            <input id="new-mailbox-owner" class="w-full rounded-xl border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2.5 text-[13px] text-ink outline-none focus:border-[var(--color-accent)]" bind:value={newMailboxOwner} list="mailbox-owner-options" required placeholder="Choose an existing user" autocomplete="off" />
            <datalist id="mailbox-owner-options">{#each users as user (user.userId)}<option value={user.userId}></option>{/each}</datalist>
          </div>
          <div class="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" on:click={() => (createMailboxOpen = false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>Create mailbox</Button>
          </div>
        </form>
      </Modal>

      <MailboxAppearanceDialog
        box={appearanceBox}
        {busy}
        on:close={() => (appearanceAddress = '')}
        on:save={(event) => saveMailboxAppearance(event.detail)}
      />

      <Modal open={Boolean(deleteMailboxAddress)} title="Delete permanent mailbox?" subtitle="This also deletes the messages in this inbox. This cannot be undone." on:close={() => (deleteMailboxAddress = '')}>
        <p class="break-all text-[13px] font-semibold text-ink">{deleteMailboxAddress}</p>
        <div class="mt-5 flex justify-end gap-2">
          <Button variant="secondary" on:click={() => (deleteMailboxAddress = '')}>Cancel</Button>
          <Button variant="danger" disabled={busy} on:click={deleteMailbox}>Delete mailbox</Button>
        </div>
      </Modal>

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
        {#if numbersError}
          <p
            class="mb-4 rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--color-danger)_30%,transparent)] bg-[color-mix(in_oklab,var(--color-danger)_10%,transparent)] px-3 py-2 text-[13px] text-danger"
            role="alert"
          >
            {numbersError}
          </p>
        {/if}
        {#if numbersNotice}
          <p
            class="mb-4 rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--color-ok)_30%,transparent)] bg-[color-mix(in_oklab,var(--color-ok)_10%,transparent)] px-3 py-2 text-[13px] text-ok"
          >
            {numbersNotice}
          </p>
        {/if}
        <AdminNumbers
          orders={visibleOrders}
          busy={numbersBusy}
          oncheck={refreshNumber}
          oncancel={cancelNumber}
          onremove={removeNumber}
          oncopy={copyText}
        />
      </section>

      <AdminUserList {users} {total} {busy} offset={userOffset} bind:query bind:view={userView} bind:planFilter={userPlanFilter}
        onreload={reload} onpage={loadUserPage} onarchive={archiveUsers} ongrant={grant} onrevoke={revoke} ondelete={adminDelegated ? null : deleteUser} />
      </div>
    {/if}
  </div>
</main>

<style>
  .shared-account-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 12px;
  }

  .shared-workspace {
    display: grid;
    align-items: start;
    gap: 14px;
  }

  .shared-account-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
    align-items: start;
    gap: 10px;
    min-width: 0;
  }

  .shared-editor {
    min-width: 0;
    /* Clears the project bar that stays at the top. */
    scroll-margin-top: 80px;
    margin: 0;
  }

  .shared-editor-details summary {
    cursor: pointer;
  }

  .shared-editor-details summary:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 3px;
  }

  @media (min-width: 1100px) {
    .shared-workspace.with-editor {
      grid-template-columns: minmax(0, 1fr) 340px;
    }

    .with-editor .shared-editor {
      grid-column: 2;
      grid-row: 1;
    }

    .with-editor .shared-account-grid,
    .with-editor .shared-account-empty {
      grid-column: 1;
      grid-row: 1;
    }
  }

  .admin-canvas {
    position: relative;
    isolation: isolate;
    background-color: var(--color-paper-2);
    background-image:
      radial-gradient(
        circle at 8% 2%,
        color-mix(in oklab, var(--color-accent) 10%, transparent) 0,
        transparent 30rem
      ),
      radial-gradient(
        circle at 94% 22%,
        color-mix(in oklab, var(--color-ok) 7%, transparent) 0,
        transparent 34rem
      ),
      linear-gradient(color-mix(in oklab, var(--color-line) 40%, transparent) 1px, transparent 1px),
      linear-gradient(90deg, color-mix(in oklab, var(--color-line) 32%, transparent) 1px, transparent 1px);
    background-size: auto, auto, 48px 48px, 48px 48px;
  }

  .admin-content {
    position: relative;
    z-index: 1;
  }

  .admin-surface,
  .admin-content > :global(section),
  .main-project > :global(section) {
    box-shadow:
      0 18px 48px color-mix(in oklab, var(--color-ink) 6%, transparent),
      inset 0 1px 0 color-mix(in oklab, var(--color-paper) 72%, transparent);
  }

  @media (max-width: 640px) {
    .admin-canvas {
      background-size: auto, auto, 36px 36px, 36px 36px;
    }

    .admin-surface,
    .admin-content > :global(section),
  .main-project > :global(section) {
      box-shadow:
        0 12px 32px color-mix(in oklab, var(--color-ink) 5%, transparent),
        inset 0 1px 0 color-mix(in oklab, var(--color-paper) 68%, transparent);
    }
  }

  @media print {
    .admin-canvas {
      background: var(--color-paper-2);
    }

    .admin-surface,
    .admin-content > :global(section),
  .main-project > :global(section) {
      box-shadow: none;
    }
  }
</style>
