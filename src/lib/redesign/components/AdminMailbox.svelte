<script>
  import { createEventDispatcher } from 'svelte';
  import Field from './Field.svelte';
  import IconButton from './IconButton.svelte';
  import TempMailHtmlBody from '$components/TempMailHtmlBody.svelte';
  import {
    IconChevronLeft,
    IconCopy,
    IconKey,
    IconMail,
    IconRefresh,
    IconTrash,
    IconX
  } from '../icons.js';

  /** @type {any[]} */
  export let mailboxes = [];
  export let selectedAddress = '';
  /** @type {null | { address?: string, messages?: any[] }} */
  export let inbox = null;
  export let inboxLoading = false;
  export let selectedMessageId = '';
  /** @type {any} */
  export let selectedMessage = null;
  export let mailboxOwner = '';
  export let busy = false;
  /** @type {(value: any) => string} */
  export let formatDateTime = (value) => String(value || '—');

  const dispatch = createEventDispatcher();
  const READ_KEY = 'loginscout.admin.mailbox.read.v1';

  let readIds = loadReadIds();
  let copiedKey = '';
  let copyTimer;

  $: messages = inbox?.messages || [];
  $: pane = !selectedAddress ? 'boxes' : selectedMessageId ? 'reader' : 'messages';
  $: if (selectedAddress && selectedMessageId) markRead(selectedAddress, selectedMessageId);

  function loadReadIds() {
    try {
      if (typeof sessionStorage === 'undefined') return {};
      const parsed = JSON.parse(sessionStorage.getItem(READ_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function persistReadIds() {
    try {
      sessionStorage.setItem(READ_KEY, JSON.stringify(readIds));
    } catch {
      /* Read state is optional. */
    }
  }

  function localPart(address) {
    return String(address || '').split('@')[0] || address;
  }

  function domainPart(address) {
    const parts = String(address || '').split('@');
    return parts.length > 1 ? `@${parts.slice(1).join('@')}` : '';
  }

  function isRead(address, id) {
    return (readIds[String(address || '').toLowerCase()] || []).includes(String(id));
  }

  function unreadCount(box) {
    const address = String(box?.address || '').toLowerCase();
    const total = Number(box?.messageCount || 0);
    if (selectedAddress && address === String(selectedAddress).toLowerCase()) {
      return messages.filter((message) => !isRead(address, message.id)).length;
    }
    const seen = (readIds[address] || []).length;
    return Math.max(0, total - seen);
  }

  function markRead(address, id) {
    const key = String(address || '').toLowerCase();
    const item = String(id || '');
    if (!key || !item) return;
    const current = readIds[key] || [];
    if (current.includes(item)) return;
    readIds = { ...readIds, [key]: [...current, item].slice(-200) };
    persistReadIds();
  }

  function selectMessage(id) {
    const next = String(id || '');
    markRead(selectedAddress, next);
    dispatch('select', next);
  }

  function previewText(message) {
    return String(message?.preview || message?.body || '').replace(/\s+/g, ' ').trim();
  }

  function senderName(value) {
    const raw = String(value || '').trim();
    if (!raw) return 'Unknown sender';
    const angled = raw.match(/^([^<]+)</);
    return (angled ? angled[1] : raw).replace(/"/g, '').trim() || raw;
  }

  async function copyValue(key, value, label) {
    copiedKey = key;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      if (copiedKey === key) copiedKey = '';
    }, 1400);
    dispatch('copy', { value, label });
  }
</script>

<section class="mail-section">
  <div class="mail-toolbar">
    <div class="mail-heading">
      <span class="mail-heading-icon" aria-hidden="true">
        <IconMail size={15} stroke={1.7} />
      </span>
      <div class="min-w-0">
        <h2>Mailboxes</h2>
        <p>Permanent LoginScout inboxes. Pick an address, then read messages in the pane on the right.</p>
      </div>
    </div>
    <div class="mail-toolbar-actions">
      <button type="button" class="mail-btn" disabled={busy} on:click={() => dispatch('seed')}>
        <IconRefresh size={15} stroke={1.7} />
        Seed / refresh
      </button>
      {#if selectedAddress}
        <button type="button" class="mail-btn mail-btn-ghost" on:click={() => dispatch('close')}>
          <IconX size={15} stroke={1.7} />
          Close
        </button>
      {/if}
    </div>
  </div>

  <div class="mail-owner">
    <Field label="Assign owner" bind:value={mailboxOwner} placeholder="owner@email.com" />
    <p>Owner is applied with the key action on each address.</p>
  </div>

  <div class="mail-shell" data-pane={pane}>
    <aside class="mail-pane mail-sidebar">
      <div class="mail-pane-head">
        <span>Inboxes</span>
        <span>{mailboxes.length}</span>
      </div>
      <div class="mail-scroll">
        {#each mailboxes as box (box.address)}
          {@const active = String(selectedAddress).toLowerCase() === String(box.address).toLowerCase()}
          {@const unread = unreadCount(box)}
          <div class="mail-box" class:active>
            <button type="button" class="mail-box-main" on:click={() => dispatch('open', box.address)}>
              <span class="mail-avatar">{localPart(box.address).slice(0, 1).toUpperCase()}</span>
              <span class="mail-box-copy">
                <span class="mail-box-name">
                  {localPart(box.address)}
                  {#if unread > 0}
                    <span class="mail-unread">{unread}</span>
                  {:else if box.messageCount}
                    <span class="mail-count">{box.messageCount}</span>
                  {/if}
                </span>
                <span class="mail-box-domain">{domainPart(box.address)}</span>
                <span class="mail-box-preview">{box.latestSubject || 'No messages yet'}</span>
              </span>
            </button>
            <div class="mail-box-actions">
              <IconButton
                label={copiedKey === box.address ? 'Address copied' : 'Copy address'}
                size="sm"
                disabled={busy}
                on:click={() => copyValue(box.address, box.address, `Copied ${box.address}`)}
              >
                <IconCopy size={14} stroke={1.7} />
              </IconButton>
              <IconButton
                label="Assign owner"
                size="sm"
                disabled={busy}
                on:click={() => dispatch('assign', box.address)}
              >
                <IconKey size={14} stroke={1.7} />
              </IconButton>
            </div>
          </div>
        {:else}
          <p class="mail-empty">No permanent addresses yet. Click Seed / refresh.</p>
        {/each}
      </div>
    </aside>

    <section class="mail-pane mail-list">
      {#if selectedAddress}
        <div class="mail-pane-head">
          <button type="button" class="mail-back" on:click={() => dispatch('close')}>
            <IconChevronLeft size={16} stroke={1.8} />
            Inboxes
          </button>
          <span class="mail-pane-title">{selectedAddress}</span>
          <span>{messages.length}</span>
        </div>
        <div class="mail-scroll">
          {#if inboxLoading}
            <p class="mail-empty">Loading messages…</p>
          {:else}
            {#each messages as message (message.id)}
              {@const active = String(selectedMessageId) === String(message.id)}
              {@const unread = !isRead(selectedAddress, message.id)}
              <div class="mail-row" class:active class:unread>
                <button type="button" class="mail-row-main" on:click={() => selectMessage(message.id)}>
                  <span class="mail-row-top">
                    <span class="mail-sender">{senderName(message.from)}</span>
                    <span class="mail-time">{formatDateTime(message.receivedAt)}</span>
                  </span>
                  <span class="mail-subject">{message.subject || '(no subject)'}</span>
                  <span class="mail-snippet">{previewText(message) || 'No preview'}</span>
                  {#if message.code}
                    <span class="mail-code">{message.code}</span>
                  {/if}
                </button>
                <IconButton
                  label="Delete message"
                  size="sm"
                  disabled={busy}
                  on:click={() => dispatch('delete', message)}
                >
                  <IconTrash size={14} stroke={1.7} />
                </IconButton>
              </div>
            {:else}
              <p class="mail-empty">No messages yet for this address.</p>
            {/each}
          {/if}
        </div>
      {:else}
        <div class="mail-placeholder">
          <IconMail size={22} stroke={1.6} />
          <p>Select an inbox to see its messages.</p>
        </div>
      {/if}
    </section>

    <section class="mail-pane mail-reader">
      {#if inboxLoading}
        <p class="mail-empty">Loading inbox…</p>
      {:else if selectedMessage}
        <div class="mail-reader-head">
          <button type="button" class="mail-back" on:click={() => dispatch('select', '')}>
            <IconChevronLeft size={16} stroke={1.8} />
            Messages
          </button>
          <div class="mail-reader-actions">
            <IconButton
              label="Delete message"
              size="sm"
              disabled={busy}
              on:click={() => dispatch('delete', selectedMessage)}
            >
              <IconTrash size={14} stroke={1.7} />
            </IconButton>
          </div>
          <h3>{selectedMessage.subject || '(no subject)'}</h3>
          <p class="mail-reader-meta">
            <strong>{senderName(selectedMessage.from)}</strong>
            <span>{selectedMessage.from || 'unknown'}</span>
            <span>{formatDateTime(selectedMessage.receivedAt)}</span>
          </p>
          {#if selectedMessage.code}
            <button
              type="button"
              class="mail-code-lg"
              on:click={() => copyValue('code', selectedMessage.code, `Copied code ${selectedMessage.code}`)}
            >
              <span>Verification code</span>
              <strong>{selectedMessage.code}</strong>
            </button>
          {/if}
        </div>
        <div class="mail-reader-body">
          <TempMailHtmlBody html={selectedMessage.html || ''} text={selectedMessage.body || ''} />
        </div>
      {:else if messages.length}
        <div class="mail-placeholder">
          <p>Select a message to read it here.</p>
        </div>
      {:else if selectedAddress}
        <div class="mail-placeholder">
          <p>No messages in this inbox.</p>
        </div>
      {:else}
        <div class="mail-placeholder">
          <p>Choose an address on the left to open its inbox.</p>
        </div>
      {/if}
    </section>
  </div>
</section>

<style>
  .mail-section {
    display: grid;
    gap: 14px;
    padding: 16px;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-lg);
    background: var(--color-paper);
  }

  .mail-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }

  .mail-heading {
    display: flex;
    min-width: 0;
    align-items: flex-start;
    gap: 10px;
  }

  .mail-heading-icon {
    display: inline-flex;
    height: 32px;
    width: 32px;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--color-line);
    border-radius: 12px;
    background: var(--color-paper-2);
  }

  .mail-heading h2 {
    font-size: 15px;
    font-weight: 650;
    letter-spacing: -0.01em;
  }

  .mail-heading p,
  .mail-owner p {
    margin-top: 2px;
    color: var(--color-mute);
    font-size: 12px;
    line-height: 1.45;
  }

  .mail-toolbar-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .mail-btn {
    display: inline-flex;
    height: 36px;
    align-items: center;
    gap: 6px;
    padding: 0 12px;
    border: 1px solid var(--color-line);
    border-radius: 12px;
    background: var(--color-paper-2);
    color: var(--color-ink);
    font-size: 13px;
    font-weight: 600;
  }

  .mail-btn:hover { background: var(--color-paper-3); }
  .mail-btn:disabled { opacity: 0.45; pointer-events: none; }
  .mail-btn-ghost { background: transparent; }

  .mail-owner {
    max-width: 28rem;
  }

  .mail-shell {
    display: grid;
    min-height: min(72vh, 680px);
    overflow: hidden;
    border: 1px solid var(--color-line);
    border-radius: 16px;
    background: var(--color-paper-2);
  }

  @media (min-width: 1100px) {
    .mail-shell {
      grid-template-columns: minmax(220px, 280px) minmax(260px, 340px) minmax(0, 1fr);
    }
  }

  .mail-pane {
    display: flex;
    min-width: 0;
    min-height: 0;
    flex-direction: column;
    background: var(--color-paper);
  }

  .mail-list,
  .mail-reader {
    border-top: 1px solid var(--color-line);
  }

  @media (min-width: 1100px) {
    .mail-list,
    .mail-reader {
      border-top: 0;
      border-left: 1px solid var(--color-line);
    }
  }

  .mail-pane-head {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--color-line);
    background: var(--color-paper-2);
    color: var(--color-mute);
    font-size: 11px;
    font-weight: 650;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .mail-pane-title {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--color-ink);
    font-size: 12px;
    letter-spacing: 0;
    text-transform: none;
  }

  .mail-scroll {
    min-height: 0;
    flex: 1;
    overflow-y: auto;
  }

  .mail-box,
  .mail-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
    border-bottom: 1px solid var(--color-line);
  }

  .mail-box.active,
  .mail-row.active {
    background: var(--color-paper-2);
  }

  .mail-box-main,
  .mail-row-main {
    display: grid;
    min-width: 0;
    padding: 10px 8px 10px 12px;
    text-align: left;
  }

  .mail-box-main {
    grid-template-columns: auto minmax(0, 1fr);
    gap: 10px;
    align-items: center;
  }

  .mail-avatar {
    display: inline-flex;
    height: 34px;
    width: 34px;
    align-items: center;
    justify-content: center;
    border-radius: 10px;
    background: color-mix(in oklab, var(--color-accent) 16%, var(--color-paper-3));
    color: var(--color-ink);
    font-size: 12px;
    font-weight: 700;
  }

  .mail-box-copy {
    display: grid;
    min-width: 0;
    gap: 1px;
  }

  .mail-box-name,
  .mail-sender,
  .mail-subject {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 6px;
    color: var(--color-ink);
    font-size: 13px;
    font-weight: 650;
  }

  .mail-box-domain,
  .mail-box-preview,
  .mail-snippet,
  .mail-time,
  .mail-reader-meta {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--color-mute);
    font-size: 11px;
  }

  .mail-unread,
  .mail-count {
    display: inline-flex;
    min-width: 18px;
    height: 18px;
    align-items: center;
    justify-content: center;
    padding: 0 6px;
    border-radius: 999px;
    font-size: 10px;
    font-weight: 700;
  }

  .mail-unread {
    background: var(--color-ink);
    color: var(--color-paper);
  }

  .mail-count {
    background: var(--color-paper-3);
    color: var(--color-mute);
  }

  .mail-box-actions {
    display: flex;
    padding: 8px 6px 0 0;
  }

  .mail-row-top {
    display: flex;
    justify-content: space-between;
    gap: 8px;
  }

  .mail-row.unread .mail-subject,
  .mail-row.unread .mail-sender {
    font-weight: 750;
  }

  .mail-code,
  .mail-code-lg {
    margin-top: 6px;
    border: 1px solid color-mix(in oklab, var(--color-ok) 35%, var(--color-line));
    border-radius: 8px;
    background: color-mix(in oklab, var(--color-ok) 10%, var(--color-paper));
    color: var(--color-ok);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }

  .mail-code {
    display: inline-flex;
    padding: 2px 6px;
    font-size: 11px;
    font-weight: 700;
  }

  .mail-empty,
  .mail-placeholder {
    display: grid;
    place-items: center;
    gap: 8px;
    min-height: 180px;
    padding: 24px;
    color: var(--color-mute);
    font-size: 13px;
    text-align: center;
  }

  .mail-reader {
    background: var(--color-paper);
  }

  .mail-reader-head {
    display: grid;
    gap: 8px;
    padding: 14px 16px 12px;
    border-bottom: 1px solid var(--color-line);
  }

  .mail-reader-head h3 {
    color: var(--color-ink);
    font-size: 18px;
    font-weight: 650;
    letter-spacing: -0.02em;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .mail-reader-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    white-space: normal;
  }

  .mail-reader-meta strong {
    color: var(--color-ink);
    font-weight: 650;
  }

  .mail-reader-actions {
    justify-self: end;
  }

  .mail-code-lg {
    display: grid;
    justify-items: start;
    gap: 2px;
    max-width: max-content;
    padding: 8px 12px;
    text-align: left;
  }

  .mail-code-lg span {
    font-family: inherit;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .mail-code-lg strong {
    color: var(--color-ink);
    font-size: 22px;
    letter-spacing: 0.08em;
  }

  .mail-reader-body {
    min-height: 0;
    flex: 1;
    overflow: auto;
    background: #fff;
  }

  .mail-back {
    display: none;
    align-items: center;
    gap: 2px;
    color: var(--color-mute);
    font-size: 12px;
    font-weight: 650;
    letter-spacing: 0;
    text-transform: none;
  }

  @media (max-width: 1099px) {
    .mail-shell {
      min-height: min(70vh, 620px);
      grid-template-columns: 1fr;
    }

    .mail-pane { display: none; }
    .mail-shell[data-pane='boxes'] .mail-sidebar,
    .mail-shell[data-pane='messages'] .mail-list,
    .mail-shell[data-pane='reader'] .mail-reader {
      display: flex;
      min-height: min(70vh, 620px);
    }

    .mail-back { display: inline-flex; }
    .mail-list .mail-back { display: inline-flex; }
    .mail-reader .mail-back { display: inline-flex; }
    .mail-pane-head .mail-back { margin-right: auto; }
  }
</style>
