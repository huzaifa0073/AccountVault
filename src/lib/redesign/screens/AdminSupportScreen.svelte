<script>
  import { onDestroy, onMount, tick } from 'svelte';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import AdminPasswordSignIn from '../components/AdminPasswordSignIn.svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import Select from '../components/Select.svelte';
  import AttachmentPicker from '../components/support/AttachmentPicker.svelte';
  import SupportThread from '../components/support/SupportThread.svelte';
  import { formatTicketNumber, SUPPORT_STATUSES, supportStatusTone } from '$lib/support-shared.js';
  import {
    adminSupportApi,
    adminSupportUnread,
    formatSupportDate,
    mergeSignedUrls
  } from '$lib/support-client.js';
  import { SUPPORT_POLL_MS, startVisiblePoll } from '$lib/visible-poll.js';
  import {
    IconArrowLeft,
    IconBrandGoogle,
    IconCheck,
    IconHeadset,
    IconRefresh,
    IconSearch,
    IconSend,
    IconShieldLock,
    IconX
  } from '../icons.js';

  const PAGE_SIZE = 50;

  /** @type {'loading' | 'need_auth' | 'forbidden' | 'ready' | 'error'} */
  let phase = 'loading';
  let adminEmail = '';
  let error = '';

  /** @type {any[]} */
  let tickets = [];
  let total = 0;
  /** @type {Record<string, number>} */
  let counts = {};
  let filter = 'active';
  let query = '';
  let listLoading = false;
  let selectedId = 0;
  /** @type {any} */
  let ticket = null;
  let ticketLoading = false;
  let statusBusy = false;
  let detailStatus = '';

  let reply = '';
  let replyStatus = 'waiting_customer';
  let replyItems = [];
  let replyBusy = false;
  let replyError = '';
  let threadEl;
  let pollTimer = 0;
  let searchTimer = 0;

  const filters = [
    { value: 'active', label: 'Active' },
    { value: 'open', label: 'Open' },
    { value: 'waiting_customer', label: 'Waiting' },
    { value: 'in_progress', label: 'In progress' },
    { value: 'resolved', label: 'Resolved' },
    { value: 'closed', label: 'Closed' },
    { value: 'all', label: 'All' }
  ];
  const statusOptions = SUPPORT_STATUSES.map((status) => ({ value: status.value, label: status.label }));

  $: replyUploading = replyItems.some((item) => item.status === 'uploading');
  $: canSend = !replyBusy && !replyUploading && Boolean(reply.trim() || replyItems.some((item) => item.status === 'done'));
  $: if (ticket && detailStatus && detailStatus !== ticket.status && !statusBusy) void changeStatus(detailStatus);
  $: if (typeof document !== 'undefined') {
    document.title = `${$adminSupportUnread ? `(${$adminSupportUnread}) ` : ''}Support inbox · LoginScout`;
  }

  function relativeTime(value) {
    const then = Date.parse(value);
    if (!then) return '';
    const minutes = Math.round((Date.now() - then) / 60000);
    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours}h`;
    const days = Math.round(hours / 24);
    return days < 7 ? `${days}d` : formatSupportDate(value);
  }

  function syncUrl() {
    const url = selectedId ? `/admin/support?ticket=${selectedId}` : '/admin/support';
    if (`${location.pathname}${location.search}` !== url) history.replaceState(history.state, '', url);
  }

  async function loadTickets({ append = false } = {}) {
    listLoading = true;
    try {
      const data = await adminSupportApi('supportTickets', {
        status: filter === 'all' ? '' : filter,
        query,
        limit: PAGE_SIZE,
        offset: append ? tickets.length : 0
      });
      tickets = append ? [...tickets, ...(data.tickets || [])] : data.tickets || [];
      total = Number(data.total) || 0;
      counts = data.counts || {};
      adminSupportUnread.set(Number(data.unreadCount) || 0);
      error = '';
    } catch (err) {
      error = err.message;
    } finally {
      listLoading = false;
    }
  }

  function setFilter(value) {
    if (filter === value) return;
    filter = value;
    void loadTickets();
  }

  function onSearch() {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => loadTickets(), 300);
  }

  async function openTicket(id, { silent = false } = {}) {
    if (!silent) {
      selectedId = id;
      ticketLoading = true;
      replyError = '';
      if (ticket?.id !== id) {
        ticket = null;
        reply = '';
        replyItems = [];
      }
      syncUrl();
    }
    try {
      const data = await adminSupportApi('supportTicket', { ticketId: id });
      if (selectedId !== id) return;
      const grew = (data.ticket.messages?.length || 0) !== (ticket?.messages?.length || 0);
      ticket = mergeSignedUrls(data.ticket, ticket);
      detailStatus = ticket.status;
      tickets = tickets.map((item) => (item.id === id ? { ...item, unread: 0, status: ticket.status, statusLabel: ticket.statusLabel } : item));
      if (!silent) void loadTickets();
      if (!silent || grew) {
        await tick();
        threadEl?.scrollTo({ top: threadEl.scrollHeight });
      }
    } catch (err) {
      if (!silent) {
        replyError = err.message;
        if (err.status === 404) selectedId = 0;
      }
    } finally {
      if (!silent) ticketLoading = false;
    }
  }

  function closeTicketView() {
    selectedId = 0;
    ticket = null;
    syncUrl();
  }

  async function changeStatus(status) {
    if (!ticket || ticket.status === status) return;
    statusBusy = true;
    try {
      const data = await adminSupportApi('supportStatus', { ticketId: ticket.id, status });
      ticket = mergeSignedUrls(data.ticket, ticket);
      detailStatus = ticket.status;
      void loadTickets();
    } catch (err) {
      replyError = err.message;
      detailStatus = ticket.status;
    } finally {
      statusBusy = false;
    }
  }

  async function sendReply() {
    if (!ticket || !canSend) return;
    if (replyItems.some((item) => item.status === 'error')) {
      replyError = 'Remove the attachments that failed to upload.';
      return;
    }
    replyBusy = true;
    replyError = '';
    try {
      const data = await adminSupportApi('supportReply', {
        ticketId: ticket.id,
        body: reply,
        status: replyStatus,
        attachmentIds: replyItems.filter((item) => item.status === 'done').map((item) => item.id)
      });
      ticket = mergeSignedUrls(data.ticket, ticket);
      detailStatus = ticket.status;
      reply = '';
      replyItems = [];
      replyStatus = 'waiting_customer';
      void loadTickets();
      await tick();
      threadEl?.scrollTo({ top: threadEl.scrollHeight, behavior: 'smooth' });
    } catch (err) {
      replyError = err.message;
    } finally {
      replyBusy = false;
    }
  }

  function onReplyKeydown(event) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void sendReply();
    }
  }

  async function bootstrap() {
    try {
      // The admin API accepts a Google admin or an emergency email + password login.
      const me = await fetch('/api/admin', { credentials: 'same-origin' });
      if (!me.ok) {
        const session = await fetch('/api/auth/session', { credentials: 'same-origin' })
          .then((r) => r.json())
          .catch(() => ({}));
        adminEmail = session?.email || '';
        phase = me.status === 403 ? 'forbidden' : 'need_auth';
        return;
      }
      adminEmail = (await me.json().catch(() => ({}))).email || '';
      await loadTickets();
      phase = 'ready';
      const fromUrl = Number(new URLSearchParams(location.search).get('ticket') || 0);
      if (fromUrl) void openTicket(fromUrl);
    } catch (err) {
      phase = 'error';
      error = err?.message || 'Could not load the support inbox.';
    }
  }

  onMount(() => {
    void bootstrap();
    pollTimer = startVisiblePoll(() => {
      if (phase !== 'ready') return;
      return Promise.all([
        loadTickets(),
        selectedId && !replyBusy ? openTicket(selectedId, { silent: true }) : null
      ]);
    }, { intervalMs: SUPPORT_POLL_MS });
  });

  onDestroy(() => {
    if (typeof pollTimer === 'function') pollTimer();
    window.clearTimeout(searchTimer);
  });
</script>

<main class="rd-root flex h-[100dvh] flex-col overflow-hidden bg-[var(--color-paper-2)] text-ink">
  <header class="flex shrink-0 items-center gap-3 border-b border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-2.5">
    <LogoMark size={28} />
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <h1 class="truncate text-[15px] font-semibold tracking-[-0.01em]">Support inbox</h1>
      {#if $adminSupportUnread}
        <span class="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-[#e11d48] px-1.5 text-[11px] font-bold leading-5 text-white" aria-label="{$adminSupportUnread} tickets with new activity">{$adminSupportUnread}</span>
      {/if}
    </div>
    {#if adminEmail}
      <span class="hidden truncate text-[12px] text-mute sm:inline">{adminEmail}</span>
    {/if}
    <Button size="sm" variant="secondary" href="/admin">Admin</Button>
  </header>

  {#if phase === 'loading'}
    <p class="p-8 text-center text-[14px] text-mute">Checking admin access…</p>
  {:else if phase === 'need_auth' || phase === 'forbidden'}
    <div class="mx-auto mt-10 flex max-w-md flex-col items-center gap-3 px-4 text-center">
      <IconShieldLock size={28} stroke={1.7} class={phase === 'forbidden' ? 'text-danger' : 'text-mute'} />
      <h2 class="text-[17px] font-semibold">{phase === 'forbidden' ? 'Not on the admin list' : 'Sign in with Google'}</h2>
      {#if phase === 'forbidden'}
        <p class="text-[13px] text-mute">Signed in as <strong class="text-ink">{adminEmail}</strong>, which is not in <code>ADMIN_EMAILS</code>.</p>
      {:else}
        <Button href="/api/auth/google/start?next=/admin/support">
          <IconBrandGoogle size={16} stroke={1.7} /> Continue with Google
        </Button>
      {/if}
      <AdminPasswordSignIn idPrefix="support-page" on:signedIn={() => bootstrap()} />
    </div>
  {:else if phase === 'error'}
    <p class="p-8 text-center text-[14px] text-danger">{error}</p>
  {:else}
    <div class="flex min-h-0 flex-1">
      <!-- Ticket list -->
      <aside
        class="min-h-0 w-full flex-col border-r border-[var(--color-line)] bg-[var(--color-paper)] lg:flex lg:w-[380px] lg:shrink-0 {selectedId ? 'hidden' : 'flex'}"
        aria-label="Tickets"
      >
        <div class="shrink-0 space-y-2 border-b border-[var(--color-line)] p-3">
          <div class="flex items-center gap-2">
            <label class="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 focus-within:border-[var(--color-ink)]">
              <IconSearch size={15} stroke={1.7} class="shrink-0 text-mute" />
              <input
                type="search"
                class="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-mute-2"
                placeholder="Search #, email, or subject"
                bind:value={query}
                on:input={onSearch}
              />
            </label>
            <button
              type="button"
              class="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--color-line)] text-mute hover:bg-[var(--color-paper-3)] hover:text-ink disabled:opacity-40"
              aria-label="Refresh"
              disabled={listLoading}
              on:click={() => loadTickets()}
            >
              <IconRefresh size={15} stroke={1.7} class={listLoading ? 'animate-spin' : ''} />
            </button>
          </div>
          <div class="flex flex-wrap gap-1" role="tablist" aria-label="Filter tickets">
            {#each filters as option (option.value)}
              <button
                type="button"
                role="tab"
                aria-selected={filter === option.value}
                class="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[12px] transition-colors {filter === option.value
                  ? 'bg-[var(--color-ink)] text-paper'
                  : 'text-ink-2 hover:bg-[var(--color-paper-3)]'}"
                on:click={() => setFilter(option.value)}
              >
                {option.label}
                {#if counts[option.value]}
                  <span class="opacity-60">{counts[option.value]}</span>
                {/if}
              </button>
            {/each}
          </div>
        </div>

        {#if error}
          <p class="px-3 py-2 text-[12px] text-danger" role="alert">{error}</p>
        {/if}

        <ul class="min-h-0 flex-1 overflow-y-auto">
          {#each tickets as item (item.id)}
            <li>
              <button
                type="button"
                class="block w-full border-b border-[var(--color-line)] px-3.5 py-3 text-left transition-colors {selectedId === item.id
                  ? 'bg-[var(--color-paper-3)]'
                  : 'hover:bg-[var(--color-paper-2)]'}"
                aria-current={selectedId === item.id ? 'true' : undefined}
                on:click={() => openTicket(item.id)}
              >
                <span class="flex items-center gap-2">
                  {#if item.unread}<span class="h-2 w-2 shrink-0 rounded-full bg-[#e11d48]" aria-label="New activity"></span>{/if}
                  <span class="min-w-0 flex-1 truncate text-[13px] {item.unread ? 'font-semibold text-ink' : 'text-ink-2'}">{item.userEmail || item.userId}</span>
                  <span class="shrink-0 text-[11px] text-mute">{relativeTime(item.updatedAt)}</span>
                </span>
                <span class="mt-0.5 block truncate text-[13px] {item.unread ? 'font-semibold text-ink' : 'text-ink'}">{item.subject}</span>
                <span class="mt-1 flex items-center gap-2 text-[11px] text-mute">
                  <span class="font-mono">{formatTicketNumber(item.number)}</span>
                  <span aria-hidden="true">·</span>
                  <span class="truncate">{item.categoryLabel}</span>
                  <span class="ml-auto shrink-0"><Badge tone={supportStatusTone(item.status)}>{item.statusLabel}</Badge></span>
                </span>
              </button>
            </li>
          {:else}
            <li class="px-4 py-10 text-center text-[13px] text-mute">{listLoading ? 'Loading…' : query ? 'No matching tickets.' : 'No tickets here.'}</li>
          {/each}
          {#if tickets.length < total}
            <li class="p-3">
              <Button size="sm" variant="secondary" block disabled={listLoading} on:click={() => loadTickets({ append: true })}>
                Load more ({total - tickets.length})
              </Button>
            </li>
          {/if}
        </ul>
      </aside>

      <!-- Conversation -->
      <section class="min-h-0 min-w-0 flex-1 flex-col lg:flex {selectedId ? 'flex' : 'hidden'}" aria-label="Conversation">
        {#if !selectedId}
          <div class="m-auto flex flex-col items-center gap-2 p-8 text-center text-mute">
            <IconHeadset size={30} stroke={1.5} />
            <p class="text-[14px]">Select a ticket to read and reply.</p>
          </div>
        {:else if !ticket}
          <p class="m-auto p-8 text-[14px] text-mute">{ticketLoading ? 'Loading ticket…' : replyError || 'Ticket not found.'}</p>
        {:else}
          <div class="flex shrink-0 flex-wrap items-start gap-x-3 gap-y-2 border-b border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-3">
            <button type="button" class="grid h-8 w-8 shrink-0 place-items-center rounded-full text-mute hover:bg-[var(--color-paper-3)] lg:hidden" aria-label="Back to tickets" on:click={closeTicketView}>
              <IconArrowLeft size={17} stroke={1.8} />
            </button>
            <div class="min-w-0 flex-1">
              <h2 class="break-words text-[16px] font-semibold leading-snug">{ticket.subject}</h2>
              <p class="mt-0.5 truncate text-[12px] text-mute">
                <span class="font-mono">{formatTicketNumber(ticket.number)}</span> · {ticket.userEmail || ticket.userId} · {ticket.categoryLabel} · {formatSupportDate(ticket.createdAt, { time: true })}
              </p>
            </div>
            <div class="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <div class="w-44"><Select options={statusOptions} bind:value={detailStatus} ariaLabel="Ticket status" /></div>
              {#if ticket.status !== 'resolved' && ticket.status !== 'closed'}
                <Button size="sm" variant="secondary" disabled={statusBusy} on:click={() => changeStatus('resolved')}>
                  <IconCheck size={15} stroke={1.8} /> Resolve
                </Button>
              {/if}
              {#if ticket.status !== 'closed'}
                <Button size="sm" variant="ghost" disabled={statusBusy} on:click={() => changeStatus('closed')}>
                  <IconX size={15} stroke={1.8} /> Close
                </Button>
              {/if}
            </div>
          </div>

          <div bind:this={threadEl} class="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <div class="mx-auto max-w-[760px]">
              <SupportThread {ticket} viewer="admin" />
            </div>
          </div>

          <form class="shrink-0 border-t border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-3" on:submit|preventDefault={sendReply}>
            <div class="mx-auto grid max-w-[760px] gap-2">
              <label for="support-inbox-reply" class="sr-only">Reply to {ticket.userEmail || 'customer'}</label>
              <textarea
                id="support-inbox-reply"
                rows="3"
                class="max-h-[40vh] min-h-[76px] w-full resize-y rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 py-2.5 text-[14px] text-ink placeholder:text-mute-2 focus:border-[var(--color-ink)] focus:outline-none"
                placeholder="Reply to the customer…  (Ctrl+Enter to send)"
                bind:value={reply}
                on:keydown={onReplyKeydown}
              ></textarea>
              {#if replyError}
                <p class="text-[12px] text-danger" role="alert">{replyError}</p>
              {/if}
              <div class="flex flex-wrap items-start gap-2">
                <div class="min-w-0 flex-1"><AttachmentPicker bind:items={replyItems} admin compact disabled={replyBusy} /></div>
                <div class="flex items-center gap-2">
                  <div class="w-48"><Select options={statusOptions} bind:value={replyStatus} ariaLabel="Status after reply" /></div>
                  <Button type="submit" size="sm" disabled={!canSend}>
                    <IconSend size={15} stroke={1.8} />
                    {replyBusy ? 'Sending…' : 'Send'}
                  </Button>
                </div>
              </div>
            </div>
          </form>
        {/if}
      </section>
    </div>
  {/if}
</main>
