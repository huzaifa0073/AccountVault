<script>
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import AppShell from '../components/AppShell.svelte';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import CopyButton from '../components/CopyButton.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Select from '../components/Select.svelte';
  import Toast from '../components/Toast.svelte';
  import PaywallDialog from '../panels/PaywallDialog.svelte';
  import { demoAccounts, demoMailboxes, demoMessages, demoProfile } from '../demo-data.js';
  import { appNav, categoryGroups, platformGroups } from '../nav.js';
  import {
    IconBookmark,
    IconMail,
    IconMenu2,
    IconPlus,
    IconRefresh,
    IconTrash,
    IconX
  } from '../icons.js';

  const nav = appNav();
  const accountNames = demoAccounts.map((a) => a.title);

  let sidebarOpen = false;
  let paywallOpen = false;
  let toast = '';

  let mailboxes = demoMailboxes.map((m) => ({ ...m }));
  let activeId = mailboxes[0]?.id || '';
  let messages = demoMessages.map((m) => ({ ...m }));
  let openMessageId = '';
  let loading = false;
  let saveTarget = accountNames[0] || '';

  $: active = mailboxes.find((m) => m.id === activeId) || null;
  $: openMessage = messages.find((m) => m.id === openMessageId) || null;
  $: latest = messages[0] || null;

  function flash(message) {
    toast = message;
    setTimeout(() => (toast = ''), 1800);
  }

  function refresh() {
    loading = true;
    setTimeout(() => {
      loading = false;
      flash('Inbox refreshed');
    }, 800);
  }

  function createAddress() {
    const id = `m${mailboxes.length + 1}`;
    const address = `hatch.${Math.floor(1000 + Math.random() * 9000)}@vaultmail.test`;
    mailboxes = [{ id, address, kept: false, latestCode: '', latestSubject: '' }, ...mailboxes];
    activeId = id;
    messages = [];
    openMessageId = '';
    flash('New address created');
  }

  function deleteMessage(id) {
    messages = messages.filter((m) => m.id !== id);
    if (openMessageId === id) openMessageId = '';
    flash('Message deleted');
  }
</script>

<AppShell
  {nav}
  categories={categoryGroups()}
  platforms={platformGroups()}
  bind:sidebarOpen
  userName={demoProfile.name}
  planName={demoProfile.planName}
  accountCount={demoAccounts.length}
  accountLimit={demoProfile.accountLimit}
  on:upgrade={() => (paywallOpen = true)}
  on:lock={() => flash('Vault locked')}
  on:export={() => flash('Vault exported')}
  on:import={() => flash('Import ready')}
>
  <header
    class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-4"
  >
    <div class="flex min-w-0 items-center gap-2">
      <IconButton label="Open menu" class="lg:hidden" on:click={() => (sidebarOpen = true)}>
        <IconMenu2 size={18} stroke={1.7} />
      </IconButton>
      <div class="min-w-0">
        <h1 class="truncate text-[20px] font-semibold tracking-[-0.03em] text-ink">Temp mail</h1>
        <p class="truncate text-[13px] text-mute">Disposable inboxes for sign-ups and verification codes.</p>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <Button variant="secondary" disabled={loading} on:click={refresh}>
        <IconRefresh size={16} stroke={1.7} />
        {loading ? 'Checking…' : 'Refresh'}
      </Button>
      <Button on:click={createAddress}>
        <IconPlus size={16} stroke={1.9} />
        New address
      </Button>
    </div>
  </header>

  <div class="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[260px_minmax(0,1fr)]">
    <aside class="flex min-h-0 flex-col overflow-y-auto border-r border-[var(--color-line)] bg-[var(--color-paper)] p-3 max-lg:hidden">
      <p class="px-2 pb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-mute-2">Addresses</p>
      <ul class="grid gap-1">
        {#each mailboxes as mailbox (mailbox.id)}
          <li>
            <button
              type="button"
              class="w-full rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors duration-150 {mailbox.id ===
              activeId
                ? 'bg-[var(--color-paper-3)]'
                : 'hover:bg-[var(--color-paper-2)]'}"
              on:click={() => {
                activeId = mailbox.id;
                openMessageId = '';
              }}
            >
              <span class="flex items-center gap-1.5">
                <IconMail size={14} stroke={1.7} class="shrink-0 text-mute" />
                <span class="min-w-0 flex-1 truncate text-[13px] text-ink">{mailbox.address}</span>
              </span>
              <span class="mt-1 flex items-center gap-1.5">
                {#if mailbox.kept}
                  <Badge tone="ok">Saved</Badge>
                {:else}
                  <Badge>Temporary</Badge>
                {/if}
                {#if mailbox.latestCode}
                  <span class="truncate text-[11px] text-mute">Code {mailbox.latestCode}</span>
                {/if}
              </span>
            </button>
          </li>
        {/each}
      </ul>
    </aside>

    <div class="min-h-0 overflow-y-auto px-5 py-5">
      {#if active}
        <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-[12px] text-mute">Active address</p>
              <p class="truncate font-mono text-[14px] tracking-tight text-ink">{active.address}</p>
            </div>
            <div class="flex items-center gap-1">
              <CopyButton value={active.address} label="Copy address" size="md" />
              <Button
                variant="secondary"
                size="sm"
                on:click={() => {
                  mailboxes = mailboxes.map((m) => (m.id === active.id ? { ...m, kept: !m.kept } : m));
                  flash(active.kept ? 'Address released' : 'Address saved');
                }}
              >
                <IconBookmark size={15} stroke={1.7} />
                {active.kept ? 'Saved' : 'Keep address'}
              </Button>
            </div>
          </div>

          <div class="mt-3 flex flex-wrap items-end gap-2 border-t border-[var(--color-line)] pt-3">
            <div class="min-w-[200px] flex-1">
              <p class="mb-1.5 text-[12px] font-medium text-ink">Save for an account</p>
              <Select options={accountNames} bind:value={saveTarget} searchable ariaLabel="Choose an account" />
            </div>
            <Button variant="secondary" on:click={() => flash(`Address saved to ${saveTarget}`)}>Attach address</Button>
          </div>
        </section>

        {#if latest?.code}
          <div
            class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-4 py-3"
          >
            <div class="min-w-0">
              <p class="text-[12px] text-mute">Latest code · {latest.subject}</p>
              <p class="font-mono text-[20px] font-semibold tracking-[0.12em] text-ink">{latest.code}</p>
            </div>
            <CopyButton value={latest.code} label="Copy code" size="md" />
          </div>
        {/if}

        <section class="mt-4">
          <p class="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-mute-2">Inbox</p>

          {#if loading}
            <div class="grid gap-2">
              {#each Array(3) as _}
                <div class="h-[68px] animate-pulse rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)]"></div>
              {/each}
            </div>
          {:else if messages.length}
            <ul class="grid gap-2">
              {#each messages as message (message.id)}
                <li>
                  <button
                    type="button"
                    class="flex w-full items-start gap-3 rounded-[var(--radius-md)] border px-4 py-3 text-left transition-colors duration-150 {openMessageId ===
                    message.id
                      ? 'border-[var(--color-ink)] bg-[var(--color-paper)]'
                      : 'border-[var(--color-line)] bg-[var(--color-paper)] hover:border-[var(--color-mute-2)]'}"
                    on:click={() => (openMessageId = openMessageId === message.id ? '' : message.id)}
                  >
                    <span class="min-w-0 flex-1">
                      <span class="flex items-center justify-between gap-3">
                        <span class="truncate text-[13px] font-medium text-ink">{message.subject}</span>
                        <span class="shrink-0 text-[12px] text-mute-2">{message.time}</span>
                      </span>
                      <span class="mt-0.5 block truncate text-[12px] text-mute">{message.from}</span>
                      <span class="mt-1 block truncate text-[12px] text-mute">{message.preview}</span>
                    </span>
                  </button>
                </li>
              {/each}
            </ul>
          {:else}
            <EmptyState title="No messages yet" body="Use this address to sign up, then refresh to pull the verification email.">
              <svelte:fragment slot="icon"><IconMail size={20} stroke={1.6} /></svelte:fragment>
              <Button variant="secondary" on:click={refresh}>Check for mail</Button>
            </EmptyState>
          {/if}
        </section>

        {#if openMessage}
          <article
            class="mt-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5"
            transition:fly={{ y: 8, duration: 200, easing: cubicOut }}
          >
            <header class="flex items-start justify-between gap-3 border-b border-[var(--color-line)] pb-3">
              <div class="min-w-0">
                <h2 class="truncate text-[15px] font-semibold tracking-[-0.02em] text-ink">{openMessage.subject}</h2>
                <p class="truncate text-[12px] text-mute">From {openMessage.from} · {openMessage.time} ago</p>
              </div>
              <div class="flex shrink-0 items-center gap-1">
                {#if openMessage.code}
                  <CopyButton value={openMessage.code} label="Copy code" />
                {/if}
                <IconButton label="Delete message" size="sm" on:click={() => deleteMessage(openMessage.id)}>
                  <IconTrash size={15} stroke={1.7} />
                </IconButton>
                <IconButton label="Close message" size="sm" on:click={() => (openMessageId = '')}>
                  <IconX size={15} stroke={1.7} />
                </IconButton>
              </div>
            </header>
            <p class="mt-3 text-[13px] leading-relaxed text-ink">{openMessage.body}</p>
          </article>
        {/if}
      {:else}
        <EmptyState title="No temp addresses yet" body="Create a disposable inbox to receive verification codes.">
          <svelte:fragment slot="icon"><IconMail size={20} stroke={1.6} /></svelte:fragment>
          <Button on:click={createAddress}>
            <IconPlus size={16} stroke={1.9} />
            New address
          </Button>
        </EmptyState>
      {/if}
    </div>
  </div>
</AppShell>

<PaywallDialog bind:open={paywallOpen} reason="Unlock unlimited temp addresses with Premium." on:close={() => (paywallOpen = false)} />

<Toast message={toast} />
