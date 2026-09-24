<script>
  import { onDestroy, onMount, tick } from 'svelte';
  import Badge from '../Badge.svelte';
  import Button from '../Button.svelte';
  import Select from '../Select.svelte';
  import Textarea from '../Textarea.svelte';
  import AttachmentPicker from './AttachmentPicker.svelte';
  import SupportThread from './SupportThread.svelte';
  import { formatTicketNumber, SUPPORT_STATUSES, supportStatusTone } from '$lib/support-shared.js';
  import { adminSupportApi, adminSupportUnread, formatSupportDate } from '$lib/support-client.js';
  import { IconArrowLeft, IconCheck, IconHeadset, IconRefresh, IconSend, IconX } from '../../icons.js';

  /** @type {any[]} */
  let tickets = [];
  let filter = 'active';
  let query = '';
  let loading = false;
  let error = '';
  /** @type {any} */
  let ticket = null;
  let ticketBusy = false;
  let detailStatus = '';
  let reply = '';
  let replyStatus = 'waiting_customer';
  let replyItems = [];
  let replyError = '';
  let replyBusy = false;
  let detailEl;
  let pollTimer = 0;
  let searchTimer = 0;

  const filterOptions = [
    { value: 'active', label: 'Active' },
    { value: 'all', label: 'All tickets' },
    ...SUPPORT_STATUSES.map((status) => ({ value: status.value, label: status.label }))
  ];
  const statusOptions = SUPPORT_STATUSES.map((status) => ({ value: status.value, label: status.label }));

  $: replyUploading = replyItems.some((item) => item.status === 'uploading');
  $: unreadCount = $adminSupportUnread;
  $: filter, void loadTickets();
  $: if (ticket && detailStatus && detailStatus !== ticket.status && !ticketBusy) void changeStatus(detailStatus);

  async function loadTickets() {
    loading = true;
    try {
      const data = await adminSupportApi('supportTickets', { status: filter === 'all' ? '' : filter, query });
      tickets = data.tickets || [];
      adminSupportUnread.set(Number(data.unreadCount) || 0);
      error = '';
    } catch (err) {
      error = err.message;
    } finally {
      loading = false;
    }
  }

  function onSearch() {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(loadTickets, 300);
  }

  async function openTicket(id) {
    ticketBusy = true;
    replyError = '';
    try {
      const data = await adminSupportApi('supportTicket', { ticketId: id });
      ticket = data.ticket;
      detailStatus = ticket.status;
      replyStatus = 'waiting_customer';
      void loadTickets();
      await tick();
      detailEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      error = err.message;
    } finally {
      ticketBusy = false;
    }
  }

  async function changeStatus(status) {
    if (!ticket || ticket.status === status) return;
    ticketBusy = true;
    try {
      const data = await adminSupportApi('supportStatus', { ticketId: ticket.id, status });
      ticket = data.ticket;
      detailStatus = ticket.status;
      void loadTickets();
    } catch (err) {
      replyError = err.message;
      detailStatus = ticket.status;
    } finally {
      ticketBusy = false;
    }
  }

  async function sendReply() {
    if (!ticket || replyUploading) return;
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
      ticket = data.ticket;
      detailStatus = ticket.status;
      reply = '';
      replyItems = [];
      void loadTickets();
    } catch (err) {
      replyError = err.message;
    } finally {
      replyBusy = false;
    }
  }

  onMount(() => {
    pollTimer = window.setInterval(() => {
      if (!document.hidden) void loadTickets();
    }, 30000);
  });

  onDestroy(() => {
    window.clearInterval(pollTimer);
    window.clearTimeout(searchTimer);
  });
</script>

<section id="support-tickets" class="scroll-mt-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4 sm:p-5">
  <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
    <div class="flex min-w-0 items-center gap-2">
      <IconHeadset size={17} stroke={1.7} />
      <h2 class="text-[15px] font-semibold">Support tickets</h2>
      {#if unreadCount}
        <span class="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-[#e11d48] px-1.5 text-[11px] font-bold leading-5 text-white" aria-label="{unreadCount} tickets with new activity">{unreadCount}</span>
      {/if}
    </div>
    <div class="flex w-full flex-wrap items-center gap-2 sm:w-auto">
      <input
        type="search"
        class="h-9 min-w-0 flex-1 rounded-full border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 text-[13px] text-ink outline-none focus:border-[var(--color-ink)] sm:w-56 sm:flex-none"
        placeholder="Search # / user / subject"
        aria-label="Search tickets"
        bind:value={query}
        on:input={onSearch}
      />
      <div class="w-40"><Select options={filterOptions} bind:value={filter} ariaLabel="Filter tickets" /></div>
      <Button size="sm" variant="secondary" on:click={loadTickets} disabled={loading}>
        <IconRefresh size={15} stroke={1.7} />
        <span class="sr-only sm:not-sr-only">Refresh</span>
      </Button>
    </div>
  </div>

  {#if error}
    <p class="mb-3 text-[13px] text-danger" role="alert">{error}</p>
  {/if}

  {#if !tickets.length}
    <p class="rounded-[var(--radius-md)] border border-dashed border-[var(--color-line)] px-4 py-6 text-center text-[13px] text-mute">
      {loading ? 'Loading tickets…' : 'No tickets here.'}
    </p>
  {:else}
    <!-- Desktop table -->
    <div class="hidden overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-line)] md:block">
      <table class="w-full text-left text-[13px]">
        <thead class="bg-[var(--color-paper-2)] text-[11px] uppercase tracking-[0.06em] text-mute">
          <tr>
            <th class="px-3 py-2 font-medium">Ticket #</th>
            <th class="px-3 py-2 font-medium">User</th>
            <th class="px-3 py-2 font-medium">Subject</th>
            <th class="px-3 py-2 font-medium">Category</th>
            <th class="px-3 py-2 font-medium">Status</th>
            <th class="px-3 py-2 font-medium">Created</th>
            <th class="px-3 py-2 font-medium">Last activity</th>
          </tr>
        </thead>
        <tbody>
          {#each tickets as item (item.id)}
            <tr
              class="cursor-pointer border-t border-[var(--color-line)] transition-colors hover:bg-[var(--color-paper-2)] {ticket?.id === item.id ? 'bg-[var(--color-paper-2)]' : ''}"
              on:click={() => openTicket(item.id)}
            >
              <td class="whitespace-nowrap px-3 py-2.5 font-mono text-[12px]">
                <button type="button" class="inline-flex items-center gap-1.5 {item.unread ? 'font-bold text-ink' : 'text-mute'}" on:click|stopPropagation={() => openTicket(item.id)}>
                  {#if item.unread}<span class="h-2 w-2 rounded-full bg-[#e11d48]" aria-label="New activity"></span>{/if}
                  {formatTicketNumber(item.number)}
                </button>
              </td>
              <td class="max-w-[180px] truncate px-3 py-2.5 text-ink-2">{item.userEmail || item.userId}</td>
              <td class="max-w-[280px] truncate px-3 py-2.5 {item.unread ? 'font-semibold text-ink' : 'text-ink'}">{item.subject}</td>
              <td class="whitespace-nowrap px-3 py-2.5 text-mute">{item.categoryLabel}</td>
              <td class="whitespace-nowrap px-3 py-2.5"><Badge tone={supportStatusTone(item.status)}>{item.statusLabel}</Badge></td>
              <td class="whitespace-nowrap px-3 py-2.5 text-mute">{formatSupportDate(item.createdAt)}</td>
              <td class="whitespace-nowrap px-3 py-2.5 text-mute">{formatSupportDate(item.updatedAt, { time: true })}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <!-- Mobile list -->
    <ul class="grid gap-2 md:hidden">
      {#each tickets as item (item.id)}
        <li>
          <button
            type="button"
            class="w-full rounded-[var(--radius-md)] border border-[var(--color-line)] px-3 py-2.5 text-left transition-colors hover:bg-[var(--color-paper-2)] {ticket?.id === item.id ? 'bg-[var(--color-paper-2)]' : ''}"
            on:click={() => openTicket(item.id)}
          >
            <span class="flex min-w-0 items-center gap-2">
              {#if item.unread}<span class="h-2 w-2 shrink-0 rounded-full bg-[#e11d48]" aria-label="New activity"></span>{/if}
              <span class="shrink-0 font-mono text-[12px] text-mute">{formatTicketNumber(item.number)}</span>
              <span class="truncate text-[13px] {item.unread ? 'font-semibold' : 'font-medium'} text-ink">{item.subject}</span>
            </span>
            <span class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-mute">
              <Badge tone={supportStatusTone(item.status)}>{item.statusLabel}</Badge>
              <span class="max-w-full truncate">{item.userEmail || item.userId}</span>
              <span>{formatSupportDate(item.updatedAt)}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}

  {#if ticket}
    <div bind:this={detailEl} class="mt-5 scroll-mt-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-3 sm:p-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0">
          <button type="button" class="mb-1 inline-flex items-center gap-1 text-[12px] text-mute hover:text-ink md:hidden" on:click={() => (ticket = null)}>
            <IconArrowLeft size={14} stroke={1.8} /> Back to list
          </button>
          <p class="font-mono text-[12px] text-mute">Ticket {formatTicketNumber(ticket.number)} · {ticket.categoryLabel}</p>
          <h3 class="break-words text-[16px] font-semibold text-ink">{ticket.subject}</h3>
          <p class="mt-0.5 break-all text-[12px] text-mute">{ticket.userEmail || ticket.userId} · opened {formatSupportDate(ticket.createdAt, { time: true })}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <div class="w-48">
            <Select options={statusOptions} bind:value={detailStatus} ariaLabel="Ticket status" />
          </div>
          <Button size="sm" variant="secondary" disabled={ticketBusy || ticket.status === 'resolved'} on:click={() => changeStatus('resolved')}>
            <IconCheck size={15} stroke={1.8} /> Mark resolved
          </Button>
          <Button size="sm" variant="secondary" disabled={ticketBusy || ticket.status === 'closed'} on:click={() => changeStatus('closed')}>
            <IconX size={15} stroke={1.8} /> Close
          </Button>
        </div>
      </div>

      <div class="mt-4 max-h-[60vh] overflow-y-auto pr-1">
        <SupportThread {ticket} viewer="admin" />
      </div>

      <form class="mt-4 grid gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] p-3" on:submit|preventDefault={sendReply}>
        <label for="admin-support-reply" class="sr-only">Reply to customer</label>
        <Textarea id="admin-support-reply" bind:value={reply} rows={3} placeholder="Reply to the customer…" />
        <AttachmentPicker bind:items={replyItems} admin compact disabled={replyBusy} />
        {#if replyError}
          <p class="text-[13px] text-danger" role="alert">{replyError}</p>
        {/if}
        <div class="flex flex-wrap items-center justify-end gap-2">
          <span class="text-[12px] text-mute">After reply:</span>
          <div class="w-52"><Select options={statusOptions} bind:value={replyStatus} ariaLabel="Status after reply" /></div>
          <Button type="submit" size="sm" disabled={replyBusy || replyUploading || (!reply.trim() && !replyItems.length)}>
            <IconSend size={15} stroke={1.8} />
            {replyBusy ? 'Sending…' : 'Send reply'}
          </Button>
        </div>
      </form>
    </div>
  {/if}
</section>
