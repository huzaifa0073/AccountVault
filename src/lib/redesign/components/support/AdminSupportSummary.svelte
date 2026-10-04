<script>
  import { onDestroy, onMount } from 'svelte';
  import Badge from '../Badge.svelte';
  import Button from '../Button.svelte';
  import { formatTicketNumber, supportStatusTone } from '$lib/support-shared.js';
  import { adminSupportApi, adminSupportUnread, formatSupportDate } from '$lib/support-client.js';
  import { SUPPORT_POLL_MS, startVisiblePoll } from '$lib/visible-poll.js';
  import { IconArrowRight, IconHeadset } from '../../icons.js';

  /** @type {any[]} */
  let latest = [];
  let active = 0;
  let stopPoll = () => {};

  async function load() {
    try {
      const data = await adminSupportApi('supportTickets', { status: 'active', limit: 3 });
      latest = data.tickets || [];
      active = Number(data.counts?.active) || 0;
      adminSupportUnread.set(Number(data.unreadCount) || 0);
    } catch {
      /* summary is best-effort */
    }
  }

  onMount(() => {
    void load();
    stopPoll = startVisiblePoll(() => load(), { intervalMs: SUPPORT_POLL_MS });
  });
  onDestroy(() => stopPoll());
</script>

<section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div class="flex min-w-0 items-center gap-2">
      <IconHeadset size={17} stroke={1.7} />
      <h2 class="text-[15px] font-semibold">Support tickets</h2>
      {#if $adminSupportUnread}
        <span class="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-[#e11d48] px-1.5 text-[11px] font-bold leading-5 text-white">{$adminSupportUnread} new</span>
      {/if}
      <span class="text-[12px] text-mute">{active} active</span>
    </div>
    <Button size="sm" href="/admin/support">
      Open support inbox
      <IconArrowRight size={15} stroke={1.8} />
    </Button>
  </div>
  {#if latest.length}
    <ul class="mt-3 divide-y divide-[var(--color-line)] rounded-[var(--radius-md)] border border-[var(--color-line)]">
      {#each latest as item (item.id)}
        <li>
          <a href="/admin/support?ticket={item.id}" class="flex items-center gap-3 px-3 py-2 text-[13px] hover:bg-[var(--color-paper-2)]">
            {#if item.unread}<span class="h-2 w-2 shrink-0 rounded-full bg-[#e11d48]" aria-label="New activity"></span>{/if}
            <span class="shrink-0 font-mono text-[12px] text-mute">{formatTicketNumber(item.number)}</span>
            <span class="min-w-0 flex-1 truncate {item.unread ? 'font-semibold' : ''}">{item.subject}</span>
            <span class="hidden shrink-0 text-[12px] text-mute sm:inline">{formatSupportDate(item.updatedAt)}</span>
            <Badge tone={supportStatusTone(item.status)}>{item.statusLabel}</Badge>
          </a>
        </li>
      {/each}
    </ul>
  {/if}
</section>
