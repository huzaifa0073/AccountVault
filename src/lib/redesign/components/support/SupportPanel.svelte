<script>
  import { onDestroy, onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import Badge from '../Badge.svelte';
  import Button from '../Button.svelte';
  import Input from '../Input.svelte';
  import Label from '../Label.svelte';
  import Select from '../Select.svelte';
  import Textarea from '../Textarea.svelte';
  import AttachmentPicker from './AttachmentPicker.svelte';
  import SupportThread from './SupportThread.svelte';
  import {
    awaitingSupportReply,
    formatTicketNumber,
    SUPPORT_CATEGORIES,
    SUPPORT_LIMITS,
    SUPPORT_REPLY_TIME,
    supportStatusTone
  } from '$lib/support-shared.js';
  import {
    formatSupportDate,
    mergeSignedUrls,
    refreshSupportUnread,
    supportApi,
    supportPrefill,
    supportUnread
  } from '$lib/support-client.js';
  import { IconArrowLeft, IconClock, IconHeadset, IconPlus, IconSend } from '../../icons.js';
  import { MAIL_POLL_MS, startVisiblePoll } from '$lib/visible-poll.js';

  /** Vault mailCredentials ({ username, authHash }); Google sessions also use the cookie. */
  export let credentials = {};

  /** @type {any[]} */
  let tickets = [];
  let listLoaded = false;
  let listError = '';
  /** @type {any} */
  let ticket = null;
  let ticketError = '';
  let loadedTicketId = 0;

  let category = 'bug';
  let subject = '';
  let description = '';
  let createItems = [];
  let createBusy = false;
  let createError = '';

  let reply = '';
  let replyItems = [];
  let replyBusy = false;
  let replyError = '';
  let pollTimer = 0;

  $: params = $page.url.searchParams;
  $: ticketParam = Number(params.get('ticket') || 0) || 0;
  $: view = ticketParam ? 'ticket' : params.get('new') ? 'new' : 'list';
  $: createUploading = createItems.some((item) => item.status === 'uploading');
  $: replyUploading = replyItems.some((item) => item.status === 'uploading');
  $: categoryOptions = SUPPORT_CATEGORIES.map((option) => ({ value: option.value, label: option.label }));
  $: awaitingReply = awaitingSupportReply(ticket);

  let lastView = '';
  $: if (view !== lastView) {
    lastView = view;
    if (view === 'list') void loadList();
  }
  $: if (view === 'ticket' && ticketParam && ticketParam !== loadedTicketId) void openTicket(ticketParam);
  $: if (view === 'new' && $supportPrefill) applyPrefill($supportPrefill);

  function href(extra = '') {
    return `/app/settings?tab=support${extra}`;
  }

  function go(extra = '') {
    return goto(href(extra), { keepFocus: false, noScroll: false });
  }

  function applyPrefill(draft) {
    category = draft.category || category;
    subject = draft.subject || '';
    description = draft.description || '';
    supportPrefill.set(null);
  }

  async function loadList() {
    try {
      const data = await supportApi('list', {}, credentials);
      tickets = data.tickets || [];
      supportUnread.set({ count: Number(data.unreadCount) || 0, latestTicketId: data.latestTicketId || null });
      listError = '';
    } catch (error) {
      listError = error.status === 401 ? 'Sign in with Google or cloud sync to contact support.' : error.message;
    } finally {
      listLoaded = true;
    }
  }

  async function openTicket(id, { silent = false } = {}) {
    loadedTicketId = id;
    if (!silent) {
      ticket = null;
      ticketError = '';
    }
    try {
      const data = await supportApi('get', { ticketId: id }, credentials);
      ticket = mergeSignedUrls(data.ticket, silent ? ticket : null);
      ticketError = '';
      void refreshSupportUnread(credentials);
    } catch (error) {
      if (!silent) ticketError = error.message;
    }
  }

  async function submitTicket() {
    createError = '';
    if (createUploading) return;
    if (createItems.some((item) => item.status === 'error')) {
      createError = 'Remove the attachments that failed to upload.';
      return;
    }
    createBusy = true;
    try {
      const data = await supportApi(
        'create',
        {
          category,
          subject,
          description,
          attachmentIds: createItems.filter((item) => item.status === 'done').map((item) => item.id)
        },
        credentials
      );
      createItems = [];
      subject = '';
      description = '';
      category = 'bug';
      ticket = data.ticket;
      loadedTicketId = data.ticket.id;
      await go(`&ticket=${data.ticket.id}`);
    } catch (error) {
      createError = error.message;
    } finally {
      createBusy = false;
    }
  }

  async function sendReply() {
    replyError = '';
    if (replyUploading || !ticket) return;
    if (replyItems.some((item) => item.status === 'error')) {
      replyError = 'Remove the attachments that failed to upload.';
      return;
    }
    replyBusy = true;
    try {
      const data = await supportApi(
        'reply',
        {
          ticketId: ticket.id,
          body: reply,
          attachmentIds: replyItems.filter((item) => item.status === 'done').map((item) => item.id)
        },
        credentials
      );
      ticket = mergeSignedUrls(data.ticket, ticket);
      reply = '';
      replyItems = [];
    } catch (error) {
      replyError = error.message;
    } finally {
      replyBusy = false;
    }
  }

  onMount(() => {
    pollTimer = startVisiblePoll(() => {
      if (view === 'ticket' && ticket && !replyBusy) return openTicket(ticket.id, { silent: true });
      if (view === 'list') return loadList();
    }, { intervalMs: MAIL_POLL_MS });
  });

  onDestroy(() => {
    if (typeof pollTimer === 'function') pollTimer();
    else window.clearInterval(pollTimer);
  });
</script>

<div class="pb-24 md:pb-6">
  {#if view === 'list'}
    <p class="mt-1 text-[13px] text-mute">Need help? Send us a message and we'll get back to you.</p>

    <div class="mt-5 flex flex-col items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex min-w-0 items-center gap-3">
        <span class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--color-paper-3)] text-ink">
          <IconHeadset size={19} stroke={1.7} />
        </span>
        <div class="min-w-0">
          <p class="text-[14px] font-medium text-ink">Bugs, billing, account problems, or ideas</p>
          <p class="text-[13px] text-mute">Attach screenshots or a short video if it helps.</p>
        </div>
      </div>
      <Button size="sm" class="shrink-0 whitespace-nowrap" on:click={() => go('&new=1')}>
        <IconPlus size={15} stroke={2} />
        Create support ticket
      </Button>
    </div>

    <p class="mt-6 text-[12px] font-medium uppercase tracking-[0.06em] text-mute">Your tickets</p>
    {#if listError}
      <p class="mt-2 text-[13px] text-danger" role="alert">{listError}</p>
    {:else if !listLoaded}
      <p class="mt-2 text-[13px] text-mute">Loading tickets…</p>
    {:else if !tickets.length}
      <p class="mt-2 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-line)] px-4 py-6 text-center text-[13px] text-mute">
        No tickets yet.
      </p>
    {:else}
      <ul class="mt-2 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)]">
        {#each tickets as item (item.id)}
          <li class="border-b border-[var(--color-line)] last:border-b-0">
            <a
              href={href(`&ticket=${item.id}`)}
              class="flex items-center gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-[var(--color-paper-2)]"
            >
              <span class="min-w-0 flex-1">
                <span class="flex min-w-0 items-center gap-2">
                  <span class="shrink-0 font-mono text-[12px] text-mute">{formatTicketNumber(item.number)}</span>
                  <span class="truncate text-[14px] {item.unread ? 'font-semibold text-ink' : 'font-medium text-ink'}">{item.subject}</span>
                </span>
                <span class="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-mute">
                  <Badge tone={supportStatusTone(item.status)}>{item.statusLabel}</Badge>
                  <span>{formatSupportDate(item.updatedAt)}</span>
                </span>
              </span>
              {#if item.unread}
                <span class="inline-flex min-w-[1.25rem] shrink-0 items-center justify-center rounded-full bg-[#e11d48] px-1.5 text-[11px] font-bold leading-5 text-white" aria-label="{item.unread} new {item.unread === 1 ? 'reply' : 'replies'}">{item.unread}</span>
              {/if}
            </a>
          </li>
        {/each}
      </ul>
    {/if}
  {:else if view === 'new'}
    <a href={href()} class="mt-1 inline-flex items-center gap-1.5 text-[13px] text-mute hover:text-ink">
      <IconArrowLeft size={15} stroke={1.8} /> All tickets
    </a>

    <form class="mt-4 grid gap-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4 sm:p-5" on:submit|preventDefault={submitTicket}>
      <div>
        <p class="mb-1.5 text-[13px] font-medium text-ink">Category</p>
        <Select options={categoryOptions} bind:value={category} ariaLabel="Ticket category" />
      </div>
      <div>
        <Label forId="support-subject">Subject</Label>
        <Input id="support-subject" bind:value={subject} maxlength={SUPPORT_LIMITS.subject} placeholder="Burner number not receiving SMS" />
      </div>
      <div>
        <Label forId="support-description">Description</Label>
        <Textarea id="support-description" bind:value={description} rows={6} placeholder="What happened, what you expected, and any steps to reproduce." />
      </div>
      <div>
        <p class="mb-1.5 text-[13px] font-medium text-ink">Attachments</p>
        <AttachmentPicker bind:items={createItems} {credentials} disabled={createBusy} />
      </div>
      {#if createError}
        <p class="text-[13px] text-danger" role="alert">{createError}</p>
      {/if}
      <div class="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--color-line)] pt-4">
        <Button variant="secondary" href={href()}>Cancel</Button>
        <Button type="submit" disabled={createBusy || createUploading}>
          {createUploading ? 'Uploading…' : createBusy ? 'Sending…' : 'Submit ticket'}
        </Button>
      </div>
    </form>
  {:else}
    <a href={href()} class="mt-1 inline-flex items-center gap-1.5 text-[13px] text-mute hover:text-ink">
      <IconArrowLeft size={15} stroke={1.8} /> All tickets
    </a>

    {#if ticketError}
      <p class="mt-4 text-[13px] text-danger" role="alert">{ticketError}</p>
    {:else if !ticket}
      <p class="mt-4 text-[13px] text-mute">Loading ticket…</p>
    {:else}
      <div class="mt-3 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-3.5">
        <p class="font-mono text-[12px] text-mute">Ticket {formatTicketNumber(ticket.number)}</p>
        <h3 class="mt-0.5 break-words text-[17px] font-semibold tracking-[-0.02em] text-ink">{ticket.subject}</h3>
        <p class="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-mute">
          <span>Status:</span>
          <Badge tone={supportStatusTone(ticket.status)}>{ticket.statusLabel}</Badge>
          <span aria-hidden="true">·</span>
          <span>{ticket.categoryLabel}</span>
        </p>
      </div>

      <div class="mt-4">
        <SupportThread {ticket} viewer="user" />
      </div>

      {#if awaitingReply}
        <div class="mt-4 flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-4 py-3.5 text-[13px] text-mute" role="status">
          <IconClock size={17} stroke={1.7} class="mt-px shrink-0 text-ink" />
          <p>
            <span class="font-medium text-ink">We've got your message.</span>
            We usually reply {SUPPORT_REPLY_TIME}. Our reply will show up here, and you'll see a badge next to Settings in the menu.
          </p>
        </div>
      {/if}

      {#if ticket.status === 'closed'}
        <div class="mt-5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-4 py-3.5 text-[13px] text-mute">
          This ticket is closed.
          <a class="font-medium text-ink underline" href={href('&new=1')}>Open a new ticket</a> if you still need help.
        </div>
      {:else}
        <form class="mt-5 grid gap-3 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-3.5" on:submit|preventDefault={sendReply}>
          <label for="support-reply" class="sr-only">Reply</label>
          <Textarea id="support-reply" bind:value={reply} rows={3} placeholder="Write a reply…" />
          <AttachmentPicker bind:items={replyItems} {credentials} disabled={replyBusy} compact />
          {#if replyError}
            <p class="text-[13px] text-danger" role="alert">{replyError}</p>
          {/if}
          <div class="flex justify-end">
            <Button type="submit" size="sm" disabled={replyBusy || replyUploading || (!reply.trim() && !replyItems.length)}>
              <IconSend size={15} stroke={1.8} />
              {replyUploading ? 'Uploading…' : replyBusy ? 'Sending…' : 'Send reply'}
            </Button>
          </div>
        </form>
      {/if}
    {/if}
  {/if}
</div>
