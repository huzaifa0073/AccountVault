<script>
  import { onDestroy } from 'svelte';
  import { MAIL_POLL_MS, startVisiblePoll } from '$lib/visible-poll.js';
  import {
    IconCheck,
    IconCopy,
    IconMail,
    IconRefresh,
    IconX
  } from '@tabler/icons-svelte';
  import TempMailHtmlBody from './TempMailHtmlBody.svelte';

  /** @type {'compact' | 'inbox'} */
  export let mode = 'compact';
  export let open = false;
  export let credentials = { username: '', authHash: '' };
  export let preferredAddress = '';
  export let canCreate = true;
  export let onAddress = (_address) => {};
  export let onClose = () => {};
  export let onPremiumRequired = () => {};

  let busy = false;
  let error = '';
  let mailbox = null;
  let mailboxes = [];
  let selectedMessageId = '';
  let claimAddress = '';
  let copiedField = '';
  let pollTimer = null;
  let copiedTimer = null;
  let wasOpen = false;

  $: selectedMessage =
    mailbox?.messages?.find((message) => message.id === selectedMessageId) ||
    mailbox?.latestMessage ||
    null;

  $: if (open && !wasOpen) {
    wasOpen = true;
    startSession();
  } else if (!open && wasOpen) {
    wasOpen = false;
    stopPolling();
  }

  onDestroy(() => {
    stopPolling();
    if (copiedTimer) window.clearTimeout(copiedTimer);
  });

  async function tempMailApi(action, payload = {}) {
    const response = await fetch('/api/mail/temp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ action, ...credentials, ...payload })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (data.code === 'premium_required') onPremiumRequired();
      const nextError = new Error(data.error || 'Temporary mail is unavailable.');
      nextError.status = response.status;
      nextError.code = data.code || '';
      throw nextError;
    }
    return data;
  }

  function stopPolling() {
    if (typeof pollTimer === 'function') {
      pollTimer();
      pollTimer = null;
    } else if (pollTimer) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function startPolling() {
    stopPolling();
    pollTimer = startVisiblePoll(() => refreshInbox({ silent: true }), { intervalMs: MAIL_POLL_MS });
  }

  function applyPayload(data, { announceAddress = true } = {}) {
    mailbox = data.mailbox || null;
    mailboxes = Array.isArray(data.mailboxes) ? data.mailboxes : mailboxes;
    if (mailbox?.address) {
      if (!selectedMessageId && mailbox.latestMessage?.id) {
        selectedMessageId = mailbox.latestMessage.id;
      }
      if (announceAddress) onAddress(mailbox.address);
    }
  }

  async function startSession() {
    if (!canCreate) return;
    if (busy) return;
    busy = true;
    error = '';
    try {
      if (preferredAddress) {
        try {
          const claimed = await tempMailApi('claim', { address: preferredAddress });
          applyPayload(claimed);
          startPolling();
          return;
        } catch (err) {
          if (err.code === 'premium_required') {
            error = '';
            onPremiumRequired();
          } else {
            error = err.message || 'Could not reopen that address.';
          }
          mailbox = null;
          return;
        }
      }

      const status = await tempMailApi(mode === 'inbox' ? 'inbox' : 'status', {
        address: preferredAddress || undefined
      });
      if (status.mailbox?.address) {
        applyPayload(status);
      } else if (mode === 'compact') {
        if (!canCreate) {
          onPremiumRequired();
          applyPayload(status, { announceAddress: false });
        } else {
          const created = await tempMailApi('create');
          applyPayload(created);
        }
      } else {
        applyPayload(status, { announceAddress: false });
      }
      startPolling();
    } catch (err) {
      if (err.code === 'premium_required') {
        error = '';
        onPremiumRequired();
        mailbox = null;
        return;
      }
      error = err.message || 'Could not start temporary mail.';
      mailbox = null;
    } finally {
      busy = false;
    }
  }

  async function refreshInbox({ silent = false } = {}) {
    if (!canCreate || !open) return;
    if (!silent) {
      busy = true;
      error = '';
    }
    try {
      const status = await tempMailApi(mode === 'inbox' ? 'inbox' : 'status', {
        address: mailbox?.address || preferredAddress || undefined
      });
      applyPayload(status, { announceAddress: mode === 'compact' });
      if (Array.isArray(status.mailboxes)) mailboxes = status.mailboxes;
    } catch (err) {
      if (!silent) error = err.message || 'Could not refresh inbox.';
    } finally {
      if (!silent) busy = false;
    }
  }

  async function regenerate() {
    if (!canCreate) {
      onPremiumRequired();
      return;
    }
    busy = true;
    error = '';
    try {
      const created = await tempMailApi('create');
      selectedMessageId = '';
      applyPayload(created);
      startPolling();
    } catch (err) {
      if (err.code === 'premium_required') {
        error = '';
        onPremiumRequired();
        return;
      }
      error = err.message || 'Could not create a new address.';
    } finally {
      busy = false;
    }
  }

  async function selectMailbox(address) {
    if (!address || busy) return;
    busy = true;
    error = '';
    try {
      const selected = await tempMailApi('select', { address });
      selectedMessageId = '';
      applyPayload(selected);
      startPolling();
    } catch (err) {
      error = err.message || 'Could not open that inbox.';
    } finally {
      busy = false;
    }
  }

  async function reopenAddress() {
    const address = claimAddress.trim().toLowerCase();
    if (!address) return;
    busy = true;
    error = '';
    try {
      const claimed = await tempMailApi('claim', { address });
      claimAddress = '';
      selectedMessageId = '';
      applyPayload(claimed);
      startPolling();
    } catch (err) {
      if (err.code === 'premium_required') {
        error = '';
        onPremiumRequired();
        return;
      }
      error = err.message || 'Could not reopen that address.';
    } finally {
      busy = false;
    }
  }

  async function keepCurrent() {
    if (!mailbox?.address) return;
    busy = true;
    error = '';
    try {
      const kept = await tempMailApi('keep', {
        address: mailbox.address,
        label: 'Saved for account'
      });
      applyPayload({ ...kept, mailboxes });
      await refreshInbox({ silent: true });
    } catch (err) {
      error = err.message || 'Could not keep this inbox.';
    } finally {
      busy = false;
    }
  }

  async function discardAndClose() {
    busy = true;
    error = '';
    try {
      await tempMailApi('discard', { address: mailbox?.address || undefined });
      stopPolling();
      onClose();
    } catch (err) {
      error = err.message || 'Could not close temporary mail.';
    } finally {
      busy = false;
    }
  }

  async function copyValue(field, value) {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      copiedField = field;
      if (copiedTimer) window.clearTimeout(copiedTimer);
      copiedTimer = window.setTimeout(() => {
        copiedField = '';
        copiedTimer = null;
      }, 1400);
    } catch {
      error = 'Could not copy to clipboard.';
    }
  }
</script>

{#if open}
  <section class="temp-mail-helper" class:temp-mail-inbox-mode={mode === 'inbox'} aria-label="Temporary mail">
    <header class="temp-mail-helper-header">
      <div class="temp-mail-helper-title">
        <span class="temp-mail-helper-icon" aria-hidden="true">
          <IconMail size={15} stroke={1.9} />
        </span>
        <div>
          <strong>{mode === 'inbox' ? 'Temp mail inbox' : 'Temp mail'}</strong>
          <small>
            {mode === 'inbox'
              ? 'Old addresses stay available for account codes'
              : 'Waiting for verification emails'}
          </small>
        </div>
      </div>
      <div class="temp-mail-helper-actions">
        <button
          class="temp-mail-icon-button"
          type="button"
          disabled={busy}
          aria-label="Refresh inbox"
          title="Refresh"
          on:click={() => refreshInbox()}
        >
          <IconRefresh size={15} stroke={1.9} />
        </button>
        <button
          class="temp-mail-icon-button"
          type="button"
          disabled={busy}
          aria-label="Close temporary mail"
          title="Close"
          on:click={discardAndClose}
        >
          <IconX size={15} stroke={1.9} />
        </button>
      </div>
    </header>

    {#if error}
      <p class="temp-mail-helper-error" role="alert">{error}</p>
    {/if}

    {#if mode === 'inbox' && mailboxes.length}
      <div class="temp-mail-box-list" role="listbox" aria-label="Saved temp inboxes">
        {#each mailboxes as box}
          <button
            class="temp-mail-box-item"
            class:active={box.address === mailbox?.address}
            type="button"
            role="option"
            aria-selected={box.address === mailbox?.address}
            disabled={busy}
            on:click={() => selectMailbox(box.address)}
          >
            <strong>{box.address}</strong>
            <small>
              {#if box.kept}Kept · {/if}
              {box.latestCode ? `Code ${box.latestCode}` : box.latestMessage?.subject || 'No messages yet'}
            </small>
          </button>
        {/each}
      </div>
    {/if}

    {#if mailbox?.address}
      <div class="temp-mail-row">
        <span class="temp-mail-label">Address</span>
        <code class="temp-mail-value">{mailbox.address}</code>
        <button
          class="temp-mail-icon-button"
          class:copied={copiedField === 'address'}
          type="button"
          aria-label={copiedField === 'address' ? 'Address copied' : 'Copy address'}
          title={copiedField === 'address' ? 'Copied' : 'Copy'}
          on:click={() => copyValue('address', mailbox.address)}
        >
          {#if copiedField === 'address'}
            <IconCheck size={15} stroke={2.2} />
          {:else}
            <IconCopy size={15} stroke={1.9} />
          {/if}
        </button>
      </div>

      <div class="temp-mail-row temp-mail-code-row">
        <span class="temp-mail-label">Code</span>
        {#if mailbox.latestCode}
          <strong class="temp-mail-code">{mailbox.latestCode}</strong>
          <button
            class="temp-mail-icon-button"
            class:copied={copiedField === 'code'}
            type="button"
            aria-label={copiedField === 'code' ? 'Code copied' : 'Copy code'}
            title={copiedField === 'code' ? 'Copied' : 'Copy'}
            on:click={() => copyValue('code', mailbox.latestCode)}
          >
            {#if copiedField === 'code'}
              <IconCheck size={15} stroke={2.2} />
            {:else}
              <IconCopy size={15} stroke={1.9} />
            {/if}
          </button>
        {:else}
          <span class="temp-mail-waiting">{busy ? 'Loading…' : 'Waiting for email…'}</span>
        {/if}
      </div>

      {#if mode === 'inbox'}
        <div class="temp-mail-message-list">
          {#if mailbox.messages?.length}
            {#each mailbox.messages as message}
              <button
                class="temp-mail-message-item"
                class:active={selectedMessage?.id === message.id}
                type="button"
                on:click={() => (selectedMessageId = message.id)}
              >
                <strong>{message.subject || '(no subject)'}</strong>
                <small>{message.from} · {message.code ? `Code ${message.code}` : 'No code'}</small>
              </button>
            {/each}
          {:else}
            <p class="temp-mail-waiting">No messages in this inbox yet.</p>
          {/if}
        </div>

        {#if selectedMessage}
          <article class="temp-mail-message-body">
            <header>
              <strong>{selectedMessage.subject}</strong>
              <small>{selectedMessage.from}</small>
            </header>
            {#if selectedMessage.code}
              <div class="temp-mail-row temp-mail-code-row">
                <span class="temp-mail-label">Code</span>
                <strong class="temp-mail-code">{selectedMessage.code}</strong>
                <button
                  class="temp-mail-icon-button"
                  class:copied={copiedField === `msg-${selectedMessage.id}`}
                  type="button"
                  on:click={() => copyValue(`msg-${selectedMessage.id}`, selectedMessage.code)}
                >
                  {#if copiedField === `msg-${selectedMessage.id}`}
                    <IconCheck size={15} stroke={2.2} />
                  {:else}
                    <IconCopy size={15} stroke={1.9} />
                  {/if}
                </button>
              </div>
            {/if}
            <div class="temp-mail-helper-body-wrap">
              <TempMailHtmlBody
                html={selectedMessage.html || ''}
                text={selectedMessage.body || selectedMessage.preview || ''}
              />
            </div>
          </article>
        {/if}
      {:else if mailbox.latestMessage}
        <p class="temp-mail-meta">
          {mailbox.latestMessage.subject}
          <span>· {mailbox.latestMessage.from}</span>
        </p>
      {/if}

      <div class="temp-mail-footer-actions">
        {#if canCreate}
          <button class="temp-mail-regenerate" type="button" disabled={busy} on:click={regenerate}>
            New address
          </button>
        {:else}
          <button class="temp-mail-regenerate" type="button" on:click={onPremiumRequired}>
            Upgrade to Premium
          </button>
        {/if}
        <button class="temp-mail-regenerate" type="button" disabled={busy || mailbox.kept} on:click={keepCurrent}>
          {mailbox.kept ? 'Kept for accounts' : 'Keep for accounts'}
        </button>
      </div>
    {:else if busy}
      <p class="temp-mail-waiting">Loading temporary inbox…</p>
    {:else if !canCreate}
      <p class="temp-mail-waiting">Premium is required to create a LoginScout disposable inbox.</p>
    {:else if mode === 'inbox'}
      <p class="temp-mail-waiting">No saved temp inboxes yet. Create one from Simple mode.</p>
    {/if}

    {#if mode === 'inbox'}
      <div class="temp-mail-claim-row">
        <input
          bind:value={claimAddress}
          placeholder="Reopen address (e.g. hatchenberg3sx29q@…)"
          autocomplete="off"
        />
        <button class="ghost" type="button" disabled={busy || !claimAddress.trim()} on:click={reopenAddress}>
          Reopen
        </button>
      </div>
    {/if}
  </section>
{/if}
<style>
  :global {
    .temp-mail-box-list,
    .temp-mail-message-list {
      display: grid;
      gap: 6px;
      max-height: 160px;
      overflow: auto;
    }

    .temp-mail-box-item,
    .temp-mail-message-item {
      display: grid;
      gap: 2px;
      width: 100%;
      border: 1px solid color-mix(in srgb, var(--border) 88%, transparent);
      border-radius: 11px;
      padding: 8px 10px;
      background: color-mix(in srgb, var(--panel-soft) 72%, transparent);
      color: var(--text);
      text-align: left;
      cursor: pointer;
    }

    .temp-mail-box-item strong,
    .temp-mail-message-item strong {
      overflow: hidden;
      font-size: 0.74rem;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .temp-mail-box-item small,
    .temp-mail-message-item small {
      color: var(--muted);
      font-size: 0.66rem;
    }

    .temp-mail-box-item.active,
    .temp-mail-message-item.active {
      border-color: color-mix(in srgb, var(--accent) 48%, var(--border));
      background: color-mix(in srgb, var(--accent-soft) 70%, var(--panel-strong));
    }

    .temp-mail-message-body {
      display: grid;
      gap: 8px;
      border: 1px solid color-mix(in srgb, var(--border) 86%, transparent);
      border-radius: 12px;
      padding: 10px;
      background: color-mix(in srgb, var(--panel-soft) 60%, transparent);
    }

    .temp-mail-message-body header {
      display: grid;
      gap: 2px;
    }

    .temp-mail-message-body header strong {
      font-size: 0.8rem;
    }

    .temp-mail-message-body header small,
    .temp-mail-message-body p {
      margin: 0;
      color: var(--muted);
      font-size: 0.72rem;
      line-height: 1.4;
      white-space: pre-wrap;
    }

    .temp-mail-claim-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 6px;
    }

    .temp-mail-claim-row input {
      min-height: 34px;
      border-radius: 10px;
      font-size: 0.76rem;
    }

    .temp-mail-claim-row .ghost {
      min-height: 34px;
      padding-inline: 10px;
      font-size: 0.72rem;
    }
  

    .temp-mail-helper {
      display: grid;
      gap: 8px;
      border: 1px solid color-mix(in srgb, var(--accent) 24%, var(--border));
      border-radius: 14px;
      padding: 10px;
      background:
        linear-gradient(160deg, color-mix(in srgb, var(--accent) 8%, transparent), transparent 58%),
        var(--panel-strong);
    }

    .temp-mail-helper-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .temp-mail-helper-title {
      display: flex;
      min-width: 0;
      align-items: center;
      gap: 8px;
    }

    .temp-mail-helper-title strong,
    .temp-mail-helper-title small {
      display: block;
    }

    .temp-mail-helper-title strong {
      font-size: 0.8rem;
      line-height: 1.2;
    }

    .temp-mail-helper-title small {
      color: var(--muted);
      font-size: 0.68rem;
      font-weight: 650;
    }

    .temp-mail-helper-icon {
      display: grid;
      width: 28px;
      height: 28px;
      flex: 0 0 auto;
      place-items: center;
      border-radius: 9px;
      background: color-mix(in srgb, var(--accent-soft) 80%, transparent);
      color: var(--accent);
    }

    .temp-mail-helper-actions {
      display: flex;
      gap: 4px;
    }

    .temp-mail-row {
      display: grid;
      grid-template-columns: 52px minmax(0, 1fr) 30px;
      align-items: center;
      gap: 6px;
    }

    .temp-mail-waiting,
    .temp-mail-meta,
    .temp-mail-helper-error {
      margin: 0;
      font-size: 0.72rem;
    }

    .temp-mail-helper-error {
      color: #fca5a5;
    }

    .temp-mail-page-body-wrap,
    .temp-mail-helper-body-wrap {
      min-width: 0;
    }
  
  }
</style>
