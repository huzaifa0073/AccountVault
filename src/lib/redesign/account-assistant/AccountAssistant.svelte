<script>
  import { onDestroy } from 'svelte';
  import { get } from 'svelte/store';
  import { getVaultContext } from '$lib/vault-context.js';
  import Button from '../components/Button.svelte';
  import IconButton from '../components/IconButton.svelte';
  import { IconSparkles, IconX } from '../icons.js';
  import AssistantDraftCard from './AssistantDraftCard.svelte';
  import AssistantSavedCard from './AssistantSavedCard.svelte';
  import AssistantWatchCard from './AssistantWatchCard.svelte';
  import { assistantPlanAccess } from './billing-gate.js';
  import {
    confirmSave,
    draftCanWatch,
    markSavedEntryVerified,
    offerBurner,
    prepareAssistantDraft,
    resolveAssistantIntent
  } from './client.js';
  import { COPY } from './copy.js';
  import { focusVaultAccount, markJustAdded } from './focus.js';
  import { keepInboxIfPaid, mintInboxIfPaid } from './mint.js';
  import { captureWatchBinding, startVerificationWatch } from './watch.js';
  import { openVerificationLink } from './verify-link.js';
  import { blankForm } from '../../../app/accounts.js';
  import { isAndroidApp } from '../../../app/android-app-mode.js';

  export let open = false;

  const vault = getVaultContext();
  const { state } = vault;

  let input = '';
  let busy = false;
  let minting = '';
  let editing = false;
  let error = '';
  let draft = null;
  let savedId = '';
  let savedAt = '';
  let watchStop = null;
  let watchPhase = '';
  let watchResult = { emailCode: '', smsCode: '', link: '' };
  let messages = [];
  let listEl;

  $: snap = $state ?? {};
  $: access = assistantPlanAccess({
    billingReady: snap.billingReady,
    billingStatusError: snap.billingStatusError,
    billing: snap.billing
  });
  $: credentials = snap.mailCredentials || { username: '', authHash: '' };

  function push(role, payload) {
    const id = `aa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    messages = [...messages, { id, role, ...payload }];
    queueMicrotask(() => {
      if (listEl) listEl.scrollTop = listEl.scrollHeight;
    });
  }

  function stopWatch() {
    if (watchStop) watchStop();
    watchStop = null;
  }

  function resetThread() {
    stopWatch();
    messages = [];
    draft = null;
    savedId = '';
    savedAt = '';
    watchPhase = '';
    watchResult = { emailCode: '', smsCode: '', link: '' };
    editing = false;
    error = '';
    push('assistant', { kind: 'text', text: COPY.greeting });
  }

  $: if (!open) stopWatch();
  onDestroy(stopWatch);

  $: if (open && !messages.length) resetThread();

  async function handleSubmit() {
    const text = input.trim();
    if (!text || busy) return;
    stopWatch();
    input = '';
    push('user', { kind: 'text', text });
    busy = true;
    error = '';
    try {
      const intent = await resolveAssistantIntent(text, { credentials });
      if (intent.refused) {
        push('assistant', { kind: 'text', text: intent.reason || COPY.refusal });
        return;
      }
      if (!intent.ok || !intent.platform) {
        push('assistant', { kind: 'text', text: intent.reason || COPY.askPlatform });
        return;
      }
      const prepared = await prepareAssistantDraft({
        intent,
        access,
        credentials,
        displayName: snap.currentProfileName || '',
        identityEmail: snap.accessEmail || '',
        mintInbox: false,
        keepInbox: false,
        // The Android app skips AI name ideas; local suggestions still show.
        aiNames: !isAndroidApp()
      });
      draft = prepared.draft;
      savedId = '';
      editing = false;
      push('assistant', {
        kind: 'text',
        text: `I prepared a ${intent.platform.name} card. ${COPY.suggestionsNote} ${COPY.youCompleteSignup}`
      });
      push('assistant', { kind: 'draft' });
    } catch (err) {
      error = err?.message || 'Could not prepare that card.';
      push('assistant', { kind: 'text', text: error });
    } finally {
      busy = false;
    }
  }

  async function handleSave() {
    if (!draft || busy || savedId) return;
    stopWatch();
    busy = true;
    error = '';
    try {
      const id = await confirmSave(vault, draft);
      savedId = id;
      savedAt = new Date().toISOString();
      if (id) markJustAdded(id);
      const err = get(vault.accountCredentialError) || get(vault.platformFieldError);
      if (err) throw new Error(err);
      push('assistant', { kind: 'saved' });
      if (access.isFree) {
        watchPhase = 'locked';
        push('assistant', { kind: 'watch', phase: 'locked' });
      } else if (draftCanWatch(draft)) {
        watchPhase = 'offer';
        push('assistant', { kind: 'watch', phase: 'offer' });
      }
    } catch (err) {
      // The Android app shows no plans (Google Play rules).
      error = err?.message || (isAndroidApp() ? COPY.appLimitPrompt : COPY.limitPrompt);
      if (snap.atAccountLimit || /account limit/i.test(error)) {
        if (!get(vault.state)?.accountLimitPromptOpen) {
          vault.openUpgrade?.('account_limit');
        }
        vault.form?.set?.(blankForm());
      }
      push('assistant', { kind: 'text', text: error });
    } finally {
      busy = false;
    }
  }

  async function handleMintInbox() {
    if (!access.canMint || minting) return;
    minting = 'inbox';
    try {
      const minted = await mintInboxIfPaid(access, credentials, {
        displayName: snap.currentProfileName || ''
      });
      if (minted.mailbox?.address && draft) {
        draft = { ...draft, email: minted.mailbox.address, mintedInbox: true };
      }
    } catch (err) {
      error = err?.message || COPY.freeInboxLock;
    } finally {
      minting = '';
    }
  }

  async function handleKeepInbox() {
    if (!access.canMint || !draft?.email || minting) return;
    minting = 'inbox';
    try {
      const minted = await keepInboxIfPaid(access, credentials, draft.email, {
        label: draft.platform || ''
      });
      if (minted.mailbox?.address) {
        draft = { ...draft, email: minted.mailbox.address, keepInbox: true, mintedInbox: true };
      }
    } catch (err) {
      error = err?.message || COPY.freeInboxLock;
    } finally {
      minting = '';
    }
  }

  async function handleMintBurner() {
    // No burner numbers in the Android app.
    if (!access.canMint || minting || isAndroidApp()) return;
    minting = 'burner';
    try {
      const minted = await offerBurner(access, credentials, draft?.platform || '');
      const phone = minted.order?.phone || minted.order?.number || '';
      const burnerOrderId = minted.order?.id || minted.order?.orderId || '';
      if ((phone || burnerOrderId) && draft) draft = { ...draft, phone, burnerOrderId };
      if (minted.code === 'quota_exceeded' || minted.order == null && !minted.skipped) {
        error = COPY.burnerQuota;
      }
    } catch (err) {
      error = err?.code === 'quota_exceeded' ? COPY.burnerQuota : err?.message || COPY.burnerQuota;
    } finally {
      minting = '';
    }
  }

  function startTrial() {
    if (isAndroidApp()) return;
    vault.beginCheckout?.('premium', 'yearly');
  }

  function retryBilling() {
    vault.loadBillingStatus?.();
  }

  function handleWatch() {
    if (!access.canMint) return;
    stopWatch();
    const binding = captureWatchBinding({
      accountId: savedId,
      address: draft?.email || '',
      orderId: draft?.burnerOrderId || ''
    });
    watchPhase = 'watching';
    watchResult = { emailCode: '', smsCode: '', link: '' };
    push('assistant', { kind: 'watch', phase: 'watching' });
    watchStop = startVerificationWatch({
      access,
      credentials,
      address: binding.address,
      orderId: binding.orderId,
      platformUrl: draft?.signupUrl || '',
      since: savedAt,
      onFound(hit) {
        watchResult = {
          emailCode: hit.emailCode || '',
          smsCode: hit.smsCode || '',
          link: hit.link || ''
        };
        watchPhase = 'found';
        const code = hit.emailCode || hit.smsCode || '';
        const channel = hit.emailCode ? 'email' : 'sms';
        if (binding.accountId) {
          try {
            markSavedEntryVerified(vault, binding.accountId, {
              code,
              channel,
              at: new Date().toISOString()
            });
          } catch {
            /* vault update is best-effort after the code is already shown */
          }
        }
        push('assistant', { kind: 'watch', phase: 'found', result: { ...watchResult } });
      },
      onTimeout(info) {
        if (watchPhase !== 'watching') return;
        watchPhase = info?.error ? 'error' : 'timeout';
        push('assistant', { kind: 'watch', phase: watchPhase });
      }
    });
  }

  function handleVerify() {
    openVerificationLink(watchResult.link);
  }

  function onOpenEntry(event) {
    focusVaultAccount(event.detail || savedId);
    open = false;
  }

  function keydown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  }
</script>

{#if open}
  <div class="aa-root" role="dialog" aria-modal="true" aria-labelledby="account-assistant-title">
    <div class="aa-panel">
      <header class="aa-bar">
        <div class="aa-title">
          <IconSparkles size={16} stroke={1.8} />
          <div>
            <h2 id="account-assistant-title">{COPY.title}</h2>
            <p>{COPY.subtitle}</p>
          </div>
        </div>
        <IconButton label={COPY.closeLabel} on:click={() => (open = false)}>
          <IconX size={16} stroke={1.8} />
        </IconButton>
      </header>

      <div class="aa-thread" bind:this={listEl}>
        {#each messages as message (message.id)}
          {#if message.kind === 'draft' && draft}
            <AssistantDraftCard
              {draft}
              {busy}
              saved={Boolean(savedId)}
              {editing}
              {access}
              {minting}
              billingBusy={snap.billingBusy}
              on:save={handleSave}
              on:toggle-edit={() => (editing = !editing)}
              on:trial={startTrial}
              on:retry-billing={retryBilling}
              on:mint-inbox={handleMintInbox}
              on:keep-inbox={handleKeepInbox}
              on:mint-burner={handleMintBurner}
            />
          {:else if message.kind === 'saved' && draft}
            <AssistantSavedCard {draft} accountId={savedId} on:open-entry={onOpenEntry} />
          {:else if message.kind === 'watch'}
            <AssistantWatchCard
              phase={message.phase || watchPhase || 'offer'}
              {draft}
              result={message.result || watchResult}
              billingBusy={snap.billingBusy}
              on:watch={handleWatch}
              on:trial={startTrial}
              on:verify={handleVerify}
            />
          {:else}
            <p class:user={message.role === 'user'} class:assistant={message.role === 'assistant'}>{message.text}</p>
          {/if}
        {/each}
      </div>

      <form class="aa-composer" on:submit|preventDefault={handleSubmit}>
        <label class="sr-only" for="account-assistant-input">{COPY.placeholder}</label>
        <textarea
          id="account-assistant-input"
          bind:value={input}
          rows="1"
          maxlength="400"
          placeholder={COPY.placeholder}
          disabled={busy}
          data-private="true"
          on:keydown={keydown}
        ></textarea>
        <Button size="sm" disabled={busy || !input.trim()} type="submit">Send</Button>
        <span class="sr-only">{COPY.composerHelp}</span>
      </form>
    </div>
  </div>
{/if}

<style>
  .aa-root {
    position: fixed;
    inset: 0;
    z-index: 60;
    display: flex;
    justify-content: flex-end;
    background: color-mix(in oklab, var(--color-ink) 18%, transparent);
    padding: 12px;
  }
  .aa-panel {
    display: flex;
    width: min(100%, 420px);
    max-height: calc(100dvh - 24px);
    flex-direction: column;
    overflow: hidden;
    border: 1px solid var(--color-line);
    border-radius: 20px;
    background: var(--color-paper);
    box-shadow: 0 18px 48px color-mix(in oklab, var(--color-ink) 16%, transparent);
  }
  .aa-bar {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    border-bottom: 1px solid var(--color-line);
    padding: 14px 14px 12px;
  }
  .aa-title { display: flex; gap: 10px; min-width: 0; }
  .aa-title h2 { margin: 0; font-size: 15px; }
  .aa-title p { margin: 2px 0 0; color: var(--color-mute); font-size: 12px; }
  .aa-thread {
    display: grid;
    align-content: start;
    gap: 10px;
    flex: 1;
    overflow-y: auto;
    padding: 14px;
  }
  .aa-thread p {
    max-width: 92%;
    margin: 0;
    border-radius: 13px;
    padding: 9px 11px;
    font-size: 13px;
    line-height: 1.45;
  }
  .aa-thread p.assistant {
    border: 1px solid var(--color-line);
    background: var(--color-paper-2);
  }
  .aa-thread p.user {
    justify-self: end;
    background: var(--color-ink);
    color: var(--color-paper);
  }
  .aa-composer {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px;
    border-top: 1px solid var(--color-line);
    padding: 10px 12px calc(10px + env(safe-area-inset-bottom));
  }
  textarea {
    min-height: 44px;
    max-height: 96px;
    resize: none;
    border: 1px solid var(--color-line);
    border-radius: 12px;
    background: var(--color-paper-2);
    padding: 10px 12px;
    color: var(--color-ink);
    font: inherit;
    font-size: 16px;
  }
  @media (min-width: 1024px) {
    .aa-root { background: transparent; pointer-events: none; padding: 16px 16px 16px 0; }
    .aa-panel { pointer-events: auto; max-height: calc(100dvh - 32px); }
  }
  @media (max-width: 639px) {
    .aa-root { padding: 0; }
    .aa-panel { width: 100%; max-height: 100dvh; border-radius: 0; }
  }
</style>
