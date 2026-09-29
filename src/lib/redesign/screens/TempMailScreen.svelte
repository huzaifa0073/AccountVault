<script>
  import { onDestroy, onMount } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { getVaultContext } from '$lib/vault-context.js';
  import AppShell from '../components/AppShell.svelte';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import CopyButton from '../components/CopyButton.svelte';
  import CustomAddressInput from '../components/CustomAddressInput.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Toast from '../components/Toast.svelte';
  import Toggle from '../components/Toggle.svelte';
  import ImportVaultDialog from '../panels/ImportVaultDialog.svelte';
  import PaywallDialog from '../panels/PaywallDialog.svelte';
  import Modal from '../components/Modal.svelte';
  import TempMailHtmlBody from '$components/TempMailHtmlBody.svelte';
  import TempMailComposeModal from '../components/TempMailComposeModal.svelte';
  import { appNav, categoryGroups, platformGroups } from '../nav.js';
  import { tempMailUnread } from '$lib/temp-mail-unread.js';
  import { clearFreeTempMail, readFreeTempMail } from '../free-temp-mail-client.js';
  import {
    IconBookmark,
    IconChevronLeft,
    IconCornerUpLeft,
    IconMail,
    IconMenu2,
    IconPinned,
    IconPinnedFilled,
    IconPinnedOff,
    IconPlus,
    IconSearch,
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
  let sentMessages = [];
  let sentForAddress = '';
  let mailView = 'inbox';
  let sentBusy = false;
  let sentRequestId = 0;
  let sentOffset = 0;
  let sentHasMore = false;
  let deleteMailboxTarget = null;
  let selectedMessageId = '';
  let mobileView = 'inbox';
  let messageQuery = '';
  let messageFilter = 'all';
  let pollTimer = null;
  let mounted = false;
  let seenPreferred = '';
  let seenMessageIds = new Set();
  let deleteTarget = null;
  let deleteTargetView = 'inbox';
  let deleteBusy = false;
  let deleteFailed = false;
  let lightboxImage = null;
  let composeOpen = false;
  let composeInitial = null;
  let newAddressOpen = false;
  let newLocal = '';
  let newStatus = { state: 'empty', message: '' };
  let newKeep = false;
  let newPinned = false;
  let newError = '';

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
  $: selectedMessage = (mailView === 'sent' ? sentMessages : messages).find((m) => m.id === selectedMessageId) || null;
  $: selectedSender = senderParts(selectedMessage?.from || '');
  $: unreadMessages = messages.filter((message) => message.unread).length;
  $: listMessages = mailView === 'sent' ? sentMessages : messages;
  $: visibleMessages = listMessages.filter((message) => {
    if (mailView === 'inbox' && messageFilter === 'unread' && !message.unread) return false;
    const query = messageQuery.trim().toLowerCase();
    if (!query) return true;
    return [message.subject, message.from, message.to, message.cc, message.bcc, message.preview, message.body]
      .some((value) => String(value || '').toLowerCase().includes(query));
  });
  $: if (snap.upgradeOpen) paywallOpen = true;

  onMount(() => {
    mounted = true;
    void startSession();
    pollTimer = window.setInterval(() => {
      if (mailView === 'sent') void loadSentMessages(mailbox?.address);
      else void refreshInbox({ silent: true });
    }, 12000);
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

  /** Move an inbox made on the public /free-temp-mail page into this vault once it is Premium. */
  async function adoptFreeInbox() {
    const saved = readFreeTempMail();
    if (!saved) return '';
    try {
      const response = await fetch('/api/mail/free', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'adopt', token: saved.token, ...credentials })
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.address) {
        clearFreeTempMail();
        flash(`Kept ${data.address} in your vault`);
        return data.address;
      }
      if (response.status === 410) clearFreeTempMail();
    } catch {
      /* try again next visit */
    }
    return '';
  }

  async function startSession() {
    const adopted = await adoptFreeInbox();
    const target = String(adopted || preferredAddress || '').trim().toLowerCase();
    seenPreferred = target;
    busy = true;
    error = '';
    try {
      if (target) {
        await reopenPreferredAddress(target);
        mobileView = 'inbox';
        return;
      }
      applyPayload(await tempMailApi('inbox'));
      mobileView = 'inbox';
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

  function createAddress() {
    if (!paidPlan) {
      openUpgrade();
      return;
    }
    newLocal = '';
    newStatus = { state: 'empty', message: '' };
    newKeep = false;
    newPinned = false;
    newError = '';
    newAddressOpen = true;
  }

  $: newBlocked = Boolean(newLocal) && ['invalid', 'taken', 'checking'].includes(newStatus.state);

  async function submitNewAddress() {
    if (busy || newBlocked) return;
    busy = true;
    error = '';
    newError = '';
    try {
      const data = await tempMailApi('create', {
        displayName: userName,
        localPart: newLocal,
        keep: newKeep,
        pinned: newPinned
      });
      selectedMessageId = '';
      mailView = 'inbox';
      mobileView = 'inbox';
      applyPayload(data);
      newAddressOpen = false;
      flash('New address created');
    } catch (err) {
      if (err.code === 'premium_required') {
        newAddressOpen = false;
        return;
      }
      if (err.code === 'address_taken' || err.code === 'invalid_address') {
        newStatus = { state: err.code === 'address_taken' ? 'taken' : 'invalid', message: err.message };
      } else {
        newError = err.message || 'Could not create address.';
      }
    } finally {
      busy = false;
    }
  }

  async function togglePin(box) {
    if (!box?.address || busy) return;
    const pinned = !box.pinned;
    try {
      const data = await tempMailApi('pin', { address: box.address, pinned });
      if (Array.isArray(data.mailboxes)) mailboxes = data.mailboxes;
      if (mailbox?.address === box.address) mailbox = { ...mailbox, pinned };
      flash(pinned ? 'Pinned to top' : 'Unpinned');
    } catch (err) {
      if (err.code !== 'premium_required') error = err.message || 'Could not update pin.';
    }
  }

  async function selectMailbox(address) {
    if (!address || busy) return;
    busy = true;
    error = '';
    selectedMessageId = '';
    mailView = 'inbox';
    sentMessages = [];
    sentForAddress = '';
    sentOffset = 0;
    sentHasMore = false;
    sentRequestId += 1;
    sentBusy = false;
    mobileView = 'inbox';
    messageQuery = '';
    try {
      applyPayload(await tempMailApi('select', { address }));
    } catch (err) {
      error = err.message || 'Could not open inbox.';
    } finally {
      busy = false;
    }
  }

  function refreshCurrentView() {
    if (mailView === 'sent') return loadSentMessages(mailbox?.address);
    return refreshInbox();
  }

  async function loadSentMessages(address = mailbox?.address, { append = false } = {}) {
    if (!address) return;
    const requestId = ++sentRequestId;
    const offset = append ? sentOffset : 0;
    sentBusy = true;
    try {
      const data = await tempMailApi('sent', { address, limit: 40, offset });
      if (requestId === sentRequestId && mailbox?.address === address && mailView === 'sent') {
        const page = data.sent || [];
        sentMessages = append ? [...sentMessages, ...page] : page;
        sentForAddress = address;
        sentOffset = offset + page.length;
        sentHasMore = page.length === 40;
        if (selectedMessageId && !sentMessages.some((message) => message.id === selectedMessageId)) {
          selectedMessageId = '';
        }
      }
    } catch (err) {
      if (requestId === sentRequestId && mailbox?.address === address) error = err.message || 'Could not load sent messages.';
    } finally {
      if (requestId === sentRequestId) sentBusy = false;
    }
  }

  function selectMailView(view) {
    if (!mailbox || (view !== 'inbox' && view !== 'sent')) return;
    mailView = view;
    selectedMessageId = '';
    messageQuery = '';
    messageFilter = 'all';
    mobileView = 'inbox';
    if (view === 'sent' && sentForAddress !== mailbox.address) {
      sentMessages = [];
      sentOffset = 0;
      sentHasMore = false;
      void loadSentMessages(mailbox.address);
    }
  }

  async function keepCurrent() {
    if (!mailbox?.address || mailbox.kept || busy) return;
    busy = true;
    error = '';
    try {
      await tempMailApi('keep', { address: mailbox.address, label: 'Saved inbox' });
      await refreshInbox({ silent: true });
      flash('Kept permanently');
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
      mailView = 'inbox';
      sentMessages = [];
      sentForAddress = '';
      sentOffset = 0;
      sentHasMore = false;
      sentRequestId += 1;
      sentBusy = false;

      const nextAddress = mailboxes[0]?.address;
      if (nextAddress) {
        try {
          applyPayload(await tempMailApi('select', { address: nextAddress }));
          mobileView = 'inbox';
        } catch {
          // The delete response already has the updated address list.
        }
      }
      if (!nextAddress) mobileView = 'inbox';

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
    deleteTargetView = mailView;
    deleteTarget = message;
  }

  async function confirmDelete() {
    const target = deleteTarget;
    if (!target || deleteBusy) return;
    deleteBusy = true;
    deleteFailed = false;
    const wasSelected = selectedMessageId === target.id;
    const targetView = deleteTargetView;
    const sourceMessages = targetView === 'sent' ? sentMessages : messages;
    const index = sourceMessages.findIndex((m) => m.id === target.id);
    try {
      if (targetView === 'sent') {
        await tempMailApi('delete-sent', { address: mailbox?.address, messageId: target.id });
        sentMessages = sentMessages.filter((message) => message.id !== target.id);
        sentOffset = Math.max(0, sentOffset - 1);
      } else {
        applyPayload(await tempMailApi('delete-message', { messageId: target.id }));
      }
      deleteTarget = null;
      if (wasSelected) {
        const remaining = targetView === 'sent' ? sentMessages : mailbox?.messages || [];
        const next = remaining[Math.min(index, remaining.length - 1)] || null;
        selectedMessageId = next?.id || '';
      }
      flash(targetView === 'sent' ? 'Removed from Sent history' : 'Email deleted');
    } catch (err) {
      deleteFailed = true;
      error = '';
    } finally {
      deleteBusy = false;
    }
  }

  async function handleSent(event) {
    const sent = event.detail;
    flash('Message sent');
    if (sent?.from && mailbox?.address === sent.from) {
      sentForAddress = '';
      sentOffset = 0;
      sentHasMore = false;
      if (mailView === 'sent') await loadSentMessages(sent.from);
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

  function formatDetailedDate(value) {
    if (!value) return 'Date unavailable';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString([], {
      month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit'
    });
  }

  function firstRecipient(value) {
    return String(value || '').split(',')[0].trim();
  }

  function senderParts(value) {
    const raw = String(value || '').trim();
    const match = raw.match(/^(.*?)\s*<([^<>]+)>$/);
    if (match) {
      return {
        name: match[1].replace(/^['"]|['"]$/g, '').trim() || match[2],
        address: match[2].trim()
      };
    }
    if (raw.includes('@')) {
      const host = raw.split('@').at(-1).toLowerCase();
      const labels = host.split('.').filter(Boolean);
      const commonSecondLevelTlds = new Set(['co.uk', 'org.uk', 'com.au', 'co.jp', 'com.br']);
      const suffix = labels.slice(-2).join('.');
      const domainLabel = labels.at(-(commonSecondLevelTlds.has(suffix) ? 3 : 2)) || labels[0] || raw.split('@')[0];
      const localLabel = raw.split('@')[0].replace(/[._+-]+/g, ' ').trim();
      const genericLocal = /^(?:no reply|noreply|mail|support|security|info|admin|team|contact)$/i.test(localLabel);
      const displayName = genericLocal || !localLabel
        ? domainLabel.replace(/\b\w/g, (letter) => letter.toUpperCase())
        : localLabel.replace(/\b\w/g, (letter) => letter.toUpperCase());
      return { name: displayName || 'Unknown sender', address: raw };
    }
    return { name: raw || 'Unknown sender', address: '' };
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
    mobileView = 'message';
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

  function returnToList() {
    selectedMessageId = '';
    mobileView = 'inbox';
  }

  function showMailboxes() {
    selectedMessageId = '';
    mobileView = 'mailboxes';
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
  <header class="tm-page-header">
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

    <div class="tm-page-actions">
      <Button class="tm-page-refresh" variant="secondary" disabled={busy || sentBusy} on:click={refreshCurrentView}>
        <IconRefresh size={16} stroke={1.7} />
        <span>{busy ? 'Checking…' : 'Refresh'}</span>
      </Button>
      <Button variant="secondary" on:click={() => openCompose()}>
        <IconSend size={15} stroke={1.8} />
        <span>New message</span>
      </Button>
      <IconButton label={sentBusy ? 'Refreshing sent messages' : busy ? 'Checking inbox' : mailView === 'sent' ? 'Refresh sent messages' : 'Refresh inbox'} class="tm-page-refresh-icon" disabled={busy || sentBusy} on:click={refreshCurrentView}>
        <IconRefresh size={16} stroke={1.7} />
      </IconButton>
      {#if paidPlan}
        <Button class="tm-page-new-address" disabled={busy} on:click={createAddress}>
          <IconPlus size={16} stroke={1.9} />
          <span class="tm-full-label">New address</span><span class="tm-short-label">New</span>
        </Button>
      {:else}
        <Button class="tm-page-new-address" on:click={openUpgrade}>
          <IconPlus size={16} stroke={1.9} />
          <span class="tm-full-label">Upgrade to Premium</span><span class="tm-short-label">Upgrade</span>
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

  <div class="tm-workspace">
    <aside
      class="tm-address-pane"
      class:tm-medium-hidden={Boolean(selectedMessage)}
      class:tm-mobile-hidden={mobileView !== 'mailboxes'}
      aria-label="Mailboxes"
    >
      <div class="tm-pane-heading">
        <h2>Mailboxes</h2>
        <span>{mailboxes.length}</span>
      </div>
      <ul class="tm-address-list">
        {#each mailboxes as box (box.address)}
          {@const parts = splitAddress(box.address)}
          {@const active = box.address === mailbox?.address}
          {@const count = Number(box.messageCount || 0)}
          <li>
            <div class="tm-address" class:active>
              <button type="button" class="tm-address-main" on:click={() => selectMailbox(box.address)}>
                <span class="tm-mailbox-avatar" aria-hidden="true">{(parts.local || 'M').slice(0, 1).toUpperCase()}</span>
                <span class="tm-address-copy">
                  <span class="tm-address-local">
                    {#if box.pinned}
                      <span class="tm-address-pin" title="Pinned"><IconPinnedFilled size={11} /></span>
                    {/if}
                    {parts.local}
                  </span>
                  <span class="tm-address-domain">{parts.domain}</span>
                  <span class="tm-address-meta">
                    {#if box.kept}
                      <Badge tone="ok" class="!h-4 !min-w-0 !px-1.5 !text-[10px]">Permanent</Badge>
                    {:else}
                      <Badge class="!h-4 !min-w-0 !px-1.5 !text-[10px]">Temp</Badge>
                    {/if}
                    <span class="tm-address-count">{messageCountLabel(count)}</span>
                    {#if box.unreadCount}
                      <span class="tm-nav-badge">{box.unreadCount > 99 ? '99+' : box.unreadCount}</span>
                    {/if}
                    {#if box.latestCode}
                      <span class="tm-address-code">Code {box.latestCode}</span>
                    {/if}
                  </span>
                </span>
              </button>
              <div class="tm-address-action" class:active={active}>
                <CopyButton value={box.address} label="Copy address" />
                {#if active}
                  {#if paidPlan}
                    <button
                      type="button"
                      class="tm-address-icon-action"
                      aria-pressed={Boolean(box.pinned)}
                      aria-label={box.pinned ? `Unpin mailbox ${box.address}` : `Pin mailbox ${box.address} to the top`}
                      title={box.pinned ? 'Unpin' : 'Pin to top'}
                      disabled={busy}
                      on:click={() => togglePin(box)}
                    >
                      {#if box.pinned}
                        <IconPinnedOff size={15} stroke={1.7} />
                      {:else}
                        <IconPinned size={15} stroke={1.7} />
                      {/if}
                    </button>
                  {/if}
                  {#if !box.kept}
                    <button type="button" class="tm-address-icon-action" aria-label={`Keep mailbox ${box.address} permanently`} title="Keep permanently" disabled={busy} on:click={keepCurrent}>
                      <IconBookmark size={15} stroke={1.7} />
                    </button>
                  {/if}
                  <button type="button" class="tm-address-icon-action remove" aria-label={`Remove mailbox ${box.address}`} title="Remove mailbox" disabled={busy} on:click={requestMailboxRemoval}>
                    <IconTrash size={15} stroke={1.7} />
                  </button>
                {/if}
              </div>
            </div>
          </li>
        {/each}
      </ul>
    </aside>

    <section
      class="tm-inbox-pane"
      class:tm-medium-hidden={Boolean(selectedMessage)}
      class:tm-mobile-hidden={mobileView !== 'inbox'}
      aria-label={mailView === 'sent' ? 'Sent messages' : 'Inbox'}
    >
      <div class="tm-inbox-toolbar">
        <div class="tm-inbox-heading">
          <div class="tm-mobile-heading-controls">
            <IconButton label="Show mailboxes" class="md:hidden" on:click={showMailboxes}>
              <IconChevronLeft size={17} stroke={1.8} />
            </IconButton>
            <div class="min-w-0">
              <h2>{mailView === 'sent' ? 'Sent' : 'Inbox'}</h2>
              {#if !mailbox}<span>{paidPlan ? 'Choose or create an address' : 'Premium mailbox'}</span>{/if}
            </div>
          </div>
          {#if mailView === 'inbox' && unreadMessages}
            <Button variant="secondary" size="sm" on:click={markAllRead} disabled={busy}>Mark all read</Button>
          {/if}
        </div>
        {#if mailbox}
          <div class="tm-mail-view-tabs" role="group" aria-label="Mailbox view">
            <button type="button" aria-pressed={mailView === 'inbox'} class:active={mailView === 'inbox'} on:click={() => selectMailView('inbox')}>Inbox</button>
            <button type="button" aria-pressed={mailView === 'sent'} class:active={mailView === 'sent'} on:click={() => selectMailView('sent')}>Sent</button>
          </div>
        {/if}
        <div class="tm-inbox-controls">
          <div class="tm-search">
            <IconSearch size={16} stroke={1.7} aria-hidden="true" />
            <input aria-label={mailView === 'sent' ? 'Search sent messages' : 'Search inbox'} bind:value={messageQuery} placeholder={mailView === 'sent' ? 'Search sent' : 'Search inbox'} type="search" />
            {#if messageQuery}
              <IconButton label="Clear search" size="sm" on:click={() => (messageQuery = '')}>
                <IconX size={14} stroke={1.8} />
              </IconButton>
            {/if}
          </div>
          {#if mailView === 'inbox'}
            <div class="tm-filter-switch" role="group" aria-label="Filter messages">
              <button type="button" class:active={messageFilter === 'all'} aria-pressed={messageFilter === 'all'} on:click={() => (messageFilter = 'all')}>All</button>
              <button type="button" class:active={messageFilter === 'unread'} aria-pressed={messageFilter === 'unread'} on:click={() => (messageFilter = 'unread')}>Unread{#if unreadMessages}<span>{unreadMessages}</span>{/if}</button>
            </div>
          {/if}
        </div>
      </div>

      {#if mailbox}
        <div class="tm-message-list-scroll">
          {#if (busy && mailView === 'inbox' && !messages.length) || (sentBusy && mailView === 'sent' && !sentMessages.length)}
            <div class="grid gap-2 p-3">
              {#each Array(3) as _}
                <div
                  class="h-[68px] animate-pulse rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)]"
                ></div>
              {/each}
            </div>
          {:else if visibleMessages.length}
            <ul class="tm-message-list">
              {#each visibleMessages as message (message.id)}
                {@const recipient = firstRecipient(message.to)}
                {@const sender = mailView === 'sent' ? senderParts(recipient) : senderParts(message.from)}
                <li>
                  <button
                    type="button"
                    class="tm-message-row"
                    class:selected={selectedMessageId === message.id}
                    class:tm-message-unread={mailView === 'inbox' && message.unread}
                    on:click={() => openMessage(message)}
                  >
                    <span class="tm-sender-avatar" aria-hidden="true">{(sender.name || 'M').slice(0, 1).toUpperCase()}</span>
                    <span class="tm-message-copy">
                      <span class="tm-message-sender-line">
                        <span class="tm-message-sender">{mailView === 'sent' ? `To: ${message.to || 'Unknown recipient'}` : sender.name}</span>
                        <span class="tm-message-time">{formatTime(message.sentAt || message.receivedAt || message.date)}</span>
                      </span>
                      <span class="tm-message-subject">{message.subject || '(no subject)'}</span>
                      <span class="tm-message-preview">{message.preview || message.body || ''}</span>
                    </span>
                    {#if mailView === 'inbox' && message.unread}<span class="tm-unread-dot" aria-label="Unread"></span>{/if}
                  </button>
                </li>
              {/each}
            </ul>
            {#if mailView === 'sent' && sentHasMore}
              <div class="tm-load-older">
                <Button variant="secondary" size="sm" disabled={sentBusy} on:click={() => loadSentMessages(mailbox?.address, { append: true })}>
                  {sentBusy ? 'Loading…' : 'Load older sent messages'}
                </Button>
              </div>
            {/if}
          {:else if messageQuery || messageFilter === 'unread'}
            <EmptyState title="No matching messages" body="Try a different search or switch back to all messages.">
              <svelte:fragment slot="icon"><IconSearch size={19} stroke={1.6} /></svelte:fragment>
              {#if mailView === 'sent' && sentHasMore}
                <Button variant="secondary" size="sm" disabled={sentBusy} on:click={() => loadSentMessages(mailbox?.address, { append: true })}>Load older sent messages</Button>
              {/if}
              <Button variant="secondary" size="sm" on:click={() => { messageQuery = ''; messageFilter = 'all'; }}>Show all messages</Button>
            </EmptyState>
          {:else}
            <EmptyState
              title={mailView === 'sent' ? 'No sent messages yet' : 'No mail yet'}
              body={mailView === 'sent' ? 'Messages sent from this mailbox will appear here.' : 'Use this address for a signup or verification. New messages are checked automatically.'}
            >
              <svelte:fragment slot="icon"><IconMail size={20} stroke={1.6} /></svelte:fragment>
              {#if mailView === 'inbox'}<Button variant="secondary" on:click={() => refreshInbox()}>Check for mail</Button>{/if}
            </EmptyState>
          {/if}
        </div>
      {:else}
        <div class="tm-inbox-empty">
          <EmptyState
            title={paidPlan ? 'No temp addresses yet' : 'Private inboxes with Premium'}
            body={paidPlan
              ? 'Create an inbox and keep sign-up messages together with your vault.'
              : 'A private, vault-tied inbox for verification codes. You can still save any recovery email on an account.'}
          >
            <svelte:fragment slot="icon"><IconMail size={20} stroke={1.6} /></svelte:fragment>
            {#if paidPlan}
              <Button on:click={createAddress}><IconPlus size={16} stroke={1.9} />New address</Button>
            {:else}
              <Button on:click={openUpgrade}>Upgrade to Premium</Button>
            {/if}
          </EmptyState>
        </div>
      {/if}
    </section>

    <section
      class="tm-reader"
      class:tm-reader-open={Boolean(selectedMessage)}
      class:tm-mobile-hidden={mobileView !== 'message'}
      aria-label="Email reader"
    >
      {#if selectedMessage}
        <article class="tm-reader-article" transition:fly={{ y: 5, duration: 150, easing: cubicOut }}>
          <header class="tm-reader-toolbar">
            <div class="tm-reader-toolbar-start">
              <IconButton label={mailView === 'sent' ? 'Back to sent messages' : 'Back to inbox'} class="xl:hidden" on:click={returnToList}>
                <IconChevronLeft size={18} stroke={1.8} />
              </IconButton>
              <IconButton label={mailView === 'sent' ? 'Refresh sent messages' : 'Refresh inbox'} disabled={busy || sentBusy} on:click={() => mailView === 'sent' ? loadSentMessages(mailbox?.address) : refreshInbox()}>
                <IconRefresh size={16} stroke={1.7} />
              </IconButton>
            </div>
            <div class="flex shrink-0 items-center gap-1">
              {#if mailView === 'inbox'}
                <Button variant="ghost" size="sm" on:click={() => handleReply(selectedMessage)} title="Reply to this email">
                  <IconCornerUpLeft size={15} stroke={1.7} />
                  <span class="max-sm:hidden">Reply</span>
                </Button>
              {/if}
              <IconButton label={mailView === 'sent' ? 'Delete sent message' : 'Delete email'} size="sm" class="hover:!bg-[color-mix(in_oklab,var(--color-danger)_14%,transparent)] hover:!text-danger" on:click={() => requestDelete(selectedMessage)}>
                <IconTrash size={15} stroke={1.7} />
              </IconButton>
              <IconButton label="Close message" size="sm" class="hidden xl:inline-flex" on:click={returnToList}>
                <IconX size={15} stroke={1.7} />
              </IconButton>
            </div>
          </header>

          <div class="tm-reader-content">
            {#if mailView === 'sent'}
              <div class="tm-sent-heading">
                <span>Sent message</span>
                <span class:failed={selectedMessage.status === 'failed'}>{selectedMessage.status === 'failed' ? 'Failed' : 'Sent'}</span>
              </div>
            {/if}
            <div class="tm-reader-subject-row">
              <h2>{selectedMessage.subject || '(no subject)'}</h2>
              {#if mailView === 'inbox' && selectedMessage.unread}<span class="tm-reader-unread">Unread</span>{/if}
            </div>
            {#if mailView === 'sent'}
              <div class="tm-sent-metadata">
                <p><span>From</span><strong>{selectedMessage.from}</strong></p>
                <p><span>To</span><strong>{selectedMessage.to}</strong></p>
                {#if selectedMessage.cc}<p><span>Cc</span><strong>{selectedMessage.cc}</strong></p>{/if}
                {#if selectedMessage.bcc}<p><span>Bcc</span><strong>{selectedMessage.bcc}</strong></p>{/if}
                <p><span>Sent</span><strong>{formatDetailedDate(selectedMessage.sentAt)}</strong></p>
              </div>
              {#if selectedMessage.attachments?.length}
                <section class="tm-sent-attachments" aria-label="Sent attachments">
                  <span>Attachments</span>
                  {#each selectedMessage.attachments as file}
                    <span class="tm-sent-attachment" title={file.name}>{file.name} · {formatSize(file.size)}</span>
                  {/each}
                </section>
              {/if}
            {:else}
            <div class="tm-message-metadata">
              <span class="tm-sender-avatar" aria-hidden="true">{(selectedSender.name || 'M').slice(0, 1).toUpperCase()}</span>
              <div class="tm-metadata-details">
                <div class="tm-metadata-from">
                  <strong>{selectedSender.name}</strong>
                  {#if selectedSender.address}<span>&lt;{selectedSender.address}&gt;</span>{/if}
                  {#if selectedSender.address}<CopyButton value={selectedSender.address} label="Copy sender address" />{/if}
                </div>
                <p><span>To</span> {mailbox?.address || 'your inbox'}</p>
                <time datetime={selectedMessage.receivedAt || undefined}>{formatDetailedDate(selectedMessage.receivedAt || selectedMessage.date)}</time>
              </div>
            </div>

            {#if selectedMessage.code}
              <div class="tm-verification-code">
                <div class="tm-verification-code-copy">
                  <span>Verification code</span>
                  <strong>{String(selectedMessage.code)}</strong>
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
            {/if}

            <div class="tm-email-body">
              <TempMailHtmlBody html={selectedMessage.html || ''} text={selectedMessage.body || selectedMessage.preview || ''} />
            </div>
          </div>
        </article>
      {:else}
        <div class="tm-reader-empty">
          <div class="tm-reader-empty-inner">
            <span><IconMail size={19} stroke={1.6} /></span>
            <strong>Select a message</strong>
            <p>Choose an email from your {mailView === 'sent' ? 'sent messages' : 'inbox'} to read it here.</p>
          </div>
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
  open={newAddressOpen}
  title="New address"
  subtitle="Choose your own name, or leave it blank for a random one."
  width="max-w-md"
  dismissible={!busy}
  onclose={() => (newAddressOpen = false)}
>
  <label for="tm-new-address" class="mb-1.5 block text-[13px] font-medium text-ink">Address</label>
  <CustomAddressInput
    id="tm-new-address"
    optional
    placeholder="e.g. steam-main"
    {credentials}
    bind:value={newLocal}
    bind:status={newStatus}
    on:submit={submitNewAddress}
  />
  <div class="mt-3 grid gap-3 border-t border-[var(--color-line)] pt-3">
    <Toggle
      bind:checked={newKeep}
      label="Keep permanently"
      detail={newKeep ? 'Never expires. Keeps receiving codes and resets.' : 'Stops receiving 24 hours after you create it.'}
    />
    <Toggle bind:checked={newPinned} label="Pin to top" detail="Always listed first in your mailboxes." />
  </div>
  {#if newError}
    <p class="mt-3 rounded-[var(--radius-md)] bg-[color-mix(in_oklab,var(--color-danger)_10%,transparent)] px-3 py-2 text-[12px] text-danger" role="alert">
      {newError}
    </p>
  {/if}
  <svelte:fragment slot="footer">
    <div class="flex flex-wrap justify-end gap-2">
      <Button variant="secondary" size="sm" disabled={busy} onclick={() => (newAddressOpen = false)}>Cancel</Button>
      <Button size="sm" disabled={busy || newBlocked} onclick={submitNewAddress}>
        {busy ? 'Creating…' : newLocal ? 'Create address' : 'Create random address'}
      </Button>
    </div>
  </svelte:fragment>
</Modal>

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
  title={deleteTargetView === 'sent' ? 'Delete sent message?' : 'Delete this email?'}
  width="max-w-sm"
  onclose={() => (deleteTarget = null)}
>
  {#if deleteTarget}
    <p class="text-[14px] font-medium text-ink">“{deleteTarget.subject || '(no subject)'}”</p>
    <p class="mt-1 truncate text-[13px] text-mute">{deleteTargetView === 'sent' ? `To: ${deleteTarget.to || 'unknown'}` : `From: ${deleteTarget.from || 'unknown'}`}</p>
  {/if}
  <p class="mt-3 text-[13px] text-mute">{deleteTargetView === 'sent' ? 'This removes the message from your LoginScout sent history. It will not retract the email.' : 'This action cannot be undone.'}</p>
  {#if deleteFailed}
    <p class="mt-3 rounded-[var(--radius-md)] bg-[color-mix(in_oklab,var(--color-danger)_10%,transparent)] px-3 py-2 text-[12px] text-danger">
      Couldn't delete this email. Try again.
    </p>
  {/if}
  <svelte:fragment slot="footer">
    <div class="flex justify-end gap-2">
      <Button variant="secondary" onclick={() => (deleteTarget = null)}>Cancel</Button>
      <Button variant="danger" disabled={deleteBusy} onclick={confirmDelete}>
        {deleteBusy ? 'Deleting…' : deleteTargetView === 'sent' ? 'Delete from history' : 'Delete email'}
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
  on:sent={handleSent}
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
    grid-template-columns: minmax(0, 1fr) auto;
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
    gap: 1px;
    padding: 0 2px 0 0;
  }

  .tm-address-action :global(button),
  .tm-address-icon-action { display: inline-flex; width: 28px; height: 28px; flex: none; align-items: center; justify-content: center; border: 0; border-radius: 7px; background: transparent; color: var(--color-mute); transition: background-color 120ms ease, color 120ms ease; }
  .tm-address-action :global(button:hover),
  .tm-address-icon-action:hover { background: var(--color-paper-3); color: var(--color-ink); }
  .tm-address-icon-action.remove:hover { background: color-mix(in oklab, var(--color-danger) 10%, transparent); color: var(--color-danger); }
  .tm-address-icon-action:focus-visible { outline: 2px solid var(--color-focus); outline-offset: -1px; }
  .tm-address-icon-action:disabled { opacity: .4; }

  .tm-address.active .tm-address-local {
    font-weight: 750;
  }

  .tm-address-pin {
    display: inline-flex;
    margin-right: 3px;
    color: var(--color-accent);
    vertical-align: -1px;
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

  .tm-page-header {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 70px;
    border-bottom: 1px solid var(--color-line);
    background: var(--color-paper);
    padding: 11px 20px;
  }

  .tm-page-actions { display: flex; flex: none; align-items: center; gap: 8px; }
  :global(.tm-page-refresh-icon) { display: none; }
  .tm-short-label { display: none; }

  .tm-workspace {
    display: grid;
    flex: 1 1 auto;
    min-height: 0;
    grid-template-columns: minmax(220px, 250px) minmax(330px, 410px) minmax(0, 1fr);
    overflow: hidden;
    background: var(--color-paper);
  }

  .tm-address-pane, .tm-inbox-pane, .tm-reader {
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    background: var(--color-paper);
  }

  .tm-address-pane, .tm-inbox-pane { display: flex; flex-direction: column; border-right: 1px solid var(--color-line); }

  .tm-pane-heading {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 43px;
    border-bottom: 1px solid var(--color-line);
    padding: 0 13px;
  }

  .tm-pane-heading h2, .tm-inbox-heading h2 {
    overflow: hidden;
    margin: 0;
    color: var(--color-ink);
    font-size: 13px;
    font-weight: 650;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tm-pane-heading > span { color: var(--color-mute); font-size: 11px; font-variant-numeric: tabular-nums; }

  .tm-address-list {
    min-height: 0;
    flex: 1 1 auto;
    overflow: auto;
    padding: 6px;
    overscroll-behavior: contain;
  }

  .tm-address { border-radius: 8px; transition: background-color 120ms ease; }
  .tm-address.active { background: color-mix(in oklab, var(--color-accent) 8%, var(--color-paper-2)); }
  .tm-address-main { display: flex; align-items: flex-start; gap: 9px; min-height: 70px; padding: 9px 4px 8px 9px; }

  .tm-mailbox-avatar, .tm-sender-avatar {
    display: grid;
    flex: none;
    place-items: center;
    width: 30px;
    height: 30px;
    border: 1px solid color-mix(in oklab, var(--color-accent) 23%, var(--color-line));
    border-radius: 50%;
    background: color-mix(in oklab, var(--color-accent) 12%, var(--color-paper-2));
    color: var(--color-ink-2);
    font-size: 12px;
    font-weight: 650;
  }

  .tm-address-copy { display: grid; flex: 1 1 auto; gap: 1px; min-width: 0; }
  .tm-address-local { font-size: 12px; }
  .tm-address-domain { font-size: 10px; }
  .tm-address-meta { display: flex; align-items: center; gap: 5px; min-width: 0; margin-top: 4px; }
  .tm-address-count, .tm-address-code { font-size: 9px; }
  .tm-address-code { max-width: 62px; }
  .tm-address-action :global(button) { width: 28px; height: 28px; }

  .tm-inbox-toolbar { flex: none; border-bottom: 1px solid var(--color-line); background: var(--color-paper); }
  .tm-inbox-heading, .tm-mobile-heading-controls, .tm-inbox-controls { display: flex; align-items: center; justify-content: space-between; gap: 9px; min-width: 0; }
  .tm-inbox-heading { min-height: 43px; padding: 0 11px; }
  .tm-mobile-heading-controls > div { display: grid; min-width: 0; gap: 1px; }
  .tm-mobile-heading-controls > div > span { overflow: hidden; color: var(--color-mute); font-size: 9px; text-overflow: ellipsis; white-space: nowrap; }
  .tm-mail-view-tabs { display: flex; gap: 3px; width: max-content; max-width: calc(100% - 18px); margin: 0 9px 2px; padding: 3px; border: 1px solid var(--color-line); border-radius: 9px; background: var(--color-paper-2); }
  .tm-mail-view-tabs button { min-width: 64px; min-height: 28px; border: 0; border-radius: 6px; background: transparent; padding: 0 12px; color: var(--color-mute); font-size: 11px; font-weight: 550; transition: color 120ms ease, background-color 120ms ease, box-shadow 120ms ease; }
  .tm-mail-view-tabs button.active { background: var(--color-paper); color: var(--color-ink); box-shadow: 0 1px 3px rgba(0,0,0,.12); }
  .tm-mail-view-tabs button:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 1px; }
  .tm-inbox-controls { justify-content: flex-start; gap: 6px; min-height: 43px; padding: 4px 9px 7px; }

  .tm-search {
    display: flex;
    flex: 1 1 140px;
    align-items: center;
    gap: 6px;
    min-width: 0;
    height: 32px;
    border: 1px solid var(--color-line);
    border-radius: 8px;
    background: var(--color-paper-2);
    padding: 0 7px;
    color: var(--color-mute);
  }
  .tm-search:focus-within { border-color: var(--color-focus); outline: 2px solid color-mix(in oklab, var(--color-focus) 24%, transparent); outline-offset: 1px; }
  .tm-search input { width: 100%; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--color-ink); font-size: 11px; }
  .tm-search input::placeholder { color: var(--color-mute); opacity: 1; }

  .tm-filter-switch { display: flex; flex: none; align-items: center; gap: 2px; padding: 2px; border: 1px solid var(--color-line); border-radius: 8px; background: var(--color-paper-2); }
  .tm-filter-switch button { display: inline-flex; align-items: center; gap: 4px; min-height: 32px; border: 0; border-radius: 6px; background: transparent; padding: 0 7px; color: var(--color-mute); font-size: 10px; white-space: nowrap; }
  .tm-filter-switch button.active { background: var(--color-paper); color: var(--color-ink); box-shadow: 0 1px 3px rgba(0,0,0,.12); }
  .tm-filter-switch button span { color: var(--color-accent); font-variant-numeric: tabular-nums; }

  .tm-message-list-scroll { min-height: 0; flex: 1 1 auto; overflow-y: auto; overscroll-behavior: contain; }
  .tm-load-older { display: flex; justify-content: center; padding: 10px; }
  .tm-message-list { margin: 0; padding: 0; }
  .tm-message-list > li + li { border-top: 1px solid var(--color-line); }
  .tm-message-row { display: flex; width: 100%; min-width: 0; min-height: 70px; align-items: flex-start; gap: 8px; border: 0; border-radius: 0; background: var(--color-paper); padding: 9px 10px; text-align: left; transition: background-color 120ms ease; }
  .tm-message-row:hover { background: var(--color-paper-2); }
  .tm-message-row.selected { background: color-mix(in oklab, var(--color-accent) 10%, var(--color-paper)); box-shadow: inset 3px 0 var(--color-accent); }
  .tm-message-row.tm-message-unread { background: color-mix(in oklab, var(--color-accent) 4%, var(--color-paper)); }
  .tm-message-copy { display: grid; flex: 1 1 auto; gap: 2px; min-width: 0; }
  .tm-message-sender-line { display: flex; align-items: baseline; justify-content: space-between; gap: 7px; min-width: 0; }
  .tm-message-sender, .tm-message-subject, .tm-message-preview { display: block; overflow: hidden; min-width: 0; text-overflow: ellipsis; white-space: nowrap; }
  .tm-message-sender { color: var(--color-ink-2); font-size: 10px; font-weight: 550; }
  .tm-message-unread .tm-message-sender, .tm-message-unread .tm-message-subject { color: var(--color-ink); font-weight: 700; }
  .tm-message-time { flex: none; color: var(--color-mute); font-size: 9px; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .tm-message-subject { color: var(--color-ink-2); font-size: 10px; font-weight: 550; }
  .tm-message-preview { color: var(--color-mute); font-size: 9px; }

  .tm-reader { overflow: auto; overscroll-behavior: contain; background: var(--color-paper-2); }
  .tm-reader-article { min-height: 100%; background: var(--color-paper); }
  .tm-reader-toolbar { position: sticky; z-index: 2; top: 0; display: flex; align-items: center; justify-content: space-between; min-height: 42px; border-bottom: 1px solid var(--color-line); background: color-mix(in oklab, var(--color-paper) 94%, transparent); padding: 3px 11px; }
  .tm-reader-toolbar-start { display: flex; align-items: center; gap: 2px; }
  .tm-reader-content { width: min(100%, 900px); margin: 0 auto; padding: 20px clamp(16px, 2.7vw, 32px) 34px; }
  .tm-sent-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; color: var(--color-mute); font-size: 10px; font-weight: 600; }
  .tm-sent-heading > span:last-child { border: 1px solid color-mix(in oklab, var(--color-accent) 22%, var(--color-line)); border-radius: 999px; background: color-mix(in oklab, var(--color-accent) 7%, var(--color-paper)); padding: 2px 8px; color: var(--color-accent); }
  .tm-sent-heading > span.failed { border-color: color-mix(in oklab, var(--color-danger) 25%, var(--color-line)); background: color-mix(in oklab, var(--color-danger) 8%, var(--color-paper)); color: var(--color-danger); }
  .tm-sent-metadata { display: grid; gap: 5px; margin: 0 0 16px; }
  .tm-sent-metadata p { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 8px; margin: 0; font-size: 10px; }
  .tm-sent-metadata p > span { color: var(--color-mute); }
  .tm-sent-metadata strong { min-width: 0; color: var(--color-ink-2); font-weight: 500; overflow-wrap: anywhere; }
  .tm-sent-attachments { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 0 16px; color: var(--color-mute); font-size: 9px; }
  .tm-sent-attachment { max-width: 100%; overflow: hidden; border: 1px solid var(--color-line); border-radius: 7px; background: var(--color-paper-2); padding: 4px 7px; color: var(--color-ink-2); text-overflow: ellipsis; white-space: nowrap; }
  .tm-reader-subject-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 15px; }
  .tm-reader-subject-row h2 { min-width: 0; margin: 0; color: var(--color-ink); font-size: clamp(18px, 1.5vw, 22px); font-weight: 650; letter-spacing: -.025em; line-height: 1.28; overflow-wrap: anywhere; }
  .tm-reader-unread { flex: none; border-radius: 999px; background: color-mix(in oklab, var(--color-accent) 12%, var(--color-paper)); padding: 3px 8px; color: var(--color-accent); font-size: 10px; font-weight: 600; }
  .tm-message-metadata { display: flex; align-items: flex-start; gap: 9px; margin-bottom: 16px; }
  .tm-message-metadata .tm-sender-avatar { width: 32px; height: 32px; }
  .tm-metadata-details { display: grid; flex: 1 1 auto; gap: 2px; min-width: 0; padding-top: 1px; }
  .tm-metadata-from { display: flex; align-items: center; gap: 5px; min-width: 0; color: var(--color-ink); font-size: 11px; }
  .tm-metadata-from strong, .tm-metadata-from > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tm-metadata-from > span { color: var(--color-mute); font-size: 10px; }
  .tm-metadata-from :global(button) { flex: none; width: 25px; height: 25px; }
  .tm-metadata-details p, .tm-metadata-details time { margin: 0; color: var(--color-mute); font-size: 9px; }
  .tm-metadata-details p span { color: var(--color-mute-2); }

  .tm-verification-code { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; border: 1px solid color-mix(in oklab, var(--color-accent) 34%, var(--color-line)); border-radius: 9px; background: color-mix(in oklab, var(--color-accent) 6%, var(--color-paper)); padding: 10px 13px; }
  .tm-verification-code-copy { display: grid; gap: 2px; min-width: 0; }
  .tm-verification-code-copy span { color: var(--color-mute); font-size: 10px; font-weight: 550; }
  .tm-verification-code-copy strong { color: var(--color-ink); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 20px; font-weight: 700; letter-spacing: .12em; overflow-wrap: anywhere; }
  .tm-email-body { min-width: 0; overflow: hidden; border: 1px solid var(--color-line); border-radius: 9px; background: var(--color-paper); }
  .tm-inbox-empty, .tm-reader-empty { display: grid; min-height: 210px; flex: 1 1 auto; place-items: center; padding: 18px; color: var(--color-mute); text-align: center; }
  .tm-reader-empty-inner { display: grid; max-width: 270px; justify-items: center; gap: 8px; }
  .tm-reader-empty-inner > span { display: grid; width: 38px; height: 38px; place-items: center; border-radius: 50%; background: var(--color-paper-2); color: var(--color-mute); }
  .tm-reader-empty-inner strong { color: var(--color-ink-2); font-size: 13px; }
  .tm-reader-empty-inner p { margin: 0; font-size: 11px; line-height: 1.5; }
  .tm-address:focus-within, .tm-message-row:focus-visible, .tm-filter-switch button:focus-visible { outline: 2px solid var(--color-focus); outline-offset: -2px; }

  @media (min-width: 1600px) {
    .tm-workspace { grid-template-columns: minmax(240px, 270px) minmax(370px, 430px) minmax(0, 1fr); }
  }

  @media (max-width: 1199px) {
    .tm-workspace { grid-template-columns: minmax(220px, 250px) minmax(0, 1fr); }
    .tm-medium-hidden { display: none !important; }
    .tm-reader:not(.tm-reader-open) { display: none; }
    .tm-workspace:has(.tm-reader.tm-reader-open) { grid-template-columns: minmax(0, 1fr); }
    .tm-inbox-pane { border-right: 0; }
  }

  @media (max-width: 767px) {
    .tm-page-header { min-height: 64px; gap: 8px; padding: 9px 12px; }
    .tm-page-header h1 { font-size: 18px; }
    .tm-page-header p { font-size: 11px; }
    .tm-page-actions { gap: 5px; }
    .tm-page-actions :global(button) { min-height: 34px; padding-inline: 9px; }
    :global(.tm-page-refresh) { display: none !important; }
    :global(.tm-page-refresh-icon) { display: inline-flex !important; width: 34px !important; height: 34px !important; }
    .tm-full-label { display: none; }
    .tm-short-label { display: inline; }
    .tm-workspace { position: relative; grid-template-columns: minmax(0, 1fr); }
    .tm-address-pane, .tm-inbox-pane, .tm-reader { grid-area: 1 / 1; width: 100%; height: 100%; border-right: 0; }
    .tm-mobile-hidden { display: none !important; }
    .tm-address-list { padding: 7px 9px; }
    .tm-address-main { min-height: 64px; align-items: center; padding-block: 7px; }
    .tm-inbox-heading { min-height: 48px; }
    .tm-inbox-controls { gap: 6px; }
    .tm-search { flex-basis: 120px; }
    .tm-message-row { min-height: 68px; padding-inline: 12px; }
    .tm-reader-content { padding: 16px 13px calc(22px + env(safe-area-inset-bottom)); }
    .tm-reader-subject-row h2 { font-size: 19px; }
    .tm-message-metadata { margin-bottom: 13px; }
    .tm-inbox-empty, .tm-reader-empty { min-height: 230px; }
  }

  @media (max-width: 380px) {
    .tm-page-header { padding-inline: 9px; }
    .tm-page-header p { max-width: 190px; }
    .tm-page-actions :global(button) { font-size: 11px; }
    .tm-inbox-controls { flex-wrap: wrap; }
    .tm-search { flex-basis: 100%; }
    .tm-filter-switch { margin-left: auto; }
  }

  @media (prefers-reduced-motion: reduce) {
    .tm-address, .tm-message-row, article { transition: none !important; }
  }
</style>
