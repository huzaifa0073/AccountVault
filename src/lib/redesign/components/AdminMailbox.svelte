<script>
  import { createEventDispatcher, onDestroy } from 'svelte';
  import Field from './Field.svelte';
  import IconButton from './IconButton.svelte';
  import TempMailHtmlBody from '$components/TempMailHtmlBody.svelte';
  import MailboxLogo from './MailboxLogo.svelte';
  import { displayName, resolveAppearance } from '../mailbox-appearance.js';
  import { formatListDate, formatMessageCount, receivedAtMs } from '../admin-mailbox-read.js';
  import {
    IconCheck,
    IconChevronLeft,
    IconCopy,
    IconCornerUpLeft,
    IconDots,
    IconKey,
    IconLock,
    IconMail,
    IconPaperclip,
    IconPencil,
    IconPhoto,
    IconPlus,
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
  /** A cached inbox is on screen while a fresh copy loads in the background. */
  export let inboxRefreshing = false;
  export let selectedMessageId = '';
  /** @type {any} */
  export let selectedMessage = null;
  export let mailboxOwner = '';
  export let busy = false;
  /** @type {'inbox' | 'sent'} */
  export let mailView = 'inbox';
  /** @type {any[]} */
  export let sentMessages = [];
  export let sentLoading = false;
  export let selectedSentId = '';
  /** @type {any} */
  export let selectedSent = null;
  /** @type {(value: any) => string} */
  export let formatDateTime = (value) => String(value || '—');

  const dispatch = createEventDispatcher();

  let copiedKey = '';
  let copyStatus = '';
  let copyStatusKey = '';
  let copyTimer;
  /** Address whose "more actions" menu is open. */
  let menuFor = '';

  onDestroy(() => clearTimeout(copyTimer));

  const same = (left, right) => String(left || '').toLowerCase() === String(right || '').toLowerCase();

  // Read state comes from the server (read_at): correct on every device and
  // after clearing the browser cache, so no phantom "new mail" badges.
  // Newest first, and rows don't jump when one is opened.
  $: messages = inbox?.messages || [];
  $: visibleMessages = [...messages].sort((left, right) => receivedAtMs(right?.receivedAt) - receivedAtMs(left?.receivedAt));
  $: sentView = mailView === 'sent';
  $: pane = !selectedAddress ? 'boxes' : (sentView ? selectedSentId : selectedMessageId) ? 'reader' : 'messages';
  $: loadedSelected = Boolean(selectedAddress) && same(inbox?.address, selectedAddress) && !inboxLoading;
  $: selectedUnread = loadedSelected ? messages.filter((message) => message.unread).length : 0;
  $: totalUnread = mailboxes.reduce((sum, box) => sum + unreadFor(box, messages, loadedSelected), 0);
  $: totalUnreadCapped = mailboxes.some((box) => Boolean(box.unreadCapped));

  /** Exact for the open inbox, the server's preview count for the rest. */
  function unreadFor(box, loadedMessages = messages, loaded = loadedSelected) {
    if (loaded && same(box?.address, selectedAddress)) return loadedMessages.filter((message) => message.unread).length;
    return Math.max(0, Number(box?.unreadCount || 0));
  }

  function countLabel(count, box) {
    return formatMessageCount(Number(count || 0), Boolean(box?.unreadCapped));
  }

  function markInboxRead(address, event) {
    event?.stopPropagation?.();
    dispatch('markRead', { address });
  }

  function markEverythingRead() {
    dispatch('markRead', { all: true });
  }

  function selectMessage(id) {
    const message = messages.find((item) => String(item.id) === String(id));
    if (message?.unread) dispatch('markRead', { address: selectedAddress, id: String(id) });
    dispatch('select', String(id || ''));
  }

  function localPart(address) {
    return String(address || '').split('@')[0] || address;
  }

  function previewText(message) {
    return String(message?.preview || message?.body || '').replace(/\s+/g, ' ').trim();
  }

  function recipientSummary(value) {
    const list = String(value || '').split(',').map((item) => item.trim()).filter(Boolean);
    if (!list.length) return 'No recipients';
    return list.length > 1 ? `${list[0]} +${list.length - 1}` : list[0];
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

  async function copyCode(key, value) {
    clearTimeout(copyTimer);
    copyStatus = '';
    copyStatusKey = key;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(String(value ?? ''));
      copiedKey = key;
      copyStatus = 'Copied';
    } catch {
      copiedKey = '';
      copyStatus = 'Couldn’t copy code.';
    }
    copyTimer = setTimeout(() => {
      if (copiedKey === key) copiedKey = '';
      copyStatus = '';
      copyStatusKey = '';
    }, 1600);
  }
</script>

<svelte:window
  on:click={() => (menuFor = '')}
  on:keydown={(event) => {
    if (event.key === 'Escape') menuFor = '';
  }}
/>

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
      <button type="button" class="mail-btn" disabled={busy || !mailboxes.length} on:click={() => dispatch('compose')}>
        <IconPencil size={15} stroke={1.7} />
        Compose
      </button>
      <button type="button" class="mail-btn mail-btn-primary" disabled={busy} on:click={() => dispatch('createRequest')}>
        <IconPlus size={15} stroke={1.7} />
        New permanent mailbox
      </button>
      <button type="button" class="mail-btn" disabled={busy || !totalUnread} on:click={markEverythingRead}>
        <IconCheck size={15} stroke={1.7} />
        Mark all as read
      </button>
      <button type="button" class="mail-btn" disabled={busy} on:click={() => dispatch('seed')}>
        <IconRefresh size={15} stroke={1.7} />
        Refresh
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
        {#if totalUnread > 0}
          <span class="mail-unread" data-inbox-total={totalUnread}>{formatMessageCount(totalUnread, totalUnreadCapped)}</span>
        {/if}
      </div>
      <div class="mail-scroll">
        {#each mailboxes as box (box.address)}
          {@const active = String(selectedAddress).toLowerCase() === String(box.address).toLowerCase()}
          {@const unread = unreadFor(box, messages, loadedSelected)}
          <div class="mail-box" class:active class:has-unread={unread > 0} class:menu-open={menuFor === box.address}>
            <button type="button" class="mail-box-main" on:click={() => dispatch('open', box.address)}>
              <MailboxLogo appearance={resolveAppearance(box)} size={34} badge={unread > 0 ? countLabel(unread, box) : ''} />
              <span class="mail-box-copy">
                <span class="mail-box-name">
                  <span class="mail-local">{displayName(box)}</span>
                  {#if box.protected}
                    <span class="mail-system" title="Required system mailbox — cannot be deleted"><IconLock size={10} stroke={2} />System</span>
                  {/if}
                  {#if box.latestReceivedAt}
                    <span class="mail-box-time">{formatListDate(box.latestReceivedAt)}</span>
                  {/if}
                </span>
                <span class="mail-box-domain">{localPart(box.address)}<span class="mail-box-at">@{box.address.split('@')[1] || ''}</span></span>
                <span class="mail-box-preview" class:empty={!box.latestReceivedAt}>{box.latestSubject || 'No messages yet'}</span>
              </span>
            </button>
            <div class="mail-box-actions">
              <IconButton
                label={copiedKey === box.address ? 'Address copied' : `Copy ${box.address}`}
                size="sm"
                disabled={busy}
                on:click={() => copyValue(box.address, box.address, `Copied ${box.address}`)}
              >
                {#if copiedKey === box.address}
                  <IconCheck size={14} stroke={1.9} />
                {:else}
                  <IconCopy size={14} stroke={1.7} />
                {/if}
              </IconButton>
              <IconButton
                label={`More actions for ${box.address}`}
                size="sm"
                active={menuFor === box.address}
                on:click={(event) => {
                  event?.stopPropagation?.();
                  menuFor = menuFor === box.address ? '' : box.address;
                }}
              >
                <IconDots size={15} stroke={1.8} />
              </IconButton>
              {#if menuFor === box.address}
                <!-- svelte-ignore a11y_click_events_have_key_events -->
                <div class="mail-menu" role="menu" tabindex="-1" on:click|stopPropagation>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={busy || unread <= 0}
                    on:click={(event) => {
                      menuFor = '';
                      markInboxRead(box.address, event);
                    }}
                  >
                    <IconCheck size={15} stroke={1.7} />
                    Mark all as read
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={busy}
                    on:click={() => {
                      menuFor = '';
                      dispatch('appearanceRequest', box.address);
                    }}
                  >
                    <IconPhoto size={15} stroke={1.7} />
                    Change logo…
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={busy}
                    on:click={() => {
                      menuFor = '';
                      dispatch('assign', box.address);
                    }}
                  >
                    <IconKey size={15} stroke={1.7} />
                    Assign owner
                  </button>
                  {#if !box.protected}
                    <span class="mail-menu-sep" aria-hidden="true"></span>
                    <button
                      type="button"
                      role="menuitem"
                      class="danger"
                      disabled={busy}
                      on:click={() => {
                        menuFor = '';
                        dispatch('deleteRequest', box.address);
                      }}
                    >
                      <IconTrash size={15} stroke={1.7} />
                      Delete mailbox
                    </button>
                  {/if}
                </div>
              {/if}
            </div>
          </div>
        {:else}
          <div class="mail-empty">
            <p>No permanent addresses yet. Create addresses using your @loginscout.com domain.</p>
            <button type="button" class="mail-btn" on:click={() => dispatch('createRequest')}>Create permanent mailbox</button>
          </div>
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
          {#if inboxRefreshing}
            <span class="mail-refreshing" role="status" aria-live="polite">Refreshing…</span>
          {/if}
          {#if selectedUnread > 0}
            <span class="mail-unread">{formatMessageCount(selectedUnread)}</span>
          {/if}
        </div>
        {#if mailboxes.length > 1}
          <nav class="mail-switcher" aria-label="Switch mailbox">
            {#each mailboxes as box (box.address)}
              {@const chipUnread = unreadFor(box, messages, loadedSelected)}
              <button
                type="button"
                class="mail-chip"
                class:active={same(box.address, selectedAddress)}
                aria-current={same(box.address, selectedAddress) ? 'true' : undefined}
                title={box.address}
                on:click={() => dispatch('open', box.address)}
              >
                {box.label || localPart(box.address)}
                {#if chipUnread > 0}<span class="mail-chip-count">{countLabel(chipUnread, box)}</span>{/if}
              </button>
            {/each}
          </nav>
        {/if}
        <div class="mail-list-tools">
          <div class="mail-tabs" role="tablist" aria-label="Folder">
            <button type="button" role="tab" class="mail-tab" class:active={!sentView} aria-selected={!sentView} on:click={() => dispatch('view', 'inbox')}>
              Inbox <span class="mail-tab-count">{messages.length}</span>
            </button>
            <button type="button" role="tab" class="mail-tab" class:active={sentView} aria-selected={sentView} on:click={() => dispatch('view', 'sent')}>
              Sent
            </button>
          </div>
          {#if sentView}
            <span>{sentMessages.length} sent</span>
          {:else}
            <button
              type="button"
              class="mail-text-btn"
              disabled={busy || selectedUnread <= 0}
              on:click={(event) => markInboxRead(selectedAddress, event)}
            >
              <IconCheck size={14} stroke={1.7} />
              Mark all as read
            </button>
          {/if}
        </div>
        {#if !sentView && copyStatus && copyStatusKey.startsWith('preview-')}
          <p class:error={copyStatus !== 'Copied'} class="mail-copy-status mail-list-copy-status" role="status" aria-live="polite">{copyStatus}</p>
        {/if}
        <div class="mail-scroll">
          {#if sentView}
            {#if sentLoading && !sentMessages.length}
              <p class="mail-empty">Loading sent messages…</p>
            {:else}
              {#each sentMessages as message (message.id)}
                {@const active = String(selectedSentId) === String(message.id)}
                <div class="mail-row read" class:active>
                  <button type="button" class="mail-row-main" on:click={() => dispatch('selectSent', String(message.id))}>
                    <span class="mail-dot" aria-hidden="true"></span>
                    <span class="mail-sender">To: {recipientSummary(message.to)}</span>
                    <span class="mail-time">{formatListDate(message.sentAt)}</span>
                    <span class="mail-subject">{message.subject || '(no subject)'}</span>
                    <span class="mail-snippet">{previewText(message) || 'No preview'}</span>
                  </button>
                  <div class="mail-row-actions">
                    <IconButton
                      label="Remove from Sent"
                      size="sm"
                      disabled={busy}
                      on:click={() => dispatch('deleteSent', message)}
                    >
                      <IconTrash size={14} stroke={1.7} />
                    </IconButton>
                  </div>
                </div>
              {:else}
                <div class="mail-empty">
                  <p>Nothing sent from this address yet.</p>
                  <button type="button" class="mail-btn" disabled={busy} on:click={() => dispatch('compose')}>
                    <IconPencil size={15} stroke={1.7} />
                    Compose
                  </button>
                </div>
              {/each}
            {/if}
          {:else if inboxLoading && !messages.length}
            <p class="mail-empty">Loading messages…</p>
          {:else}
            {#each visibleMessages as message (message.id)}
              {@const active = String(selectedMessageId) === String(message.id)}
              {@const unread = Boolean(message.unread)}
              <div class="mail-row" class:active class:unread class:read={!unread}>
                <button type="button" class="mail-row-main" on:click={() => selectMessage(message.id)}>
                  <span class="mail-dot" class:on={unread} aria-hidden="true"></span>
                  <span class="mail-sender">{message.fromName || senderName(message.from)}</span>
                  <span class="mail-time">{formatListDate(message.receivedAt)}</span>
                  <span class="mail-subject">{message.subject || '(no subject)'}</span>
                  <span class="mail-snippet">{previewText(message) || 'No preview'}</span>
                  {#if message.code}
                    <span class="mail-code">{message.code}</span>
                  {/if}
                </button>
                <div class="mail-row-actions">
                  {#if message.code}
                    <IconButton
                      label={copiedKey === `preview-${message.id}` ? 'Verification code copied' : 'Copy verification code'}
                      size="sm"
                      disabled={busy}
                      on:click={() => copyCode(`preview-${message.id}`, message.code)}
                    >
                      {#if copiedKey === `preview-${message.id}`}<IconCheck size={14} stroke={1.8} />{:else}<IconCopy size={14} stroke={1.7} />{/if}
                    </IconButton>
                  {/if}
                  <IconButton
                    label="Delete message"
                    size="sm"
                    disabled={busy}
                    on:click={() => dispatch('delete', message)}
                  >
                    <IconTrash size={14} stroke={1.7} />
                  </IconButton>
                </div>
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
      {#if sentView}
        {#if selectedSent}
          <div class="mail-reader-head">
            <div class="mail-reader-top">
              <button type="button" class="mail-back" on:click={() => dispatch('selectSent', '')}>
                <IconChevronLeft size={16} stroke={1.8} />
                Sent
              </button>
              <div class="mail-reader-actions">
                <IconButton
                  label="Remove from Sent"
                  size="sm"
                  disabled={busy}
                  on:click={() => dispatch('deleteSent', selectedSent)}
                >
                  <IconTrash size={14} stroke={1.7} />
                </IconButton>
              </div>
            </div>
            <h3>{selectedSent.subject || '(no subject)'}</h3>
            <dl class="mail-sent-meta">
              <dt>From</dt><dd>{selectedSent.from}</dd>
              <dt>To</dt><dd>{selectedSent.to || '—'}</dd>
              {#if selectedSent.cc}<dt>Cc</dt><dd>{selectedSent.cc}</dd>{/if}
              {#if selectedSent.bcc}<dt>Bcc</dt><dd>{selectedSent.bcc}</dd>{/if}
              <dt>Sent</dt>
              <dd>{formatDateTime(selectedSent.sentAt)}{selectedSent.sentBy ? ` · by ${selectedSent.sentBy}` : ''}</dd>
            </dl>
            {#if selectedSent.attachments?.length}
              <ul class="mail-attachments" aria-label="Attachments">
                {#each selectedSent.attachments as file, index (index)}
                  <li><IconPaperclip size={13} stroke={1.7} /> {file.name}</li>
                {/each}
              </ul>
            {/if}
          </div>
          <div class="mail-reader-body">
            <TempMailHtmlBody html={selectedSent.html || ''} text={selectedSent.body || ''} />
          </div>
        {:else}
          <div class="mail-placeholder">
            <p>{sentMessages.length ? 'Select a sent message to read it here.' : 'Messages you send from this address show up here.'}</p>
          </div>
        {/if}
      {:else if inboxLoading && !messages.length}
        <p class="mail-empty">Loading inbox…</p>
      {:else if selectedMessage}
        <div class="mail-reader-head">
          <div class="mail-reader-top">
            <button type="button" class="mail-back" on:click={() => dispatch('select', '')}>
              <IconChevronLeft size={16} stroke={1.8} />
              Messages
            </button>
            <div class="mail-reader-actions">
              <button type="button" class="mail-text-btn" disabled={busy} on:click={() => dispatch('reply', selectedMessage)}>
                <IconCornerUpLeft size={14} stroke={1.7} />
                Reply
              </button>
              <IconButton
                label="Delete message"
                size="sm"
                disabled={busy}
                on:click={() => dispatch('delete', selectedMessage)}
              >
                <IconTrash size={14} stroke={1.7} />
              </IconButton>
            </div>
          </div>
          <h3>{selectedMessage.subject || '(no subject)'}</h3>
          <p class="mail-reader-meta">
            <strong>{selectedMessage.fromName || senderName(selectedMessage.from)}</strong>
            <span class="mail-reader-from">{selectedMessage.from || 'unknown'}</span>
            <span>{formatDateTime(selectedMessage.receivedAt)}</span>
          </p>
          {#if selectedMessage.code}
            <button
              type="button"
              class="mail-code-lg"
              aria-label="Copy verification code"
              on:click={() => copyCode(`reader-${selectedMessage.id}`, selectedMessage.code)}
            >
              <span class="mail-code-label">Verification code</span>
              <span class="mail-code-value">
                <strong>{selectedMessage.code}</strong>
                <span class="mail-code-copy">
                  {#if copiedKey === `reader-${selectedMessage.id}`}<IconCheck size={16} stroke={1.8} /> Copied{:else}<IconCopy size={16} stroke={1.7} /> Copy{/if}
                </span>
              </span>
            </button>
            {#if copyStatus && copyStatusKey === `reader-${selectedMessage.id}`}
              <p class:error={copyStatus !== 'Copied'} class="mail-copy-status" role="status" aria-live="polite">{copyStatus}</p>
            {/if}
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

  .mail-btn,
  .mail-text-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border: 1px solid var(--color-line);
    color: var(--color-ink);
    font-weight: 600;
  }

  .mail-btn {
    height: 36px;
    padding: 0 12px;
    border-radius: 12px;
    background: var(--color-paper-2);
    font-size: 13px;
  }

  .mail-text-btn {
    height: 28px;
    padding: 0 8px;
    border-radius: 8px;
    background: transparent;
    font-size: 12px;
  }

  .mail-btn:hover,
  .mail-text-btn:hover { background: var(--color-paper-3); }
  .mail-btn:disabled,
  .mail-text-btn:disabled { opacity: 0.45; pointer-events: none; }
  .mail-btn-ghost { background: transparent; }
  .mail-btn-primary { background: var(--color-accent); color: var(--color-paper); border-color: var(--color-accent); }
  .mail-btn-primary:hover { background: color-mix(in oklab, var(--color-accent) 85%, var(--color-ink)); }

  .mail-owner {
    max-width: 28rem;
  }

  .mail-shell {
    display: grid;
    /* Fixed height: the inbox, list and reader scroll inside it instead of growing the page. */
    height: min(78vh, 760px);
    overflow: hidden;
    border: 1px solid var(--color-line);
    border-radius: 16px;
    background: var(--color-paper-2);
  }

  @media (min-width: 1100px) {
    .mail-shell {
      grid-template-columns: minmax(240px, 300px) minmax(300px, 390px) minmax(0, 1fr);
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

  .mail-pane-head,
  .mail-list-tools {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--color-line);
    background: var(--color-paper-2);
  }

  .mail-pane-head {
    justify-content: space-between;
    color: var(--color-mute);
    font-size: 11px;
    font-weight: 650;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .mail-list-tools {
    justify-content: space-between;
    color: var(--color-mute);
    font-size: 12px;
  }

  .mail-tabs {
    display: inline-flex;
    gap: 2px;
    padding: 2px;
    border: 1px solid var(--color-line);
    border-radius: 10px;
    background: var(--color-paper);
  }

  .mail-tab {
    display: inline-flex;
    height: 26px;
    align-items: center;
    gap: 6px;
    padding: 0 10px;
    border-radius: 8px;
    color: var(--color-mute);
    font-size: 12px;
    font-weight: 650;
  }

  .mail-tab:hover { color: var(--color-ink); }
  .mail-tab.active { background: var(--color-paper-3); color: var(--color-ink); }
  .mail-tab:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 1px; }

  .mail-tab-count {
    color: var(--color-mute);
    font-size: 11px;
    font-variant-numeric: tabular-nums;
  }

  /* One-click jump between mailboxes without going back to the list. */
  .mail-switcher {
    display: flex;
    gap: 6px;
    overflow-x: auto;
    padding: 8px 12px;
    border-bottom: 1px solid var(--color-line);
    scrollbar-width: thin;
  }

  .mail-chip {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: 6px;
    height: 28px;
    padding: 0 10px;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    color: var(--color-ink-2, var(--color-ink));
    font-size: 12px;
    font-weight: 600;
    transition: background 120ms, border-color 120ms;
  }

  .mail-chip:hover { background: var(--color-paper-2); }
  .mail-chip.active { border-color: var(--color-ink); background: var(--color-paper-3); color: var(--color-ink); }
  .mail-chip:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 1px; }

  .mail-chip-count {
    display: inline-flex;
    min-width: 16px;
    height: 16px;
    align-items: center;
    justify-content: center;
    padding: 0 5px;
    border-radius: 999px;
    background: var(--color-ink);
    color: var(--color-paper);
    font-size: 10px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .mail-refreshing {
    margin-left: auto;
    color: var(--color-mute);
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0;
    text-transform: none;
  }

  .mail-reader-actions {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-left: auto;
  }

  .mail-sent-meta {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 3px 10px;
    color: var(--color-mute);
    font-size: 12px;
  }

  .mail-sent-meta dt { font-weight: 650; }
  .mail-sent-meta dd { min-width: 0; overflow-wrap: anywhere; color: var(--color-ink); }

  .mail-attachments {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .mail-attachments li {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 8px;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    background: var(--color-paper-2);
    color: var(--color-ink);
    font-size: 11px;
  }

  .mail-pane-title {
    min-width: 0;
    flex: 1;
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
    border-bottom: 1px solid var(--color-line);
  }

  .mail-box {
    position: relative;
    grid-template-columns: minmax(0, 1fr);
    align-items: stretch;
  }

  .mail-row {
    grid-template-columns: minmax(0, 1fr) 48px;
    align-items: stretch;
  }

  .mail-box.active {
    background: var(--color-paper-2);
    box-shadow: inset 3px 0 0 var(--color-ok);
  }

  .mail-box:hover {
    background: var(--color-paper-2);
  }

  .mail-row.active {
    background: color-mix(in oklab, var(--color-accent) 7%, var(--color-paper));
    box-shadow: inset 2px 0 0 var(--color-accent);
  }

  .mail-box-main,
  .mail-row-main {
    min-width: 0;
    text-align: left;
  }

  .mail-box-main {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 10px;
    align-items: center;
    padding: 8px 12px;
  }

  .mail-box-copy {
    display: grid;
    min-width: 0;
    gap: 0;
    line-height: 1.3;
  }

  .mail-box-name {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 6px;
    color: var(--color-ink);
    font-size: 13px;
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  .mail-system {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: 3px;
    padding: 1px 6px;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    color: var(--color-mute);
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .mail-box-time {
    margin-left: auto;
    flex-shrink: 0;
    color: var(--color-mute-2);
    font-size: 11px;
    font-weight: 500;
  }

  .mail-box .mail-box-domain {
    color: color-mix(in oklab, var(--color-ink) 82%, var(--color-mute));
    font-size: 11.5px;
  }

  .mail-box-at {
    color: var(--color-mute-2);
  }

  .mail-box .mail-box-preview {
    font-size: 11.5px;
  }

  .mail-box .mail-box-preview.empty {
    color: var(--color-mute-2);
    font-style: italic;
  }

  .mail-local,
  .mail-sender,
  .mail-subject,
  .mail-box-domain,
  .mail-box-preview,
  .mail-snippet {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .mail-box-domain,
  .mail-box-preview,
  .mail-snippet,
  .mail-time,
  .mail-reader-meta {
    color: var(--color-mute);
    font-size: 11px;
  }

  .mail-unread {
    display: inline-flex;
    min-width: 18px;
    height: 18px;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    padding: 0 6px;
    border-radius: 999px;
    background: var(--color-ink);
    color: var(--color-paper);
    font-size: 10px;
    font-weight: 700;
  }

  .mail-box-actions,
  .mail-row-actions {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 6px 4px;
    border-left: 1px solid transparent;
  }

  .mail-row-actions :global(button) {
    min-height: 40px;
    min-width: 40px;
  }

  .mail-box-actions {
    position: absolute;
    top: 50%;
    right: 10px;
    z-index: 2;
    flex-direction: row;
    gap: 2px;
    padding: 3px;
    border: 1px solid var(--color-line);
    border-radius: 10px;
    background: var(--color-paper-3);
    opacity: 0;
    transform: translateY(-50%);
    transition: opacity 120ms ease;
  }

  .mail-box:hover .mail-box-actions,
  .mail-box:focus-within .mail-box-actions,
  .mail-box.menu-open .mail-box-actions {
    opacity: 1;
  }

  @media (hover: none) {
    .mail-box-actions {
      opacity: 1;
    }
  }

  .mail-box-actions :global(button) {
    height: 28px;
    width: 28px;
    border-radius: 7px;
  }

  .mail-menu {
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    z-index: 5;
    display: grid;
    min-width: 190px;
    padding: 5px;
    border: 1px solid var(--color-line);
    border-radius: 12px;
    background: var(--color-paper);
    box-shadow: 0 16px 40px rgb(0 0 0 / 0.45);
  }

  .mail-box-actions .mail-menu button {
    display: flex;
    align-items: center;
    gap: 9px;
    width: 100%;
    height: auto;
    padding: 7px 9px;
    border-radius: 8px;
    color: var(--color-ink);
    font-size: 13px;
    text-align: left;
  }

  .mail-menu button:hover:not(:disabled) {
    background: var(--color-paper-3);
  }

  .mail-menu button:disabled {
    opacity: 0.45;
  }

  .mail-menu button.danger {
    color: var(--color-danger);
  }

  .mail-menu-sep {
    height: 1px;
    margin: 4px 2px;
    background: var(--color-line);
  }

  .mail-row-actions {
    border-left: 1px solid var(--color-line);
    background: var(--color-paper-2);
  }

  .mail-row-main {
    display: grid;
    grid-template-columns: 12px minmax(0, 1fr) max-content;
    column-gap: 8px;
    row-gap: 2px;
    align-items: center;
    padding: 10px 10px 10px 12px;
  }

  .mail-dot {
    grid-row: 1 / span 3;
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: transparent;
  }

  .mail-dot.on {
    background: var(--color-ink);
  }

  .mail-sender {
    color: var(--color-ink);
    font-size: 13px;
    font-weight: 650;
  }

  .mail-time {
    flex-shrink: 0;
    max-width: 76px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .mail-subject {
    grid-column: 2 / 4;
    color: var(--color-ink);
    font-size: 13px;
    font-weight: 600;
  }

  .mail-snippet {
    grid-column: 2 / 4;
  }

  .mail-row.read .mail-sender,
  .mail-row.read .mail-subject,
  .mail-row.read .mail-snippet,
  .mail-row.read .mail-time {
    color: var(--color-mute);
    font-weight: 500;
  }

  .mail-row.unread .mail-sender,
  .mail-row.unread .mail-subject {
    color: var(--color-ink);
    font-weight: 750;
  }

  .mail-box.has-unread .mail-local {
    color: var(--color-ink);
    font-weight: 750;
  }

  .mail-box:not(.has-unread) .mail-local {
    color: var(--color-ink);
    font-weight: 650;
  }

  .mail-box.has-unread .mail-box-preview {
    color: color-mix(in oklab, var(--color-ink) 72%, var(--color-mute));
  }

  .mail-code,
  .mail-code-lg {
    margin-top: 4px;
    border: 1px solid color-mix(in oklab, var(--color-ok) 35%, var(--color-line));
    border-radius: 8px;
    background: color-mix(in oklab, var(--color-ok) 10%, var(--color-paper));
    color: var(--color-ok);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }

  .mail-code {
    grid-column: 2 / 4;
    display: inline-flex;
    max-width: max-content;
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

  .mail-reader-head {
    display: grid;
    gap: 8px;
    padding: 14px 16px 12px;
    border-bottom: 1px solid var(--color-line);
  }

  .mail-reader-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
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

  .mail-reader-from {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .mail-code-lg {
    display: grid;
    width: min(100%, 22rem);
    justify-items: stretch;
    gap: 6px;
    padding: 9px 12px;
    text-align: left;
  }

  .mail-code-label {
    font-family: inherit;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .mail-code-value {
    display: flex;
    min-width: 0;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
  }

  .mail-code-value strong {
    min-width: 0;
    overflow-wrap: anywhere;
    color: var(--color-ink);
    font-size: 22px;
    letter-spacing: 0.08em;
  }

  .mail-code-copy {
    display: inline-flex;
    min-height: 40px;
    flex-shrink: 0;
    align-items: center;
    gap: 5px;
    font-family: inherit;
    font-size: 12px;
    font-weight: 700;
  }

  .mail-code-lg:hover { border-color: var(--color-ok); }
  .mail-code-lg:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }

  .mail-copy-status {
    width: min(100%, 22rem);
    color: var(--color-ok);
    font-size: 11px;
  }

  .mail-copy-status.error { color: var(--color-danger); }

  .mail-list-copy-status {
    width: 100%;
    padding: 6px 12px;
    border-bottom: 1px solid var(--color-line);
    background: var(--color-paper-2);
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
      height: min(78vh, 640px);
      grid-template-columns: 1fr;
    }

    .mail-pane { display: none; }
    .mail-shell[data-pane='boxes'] .mail-sidebar,
    .mail-shell[data-pane='messages'] .mail-list,
    .mail-shell[data-pane='reader'] .mail-reader {
      display: flex;
      min-height: 0;
    }

    .mail-back { display: inline-flex; }
    .mail-pane-head .mail-back { margin-right: auto; }
  }
</style>
