<script>
  import { onDestroy, onMount } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { getVaultContext } from '$lib/vault-context.js';
  import AppShell from '../components/AppShell.svelte';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import CopyButton from '../components/CopyButton.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Toast from '../components/Toast.svelte';
  import ImportVaultDialog from '../panels/ImportVaultDialog.svelte';
  import PaywallDialog from '../panels/PaywallDialog.svelte';
  import Modal from '../components/Modal.svelte';
  import TempMailHtmlBody from '$components/TempMailHtmlBody.svelte';
  import TempMailComposeModal from '../components/TempMailComposeModal.svelte';
  import { appNav, categoryGroups, platformGroups } from '../nav.js';
  import { tempMailUnread } from '$lib/temp-mail-unread.js';
  import {
    IconBookmark,
    IconCornerUpLeft,
    IconMail,
    IconMenu2,
    IconPlus,
    IconRefresh,
    IconSend,
    IconTrash,
    IconX
  } from '../icons.js';

  const vault = getVaultContext();
  const { state, tempMailPreferredAddress } = vault;

  let sidebarOpen = false;
  let paywallOpen = false;
  let importOpen = false;
  let toast = '';
  let busy = false;
  let error = '';
  let mailbox = null;
  let mailboxes = [];
  let deleteMailboxTarget = null;
  let selectedMessageId = '';
  let pollTimer = null;
  let mounted = false;
  let seenPreferred = '';
  let seenMessageIds = new Set();
  let deleteTarget = null;
  let deleteBusy = false;
  let deleteFailed = false;
  let lightboxImage = null;
  let composeOpen = false;
  let composeInitial = null;

  function openCompose(initial = null) {
    composeInitial = initial;
    composeOpen = true;
  }

  function handleReply(message) {
    if (!message) return;
    const quotedBody = (message.body || '').trim();
    const replyBody = quotedBody
      ? `\n\nOn ${message.receivedAt ? new Date(message.receivedAt).toLocaleDateString() : 'earlier'}, ${message.from || 'sender'} wrote:\n> ` +
        quotedBody.split('\n').join('\n> ')
      : '';
    const subject = message.subject
      ? message.subject.startsWith('Re:')
        ? message.subject
        : `Re: ${message.subject}`
      : 'Re: (no subject)';
    openCompose({
      to: message.from || '',
      subject,
      body: replyBody,
      isReplyOrForward: true
    });
  }

  $: snap = $state ?? {};
  $: vaultAccounts = snap.accounts ?? [];
  $: nav = appNav(vaultAccounts);
  $: accountCount = vaultAccounts.length;
  $: accountLimit = Number.isFinite(snap.accountLimit) ? snap.accountLimit : 100;
  $: planName = snap.currentPlan?.name || 'Free';
  $: userName = snap.currentProfileName || 'Vault';
  $: userAvatar = snap.currentProfileAvatar || '';
  $: credentials = snap.mailCredentials || { username: '', authHash: '' };
  $: paidPlan = snap.billing?.plan === 'premium' || snap.billing?.plan === 'pro';
  $: preferredAddress = $tempMailPreferredAddress || '';
  $: if (mounted && String(preferredAddress || '').trim().toLowerCase() !== seenPreferred) {
    void startSession();
  }
  $: messages = mailbox?.messages || [];
  $: selectedMessage = messages.find((m) => m.id === selectedMessageId) || null;
  $: latest = messages.find((m) => m.code) || messages[0] || null;
  $: if (snap.upgradeOpen) paywallOpen = true;

  onMount(() => {
    mounted = true;
    void startSession();
    pollTimer = window.setInterval(() => refreshInbox({ silent: true }), 12000);
    return () => {
      mounted = false;
      stopPolling();
    };
  });

  onDestroy(stopPolling);

  function stopPolling() {
    if (pollTimer) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function flash(message) {
    toast = message;
    setTimeout(() => (toast = ''), 1800);
  }

  function openUpgrade() {
    vault.openUpgrade();
    paywallOpen = true;
  }

  async function tempMailApi(action, payload = {}) {
    const response = await fetch('/api/mail/temp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ action, ...credentials, ...payload })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (data.code === 'premium_required') paywallOpen = true;
      const nextError = new Error(data.error || 'Temporary mail is unavailable.');
      nextError.status = response.status;
      nextError.code = data.code || '';
      throw nextError;
    }
    return data;
  }

  function applyPayload(data, { announce = false } = {}) {
    const nextMessages = data.mailbox?.messages || [];
    if (announce && seenMessageIds.size) {
      const fresh = nextMessages.find((message) => message.unread && !seenMessageIds.has(message.id));
      if (fresh) flash(`New temp mail · ${fresh.subject || 'Message'}`);
    }
    seenMessageIds = new Set(nextMessages.map((message) => message.id));
    mailbox = data.mailbox || null;
    if (Array.isArray(data.mailboxes)) mailboxes = data.mailboxes;
    const fromPayload = Number(data.unreadCount);
    tempMailUnread.set(
      Number.isFinite(fromPayload)
        ? fromPayload
        : (data.mailboxes || []).reduce((sum, box) => sum + (Number(box.unreadCount) || 0), 0)
    );
    if (selectedMessageId && !mailbox?.messages?.some((m) => m.id === selectedMessageId)) {
      selectedMessageId = '';
    }
  }

  function claimFailureIsFinal(err) {
    const status = Number(err?.status || 0);
    return err?.code === 'premium_required' || status === 400 || status === 401 || status === 403 || status === 404;
  }

  async function reopenPreferredAddress(address) {
    let lastError = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        applyPayload(await tempMailApi('claim', { address }));
        return;
      } catch (err) {
        lastError = err;
        if (claimFailureIsFinal(err) || attempt === 1) break;
      }
    }
    mailbox = null;
    if (lastError?.code === 'premium_required') {
      error = '';
      return;
    }
    error = lastError?.message || 'Could not open that temp inbox.';
  }

  async function startSession() {
    const target = String(preferredAddress || '').trim().toLowerCase();
    seenPreferred = target;
    busy = true;
    error = '';
    try {
      if (target) {
        await reopenPreferredAddress(target);
        return;
      }
      applyPayload(await tempMailApi('inbox'));
    } catch (err) {
      if (err.code === 'premium_required') {
        error = '';
        return;
      }
      error = err.message || 'Could not load temp mail.';
    } finally {
      busy = false;
    }
  }

  async function refreshInbox({ silent = false } = {}) {
    if (silent && busy) return;
    if (!silent) {
      busy = true;
      error = '';
    }
    try {
      const data = await tempMailApi('inbox', {
        address: mailbox?.address || preferredAddress || undefined
      });
      if (silent && busy) return;
      applyPayload(data, { announce: silent });
      if (!silent) flash('Inbox refreshed');
    } catch (err) {
      if (!silent) error = err.message || 'Could not refresh inbox.';
    } finally {
      if (!silent) busy = false;
    }
  }

  async function createAddress() {
    if (!paidPlan) {
      openUpgrade();
      return;
    }
    busy = true;
    error = '';
    selectedMessageId = '';
    try {
      applyPayload(await tempMailApi('create', { displayName: userName }));
      flash('New address created');
    } catch (err) {
      if (err.code === 'premium_required') {
        error = '';
        return;
      }
      error = err.message || 'Could not create address.';
    } finally {
      busy = false;
    }
  }

  async function selectMailbox(address) {
    if (!address || busy) return;
    busy = true;
    error = '';
    selectedMessageId = '';
    try {
      applyPayload(await tempMailApi('select', { address }));
    } catch (err) {
      error = err.message || 'Could not open inbox.';
    } finally {
      busy = false;
    }
  }

  async function keepCurrent() {
    if (!mailbox?.address || mailbox.kept || busy) return;
    busy = true;
    error = '';
    try {
      await tempMailApi('keep', { address: mailbox.address, label: 'Saved inbox' });
      await refreshInbox({ silent: true });
      flash('Address saved');
    } catch (err) {
      error = err.message || 'Could not keep inbox.';
    } finally {
      busy = false;
    }
  }

  function requestMailboxRemoval() {
    if (!mailbox?.address || busy) return;
    deleteMailboxTarget = mailbox;
  }

  async function removeMailbox() {
    const target = deleteMailboxTarget;
    if (!target?.address || busy) return;

    busy = true;
    error = '';
    try {
      applyPayload(await tempMailApi('delete', { address: target.address }));
      if (preferredAddress === target.address) tempMailPreferredAddress.set('');
      selectedMessageId = '';

      const nextAddress = mailboxes[0]?.address;
      if (nextAddress) {
        try {
          applyPayload(await tempMailApi('select', { address: nextAddress }));
        } catch {
          // The delete response already has the updated address list.
        }
      }

      deleteMailboxTarget = null;
      flash('Mailbox removed');
    } catch (err) {
      error = err.message || 'Could not remove mailbox.';
    } finally {
      busy = false;
    }
  }

  function requestDelete(message) {
    if (!message) return;
    deleteFailed = false;
    deleteTarget = message;
  }

  async function confirmDelete() {
    const target = deleteTarget;
    if (!target || deleteBusy) return;
    deleteBusy = true;
    deleteFailed = false;
    const wasSelected = selectedMessageId === target.id;
    const index = messages.findIndex((m) => m.id === target.id);
    try {
      applyPayload(await tempMailApi('delete-message', { messageId: target.id }));
      deleteTarget = null;
      if (wasSelected) {
        const remaining = mailbox?.messages || [];
        const next = remaining[Math.min(index, remaining.length - 1)] || null;
        selectedMessageId = next?.id || '';
      }
      flash('Email deleted');
    } catch (err) {
      deleteFailed = true;
      error = '';
    } finally {
      deleteBusy = false;
    }
  }

  function formatTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    const now = new Date();
    const sameDay = date.toDateString() === now.toDateString();
    if (sameDay) return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }

  function formatSize(size) {
    const bytes = Number(size) || 0;
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  async function openMessage(message) {
    if (!message?.id) return;
    selectedMessageId = message.id;
    if (!message.unread) return;
    try {
      applyPayload(
        await tempMailApi('mark-read', {
          messageId: message.id,
          address: mailbox?.address
        })
      );
    } catch {
      /* selection still works if the read marker fails */
    }
  }

  async function markAllRead() {
    if (!mailbox?.address || busy) return;
    try {
      applyPayload(await tempMailApi('mark-all-read', { address: mailbox.address }));
      flash('All messages marked read');
    } catch (err) {
      error = err.message || 'Could not mark messages read.';
    }
  }

  function splitAddress(address) {
    const raw = String(address || '');
    const at = raw.lastIndexOf('@');
    if (at <= 0) return { local: raw, domain: '' };
    return { local: raw.slice(0, at), domain: raw.slice(at) };
  }

  function messageCountLabel(count) {
    const n = Math.max(0, Number(count) || 0);
    return n === 1 ? '1 message' : `${n} messages`;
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
    openUpgrade();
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
        <h1 class="flex items-center gap-2 truncate text-[20px] font-semibold tracking-[-0.03em] text-ink">
          Temp mail
          {#if $tempMailUnread > 0}
            <span class="tm-nav-badge" aria-label="{$tempMailUnread} unread">{$tempMailUnread > 99 ? '99+' : $tempMailUnread}</span>
          {/if}
        </h1>
        <p class="truncate text-[13px] text-mute">Disposable inboxes for sign-ups and verification codes.</p>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <Button variant="secondary" disabled={busy} on:click={() => refreshInbox()}>
        <IconRefresh size={16} stroke={1.7} />
        {busy ? 'Checking…' : 'Refresh'}
      </Button>
      <Button variant="secondary" on:click={() => openCompose()}>
        <IconSend size={15} stroke={1.8} />
        <span>New message</span>
      </Button>
      {#if paidPlan}
        <Button disabled={busy} on:click={createAddress}>
          <IconPlus size={16} stroke={1.9} />
          New address
        </Button>
      {:else}
        <Button on:click={openUpgrade}>
          <IconPlus size={16} stroke={1.9} />
          Upgrade to Premium
        </Button>
      {/if}
    </div>
  </header>

  {#if !paidPlan}
    <div
      class="border-b border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-warn)_10%,transparent)] px-5 py-2 text-[12px] text-ink-2"
    >
      Private disposable inboxes are included with Premium.
      <button type="button" class="ml-1 font-medium text-ink underline" on:click={openUpgrade}>
        Upgrade
      </button>
    </div>
  {/if}

  {#if error}
    <div class="border-b border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-danger)_8%,transparent)] px-5 py-2 text-[13px] text-danger">
      {error}
    </div>
  {/if}

  <div class="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-rows-1 lg:grid-cols-[180px_minmax(0,1fr)] 2xl:grid-cols-[190px_minmax(280px,330px)_minmax(0,1fr)] {selectedMessage ? 'max-lg:grid-rows-[minmax(0,1fr)]' : 'max-lg:grid-rows-[max-content_minmax(0,1fr)]'}">
    <aside class="tm-address-pane flex min-h-0 flex-col border-r border-[var(--color-line)] bg-[var(--color-paper)] max-lg:max-h-[128px] max-lg:border-b max-lg:border-r-0 {selectedMessage ? 'max-lg:hidden' : ''}">
      <div class="flex items-center justify-between gap-2 px-3 pb-1 pt-2.5">
        <p class="text-[11px] font-medium uppercase tracking-[0.08em] text-mute-2">Addresses</p>
        <span class="text-[11px] tabular-nums text-mute">{mailboxes.length}</span>
      </div>
      <ul class="min-h-0 flex-1 overflow-y-auto px-1.5 pb-1.5">
        {#each mailboxes as box (box.address)}
          {@const parts = splitAddress(box.address)}
          {@const active = box.address === mailbox?.address}
          {@const count = Number(box.messageCount || 0)}
          <li>
            <div class="tm-address" class:active>
              <button type="button" class="tm-address-main" on:click={() => selectMailbox(box.address)}>
                <span class="tm-address-copy">
                  <span class="tm-address-local">{parts.local}</span>
                  <span class="tm-address-domain">{parts.domain}</span>
                </span>
                <span class="tm-address-meta">
                  {#if box.kept}
                    <Badge tone="ok" class="!h-4 !min-w-0 !px-1.5 !text-[10px]">Saved</Badge>
                  {:else}
                    <Badge class="!h-4 !min-w-0 !px-1.5 !text-[10px]">Temp</Badge>
                  {/if}
                  <span class="tm-address-count">{messageCountLabel(count)}</span>
                  {#if box.unreadCount}
                    <span class="tm-nav-badge">{box.unreadCount > 99 ? '99+' : box.unreadCount}</span>
                  {/if}
                  {#if box.latestCode}
                    <span class="tm-address-code">{box.latestCode}</span>
                  {/if}
                </span>
              </button>
              <div class="tm-address-action">
                <CopyButton value={box.address} label="Copy address" />
              </div>
            </div>
          </li>
        {/each}
      </ul>
    </aside>

    <div class="min-h-0 overflow-y-auto border-[var(--color-line)] px-3 py-3 2xl:border-r {selectedMessage ? 'max-2xl:hidden' : ''}">
      {#if mailbox}
        <section class="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-b border-[var(--color-line)] pb-2.5">
          <div class="flex min-w-0 flex-1 items-center gap-2">
            <p class="min-w-0 truncate font-mono text-[13px] font-medium tracking-tight text-ink" title={mailbox.address}>{mailbox.address}</p>
            {#if mailbox.kept}<span class="shrink-0 text-[11px] text-mute">Saved</span>{/if}
          </div>
          <div class="flex shrink-0 items-center gap-1">
            <CopyButton value={mailbox.address} label="Copy address" />
            {#if !mailbox.kept}
              <Button variant="secondary" size="sm" disabled={busy} on:click={keepCurrent}>
                <IconBookmark size={15} stroke={1.7} />
                Save
              </Button>
            {/if}
            <button
              type="button"
              class="inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-2 text-[12px] font-medium text-danger transition-colors hover:bg-[color-mix(in_oklab,var(--color-danger)_10%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)] disabled:opacity-40"
              aria-label={`Remove mailbox ${mailbox.address}`}
              disabled={busy}
              on:click={requestMailboxRemoval}
            >
              <IconTrash size={15} stroke={1.7} />
              Remove
            </button>
          </div>
        </section>

        {#if latest?.code}
          <div
            class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-4 py-3"
          >
            <div class="min-w-0">
              <p class="text-[12px] text-mute">Latest code · {latest.subject || 'Verification'}</p>
              <p class="font-mono text-[20px] font-semibold tracking-[0.12em] text-ink">{latest.code}</p>
            </div>
            <CopyButton value={latest.code} label="Copy code" size="md" />
          </div>
        {/if}

        <section class="mt-4">
          <div class="mb-2 flex items-center justify-between gap-2">
            <p class="text-[11px] font-medium uppercase tracking-[0.08em] text-mute-2">Inbox</p>
            {#if messages.some((message) => message.unread)}
              <button type="button" class="text-[12px] text-mute underline" on:click={markAllRead}>Mark all read</button>
            {/if}
          </div>

          {#if busy && !messages.length}
            <div class="grid gap-2">
              {#each Array(3) as _}
                <div
                  class="h-[68px] animate-pulse rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)]"
                ></div>
              {/each}
            </div>
          {:else if messages.length}
            <ul class="grid gap-2">
              {#each messages as message (message.id)}
                <li>
                  <button
                    type="button"
                    class="flex w-full items-start gap-3 rounded-[var(--radius-md)] border px-4 py-3 text-left transition-colors duration-150 {selectedMessageId ===
                    message.id
                      ? 'border-[var(--color-ink)] bg-[var(--color-paper)]'
                      : 'border-[var(--color-line)] bg-[var(--color-paper)] hover:border-[var(--color-mute-2)]'}"
                    class:tm-message-unread={message.unread}
                    on:click={() => openMessage(message)}
                  >
                    <span class="min-w-0 flex-1">
                      <span class="flex items-center justify-between gap-3">
                        <span class="flex min-w-0 items-center gap-2">
                          {#if message.unread}<span class="tm-unread-dot" aria-label="Unread"></span>{/if}
                          <span class="truncate text-[13px] text-ink {message.unread ? 'font-semibold' : 'font-medium'}">{message.subject || '(no subject)'}</span>
                        </span>
                        <span class="shrink-0 text-[12px] text-mute-2">{formatTime(message.receivedAt || message.date)}</span>
                      </span>
                      <span class="mt-0.5 block truncate text-[12px] {message.unread ? 'font-medium text-ink-2' : 'text-mute'}">{message.from || ''}</span>
                      <span class="mt-1 block truncate text-[12px] text-mute"
                        >{message.preview || message.body || ''}</span
                      >
                    </span>
                  </button>
                </li>
              {/each}
            </ul>
          {:else}
            <EmptyState
              title="No messages yet"
              body="Use this address to sign up, then refresh to pull the verification email."
            >
              <svelte:fragment slot="icon"><IconMail size={20} stroke={1.6} /></svelte:fragment>
              <Button variant="secondary" on:click={() => refreshInbox()}>Check for mail</Button>
            </EmptyState>
          {/if}
        </section>
      {:else}
        <EmptyState
          title={paidPlan ? 'No temp addresses yet' : 'Premium feature'}
          body={paidPlan
            ? 'Create a disposable inbox to receive verification codes.'
            : 'Upgrade to Premium for a private vault-tied disposable inbox. You can still store a recovery email on any account card.'}
        >
          <svelte:fragment slot="icon"><IconMail size={20} stroke={1.6} /></svelte:fragment>
          {#if paidPlan}
            <Button on:click={createAddress}>
              <IconPlus size={16} stroke={1.9} />
              New address
            </Button>
          {:else}
            <Button on:click={openUpgrade}>Upgrade to Premium</Button>
          {/if}
        </EmptyState>
      {/if}
    </div>

    <section class="min-h-0 overflow-y-auto bg-[var(--color-paper)] {!selectedMessage ? 'max-2xl:hidden' : ''}">
      {#if selectedMessage}
        <article class="flex min-h-full flex-col" transition:fly={{ y: 8, duration: 180, easing: cubicOut }}>
          <header class="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-3">
            <div class="min-w-0">
              <button type="button" class="mb-1 text-[13px] text-mute 2xl:hidden" on:click={() => (selectedMessageId = '')}>
                ← Inbox
              </button>
              <h2 class="truncate text-[16px] font-semibold tracking-[-0.02em] text-ink">
                {selectedMessage.subject || '(no subject)'}
              </h2>
              <p class="truncate text-[12px] text-mute">
                {selectedMessage.from || 'unknown'} · {formatTime(selectedMessage.receivedAt || selectedMessage.date)}
              </p>
            </div>
            <div class="flex shrink-0 items-center gap-1">
              <Button variant="ghost" size="sm" on:click={() => handleReply(selectedMessage)} title="Reply to this email">
                <IconCornerUpLeft size={15} stroke={1.7} />
                <span class="max-sm:hidden">Reply</span>
              </Button>
              <IconButton label="Delete email" size="sm" class="hover:!bg-[color-mix(in_oklab,var(--color-danger)_14%,transparent)] hover:!text-danger" on:click={() => requestDelete(selectedMessage)}>
                <IconTrash size={15} stroke={1.7} />
              </IconButton>
              <IconButton label="Close message" size="sm" on:click={() => (selectedMessageId = '')}>
                <IconX size={15} stroke={1.7} />
              </IconButton>
            </div>
          </header>

          <div class="mx-auto w-full max-w-[720px] flex-1 px-4 py-4">
            {#if selectedMessage.code}
              <div class="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-4 py-3">
                <div>
                  <p class="text-[11px] font-medium uppercase tracking-[0.08em] text-mute">Verification code</p>
                  <p class="font-mono text-[22px] font-semibold tracking-[0.14em] text-ink">{selectedMessage.code}</p>
                </div>
                <CopyButton value={String(selectedMessage.code)} label="Copy code" size="md" />
              </div>
            {/if}

            {#if selectedMessage.attachments?.length}
              <section class="mt-4">
                <p class="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-mute-2">
                  Attachments · {selectedMessage.attachments.length}
                </p>
                <ul class="grid gap-2 sm:grid-cols-2">
                  {#each selectedMessage.attachments as file}
                    {@const isImage = file.mime?.startsWith('image/')}
                    {@const isPdf = file.mime === 'application/pdf'}
                    <li class="tm-attachment">
                      {#if isImage && file.dataUrl}
                        <button type="button" class="tm-attachment-thumb" on:click={() => (lightboxImage = file)}>
                          <img src={file.dataUrl} alt={file.name} />
                        </button>
                      {:else}
                        <span class="tm-attachment-icon" aria-hidden="true">
                          {isPdf ? '📄' : isImage ? '🖼️' : '📎'}
                        </span>
                      {/if}
                      <span class="min-w-0 flex-1">
                        <span class="block truncate text-[13px] text-ink" title={file.name}>{file.name}</span>
                        <span class="block text-[12px] text-mute">
                          {(file.mime?.split('/')[1] || 'file').toUpperCase()} · {formatSize(file.size)}
                        </span>
                        {#if file.oversized}
                          <span class="mt-0.5 block text-[11px] text-mute">Too large to preview here</span>
                        {/if}
                      </span>
                      {#if file.dataUrl}
                        <span class="flex shrink-0 gap-1">
                          {#if isImage}
                            <button type="button" class="tm-attachment-action" on:click={() => (lightboxImage = file)}>View</button>
                          {:else if isPdf}
                            <a class="tm-attachment-action" href={file.dataUrl} target="_blank" rel="noreferrer">Open</a>
                          {/if}
                          <a class="tm-attachment-action" href={file.dataUrl} download={file.name}>Download</a>
                        </span>
                      {/if}
                    </li>
                  {/each}
                </ul>
              </section>
            {/if}

            <div class="min-w-0 overflow-x-hidden pt-4">
              <TempMailHtmlBody html={selectedMessage.html || ''} text={selectedMessage.body || selectedMessage.preview || ''} />
            </div>
          </div>
        </article>
      {:else}
        <div class="hidden h-full items-center justify-center p-8 text-center text-[13px] text-mute lg:flex">
          Select a message to read it.
        </div>
      {/if}
    </section>
  </div>
</AppShell>

<PaywallDialog
  bind:open={paywallOpen}
  reason="Private disposable inboxes are included with Premium."
  busy={snap.billingBusy}
  on:close={() => {
    paywallOpen = false;
    vault.closeUpgrade();
  }}
  on:checkout={(e) => vault.beginCheckout(e.detail)}
/>

<ImportVaultDialog
  bind:open={importOpen}
  on:limit={() => {
    paywallOpen = true;
  }}
/>

<Modal
  open={Boolean(deleteMailboxTarget)}
  title="Remove mailbox?"
  subtitle="The address and every message in its inbox will be permanently deleted."
  width="max-w-md"
  dismissible={!busy}
  onclose={() => (deleteMailboxTarget = null)}
>
  <p class="break-all rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2 font-mono text-[13px] text-ink">
    {deleteMailboxTarget?.address || ''}
  </p>
  <svelte:fragment slot="footer">
    <div class="flex flex-wrap justify-end gap-2">
      <Button variant="secondary" size="sm" disabled={busy} onclick={() => (deleteMailboxTarget = null)}>Cancel</Button>
      <Button variant="danger" size="sm" disabled={busy} onclick={removeMailbox}>
        {busy ? 'Removing…' : 'Remove mailbox'}
      </Button>
    </div>
  </svelte:fragment>
</Modal>

<Modal
  open={Boolean(deleteTarget)}
  title="Delete this email?"
  width="max-w-sm"
  onclose={() => (deleteTarget = null)}
>
  {#if deleteTarget}
    <p class="text-[14px] font-medium text-ink">“{deleteTarget.subject || '(no subject)'}”</p>
    <p class="mt-1 truncate text-[13px] text-mute">From: {deleteTarget.from || 'unknown'}</p>
  {/if}
  <p class="mt-3 text-[13px] text-mute">This action cannot be undone.</p>
  {#if deleteFailed}
    <p class="mt-3 rounded-[var(--radius-md)] bg-[color-mix(in_oklab,var(--color-danger)_10%,transparent)] px-3 py-2 text-[12px] text-danger">
      Couldn't delete this email. Try again.
    </p>
  {/if}
  <svelte:fragment slot="footer">
    <div class="flex justify-end gap-2">
      <Button variant="secondary" onclick={() => (deleteTarget = null)}>Cancel</Button>
      <Button variant="danger" disabled={deleteBusy} onclick={confirmDelete}>
        {deleteBusy ? 'Deleting…' : 'Delete email'}
      </Button>
    </div>
  </svelte:fragment>
</Modal>

<TempMailComposeModal
  bind:open={composeOpen}
  {mailboxes}
  defaultFrom={mailbox?.address || mailboxes[0]?.address || ''}
  initialData={composeInitial}
  {tempMailApi}
  on:sent={() => {
    flash('Message sent');
    refreshInbox({ silent: true });
  }}
/>

{#if lightboxImage}
  <div
    class="tm-lightbox"
    role="presentation"
    on:click={() => (lightboxImage = null)}
    transition:fade={{ duration: 150 }}
  >
    <div role="presentation" on:click|stopPropagation>
      <img src={lightboxImage.dataUrl} alt={lightboxImage.name} />
    </div>
    <IconButton label="Close preview" class="tm-lightbox-close" on:click={() => (lightboxImage = null)}>
      <IconX size={16} stroke={1.8} />
    </IconButton>
  </div>
{/if}

<Toast message={toast} />

<style>
  .tm-address {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 32px;
    align-items: stretch;
    border-radius: 10px;
  }

  .tm-address.active {
    background: var(--color-paper-2);
    box-shadow: inset 2px 0 0 var(--color-accent);
  }

  .tm-address:not(.active):hover {
    background: var(--color-paper-3);
  }

  .tm-address-main {
    min-width: 0;
    padding: 6px 4px 6px 8px;
    text-align: left;
  }

  .tm-address-copy,
  .tm-address-meta {
    display: grid;
    min-width: 0;
  }

  .tm-address-copy {
    gap: 1px;
  }

  .tm-address-local,
  .tm-address-domain,
  .tm-address-count,
  .tm-address-code {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tm-address-local {
    color: var(--color-ink);
    font-size: 12.5px;
    font-weight: 650;
    letter-spacing: -0.02em;
  }

  .tm-address-domain {
    color: var(--color-mute);
    font-size: 11px;
  }

  .tm-address-meta {
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 6px;
    margin-top: 4px;
  }

  .tm-address-count,
  .tm-address-code {
    color: var(--color-mute);
    font-size: 10px;
    font-variant-numeric: tabular-nums;
  }

  .tm-address-code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    letter-spacing: 0.04em;
  }

  .tm-address-action {
    display: flex;
    align-items: center;
    justify-content: center;
    padding-right: 2px;
  }

  .tm-address.active .tm-address-local {
    font-weight: 750;
  }

  .tm-nav-badge {
    display: inline-flex;
    min-width: 1.15rem;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    background: #e11d48;
    padding: 0 5px;
    color: #fff;
    font-size: 10px;
    font-weight: 700;
    line-height: 1.15rem;
  }

  .tm-unread-dot {
    width: 7px;
    height: 7px;
    flex: none;
    border-radius: 999px;
    background: #e11d48;
  }

  .tm-message-unread {
    background: color-mix(in oklab, var(--color-accent) 6%, var(--color-paper));
  }

  .tm-attachment {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-md);
    padding: 8px 10px;
    background: var(--color-paper);
  }

  .tm-attachment-thumb {
    display: block;
    flex: none;
    width: 44px;
    height: 44px;
    overflow: hidden;
    border-radius: 8px;
    border: 1px solid var(--color-line);
    padding: 0;
    cursor: zoom-in;
  }

  .tm-attachment-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .tm-attachment-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 44px;
    height: 44px;
    border-radius: 8px;
    background: var(--color-paper-2);
    font-size: 18px;
  }

  .tm-attachment-action {
    border: 1px solid var(--color-line);
    border-radius: 999px;
    padding: 4px 10px;
    font-size: 11px;
    font-weight: 600;
    color: var(--color-ink);
    white-space: nowrap;
    background: transparent;
  }

  .tm-attachment-action:hover {
    background: var(--color-paper-3);
  }

  .tm-lightbox {
    position: fixed;
    inset: 0;
    z-index: 80;
    display: flex;
    align-items: center;
    justify-content: center;
    background: color-mix(in oklab, black 78%, transparent);
    padding: 24px;
  }

  .tm-lightbox img {
    max-width: min(92vw, 900px);
    max-height: 86vh;
    border-radius: 8px;
    object-fit: contain;
  }

  :global(.tm-lightbox-close) {
    position: absolute;
    top: 16px;
    right: 16px;
    background: rgba(255, 255, 255, 0.12);
    color: #fff;
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.tm-address),
    article {
      transition: none !important;
    }
  }
</style>
