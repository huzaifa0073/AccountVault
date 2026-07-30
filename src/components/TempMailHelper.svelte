<script>
  import { onDestroy } from 'svelte';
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
  export let onAddress = (_address) => {};
  export let onClose = () => {};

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
      body: JSON.stringify({ action, ...credentials, ...payload })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const nextError = new Error(data.error || 'Temporary mail is unavailable.');
      nextError.status = response.status;
      throw nextError;
    }
    return data;
  }

  function stopPolling() {
    if (pollTimer) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function startPolling() {
    stopPolling();
    pollTimer = window.setInterval(() => {
      refreshInbox({ silent: true });
    }, 4000);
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
        } catch {
          // Fall through to normal status/create.
        }
      }

      const status = await tempMailApi(mode === 'inbox' ? 'inbox' : 'status', {
        address: preferredAddress || undefined
      });
      if (status.mailbox?.address) {
        applyPayload(status);
      } else if (mode === 'compact') {
        const created = await tempMailApi('create');
        applyPayload(created);
      } else {
        applyPayload(status, { announceAddress: false });
      }
      startPolling();
    } catch (err) {
      error = err.message || 'Could not start temporary mail.';
      mailbox = null;
    } finally {
      busy = false;
    }
  }

  async function refreshInbox({ silent = false } = {}) {
    if (!open) return;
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
    busy = true;
    error = '';
    try {
      const created = await tempMailApi('create');
      selectedMessageId = '';
      applyPayload(created);
      startPolling();
    } catch (err) {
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
        <button class="temp-mail-regenerate" type="button" disabled={busy} on:click={regenerate}>
          New address
        </button>
        <button class="temp-mail-regenerate" type="button" disabled={busy || mailbox.kept} on:click={keepCurrent}>
          {mailbox.kept ? 'Kept for accounts' : 'Keep for accounts'}
        </button>
      </div>
    {:else if busy}
      <p class="temp-mail-waiting">Loading temporary inbox…</p>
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
