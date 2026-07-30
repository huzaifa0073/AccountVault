<script>
  import { onDestroy, onMount } from 'svelte';
  import {
    IconBookmark,
    IconCheck,
    IconCopy,
    IconMail,
    IconPlus,
    IconRefresh,
    IconTrash,
    IconX
  } from '@tabler/icons-svelte';
  import TempMailHtmlBody from './TempMailHtmlBody.svelte';

  export let credentials = { username: '', authHash: '' };
  export let preferredAddress = '';

  let busy = false;
  let error = '';
  let mailbox = null;
  let mailboxes = [];
  let selectedMessageId = '';
  let claimAddress = '';
  let copiedField = '';
  let pollTimer = null;
  let copiedTimer = null;

  $: selectedMessage =
    mailbox?.messages?.find((message) => message.id === selectedMessageId) || null;
  $: readerOpen = Boolean(selectedMessage);

  onMount(() => {
    startSession();
    pollTimer = window.setInterval(() => refreshInbox({ silent: true }), 5000);
    return () => stopPolling();
  });

  onDestroy(() => {
    stopPolling();
    if (copiedTimer) window.clearTimeout(copiedTimer);
  });

  function stopPolling() {
    if (pollTimer) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
  }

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

  function sameMailboxView(nextMailbox) {
    if (!mailbox && !nextMailbox) return true;
    if (!mailbox || !nextMailbox) return false;
    if (mailbox.address !== nextMailbox.address) return false;
    if ((mailbox.latestCode || '') !== (nextMailbox.latestCode || '')) return false;
    if (Boolean(mailbox.kept) !== Boolean(nextMailbox.kept)) return false;
    const prevMessages = mailbox.messages || [];
    const nextMessages = nextMailbox.messages || [];
    if (prevMessages.length !== nextMessages.length) return false;
    for (let i = 0; i < nextMessages.length; i += 1) {
      const prev = prevMessages[i];
      const next = nextMessages[i];
      if (!prev || !next) return false;
      if (prev.id !== next.id) return false;
      if ((prev.code || '') !== (next.code || '')) return false;
      if ((prev.subject || '') !== (next.subject || '')) return false;
      if ((prev.html || '') !== (next.html || '')) return false;
      if ((prev.body || '') !== (next.body || '')) return false;
    }
    return true;
  }

  function applyPayload(data, { silent = false } = {}) {
    const nextMailbox = data.mailbox || null;
    if (!silent || !sameMailboxView(nextMailbox)) {
      mailbox = nextMailbox;
    }
    if (Array.isArray(data.mailboxes)) {
      const nextBoxes = data.mailboxes;
      const sameBoxes =
        mailboxes.length === nextBoxes.length &&
        mailboxes.every((box, index) => {
          const next = nextBoxes[index];
          return (
            box?.address === next?.address &&
            (box?.latestCode || '') === (next?.latestCode || '') &&
            Boolean(box?.kept) === Boolean(next?.kept)
          );
        });
      if (!sameBoxes) mailboxes = nextBoxes;
    }
    if (
      selectedMessageId &&
      !mailbox?.messages?.some((message) => message.id === selectedMessageId)
    ) {
      selectedMessageId = '';
    }
  }

  function closeMessage() {
    selectedMessageId = '';
  }

  function openMessage(messageId) {
    selectedMessageId = selectedMessageId === messageId ? '' : messageId;
  }

  async function deleteMessage(messageId, event) {
    event?.stopPropagation?.();
    event?.preventDefault?.();
    if (!messageId || busy) return;
    busy = true;
    error = '';
    try {
      if (selectedMessageId === messageId) selectedMessageId = '';
      applyPayload(await tempMailApi('delete-message', { messageId }));
    } catch (err) {
      error = err.message || 'Could not delete message.';
    } finally {
      busy = false;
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
        } catch {
          // Fall through.
        }
      }
      applyPayload(await tempMailApi('inbox', { address: preferredAddress || undefined }));
    } catch (err) {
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
        }),
        { silent }
      );
    } catch (err) {
      if (!silent) error = err.message || 'Could not refresh inbox.';
    } finally {
      if (!silent) busy = false;
    }
  }

  async function createAddress() {
    busy = true;
    error = '';
    closeMessage();
    try {
      applyPayload(await tempMailApi('create'));
    } catch (err) {
      error = err.message || 'Could not create address.';
    } finally {
      busy = false;
    }
  }

  async function selectMailbox(address) {
    if (!address || busy) return;
    busy = true;
    error = '';
    closeMessage();
    try {
      applyPayload(await tempMailApi('select', { address }));
    } catch (err) {
      error = err.message || 'Could not open inbox.';
    } finally {
      busy = false;
    }
  }

  async function reopenAddress() {
    const address = claimAddress.trim().toLowerCase();
    if (!address) return;
    busy = true;
    error = '';
    closeMessage();
    try {
      applyPayload(await tempMailApi('claim', { address }));
      claimAddress = '';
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
      await tempMailApi('keep', { address: mailbox.address, label: 'Saved inbox' });
      await refreshInbox({ silent: true });
    } catch (err) {
      error = err.message || 'Could not keep inbox.';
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

<section class="temp-mail-page" aria-labelledby="temp-mail-title">
  <header class="temp-mail-page-header">
    <div class="temp-mail-page-header-copy">
      <div class="temp-mail-page-badge">
        <IconMail size={14} stroke={2} aria-hidden="true" />
        <span>Private inbox</span>
      </div>
      <h2 id="temp-mail-title">Temp mail</h2>
      <p>
        Disposable addresses for sign-ups and verification codes. Keep an address when you save it to an
        account.
      </p>
    </div>
    <div class="temp-mail-page-actions">
      <button
        class="temp-mail-page-action ghost"
        type="button"
        disabled={busy}
        on:click={() => refreshInbox()}
      >
        <IconRefresh size={16} stroke={1.9} aria-hidden="true" />
        Refresh
      </button>
      <button class="temp-mail-page-action primary" type="button" disabled={busy} on:click={createAddress}>
        <IconPlus size={16} stroke={2} aria-hidden="true" />
        New address
      </button>
    </div>
  </header>

  {#if error}
    <p class="temp-mail-page-error" role="alert">{error}</p>
  {/if}

  <div class="temp-mail-page-layout">
    <aside class="temp-mail-page-sidebar">
      <div class="temp-mail-page-sidebar-head">
        <strong>Addresses</strong>
        <small>{mailboxes.length}</small>
      </div>

      <div class="temp-mail-page-box-list">
        {#if mailboxes.length}
          {#each mailboxes as box}
            <button
              class="temp-mail-page-box"
              class:active={box.address === mailbox?.address}
              type="button"
              disabled={busy}
              on:click={() => selectMailbox(box.address)}
            >
              <span class="temp-mail-page-box-icon" aria-hidden="true"><IconMail size={15} stroke={1.9} /></span>
              <span class="temp-mail-page-box-copy">
                <strong>{box.address}</strong>
                <small>
                  {#if box.kept}Saved · {/if}
                  {box.latestCode ? `Code ${box.latestCode}` : box.latestMessage?.subject || 'Empty inbox'}
                </small>
              </span>
            </button>
          {/each}
        {:else}
          <p class="temp-mail-page-empty">No temp addresses yet. Create one to start receiving codes.</p>
        {/if}
      </div>

      <div class="temp-mail-page-claim">
        <label>
          Reopen address
          <input bind:value={claimAddress} placeholder="namexxxxxx@privatesolution.org" autocomplete="off" />
        </label>
        <button class="ghost" type="button" disabled={busy || !claimAddress.trim()} on:click={reopenAddress}>
          Reopen
        </button>
      </div>
    </aside>

    <div class="temp-mail-page-main" class:reader-open={readerOpen}>
      {#if mailbox?.address}
        <header class="temp-mail-page-main-head">
          <div>
            <span class="temp-mail-page-label">Selected inbox</span>
            <code>{mailbox.address}</code>
          </div>
          <div class="temp-mail-page-main-actions">
            <button
              class="temp-mail-page-action ghost"
              type="button"
              class:copied={copiedField === 'address'}
              title="Copy this temp email address"
              on:click={() => copyValue('address', mailbox.address)}
            >
              {#if copiedField === 'address'}
                <IconCheck size={16} stroke={2.2} aria-hidden="true" />
                Copied
              {:else}
                <IconCopy size={16} stroke={1.9} aria-hidden="true" />
                Copy address
              {/if}
            </button>
            {#if mailbox.kept}
              <span
                class="temp-mail-kept-badge"
                title="This inbox is saved so it won’t expire quickly. Use it for account verification codes."
              >
                <IconBookmark size={15} stroke={1.9} aria-hidden="true" />
                Saved for accounts
              </span>
            {:else}
              <button
                class="temp-mail-page-action ghost"
                type="button"
                disabled={busy}
                title="Save this inbox longer so you can reuse it for account codes"
                on:click={keepCurrent}
              >
                <IconBookmark size={15} stroke={1.9} aria-hidden="true" />
                Save for accounts
              </button>
            {/if}
          </div>
        </header>

        {#if mailbox.latestCode}
          <div class="temp-mail-page-code-banner">
            <div>
              <span>Latest code</span>
              <strong>{mailbox.latestCode}</strong>
            </div>
            <button
              class="primary"
              type="button"
              class:copied={copiedField === 'code'}
              on:click={() => copyValue('code', mailbox.latestCode)}
            >
              {copiedField === 'code' ? 'Copied' : 'Copy code'}
            </button>
          </div>
        {/if}

        <div class="temp-mail-page-split" class:has-reader={readerOpen}>
          <div class="temp-mail-page-messages">
            <div class="temp-mail-page-sidebar-head">
              <strong>Messages</strong>
              <small>{mailbox.messages?.length || 0}</small>
            </div>
            {#if mailbox.messages?.length}
              {#each mailbox.messages as message}
                <div
                  class="temp-mail-page-message"
                  class:active={selectedMessage?.id === message.id}
                >
                  <button
                    class="temp-mail-page-message-main"
                    type="button"
                    on:click={() => openMessage(message.id)}
                  >
                    <strong>{message.subject || '(no subject)'}</strong>
                    <small>{message.from}</small>
                    <span>{message.code ? `Code ${message.code}` : 'No code detected'}</span>
                  </button>
                  <button
                    class="temp-mail-page-delete"
                    type="button"
                    aria-label={`Delete message ${message.subject || ''}`}
                    title="Delete message"
                    disabled={busy}
                    on:click={(event) => deleteMessage(message.id, event)}
                  >
                    <IconTrash size={15} stroke={1.9} aria-hidden="true" />
                  </button>
                </div>
              {/each}
              {#if !readerOpen}
                <p class="temp-mail-page-hint">Open a message to read it. Use × to close the preview.</p>
              {/if}
            {:else}
              <p class="temp-mail-page-empty">{busy ? 'Loading…' : 'No messages yet. Waiting for email…'}</p>
            {/if}
          </div>

          {#if readerOpen && selectedMessage}
            <article class="temp-mail-page-reader" aria-label="Message details">
              <header class="temp-mail-page-reader-head">
                <div>
                  <strong>{selectedMessage.subject || '(no subject)'}</strong>
                  <small>{selectedMessage.from}</small>
                </div>
                <div class="temp-mail-page-reader-actions">
                  <button
                    class="temp-mail-page-delete"
                    type="button"
                    aria-label="Delete message"
                    title="Delete message"
                    disabled={busy}
                    on:click={(event) => deleteMessage(selectedMessage.id, event)}
                  >
                    <IconTrash size={15} stroke={1.9} aria-hidden="true" />
                  </button>
                  <button
                    class="temp-mail-page-close"
                    type="button"
                    aria-label="Close message"
                    title="Close message"
                    on:click={closeMessage}
                  >
                    <IconX size={16} stroke={2} aria-hidden="true" />
                  </button>
                </div>
              </header>
              {#if selectedMessage.code}
                <div class="temp-mail-page-inline-code">
                  <span>Code</span>
                  <strong>{selectedMessage.code}</strong>
                  <button
                    class="ghost"
                    type="button"
                    on:click={() => copyValue(`msg-${selectedMessage.id}`, selectedMessage.code)}
                  >
                    {copiedField === `msg-${selectedMessage.id}` ? 'Copied' : 'Copy'}
                  </button>
                </div>
              {/if}
              <div class="temp-mail-page-body-wrap">
                {#key selectedMessage.id}
                  <TempMailHtmlBody
                    html={selectedMessage.html || ''}
                    text={selectedMessage.body || selectedMessage.preview || ''}
                  />
                {/key}
              </div>
            </article>
          {/if}
        </div>
      {:else}
        <div class="temp-mail-page-blank">
          <IconMail size={28} stroke={1.7} aria-hidden="true" />
          <h3>{busy ? 'Loading inboxes…' : 'No inbox selected'}</h3>
          <p>Create a new temp address or reopen one you used for an account.</p>
          <button class="primary" type="button" disabled={busy} on:click={createAddress}>New address</button>
        </div>
      {/if}
    </div>
  </div>
</section>
