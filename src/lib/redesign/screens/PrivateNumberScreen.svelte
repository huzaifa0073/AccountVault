<script>
  import { onDestroy, onMount } from 'svelte';
  import { getVaultContext } from '$lib/vault-context.js';
  import { NUMBER_POLL_MS, startVisiblePoll } from '$lib/visible-poll.js';
  import AppShell from '../components/AppShell.svelte';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import CopyButton from '../components/CopyButton.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Input from '../components/Input.svelte';
  import Label from '../components/Label.svelte';
  import Modal from '../components/Modal.svelte';
  import Toast from '../components/Toast.svelte';
  import { copyText } from '../components/copy-text.js';
  import ImportVaultDialog from '../panels/ImportVaultDialog.svelte';
  import PaywallDialog from '../panels/PaywallDialog.svelte';
  import { appNav, categoryGroups, platformGroups } from '../nav.js';
  import { formatMoney, PRIVATE_NUMBER_MONTHLY_PRICE } from '../pricing.js';
  import { classifyDestination } from '$lib/phone-destination.js';
  import { connectPrivateNumberVoice } from '$lib/private-number-voice.js';
  import { androidApp, androidAppHeaders } from '../../../app/android-app-mode.js';
  import {
    IconAlertTriangle,
    IconArrowLeft,
    IconBackspace,
    IconCheck,
    IconCopy,
    IconDeviceMobile,
    IconMessage,
    IconMicrophone,
    IconMicrophoneOff,
    IconPhone,
    IconPhoneCall,
    IconPhoneIncoming,
    IconPhoneOff,
    IconRefresh,
    IconSearch,
    IconSend,
    IconTrash
  } from '../icons.js';

  const POLL_MS = NUMBER_POLL_MS;
  const PURCHASE_CHECKS = 8;

  const vault = getVaultContext();
  const { state } = vault;

  let sidebarOpen = false;
  let paywallOpen = false;
  let importOpen = false;
  let toast = '';
  let loading = true;
  let loadError = '';
  /** @type {null | { configured: boolean, access: any, line: any, unread: number }} */
  let profile = null;
  /** @type {any[]} */
  let messages = [];
  let areaCode = '';
  let searching = false;
  let searched = false;
  let searchError = '';
  /** @type {{ phoneNumber: string, locality?: string, region?: string }[]} */
  let numbers = [];
  let claimingNumber = '';
  let checkoutBusy = false;
  let checkoutError = '';
  let portalBusy = false;
  let releaseOpen = false;
  let releaseConfirm = '';
  let releaseBusy = false;
  let releaseError = '';
  let copied = false;
  let purchaseChecksLeft = 0;
  let pollTimer;
  let pollBusy = false;
  let copyTimer;
  let toastTimer;
  let purchaseTimer;
  /** @type {'texts' | 'calls'} */
  let tab = 'texts';
  /** @type {any[]} */
  let threads = [];
  /** @type {string} */
  let activePeer = '';
  let composeTo = '';
  let composeText = '';
  let sending = false;
  let sendError = '';
  /** @type {any[]} */
  let calls = [];
  let dialInput = '';
  let dialing = false;
  let dialError = '';
  /** @type {null | { from: string, fromDisplay: string }} */
  let incoming = null;
  let onCall = false;
  let muted = false;
  let voiceHint = '';
  let optedOut = false;
  /** @type {any} */
  let voiceClient = null;
  /** @type {HTMLAudioElement | null} */
  let remoteAudio = null;

  $: snap = $state ?? {};
  $: vaultAccounts = snap.accounts ?? [];
  $: nav = appNav(vaultAccounts);
  $: accountCount = vaultAccounts.length;
  $: accountLimit = Number.isFinite(snap.accountLimit) ? snap.accountLimit : 100;
  $: planName = snap.currentPlan?.name || 'Free';
  $: userName = snap.currentProfileName || 'Vault';
  $: userAvatar = snap.currentProfileAvatar || '';
  $: credentials = snap.mailCredentials || { username: '', authHash: '' };
  $: if (snap.upgradeOpen) paywallOpen = true;
  $: access = profile?.access || null;
  $: line = profile?.line || null;
  $: lineState = line?.state || 'none';
  $: priceLabel = formatMoney(PRIVATE_NUMBER_MONTHLY_PRICE);
  $: releaseReady = Boolean(line) && lastTenDigits(releaseConfirm) === lastTenDigits(line?.phoneNumber);
  $: finishingPurchase = purchaseChecksLeft > 0 && !access?.entitled;
  $: usage = profile?.usage || null;
  $: voiceEnabled = profile?.voiceEnabled === true;
  $: limits = profile?.limits || null;
  $: threadMessages = activePeer ? messages : [];
  $: canSend = lineState === 'active' && Boolean(access?.entitled);

  onMount(() => {
    const params = new URLSearchParams(window.location.search);
    const billing = params.get('billing');
    if (billing) {
      params.delete('billing');
      const query = params.toString();
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
    }
    if (billing === 'success') purchaseChecksLeft = PURCHASE_CHECKS;
    if (billing === 'cancelled') flash('Checkout canceled. You weren’t charged.');

    void loadProfile().then(() => {
      if (purchaseChecksLeft > 0) schedulePurchaseCheck();
    });
    pollTimer = startVisiblePoll(() => {
      if (!line || pollBusy) return;
      pollBusy = true;
      const work =
        lineState === 'activating'
          ? loadProfile({ silent: true })
          : tab === 'calls'
            ? loadCalls({ silent: true })
            : activePeer
              ? loadThread(activePeer, { silent: true })
              : loadThreads({ silent: true });
      return Promise.resolve(work).finally(() => {
        pollBusy = false;
      });
    }, { intervalMs: POLL_MS });
  });

  onDestroy(() => {
    if (typeof pollTimer === 'function') pollTimer();
    else if (pollTimer) window.clearInterval(pollTimer);
    if (copyTimer) window.clearTimeout(copyTimer);
    if (toastTimer) window.clearTimeout(toastTimer);
    if (purchaseTimer) window.clearTimeout(purchaseTimer);
    voiceClient?.disconnect?.();
  });

  function flash(message) {
    toast = message;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => (toast = ''), 2400);
  }

  function lastTenDigits(value) {
    return String(value || '').replace(/\D/g, '').slice(-10);
  }

  function displayNumber(e164) {
    const digits = lastTenDigits(e164);
    if (digits.length !== 10) return String(e164 || '');
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  function formatDate(value) {
    const date = new Date(value || '');
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  }

  function formatTime(value) {
    const date = new Date(value || '');
    if (Number.isNaN(date.getTime())) return '';
    const sameDay = date.toDateString() === new Date().toDateString();
    return sameDay
      ? date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
      : date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  function stateBadge(value) {
    if (value === 'active') return { tone: 'ok', label: 'Active' };
    if (value === 'activating') return { tone: 'warn', label: 'Setting up' };
    if (value === 'lapsed') return { tone: 'danger', label: 'Ending' };
    return { tone: 'neutral', label: value };
  }

  async function api(action, payload = {}) {
    const response = await fetch('/api/phone/line', {
      method: 'POST',
      // The Android app marks its calls so the server refuses add-on checkout there.
      headers: { 'content-type': 'application/json', ...androidAppHeaders() },
      body: JSON.stringify({ action, ...credentials, ...payload })
    }).catch(() => {
      throw new Error('Couldn’t reach LoginScout. Check your connection and try again.');
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || 'Something went wrong. Try again.');
      error.code = data.code || '';
      throw error;
    }
    return data;
  }

  async function loadProfile({ silent = false } = {}) {
    if (!silent) loadError = '';
    try {
      const hadLine = Boolean(line);
      const wasActivating = lineState === 'activating';
      profile = await api('profile');
      if (profile.line) {
        if (!hadLine || wasActivating || !silent) {
          if (tab === 'calls') await loadCalls({ silent: true });
          else if (activePeer) await loadThread(activePeer, { silent: true });
          else await loadThreads({ silent: true });
        }
        if (wasActivating && profile.line.state === 'active') flash('Your number is ready');
        if (profile.voiceEnabled && profile.line?.state === 'active') void connectVoice();
      } else {
        messages = [];
        threads = [];
        calls = [];
        activePeer = '';
        voiceClient?.disconnect?.();
        voiceClient = null;
      }
    } catch (error) {
      if (!silent) loadError = error.message;
    } finally {
      loading = false;
    }
  }

  function schedulePurchaseCheck() {
    if (purchaseTimer) window.clearTimeout(purchaseTimer);
    if (purchaseChecksLeft <= 0 || access?.entitled) {
      purchaseChecksLeft = 0;
      return;
    }
    purchaseTimer = window.setTimeout(async () => {
      purchaseChecksLeft -= 1;
      await loadProfile({ silent: true });
      schedulePurchaseCheck();
    }, 2500);
  }

  async function loadThreads({ silent = false } = {}) {
    try {
      const data = await api('threads');
      const before = threads.length;
      threads = Array.isArray(data.threads) ? data.threads : [];
      if (profile && data.line) profile = { ...profile, line: data.line, usage: data.usage || profile.usage };
      if (!silent && before && threads.some((thread) => thread.unread > 0)) flash('New text received');
    } catch (error) {
      if (!silent) flash(error.message);
    }
  }

  async function loadThread(peer, { silent = false } = {}) {
    try {
      const data = await api('thread', { peer, markRead: !document.hidden });
      const before = new Set(messages.map((message) => message.id));
      messages = Array.isArray(data.messages) ? data.messages : [];
      optedOut = Boolean(data.optedOut);
      activePeer = data.peer || peer;
      if (profile && data.line) profile = { ...profile, line: data.line, unread: 0, usage: data.usage || profile.usage };
      const arrived = messages.some((message) => message.direction === 'inbound' && !before.has(message.id));
      if (arrived) flash('New text received');
    } catch (error) {
      if (!silent) flash(error.message);
    }
  }

  async function loadMessages({ silent = false } = {}) {
    if (activePeer) return loadThread(activePeer, { silent });
    return loadThreads({ silent });
  }

  async function loadCalls({ silent = false } = {}) {
    try {
      const data = await api('calls');
      calls = Array.isArray(data.calls) ? data.calls : [];
      if (profile) profile = { ...profile, voiceEnabled: data.voiceEnabled, usage: data.usage || profile.usage };
    } catch (error) {
      if (!silent) flash(error.message);
    }
  }

  async function sendText() {
    if (sending || !canSend) return;
    const dest = classifyDestination(activePeer || composeTo, { kind: 'sms' });
    const text = composeText;
    if (!dest.ok) {
      sendError = dest.message;
      return;
    }
    if (!String(text || '').trim()) {
      sendError = 'Enter a number and a message.';
      return;
    }
    sending = true;
    sendError = '';
    try {
      const data = await api('send', { to: dest.e164, text });
      composeText = '';
      composeTo = '';
      if (data.message?.peer) {
        activePeer = data.message.peer;
        messages = [...messages, data.message];
      }
      if (profile && data.usage) profile = { ...profile, usage: data.usage };
      await loadThread(activePeer || data.message?.peer, { silent: true });
      await loadThreads({ silent: true });
    } catch (error) {
      sendError = error.message;
    } finally {
      sending = false;
    }
  }

  async function startCall(number) {
    if (dialing || !canSend) return;
    const dest = classifyDestination(number || dialInput, { kind: 'call' });
    if (!dest.ok) {
      dialError = dest.message;
      return;
    }
    dialing = true;
    dialError = '';
    try {
      const data = await api('dial', { to: dest.e164 });
      onCall = true;
      incoming = null;
      flash(`Calling ${displayNumber(data.call?.peer || dest.e164)}…`);
      if (profile && data.usage) profile = { ...profile, usage: data.usage };
      await loadCalls({ silent: true });
      tab = 'calls';
    } catch (error) {
      dialError = error.message;
      onCall = false;
    } finally {
      dialing = false;
    }
  }

  async function connectVoice() {
    if (!voiceEnabled || voiceClient || !line) return;
    try {
      const data = await api('voiceToken');
      voiceClient = await connectPrivateNumberVoice({
        token: data.token,
        callerNumber: data.callerNumber || line.phoneNumber,
        remoteAudio,
        onIncoming(call, meta) {
          if (meta.autoAnswer) {
            onCall = true;
            incoming = null;
            return;
          }
          incoming = { from: meta.from, fromDisplay: displayNumber(meta.from) };
        },
        onUpdate(call) {
          if (call.state === 'active') {
            onCall = true;
            incoming = null;
          }
          if (call.state === 'hangup' || call.state === 'destroy') {
            onCall = false;
            incoming = null;
            muted = false;
            void loadCalls({ silent: true });
          }
        },
        onError(message) {
          voiceHint = message;
        }
      });
      if (voiceClient?.ready) voiceHint = '';
      else voiceHint = voiceHint || 'Calling is logged here. Open this page to ring in the browser.';
    } catch (error) {
      voiceHint = error.message;
    }
  }

  function answerIncoming() {
    voiceClient?.answer?.();
    onCall = true;
    incoming = null;
  }

  function declineIncoming() {
    voiceClient?.hangup?.();
    incoming = null;
    onCall = false;
  }

  function hangupCall() {
    voiceClient?.hangup?.();
    onCall = false;
    incoming = null;
    muted = false;
  }

  function toggleMute() {
    muted = !muted;
    if (muted) voiceClient?.mute?.();
    else voiceClient?.unmute?.();
  }

  function openThread(peer) {
    activePeer = peer;
    sendError = '';
    void loadThread(peer);
  }

  function closeThread() {
    activePeer = '';
    messages = [];
    optedOut = false;
    composeText = '';
    sendError = '';
    void loadThreads({ silent: true });
  }

  function pressDial(digit) {
    if (dialInput.replace(/\D/g, '').length >= 11) return;
    dialInput += digit;
  }

  function usageLabel() {
    if (!usage) return '';
    return `${usage.smsSent}/${usage.smsCap} texts · ${usage.callMinutes}/${usage.callMinutesCap} min this month`;
  }

  async function search() {
    if (searching) return;
    searching = true;
    searchError = '';
    try {
      const data = await api('search', { areaCode });
      numbers = Array.isArray(data.numbers) ? data.numbers : [];
      searched = true;
    } catch (error) {
      searchError = error.message;
    } finally {
      searching = false;
    }
  }

  async function claim(phoneNumber) {
    if (claimingNumber) return;
    claimingNumber = phoneNumber;
    searchError = '';
    try {
      const data = await api('claim', { phoneNumber });
      profile = { ...profile, line: data.line, unread: 0 };
      messages = [];
      threads = [];
      calls = [];
      activePeer = '';
      numbers = [];
      searched = false;
      flash(data.line?.state === 'active' ? 'Your number is ready' : 'Setting up your number…');
    } catch (error) {
      searchError = error.message;
      if (error.code === 'reserve_failed' || error.code === 'order_failed') {
        numbers = numbers.filter((row) => row.phoneNumber !== phoneNumber);
      }
    } finally {
      claimingNumber = '';
    }
  }

  async function startCheckout() {
    if (checkoutBusy) return;
    checkoutBusy = true;
    checkoutError = '';
    try {
      const data = await api('checkout');
      if (!data.url) throw new Error('Checkout is unavailable right now. Try again.');
      window.location.href = data.url;
    } catch (error) {
      checkoutError = error.message;
      checkoutBusy = false;
    }
  }

  async function openPortal() {
    if (portalBusy) return;
    portalBusy = true;
    try {
      const response = await fetch('/api/billing/portal', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...androidAppHeaders() },
        body: JSON.stringify({ ...credentials, returnTo: 'number' })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) throw new Error(data.error || 'Billing is unavailable right now.');
      window.location.href = data.url;
    } catch (error) {
      flash(error.message);
      portalBusy = false;
    }
  }

  async function copyNumber() {
    if (!line) return;
    const ok = await copyText(line.phoneNumber);
    if (!ok) {
      flash('Couldn’t copy. Select the number to copy it.');
      return;
    }
    copied = true;
    if (copyTimer) window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => (copied = false), 1500);
    flash('Number copied');
  }

  function openRelease() {
    releaseConfirm = '';
    releaseError = '';
    releaseOpen = true;
  }

  function closeRelease() {
    if (releaseBusy) return;
    releaseOpen = false;
  }

  async function release() {
    if (!releaseReady || releaseBusy) return;
    releaseBusy = true;
    releaseError = '';
    try {
      const data = await api('release', { confirm: releaseConfirm });
      profile = { ...profile, line: null, unread: 0, access: data.access || profile?.access };
      messages = [];
      threads = [];
      calls = [];
      activePeer = '';
      voiceClient?.disconnect?.();
      voiceClient = null;
      releaseOpen = false;
      flash('Number released');
    } catch (error) {
      releaseError = error.message;
    } finally {
      releaseBusy = false;
    }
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
    vault.openUpgrade();
    paywallOpen = true;
  }}
  on:lock={() => vault.lockVault()}
  on:export={() => vault.exportEncryptedBackup()}
  on:import={() => (importOpen = true)}
  on:signout={() => vault.signOutAccount()}
>
  <header class="number-header">
    <div><h1>My number</h1><p>A private US/Canada number that stays yours</p></div>
  </header>

  <div class="number-scroll" inert={sidebarOpen}>
    <div class="number-content">
      {#if loading}
        <p class="quiet" aria-live="polite">Loading your number…</p>
      {:else if loadError && !profile}
        <section class="panel">
          <p class="inline-error" role="alert">{loadError}</p>
          <Button variant="secondary" on:click={() => loadProfile()}><IconRefresh size={16} />Try again</Button>
        </section>
      {:else if profile && !profile.configured}
        <section class="panel intro">
          <span class="intro-icon"><IconDeviceMobile size={22} stroke={1.7} /></span>
          <h2>Private numbers are almost here</h2>
          <p>Soon you’ll be able to get a US/Canada number that stays yours, with texts and calls in LoginScout.</p>
        </section>
      {:else if line}
        {@const badge = stateBadge(lineState)}
        {#if incoming}
          <div class="incoming-banner" role="alertdialog" aria-label="Incoming call">
            <span class="incoming-icon"><IconPhoneIncoming size={20} stroke={1.7} /></span>
            <div>
              <strong>Incoming call</strong>
              <p>{incoming.fromDisplay || incoming.from}</p>
            </div>
            <Button size="sm" on:click={answerIncoming}>Answer</Button>
            <Button size="sm" variant="danger" on:click={declineIncoming}>Decline</Button>
          </div>
        {/if}
        {#if onCall && !incoming}
          <div class="incoming-banner on-call" role="status">
            <span class="incoming-icon"><IconPhoneCall size={20} stroke={1.7} /></span>
            <div><strong>On a call</strong><p>Stay on this page so the call doesn’t drop.</p></div>
            <Button size="sm" variant="secondary" on:click={toggleMute}>
              {#if muted}<IconMicrophoneOff size={16} />Unmute{:else}<IconMicrophone size={16} />Mute{/if}
            </Button>
            <Button size="sm" variant="danger" on:click={hangupCall}><IconPhoneOff size={16} />Hang up</Button>
          </div>
        {/if}

        <section class="panel" aria-label="Your private number">
          <div class="panel-eyebrow">
            <span><IconDeviceMobile size={16} stroke={1.7} />Your private number</span>
            <Badge tone={badge.tone}>{badge.label}</Badge>
          </div>
          <div class="phone-row">
            <h2>{line.display}</h2>
            <button class="copy-action" type="button" aria-label="Copy number" on:click={copyNumber}>
              {#if copied}<IconCheck size={18} />{:else}<IconCopy size={18} />{/if}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <p class="meta">Yours since {formatDate(line.createdAt)}{#if usage} · {usageLabel()}{/if}</p>
          <p class="notice warn emergency" role="note">
            <IconAlertTriangle size={18} stroke={1.8} />
            <span>Emergency calling is not supported. This number cannot call 911. Use your regular phone for emergencies. Texts and calls are US and Canada geographic numbers only. Caribbean NANP and toll-free (800, 888, …) are blocked.</span>
          </p>
          {#if lineState === 'activating'}
            <p class="notice"><span class="waiting-dot"></span>Setting up your number. This usually takes less than a minute.</p>
          {:else if lineState === 'lapsed' && $androidApp}
            <!-- Android app (Google Play): no Renew button. -->
            <div class="notice warn" role="status">
              <IconAlertTriangle size={18} stroke={1.8} />
              <p><strong>Your private number add-on has ended.</strong> This number will be released on {formatDate(line.releaseAfter)}. You can still receive texts until then.</p>
            </div>
          {:else if lineState === 'lapsed'}
            <div class="notice warn" role="status">
              <IconAlertTriangle size={18} stroke={1.8} />
              <p><strong>Your private number add-on has ended.</strong> This number will be released on {formatDate(line.releaseAfter)}. You can still receive texts until then. Renew to send and call.</p>
              <Button size="sm" disabled={checkoutBusy} on:click={startCheckout}>{checkoutBusy ? 'Opening…' : 'Renew'}</Button>
            </div>
            {#if checkoutError}<p class="inline-error" role="alert">{checkoutError}</p>{/if}
          {:else if access?.cancelAtPeriodEnd && access?.currentPeriodEnd && $androidApp}
            <p class="notice">Your add-on ends on {formatDate(access.currentPeriodEnd * 1000)}. The number is released {access.graceDays} days after that.</p>
          {:else if access?.cancelAtPeriodEnd && access?.currentPeriodEnd}
            <p class="notice">Your add-on ends on {formatDate(access.currentPeriodEnd * 1000)}. After that you have {access.graceDays} days to renew before the number is released.</p>
          {/if}
          {#if voiceHint}<p class="fine">{voiceHint}</p>{/if}
        </section>

        <div class="tabs" role="tablist" aria-label="Texts or calls">
          <button type="button" role="tab" aria-selected={tab === 'texts'} class:active={tab === 'texts'} on:click={() => (tab = 'texts')}>
            <IconMessage size={16} stroke={1.7} />Texts
          </button>
          <button type="button" role="tab" aria-selected={tab === 'calls'} class:active={tab === 'calls'} on:click={() => { tab = 'calls'; void loadCalls({ silent: true }); }}>
            <IconPhone size={16} stroke={1.7} />Calls
          </button>
        </div>

        {#if tab === 'texts'}
          <section class="panel" aria-label="Texts">
            {#if activePeer}
              <div class="section-heading">
                <button class="back-thread" type="button" on:click={closeThread}><IconArrowLeft size={16} />{displayNumber(activePeer)}</button>
                <Button variant="ghost" size="sm" on:click={() => loadThread(activePeer)}><IconRefresh size={16} stroke={1.7} />Refresh</Button>
              </div>
              {#if optedOut}
                <p class="notice warn" role="status">This number sent STOP. You can’t text them unless they send START.</p>
              {/if}
              {#if threadMessages.length}
                <ul class="thread">
                  {#each threadMessages as message (message.id)}
                    <li class:outbound={message.direction === 'outbound'} class:unread={message.unread}>
                      <div class="bubble">
                        {#if message.code}
                          <div class="code-row">
                            <span class="code">{message.code}</span>
                            <CopyButton value={message.code} label={`Copy code ${message.code}`} />
                          </div>
                        {/if}
                        <p>{message.text || (message.mediaCount ? 'Picture message. Pictures aren’t shown yet.' : 'Empty message.')}</p>
                        <time datetime={message.receivedAt}>{formatTime(message.receivedAt)}{#if message.direction === 'outbound' && message.status} · {message.status}{/if}</time>
                      </div>
                    </li>
                  {/each}
                </ul>
              {:else}
                <p class="quiet">No texts in this conversation yet.</p>
              {/if}
              <form class="compose" on:submit|preventDefault={sendText}>
                <Input bind:value={composeText} placeholder="Text a message" maxlength={1600} disabled={!canSend || optedOut} />
                <Button type="submit" disabled={sending || !canSend || optedOut}><IconSend size={16} />{sending ? 'Sending…' : 'Send'}</Button>
              </form>
              {#if sendError}<p class="inline-error" role="alert">{sendError}</p>{/if}
              {#if !canSend}<p class="fine">Sending is available while your add-on is active.</p>{/if}
            {:else}
              <div class="section-heading">
                <h2>Texts</h2>
                <Button variant="ghost" size="sm" on:click={() => loadThreads()}><IconRefresh size={16} stroke={1.7} />Refresh</Button>
              </div>
              <form class="compose new-thread" on:submit|preventDefault={() => {
                const dest = classifyDestination(composeTo, { kind: 'sms' });
                if (!dest.ok) { sendError = dest.message; return; }
                sendError = '';
                openThread(dest.e164);
              }}>
                <div class="to-field">
                  <Label forId="sms-to">To</Label>
                  <Input id="sms-to" type="tel" bind:value={composeTo} placeholder="US or Canadian number" autocomplete="off" />
                </div>
                <Button type="submit" variant="secondary" disabled={!composeTo}>Open</Button>
              </form>
              {#if sendError}<p class="inline-error" role="alert">{sendError}</p>{/if}
              {#if threads.length}
                <ul class="thread-list">
                  {#each threads as thread (thread.peer)}
                    <li>
                      <button type="button" class="thread-row" class:unread={thread.unread > 0} on:click={() => openThread(thread.peer)}>
                        <strong>{thread.peerDisplay}</strong>
                        <span>{thread.lastMessage?.text || 'Conversation'}</span>
                        <time datetime={thread.lastAt}>{formatTime(thread.lastAt)}</time>
                      </button>
                    </li>
                  {/each}
                </ul>
              {:else}
                <div class="empty-inbox">
                  <IconMessage size={20} stroke={1.6} />
                  <p>No texts yet. Give this number out, or send the first message.</p>
                </div>
              {/if}
            {/if}
          </section>
        {:else}
          <section class="panel" aria-label="Calls">
            <div class="section-heading"><h2>Dialer</h2></div>
            {#if !voiceEnabled}
              <p class="notice">Voice calling isn’t turned on for this project yet. Texts still work.</p>
            {/if}
            <p class="dial-display">{dialInput ? displayNumber(dialInput) : 'Enter a number'}</p>
            <div class="dial-pad" aria-label="Dial pad">
              {#each ['1','2','3','4','5','6','7','8','9','*','0','#'] as digit}
                <button type="button" class="dial-key" on:click={() => pressDial(digit)}>{digit}</button>
              {/each}
            </div>
            <div class="dial-actions">
              <Button variant="ghost" on:click={() => (dialInput = dialInput.slice(0, -1))} disabled={!dialInput}><IconBackspace size={16} />Delete</Button>
              <Button disabled={dialing || !canSend || !voiceEnabled} on:click={() => startCall()}><IconPhoneCall size={16} />{dialing ? 'Calling…' : 'Call'}</Button>
            </div>
            {#if dialError}<p class="inline-error" role="alert">{dialError}</p>{/if}
            {#if !canSend}<p class="fine">Calling is available while your add-on is active.</p>{/if}

            <div class="section-heading call-log-heading"><h2>Recent calls</h2></div>
            {#if calls.length}
              <ul class="call-log">
                {#each calls as call (call.id)}
                  <li>
                    <span class="call-dir">{call.direction === 'inbound' ? 'Incoming' : 'Outgoing'}</span>
                    <strong>{call.peerDisplay || call.peer}</strong>
                    <span class="call-status">{call.status}{#if call.durationSeconds} · {Math.max(1, Math.round(call.durationSeconds / 60))} min{/if}</span>
                    <time datetime={call.startedAt}>{formatTime(call.startedAt)}</time>
                  </li>
                {/each}
              </ul>
            {:else}
              <p class="quiet">No calls yet. Incoming calls ring here when LoginScout is open. Missed calls show up in this list.</p>
            {/if}
          </section>
        {/if}

        <section class="panel" aria-label="Manage your number">
          <div class="section-heading"><h2>Manage</h2></div>
          <div class="manage-row">
            {#if access?.subscribed && !$androidApp}
              <Button variant="secondary" disabled={portalBusy} on:click={openPortal}>{portalBusy ? 'Opening…' : 'Manage billing'}</Button>
            {/if}
            <Button variant="ghost" on:click={openRelease}><IconTrash size={16} stroke={1.7} />Release number</Button>
          </div>
          <p class="fine">Releasing gives the number back right away and deletes its texts and calls. You can’t get it back. Releasing doesn’t cancel your add-on{#if $androidApp}.{:else}; do that in billing.{/if}</p>
        </section>
      {:else if access?.entitled}
        <section class="panel" aria-label="Choose your number">
          <h2 class="panel-title">Choose your number</h2>
          <p class="lead">Enter an area code, or leave it empty to see numbers from anywhere in the US and Canada.</p>
          <form class="search-row" on:submit|preventDefault={search}>
            <div class="area-field">
              <Label forId="area-code">Area code</Label>
              <Input id="area-code" type="tel" bind:value={areaCode} placeholder="e.g. 415" maxlength={3} autocomplete="off" />
            </div>
            <Button type="submit" disabled={searching}><IconSearch size={16} stroke={1.7} />{searching ? 'Searching…' : 'Search'}</Button>
          </form>
          {#if searchError}<p class="inline-error" role="alert">{searchError}</p>{/if}
          {#if numbers.length}
            <ul class="number-list">
              {#each numbers as option (option.phoneNumber)}
                <li>
                  <span class="option-identity">
                    <strong>{displayNumber(option.phoneNumber)}</strong>
                    {#if option.locality || option.region}<span>{[option.locality, option.region].filter(Boolean).join(', ')}</span>{/if}
                  </span>
                  <Button size="sm" variant="secondary" disabled={Boolean(claimingNumber)} on:click={() => claim(option.phoneNumber)}>
                    {claimingNumber === option.phoneNumber ? 'Setting up…' : 'Choose'}
                  </Button>
                </li>
              {/each}
            </ul>
          {:else if searched && !searching}
            <p class="quiet">No numbers are available in that area code right now. Try a nearby one.</p>
          {/if}
          <p class="fine">You can choose {access.claimsLeft} more {access.claimsLeft === 1 ? 'number' : 'numbers'} in the next 30 days.</p>
        </section>
      {:else if $androidApp}
        <!-- Android app (Google Play): no price or checkout. Lines bought before show above. -->
        <section class="panel intro" aria-label="Private number">
          <span class="intro-icon"><IconDeviceMobile size={22} stroke={1.7} /></span>
          <h2>Private number</h2>
          <p>A private number is a LoginScout add-on. When your account has one, its texts and calls show here.</p>
        </section>
      {:else}
        <section class="panel intro" aria-label="Get a private number">
          <span class="intro-icon"><IconDeviceMobile size={22} stroke={1.7} /></span>
          <p class="eyebrow">Add-on · works with any plan</p>
          <h2>Get a private number</h2>
          <p class="price"><strong>{priceLabel}</strong>/month · Cancel anytime</p>
          <ul class="benefits">
            <li><IconCheck size={16} stroke={2} />A real US/Canada number that stays yours while you’re subscribed</li>
            <li><IconCheck size={16} stroke={2} />Send and receive texts in a conversation view here</li>
            <li><IconCheck size={16} stroke={2} />Make and receive calls in the browser when LoginScout is open</li>
            <li><IconCheck size={16} stroke={2} />Your real number stays private</li>
          </ul>
          {#if finishingPurchase}
            <p class="notice"><span class="waiting-dot"></span>Finishing your purchase…</p>
          {:else}
            <Button disabled={checkoutBusy} on:click={startCheckout}>{checkoutBusy ? 'Opening checkout…' : `Get my number · ${priceLabel}/mo`}</Button>
          {/if}
          {#if checkoutError}<p class="inline-error" role="alert">{checkoutError}</p>{/if}
          <p class="fine">US and Canada geographic numbers only. Emergency calling (911) is not supported. Toll-free (800, 888, and similar) is blocked on outbound texts and calls. Monthly limits apply (about {limits?.smsCap || 100} outbound texts and {limits?.callMinutesCap || 60} call minutes). Some apps don’t accept internet-based numbers; for those, use a <a href="/app/burner">burner number</a>.</p>
        </section>
      {/if}
    </div>
  </div>
</AppShell>

<Modal open={releaseOpen} title="Release this number?" subtitle="This can’t be undone." on:close={closeRelease}>
  <p class="modal-copy">Your texts will be deleted and the number goes back to the carrier. Someone else may get it later.</p>
  <Label forId="release-confirm">Type {line?.display || 'your number'} to confirm</Label>
  <Input id="release-confirm" type="tel" bind:value={releaseConfirm} placeholder={line?.display || ''} autocomplete="off" />
  {#if releaseError}<p class="inline-error" role="alert">{releaseError}</p>{/if}
  <svelte:fragment slot="footer">
    <div class="modal-actions">
      <Button variant="ghost" disabled={releaseBusy} on:click={closeRelease}>Keep number</Button>
      <Button variant="danger" disabled={!releaseReady || releaseBusy} on:click={release}>{releaseBusy ? 'Releasing…' : 'Release number'}</Button>
    </div>
  </svelte:fragment>
</Modal>

<PaywallDialog
  bind:open={paywallOpen}
  reason="Upgrade to Premium for more accounts, a private temp mailbox and burner numbers."
  busy={snap.billingBusy}
  message={snap.billingMessage}
  on:close={() => {
    paywallOpen = false;
    vault.closeUpgrade();
  }}
  on:checkout={(e) => vault.beginCheckout('premium', e.detail)}
/>
<ImportVaultDialog bind:open={importOpen} />
<Toast message={toast} />
<audio bind:this={remoteAudio} autoplay playsinline class="remote-audio"></audio>

<style>
  .number-header { display:flex; align-items:center; gap:12px; padding:20px 24px 12px; flex-shrink:0; }
  h1 { font-size:22px; font-weight:650; letter-spacing:-.035em; color:var(--color-ink); }
  .number-header p { font-size:13px; color:var(--color-mute); margin-top:3px; }
  .number-scroll { flex:1; min-height:0; overflow:auto; overscroll-behavior:contain; }
  .number-content { max-width:760px; margin:auto; padding:8px 24px calc(88px + env(safe-area-inset-bottom)); display:grid; gap:16px; }
  .panel { min-width:0; border:1px solid var(--color-line); border-radius:var(--radius-lg); background:var(--color-paper); padding:20px; }
  .panel-eyebrow { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; }
  .panel-eyebrow > span, .eyebrow { display:flex; align-items:center; gap:7px; color:var(--color-mute); font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.08em; }
  .phone-row { display:flex; flex-wrap:wrap; align-items:center; gap:8px 16px; margin-top:18px; }
  .phone-row h2 { font-size:clamp(24px,3vw,34px); font-weight:650; line-height:1.25; letter-spacing:-.04em; font-variant-numeric:tabular-nums; color:var(--color-ink); overflow-wrap:anywhere; }
  .copy-action { display:flex; align-items:center; justify-content:center; gap:6px; min-height:44px; padding:8px 10px; border-radius:var(--radius-sm); color:var(--color-mute); font-size:12px; }
  .copy-action:hover { background:var(--color-paper-2); color:var(--color-ink); }
  .meta { color:var(--color-mute); font-size:13px; margin-top:6px; }
  .notice { display:flex; align-items:center; gap:10px; margin-top:16px; padding:12px 14px; border-radius:var(--radius-md); background:var(--color-paper-2); border:1px solid var(--color-line); font-size:13px; line-height:1.55; color:var(--color-ink); }
  .notice.warn { align-items:flex-start; flex-wrap:wrap; border-color:color-mix(in oklab,var(--color-danger) 30%,var(--color-line)); }
  .notice.warn :global(svg) { color:var(--color-danger); flex-shrink:0; margin-top:2px; }
  .notice.warn p { flex:1; min-width:200px; }
  .waiting-dot { width:8px; height:8px; border-radius:50%; background:var(--color-warn); flex-shrink:0; animation:pulse 1.4s ease-in-out infinite; }
  @keyframes pulse { 50% { opacity:.35; } }
  .section-heading { display:flex; align-items:center; justify-content:space-between; gap:10px; }
  .section-heading h2, .panel-title { font-size:15px; font-weight:600; color:var(--color-ink); }
  .code-row { display:flex; align-items:center; gap:6px; margin-top:8px; }
  .code { font-family:var(--font-mono,monospace); font-size:22px; font-weight:600; letter-spacing:.1em; color:var(--color-ink); }
  .empty-inbox { display:flex; align-items:flex-start; gap:10px; padding:18px 0 4px; color:var(--color-mute); font-size:13px; line-height:1.6; }
  .empty-inbox :global(svg) { flex-shrink:0; margin-top:1px; }
  .manage-row { display:flex; flex-wrap:wrap; gap:8px; margin-top:14px; }
  .fine { font-size:12px; line-height:1.6; color:var(--color-mute); margin-top:14px; }
  .fine a { color:var(--color-ink); text-decoration:underline; text-underline-offset:2px; }
  .lead { font-size:13px; line-height:1.6; color:var(--color-mute); margin-top:6px; }
  .search-row { display:flex; align-items:flex-end; gap:10px; margin-top:18px; }
  .area-field { width:160px; }
  .number-list { list-style:none; padding:0; margin:14px 0 0; }
  .number-list li { display:flex; align-items:center; justify-content:space-between; gap:12px; min-height:60px; padding:8px 0; border-top:1px solid var(--color-line); }
  .option-identity { display:grid; gap:2px; min-width:0; }
  .option-identity strong { font-size:15px; font-weight:600; color:var(--color-ink); font-variant-numeric:tabular-nums; }
  .option-identity span { font-size:12px; color:var(--color-mute); }
  .intro { display:grid; justify-items:start; gap:10px; padding:28px; }
  .intro h2 { font-size:22px; font-weight:650; letter-spacing:-.03em; color:var(--color-ink); }
  .intro > p:not(.eyebrow):not(.fine):not(.notice):not(.inline-error) { font-size:14px; line-height:1.6; color:var(--color-mute); }
  .intro-icon { display:grid; place-items:center; width:44px; height:44px; border-radius:var(--radius-md); background:var(--color-paper-2); border:1px solid var(--color-line); color:var(--color-ink); }
  .price strong { font-size:20px; font-weight:650; color:var(--color-ink); }
  .benefits { list-style:none; padding:0; margin:4px 0 8px; display:grid; gap:8px; }
  .benefits li { display:flex; align-items:flex-start; gap:8px; font-size:14px; line-height:1.5; color:var(--color-ink); }
  .benefits :global(svg) { color:var(--color-ok); flex-shrink:0; margin-top:3px; }
  .quiet { font-size:13px; color:var(--color-mute); padding:14px 0 0; }
  .inline-error { color:var(--color-danger); font-size:13px; margin:12px 0; }
  .modal-copy { font-size:13px; line-height:1.6; color:var(--color-mute); margin-bottom:14px; }
  .modal-actions { display:flex; justify-content:flex-end; gap:8px; }
  .remote-audio { position:absolute; width:1px; height:1px; opacity:0; pointer-events:none; }
  .incoming-banner { display:flex; flex-wrap:wrap; align-items:center; gap:10px; padding:12px 14px; border-radius:var(--radius-lg); border:1px solid color-mix(in oklab,var(--color-ok) 40%,var(--color-line)); background:var(--color-paper); }
  .incoming-banner.on-call { border-color:color-mix(in oklab,var(--color-warn) 40%,var(--color-line)); }
  .incoming-icon { display:grid; place-items:center; width:36px; height:36px; border-radius:50%; background:var(--color-paper-2); }
  .incoming-banner strong { display:block; font-size:14px; }
  .incoming-banner p { font-size:13px; color:var(--color-mute); }
  .notice.emergency { margin-top:14px; align-items:flex-start; }
  .tabs { display:flex; gap:6px; padding:4px; border:1px solid var(--color-line); border-radius:999px; background:var(--color-paper); width:max-content; max-width:100%; }
  .tabs button { display:flex; align-items:center; gap:6px; min-height:40px; padding:0 16px; border-radius:999px; font-size:13px; font-weight:600; color:var(--color-mute); }
  .tabs button.active { background:var(--color-paper-2); color:var(--color-ink); }
  .back-thread { display:flex; align-items:center; gap:6px; font-size:15px; font-weight:600; color:var(--color-ink); }
  .thread { list-style:none; padding:12px 0 0; display:grid; gap:8px; }
  .thread li { display:flex; }
  .thread li.outbound { justify-content:flex-end; }
  .bubble { max-width:min(520px, 88%); padding:10px 12px; border-radius:16px; background:var(--color-paper-2); border:1px solid var(--color-line); }
  .thread li.outbound .bubble { background:color-mix(in oklab,var(--color-ok) 12%,var(--color-paper)); }
  .bubble p { font-size:14px; line-height:1.55; overflow-wrap:anywhere; white-space:pre-wrap; }
  .bubble time { display:block; margin-top:6px; font-size:11px; color:var(--color-mute); }
  .compose { display:flex; gap:8px; align-items:flex-end; margin-top:14px; }
  .compose :global(input) { flex:1; }
  .compose.new-thread { align-items:flex-end; }
  .to-field { flex:1; min-width:0; }
  .thread-list { list-style:none; padding:0; margin-top:8px; }
  .thread-row { display:grid; grid-template-columns:1fr auto; gap:2px 12px; width:100%; text-align:left; padding:12px 0; border-top:1px solid var(--color-line); }
  .thread-list li:first-child .thread-row { border-top:0; }
  .thread-row strong { font-size:14px; color:var(--color-ink); }
  .thread-row span { grid-column:1; font-size:13px; color:var(--color-mute); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .thread-row time { grid-column:2; grid-row:1; font-size:11px; color:var(--color-mute); }
  .thread-row.unread strong { font-weight:700; }
  .dial-display { font-size:28px; font-weight:650; letter-spacing:-.04em; font-variant-numeric:tabular-nums; text-align:center; margin:18px 0 12px; min-height:36px; color:var(--color-ink); }
  .dial-pad { display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; max-width:280px; margin:0 auto; }
  .dial-key { height:56px; border-radius:var(--radius-md); border:1px solid var(--color-line); background:var(--color-paper-2); font-size:20px; font-weight:600; }
  .dial-key:hover { background:var(--color-paper-3); }
  .dial-actions { display:flex; justify-content:center; gap:8px; margin-top:14px; }
  .call-log-heading { margin-top:22px; }
  .call-log { list-style:none; padding:0; margin-top:8px; }
  .call-log li { display:grid; grid-template-columns:auto 1fr auto; gap:2px 10px; padding:10px 0; border-top:1px solid var(--color-line); font-size:13px; }
  .call-log li:first-child { border-top:0; }
  .call-dir { color:var(--color-mute); font-size:11px; text-transform:uppercase; letter-spacing:.06em; }
  .call-log strong { grid-column:2; }
  .call-status { grid-column:2; color:var(--color-mute); }
  .call-log time { grid-column:3; grid-row:1 / span 2; color:var(--color-mute); font-size:11px; align-self:center; }
  button:focus-visible { outline:2px solid var(--color-focus); outline-offset:3px; }
  @media(max-width:639px) {
    .number-header { padding:14px 12px 8px; gap:8px; } h1 { font-size:19px; } .number-header p { font-size:11px; }
    .number-content { padding:4px 16px calc(22px + env(safe-area-inset-bottom)); gap:12px; }
    .panel { padding:16px; } .intro { padding:20px; }
    .phone-row { margin-top:14px; justify-content:space-between; } .phone-row h2 { font-size:25px; }
    .copy-action span { display:none; }
    .search-row { flex-wrap:wrap; } .area-field { flex:1; width:auto; }
    .tabs { width:100%; } .tabs button { flex:1; justify-content:center; }
    .compose { flex-wrap:wrap; } .compose :global(button) { width:100%; }
    .incoming-banner { align-items:flex-start; }
  }
  @media(prefers-reduced-motion:reduce) { .waiting-dot { animation:none; } }
</style>
