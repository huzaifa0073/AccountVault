<script>
  import { onDestroy, onMount } from 'svelte';
  import { MAIL_POLL_MS, startVisiblePoll } from '$lib/visible-poll.js';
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
  export let paidPlan = false;
  export let onUpgrade = () => {};

  let busy = false;
  let error = '';
  let mailbox = null;
  let mailboxes = [];
  let selectedMessageId = '';
  let claimAddress = '';
  let copiedField = '';
  let pollTimer = null;
  let copiedTimer = null;
  let mounted = false;
  let seenPreferred = '';

  $: selectedMessage =
    mailbox?.messages?.find((message) => message.id === selectedMessageId) || null;
  $: readerOpen = Boolean(selectedMessage);
  $: if (
    mounted &&
    paidPlan &&
    String(preferredAddress || '').trim().toLowerCase() !== seenPreferred
  ) {
    void startSession();
  }

  onMount(() => {
    mounted = true;
    void startSession();
    pollTimer = startVisiblePoll(() => {
      if (!paidPlan) return;
      return refreshInbox({ silent: true });
    }, { intervalMs: MAIL_POLL_MS });
    return () => {
      mounted = false;
      stopPolling();
    };
  });

  onDestroy(() => {
    stopPolling();
    if (copiedTimer) window.clearTimeout(copiedTimer);
  });

  function stopPolling() {
    if (typeof pollTimer === 'function') {
      pollTimer();
      pollTimer = null;
    } else if (pollTimer) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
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
      if (data.code === 'premium_required') onUpgrade();
      const nextError = new Error(data.error || 'Temporary mail is unavailable.');
      nextError.status = response.status;
      nextError.code = data.code || '';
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
      onUpgrade();
      return;
    }
    error = lastError?.message || 'Could not open that temp inbox.';
  }

  async function startSession() {
    if (!paidPlan) return;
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
        onUpgrade();
        return;
      }
      error = err.message || 'Could not load temp mail.';
    } finally {
      busy = false;
    }
  }

  async function refreshInbox({ silent = false } = {}) {
    if (!paidPlan) return;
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
    if (!paidPlan) {
      onUpgrade();
      return;
    }
    busy = true;
    error = '';
    closeMessage();
    try {
      applyPayload(await tempMailApi('create'));
    } catch (err) {
      if (err.code === 'premium_required') {
        error = '';
        onUpgrade();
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
      if (err.code === 'premium_required') {
        error = '';
        onUpgrade();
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
      {#if paidPlan}
        <button class="temp-mail-page-action primary" type="button" disabled={busy} on:click={createAddress}>
          <IconPlus size={16} stroke={2} aria-hidden="true" />
          New address
        </button>
      {:else}
        <button class="temp-mail-page-action primary" type="button" on:click={onUpgrade}>
          <IconPlus size={16} stroke={2} aria-hidden="true" />
          Upgrade to Premium
        </button>
      {/if}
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
          <p class="temp-mail-page-empty">
            {paidPlan
              ? 'No temp addresses yet. Create one to start receiving codes.'
              : 'Premium is required to create a LoginScout disposable inbox.'}
          </p>
        {/if}
      </div>

      <div class="temp-mail-page-claim">
        <label>
          Reopen address
          <input bind:value={claimAddress} placeholder="hm-1@loginscout.com" autocomplete="off" />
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
          <h3>{busy ? 'Loading inboxes…' : paidPlan ? 'No inbox selected' : 'Premium feature'}</h3>
          <p>
            {paidPlan
              ? 'Create a new temp address or reopen one you used for an account.'
              : 'Upgrade to Premium for a private vault-tied disposable inbox.'}
          </p>
          {#if paidPlan}
            <button class="primary" type="button" disabled={busy} on:click={createAddress}>New address</button>
          {:else}
            <button class="primary" type="button" on:click={onUpgrade}>Upgrade to Premium</button>
          {/if}
        </div>
      {/if}
    </div>
  </div>
</section>

<style>
  :global {
    .temp-mail-icon-button {
      display: grid;
      width: 30px;
      height: 30px;
      place-items: center;
      border: 1px solid transparent;
      border-radius: 9px;
      padding: 0;
      background: color-mix(in srgb, var(--panel-soft) 80%, transparent);
      color: var(--muted);
      cursor: pointer;
    }

    .temp-mail-icon-button:hover:not(:disabled) {
      border-color: color-mix(in srgb, var(--accent) 34%, var(--border));
      color: var(--accent);
      background: var(--accent-soft);
    }

    .temp-mail-icon-button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .temp-mail-icon-button.copied {
      color: var(--active);
    }

    .temp-mail-label {
      color: var(--muted);
      font-size: 0.68rem;
      font-weight: 750;
    }

    .temp-mail-waiting,
    .temp-mail-meta {
      color: var(--muted);
    }

    .temp-mail-meta span {
      opacity: 0.8;
    }

    .temp-mail-footer-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 12px;
    }

    .temp-mail-inbox-mode {
      gap: 10px;
    }

    .temp-mail-page-launch {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 14px;
      padding: 14px 16px;
      border: 1px solid var(--border);
      border-radius: 16px;
      background: color-mix(in srgb, var(--panel-soft) 88%, transparent);
    }

    .temp-mail-page-launch h3 {
      margin: 2px 0 6px;
      font-size: 0.98rem;
    }

    .temp-mail-page-launch p:last-child {
      margin: 0;
      color: color-mix(in srgb, var(--text) 68%, transparent);
      font-size: 0.78rem;
      line-height: 1.4;
    }

    .temp-mail-page-launch .ghost {
      flex: 0 0 auto;
      white-space: nowrap;
    }

    .temp-mail-page {
      display: flex;
      flex-direction: column;
      gap: 0;
      min-height: 0;
      height: 100%;
      overflow: hidden;
      border: 1px solid var(--border);
      border-radius: 18px;
      background: var(--panel);
      box-shadow: var(--shadow);
    }

    .temp-mail-page-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      padding: 18px 22px;
      border-bottom: 1px solid var(--border);
      background:
        linear-gradient(135deg, color-mix(in srgb, var(--accent) 10%, transparent), transparent 42%),
        var(--panel-strong);
    }

    .temp-mail-page-header-copy {
      min-width: 0;
      max-width: 52rem;
    }

    .temp-mail-page-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 8px;
      padding: 4px 10px;
      border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--border));
      border-radius: 999px;
      background: color-mix(in srgb, var(--accent-soft) 80%, transparent);
      color: var(--accent);
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .temp-mail-page-header h2 {
      margin: 0 0 6px;
      font-size: clamp(1.28rem, 2.1vw, 1.7rem);
      letter-spacing: -0.04em;
      line-height: 1.15;
    }

    .temp-mail-page-header p {
      margin: 0;
      max-width: 48ch;
      color: color-mix(in srgb, var(--text) 68%, transparent);
      font-size: 0.84rem;
      line-height: 1.45;
    }

    .temp-mail-page-actions {
      display: flex;
      flex: 0 0 auto;
      flex-wrap: nowrap;
      align-items: center;
      gap: 10px;
    }

    .temp-mail-page-action {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 40px;
      padding: 0 14px;
      white-space: nowrap;
      transition:
        transform 180ms ease,
        box-shadow 180ms ease,
        border-color 180ms ease,
        background-color 180ms ease,
        filter 180ms ease;
      will-change: transform;
    }

    .temp-mail-page-action svg {
      transition: transform 220ms ease;
    }

    .temp-mail-page-action.ghost:hover:not(:disabled) {
      transform: translateY(-2px);
      border-color: color-mix(in srgb, var(--accent) 42%, var(--border));
      background: color-mix(in srgb, var(--accent-soft) 70%, var(--panel-strong));
      box-shadow: 0 8px 18px color-mix(in srgb, var(--accent) 16%, transparent);
    }

    .temp-mail-page-action.ghost:hover:not(:disabled) svg {
      animation: temp-mail-refresh-spin 700ms ease;
    }

    .temp-mail-page-action.primary:hover:not(:disabled) {
      transform: translateY(-2px) scale(1.02);
      filter: brightness(1.06);
      box-shadow:
        0 10px 22px color-mix(in srgb, var(--accent) 34%, transparent),
        0 0 0 1px color-mix(in srgb, var(--accent) 28%, transparent);
    }

    .temp-mail-page-action.primary:hover:not(:disabled) svg {
      transform: rotate(90deg) scale(1.08);
    }

    .temp-mail-page-action:active:not(:disabled) {
      transform: translateY(0) scale(0.98);
      filter: none;
      box-shadow: none;
    }

    .temp-mail-page-action:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    @media (prefers-reduced-motion: reduce) {
      .temp-mail-page-action,
      .temp-mail-page-action svg {
        transition: none;
      }

      .temp-mail-page-action.ghost:hover:not(:disabled),
      .temp-mail-page-action.primary:hover:not(:disabled),
      .temp-mail-page-action:active:not(:disabled) {
        transform: none;
      }

      .temp-mail-page-action.ghost:hover:not(:disabled) svg {
        animation: none;
      }

      .temp-mail-page-action.primary:hover:not(:disabled) svg {
        transform: none;
      }
    }

    .temp-mail-page-error {
      margin: 12px 22px 0;
      color: #f87171;
      font-size: 0.84rem;
    }

    .temp-mail-page-layout {
      display: grid;
      grid-template-columns: minmax(220px, 280px) minmax(0, 1fr);
      gap: 0;
      min-height: 0;
      flex: 1;
      overflow: hidden;
    }

    .temp-mail-page-sidebar,
    .temp-mail-page-main {
      min-height: 0;
      overflow: auto;
    }

    .temp-mail-page-sidebar {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 16px;
      border-right: 1px solid var(--border);
      background: color-mix(in srgb, var(--panel-soft) 70%, transparent);
    }

    .temp-mail-page-sidebar-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      color: color-mix(in srgb, var(--text) 72%, transparent);
      font-size: 0.78rem;
    }

    .temp-mail-page-box-list,
    .temp-mail-page-messages {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .temp-mail-page-box {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 10px;
      width: 100%;
      padding: 10px 12px;
      border: 1px solid transparent;
      border-radius: 14px;
      background: color-mix(in srgb, var(--panel-strong) 82%, transparent);
      color: inherit;
      text-align: left;
      cursor: pointer;
    }

    .temp-mail-page-message {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: start;
      gap: 6px;
      width: 100%;
      padding: 8px 8px 8px 12px;
      border: 1px solid transparent;
      border-radius: 14px;
      background: color-mix(in srgb, var(--panel-strong) 82%, transparent);
      color: inherit;
    }

    .temp-mail-page-message-main {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
      padding: 2px 0;
      border: 0;
      background: transparent;
      color: inherit;
      text-align: left;
      cursor: pointer;
    }

    .temp-mail-page-box:hover,
    .temp-mail-page-message:hover {
      border-color: color-mix(in srgb, var(--accent) 28%, var(--border));
    }

    .temp-mail-page-box.active,
    .temp-mail-page-message.active {
      border-color: color-mix(in srgb, var(--accent) 45%, var(--border));
      background: var(--accent-soft);
    }

    .temp-mail-page-delete {
      display: inline-grid;
      place-items: center;
      width: 30px;
      height: 30px;
      flex: 0 0 auto;
      border: 1px solid transparent;
      border-radius: 10px;
      background: transparent;
      color: color-mix(in srgb, var(--text) 55%, transparent);
      cursor: pointer;
    }

    .temp-mail-page-delete:hover:not(:disabled) {
      border-color: color-mix(in srgb, #f87171 40%, var(--border));
      background: color-mix(in srgb, #f87171 12%, transparent);
      color: #f87171;
    }

    .temp-mail-page-delete:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .temp-mail-page-reader-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex: 0 0 auto;
    }

    .temp-mail-page-box-icon {
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      border-radius: 9px;
      background: var(--accent-soft);
      color: var(--accent);
    }

    .temp-mail-page-box-copy,
    .temp-mail-page-message-main {
      min-width: 0;
    }

    .temp-mail-page-box-copy strong,
    .temp-mail-page-message-main strong {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 0.82rem;
    }

    .temp-mail-page-box-copy small,
    .temp-mail-page-message-main small,
    .temp-mail-page-message-main span {
      color: color-mix(in srgb, var(--text) 62%, transparent);
      font-size: 0.72rem;
    }

    .temp-mail-page-claim {
      display: grid;
      gap: 8px;
      margin-top: auto;
      padding-top: 8px;
    }

    .temp-mail-page-claim label {
      display: grid;
      gap: 6px;
      font-size: 0.76rem;
      color: color-mix(in srgb, var(--text) 72%, transparent);
    }

    .temp-mail-page-claim input {
      width: 100%;
    }

    .temp-mail-page-main {
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 18px 20px 20px;
    }

    .temp-mail-page-main-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .temp-mail-page-label {
      display: block;
      margin-bottom: 4px;
      color: color-mix(in srgb, var(--text) 62%, transparent);
      font-size: 0.72rem;
    }

    .temp-mail-page-main-head code {
      font-size: 0.92rem;
      word-break: break-all;
    }

    .temp-mail-page-main-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }

    .temp-mail-page-main-actions .temp-mail-page-action {
      min-height: 36px;
      padding: 0 12px;
      font-size: 0.82rem;
    }

    .temp-mail-page-main-actions .temp-mail-page-action.copied {
      border-color: color-mix(in srgb, #34d399 45%, var(--border));
      background: color-mix(in srgb, #34d399 14%, transparent);
      color: #6ee7b7;
    }

    .temp-mail-kept-badge {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      min-height: 36px;
      padding: 0 12px;
      border: 1px solid color-mix(in srgb, #34d399 40%, var(--border));
      border-radius: 999px;
      background: color-mix(in srgb, #34d399 12%, transparent);
      color: #6ee7b7;
      font-size: 0.78rem;
      font-weight: 650;
      white-space: nowrap;
    }

    .temp-mail-page-code-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding: 14px 16px;
      border: 1px solid color-mix(in srgb, var(--accent) 35%, var(--border));
      border-radius: 16px;
      background: var(--accent-soft);
    }

    .temp-mail-page-code-banner span {
      display: block;
      margin-bottom: 2px;
      font-size: 0.72rem;
      color: color-mix(in srgb, var(--text) 68%, transparent);
    }

    .temp-mail-page-code-banner strong {
      font-size: 1.5rem;
      letter-spacing: 0.08em;
    }

    .temp-mail-page-split {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 14px;
      min-height: 0;
      flex: 1;
    }

    .temp-mail-page-split.has-reader {
      grid-template-columns: minmax(180px, 260px) minmax(0, 1fr);
    }

    .temp-mail-page-reader,
    .temp-mail-page-reader-placeholder {
      min-height: 220px;
      padding: 16px;
      border: 1px solid var(--border);
      border-radius: 16px;
      background: color-mix(in srgb, var(--panel-strong) 90%, transparent);
    }

    .temp-mail-page-reader {
      overflow: auto;
    }

    .temp-mail-page-reader-placeholder {
      display: grid;
      place-items: center;
      align-content: center;
      gap: 8px;
      text-align: center;
      color: color-mix(in srgb, var(--text) 62%, transparent);
    }

    .temp-mail-page-reader-placeholder strong {
      color: var(--text);
      font-size: 0.92rem;
    }

    .temp-mail-page-reader-placeholder p {
      margin: 0;
      max-width: 34ch;
      font-size: 0.8rem;
      line-height: 1.4;
    }

    .temp-mail-page-reader-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 12px;
    }

    .temp-mail-page-reader-head > div {
      display: grid;
      gap: 4px;
      min-width: 0;
    }

    .temp-mail-page-reader-head small {
      color: color-mix(in srgb, var(--text) 62%, transparent);
    }

    .temp-mail-page-close {
      display: inline-grid;
      place-items: center;
      width: 32px;
      height: 32px;
      flex: 0 0 auto;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: color-mix(in srgb, var(--panel-soft) 80%, transparent);
      color: color-mix(in srgb, var(--text) 78%, transparent);
      cursor: pointer;
    }

    .temp-mail-page-close:hover {
      border-color: color-mix(in srgb, var(--accent) 35%, var(--border));
      color: var(--text);
    }

    .temp-mail-page-inline-code {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 12px;
      padding: 10px 12px;
      border-radius: 12px;
      background: var(--accent-soft);
    }

    .temp-mail-page-inline-code span {
      font-size: 0.72rem;
      color: color-mix(in srgb, var(--text) 62%, transparent);
    }

    .temp-mail-page-inline-code strong {
      letter-spacing: 0.06em;
    }

    .temp-mail-html-frame {
      display: block;
      width: 100%;
      min-height: 220px;
      max-height: 1200px;
      border: 1px solid color-mix(in srgb, var(--border) 88%, transparent);
      border-radius: 12px;
      background: #ffffff;
      overflow: auto;
    }

    .temp-mail-plain-body {
      display: grid;
      gap: 10px;
      padding: 4px 2px;
      color: color-mix(in srgb, var(--text) 92%, transparent);
      font-size: 0.88rem;
      line-height: 1.55;
    }

    .temp-mail-plain-body p {
      margin: 0;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .temp-mail-page-body {
      margin: 0;
      white-space: pre-wrap;
      word-break: break-word;
      font-size: 0.86rem;
      line-height: 1.5;
      color: color-mix(in srgb, var(--text) 90%, transparent);
    }

    .temp-mail-page-empty,
    .temp-mail-page-blank,
    .temp-mail-page-hint {
      color: color-mix(in srgb, var(--text) 62%, transparent);
      font-size: 0.84rem;
    }

    .temp-mail-page-hint {
      margin: 4px 2px 0;
      font-size: 0.74rem;
    }

    .temp-mail-page-blank {
      display: grid;
      place-items: center;
      align-content: center;
      gap: 10px;
      min-height: 360px;
      text-align: center;
    }

    .temp-mail-page-blank h3 {
      margin: 0;
      color: var(--text);
    }

    .temp-mail-page-blank p {
      margin: 0;
      max-width: 36ch;
    }

    @media (max-width: 980px) {
      .temp-mail-page-layout,
      .temp-mail-page-split,
      .temp-mail-page-split.has-reader {
        grid-template-columns: 1fr;
      }

      .temp-mail-page-sidebar {
        border-right: 0;
        border-bottom: 1px solid var(--border);
      }

      .temp-mail-page-header {
        flex-direction: column;
        align-items: stretch;
      }

      .temp-mail-page-actions {
        width: 100%;
      }

      .temp-mail-page-action {
        flex: 1 1 auto;
      }
    }
  

    .temp-mail-toggle {
      justify-self: start;
      min-height: 30px;
      border: 1px solid color-mix(in srgb, var(--accent) 28%, var(--border));
      border-radius: 999px;
      padding: 0 11px;
      background: color-mix(in srgb, var(--accent-soft) 70%, var(--panel-strong));
      color: var(--accent);
      font-size: 0.72rem;
      font-weight: 780;
      cursor: pointer;
    }

    .temp-mail-toggle:hover {
      border-color: color-mix(in srgb, var(--accent) 52%, var(--border));
      background: var(--accent-soft);
    }

    .temp-mail-html-frame.compact,
    .temp-mail-helper-body-wrap .temp-mail-html-frame {
      min-height: 160px;
    }
  
  }
</style>
