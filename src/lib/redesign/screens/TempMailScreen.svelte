<script>
  import { onDestroy, onMount } from 'svelte';
  import { fly } from 'svelte/transition';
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
  import TempMailHtmlBody from '$components/TempMailHtmlBody.svelte';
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
  let selectedMessageId = '';
  let pollTimer = null;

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
  $: messages = mailbox?.messages || [];
  $: selectedMessage = messages.find((m) => m.id === selectedMessageId) || null;
  $: latest = messages.find((m) => m.code) || messages[0] || null;
  $: if (snap.upgradeOpen) paywallOpen = true;

  onMount(() => {
    startSession();
    pollTimer = window.setInterval(() => refreshInbox({ silent: true }), 5000);
    return () => stopPolling();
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

  function applyPayload(data) {
    mailbox = data.mailbox || null;
    if (Array.isArray(data.mailboxes)) mailboxes = data.mailboxes;
    if (selectedMessageId && !mailbox?.messages?.some((m) => m.id === selectedMessageId)) {
      selectedMessageId = '';
    }
  }

  async function startSession() {
    busy = true;
    error = '';
    try {
      if (preferredAddress) {
        try {
          applyPayload(await tempMailApi('claim', { address: preferredAddress }));
          return;
        } catch (err) {
          if (err.code === 'premium_required') {
            error = '';
          }
          /* fall through */
        }
      }
      applyPayload(await tempMailApi('inbox', { address: preferredAddress || undefined }));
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
    if (!silent) {
      busy = true;
      error = '';
    }
    try {
      applyPayload(
        await tempMailApi('inbox', {
          address: mailbox?.address || preferredAddress || undefined
        })
      );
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
    if (!mailbox?.address) return;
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

  async function deleteMessage(messageId) {
    if (!messageId || busy) return;
    busy = true;
    error = '';
    try {
      if (selectedMessageId === messageId) selectedMessageId = '';
      applyPayload(await tempMailApi('delete-message', { messageId }));
      flash('Message deleted');
    } catch (err) {
      error = err.message || 'Could not delete message.';
    } finally {
      busy = false;
    }
  }

  function formatTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString();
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
        <h1 class="truncate text-[20px] font-semibold tracking-[-0.03em] text-ink">Temp mail</h1>
        <p class="truncate text-[13px] text-mute">Disposable inboxes for sign-ups and verification codes.</p>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <Button variant="secondary" disabled={busy} on:click={() => refreshInbox()}>
        <IconRefresh size={16} stroke={1.7} />
        {busy ? 'Checking…' : 'Refresh'}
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

  <div class="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[minmax(220px,252px)_minmax(0,1fr)]">
    <aside class="tm-address-pane flex min-h-0 flex-col border-r border-[var(--color-line)] bg-[var(--color-paper)] max-lg:max-h-[240px] max-lg:border-b max-lg:border-r-0">
      <div class="flex items-center justify-between gap-2 px-3 pb-1.5 pt-3">
        <p class="text-[11px] font-medium uppercase tracking-[0.08em] text-mute-2">Addresses</p>
        <span class="text-[11px] tabular-nums text-mute">{mailboxes.length}</span>
      </div>
      <ul class="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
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

    <div class="min-h-0 overflow-y-auto px-5 py-5">
      {#if mailbox}
        <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-[12px] text-mute">Active address</p>
              <p class="truncate font-mono text-[14px] tracking-tight text-ink" title={mailbox.address}>{mailbox.address}</p>
              <p class="mt-0.5 text-[11px] text-mute">{messageCountLabel(mailbox.messageCount ?? messages.length)}</p>
            </div>
            <div class="flex items-center gap-1">
              <CopyButton value={mailbox.address} label="Copy address" size="md" />
              <Button variant="secondary" size="sm" disabled={busy} on:click={keepCurrent}>
                <IconBookmark size={15} stroke={1.7} />
                {mailbox.kept ? 'Saved' : 'Keep address'}
              </Button>
            </div>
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
          <p class="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-mute-2">Inbox</p>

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
                    on:click={() =>
                      (selectedMessageId = selectedMessageId === message.id ? '' : message.id)}
                  >
                    <span class="min-w-0 flex-1">
                      <span class="flex items-center justify-between gap-3">
                        <span class="truncate text-[13px] font-medium text-ink"
                          >{message.subject || '(no subject)'}</span
                        >
                        <span class="shrink-0 text-[12px] text-mute-2">{formatTime(message.receivedAt || message.date)}</span>
                      </span>
                      <span class="mt-0.5 block truncate text-[12px] text-mute">{message.from || ''}</span>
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

        {#if selectedMessage}
          <article
            class="mt-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5"
            transition:fly={{ y: 8, duration: 200, easing: cubicOut }}
          >
            <header class="flex items-start justify-between gap-3 border-b border-[var(--color-line)] pb-3">
              <div class="min-w-0">
                <h2 class="truncate text-[15px] font-semibold tracking-[-0.02em] text-ink">
                  {selectedMessage.subject || '(no subject)'}
                </h2>
                <p class="truncate text-[12px] text-mute">
                  From {selectedMessage.from || 'unknown'} · {formatTime(
                    selectedMessage.receivedAt || selectedMessage.date
                  )}
                </p>
              </div>
              <div class="flex shrink-0 items-center gap-1">
                {#if selectedMessage.code}
                  <CopyButton value={selectedMessage.code} label="Copy code" />
                {/if}
                <IconButton
                  label="Delete message"
                  size="sm"
                  on:click={() => deleteMessage(selectedMessage.id)}
                >
                  <IconTrash size={15} stroke={1.7} />
                </IconButton>
                <IconButton label="Close message" size="sm" on:click={() => (selectedMessageId = '')}>
                  <IconX size={15} stroke={1.7} />
                </IconButton>
              </div>
            </header>
            <div class="mt-3 max-h-[min(70vh,720px)] overflow-auto">
              <TempMailHtmlBody html={selectedMessage.html || ''} text={selectedMessage.body || selectedMessage.preview || ''} />
            </div>
          </article>
        {/if}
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
    padding: 7px 6px 7px 10px;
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
</style>
