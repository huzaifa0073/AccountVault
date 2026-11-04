<script>
  import { onDestroy, tick } from 'svelte';
  import { get } from 'svelte/store';
  import { getVaultContext } from '$lib/vault-context.js';
  import Button from '../components/Button.svelte';
  import IconButton from '../components/IconButton.svelte';
  import { IconArrowUp, IconKey, IconList, IconLock, IconPlus, IconRefresh, IconSparkles, IconX } from '../icons.js';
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
  import {
    askPasswordNote,
    COPY,
    readyCreateNote,
    readyManyNote,
    readySaveNote,
    saveAllLabel,
    savedManyNote,
    savedOneNote,
    truncatedNote,
    updatedNote
  } from './copy.js';
  import { ASSISTANT_INPUT_MAX, MAX_ACCOUNTS_PER_MESSAGE } from './details.js';
  import { findDuplicateAccount, generateAssistantPassword, missingForSave } from './draft.js';
  import { focusVaultAccount, markJustAdded } from './focus.js';
  import { platformFromName } from './intent.js';
  import { keepInboxIfPaid, mintInboxIfPaid } from './mint.js';
  import { accountMode, planAssistantTurn } from './turns.js';
  import { captureWatchBinding, startVerificationWatch } from './watch.js';
  import { openVerificationLink } from './verify-link.js';
  import { blankForm } from '../../../app/accounts.js';
  import { isAndroidApp } from '../../../app/android-app-mode.js';

  export let open = false;
  /** Text handed in from the welcome screen's paste box; sent as the first turn, then cleared. */
  export let prefill = '';

  const vault = getVaultContext();
  const { state } = vault;

  let input = '';
  let busy = false;
  let minting = '';
  let mintDraftId = '';
  let error = '';
  /** Cards by id. Each card is a draft plus its save state. */
  let drafts = {};
  /** Unsaved cards from the latest reply. "save", "cancel" and edits apply to these. */
  let batch = [];
  /** The question just asked: { field, draftId?, account?, wantsNew?, wantsSave? }. */
  let expect = null;
  let watchStop = null;
  let watchPhase = '';
  let watchDraftId = '';
  let watchResult = { emailCode: '', smsCode: '', link: '' };
  let messages = [];
  let listEl;
  let inputEl;

  $: snap = $state ?? {};
  $: access = assistantPlanAccess({
    billingReady: snap.billingReady,
    billingStatusError: snap.billingStatusError,
    billing: snap.billing
  });
  $: credentials = snap.mailCredentials || { username: '', authHash: '' };
  $: pending = batch.map((id) => drafts[id]).filter((card) => card && !card.saved && !card.discarded);
  $: fresh = messages.length <= 1 && !busy;
  $: watchDraft = drafts[watchDraftId] || null;

  function scrollToEnd() {
    queueMicrotask(() => {
      if (listEl) listEl.scrollTop = listEl.scrollHeight;
    });
  }

  function push(role, payload) {
    const id = `aa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    messages = [...messages, { id, role, ...payload }];
    scrollToEnd();
  }

  function say(text) {
    push('assistant', { kind: 'text', text });
  }

  function setDraft(id, patch) {
    if (!drafts[id]) return;
    drafts = { ...drafts, [id]: { ...drafts[id], ...patch } };
  }

  /** Move a card to the bottom of the chat so its latest state is in view. */
  function showCardAgain(id) {
    messages = messages.filter((message) => !(message.kind === 'draft' && message.draftId === id));
    push('assistant', { kind: 'draft', draftId: id });
  }

  function stopWatch() {
    if (watchStop) watchStop();
    watchStop = null;
  }

  function resetThread() {
    stopWatch();
    messages = [];
    drafts = {};
    batch = [];
    expect = null;
    watchPhase = '';
    watchDraftId = '';
    watchResult = { emailCode: '', smsCode: '', link: '' };
    error = '';
    input = '';
    push('assistant', { kind: 'text', text: COPY.greeting, hint: COPY.greetingHint });
  }

  $: if (!open) stopWatch();
  onDestroy(stopWatch);

  $: if (open && !messages.length) resetThread();

  $: if (open && prefill) {
    const handed = prefill;
    prefill = '';
    input = handed;
    setTimeout(handleSubmit, 0);
  }

  async function handleSubmit() {
    const text = input.trim();
    if (!text || busy) return;
    stopWatch();
    const plan = planAssistantTurn(text, {
      pending: pending.map((card) => ({ id: card.id, platform: card.platform })),
      expect
    });
    input = '';
    tick().then(resizeInput);
    // Passwords are shown as dots in the chat; the card has the real value.
    push('user', { kind: 'text', text: plan.display });
    busy = true;
    error = '';
    try {
      if (plan.type === 'refuse') {
        expect = null;
        say(COPY.refusal);
      } else if (plan.type === 'command') {
        await runCommand(plan.command);
      } else if (plan.type === 'fill') {
        applyFields(plan.draftId, plan.fields);
      } else if (plan.type === 'platform') {
        await answerPlatform(plan);
      } else {
        await startRequest(plan);
      }
    } catch (err) {
      error = err?.message || 'Could not prepare that card.';
      say(error);
    } finally {
      busy = false;
      await tick();
      inputEl?.focus();
    }
  }

  function emptyAccount() {
    return { platform: null, username: '', email: '', password: '', notes: '', phone: '', website: '', guessed: {}, provided: [] };
  }

  async function startRequest(plan) {
    let accounts = plan.accounts.slice();
    const typed = accounts.some((account) => account.provided.length);
    if (!accounts.length || (accounts.length === 1 && !accounts[0].platform && !typed)) {
      // Only words, no details: the server may still know the platform. It gets
      // the message with every typed value replaced by a placeholder.
      const intent = await resolveAssistantIntent(plan.redacted, { credentials });
      if (intent.refused) {
        expect = null;
        say(intent.reason || COPY.refusal);
        return;
      }
      if (!intent.ok || !intent.platform) {
        expect = { field: 'platform', wantsNew: plan.wantsNew, wantsSave: plan.wantsSave };
        say(intent.reason || COPY.askPlatform);
        return;
      }
      accounts = [{ ...(accounts[0] || emptyAccount()), platform: intent.platform }];
    }
    if (accounts.length === 1 && !accounts[0].platform) {
      expect = { field: 'platform', account: accounts[0], wantsNew: plan.wantsNew, wantsSave: plan.wantsSave };
      say(COPY.askPlatformForDetails);
      return;
    }
    await showDrafts(accounts, plan);
  }

  async function answerPlatform(plan) {
    const platform = plan.platform || platformFromName(plan.platformName);
    const asked = expect || {};
    expect = null;
    if (!platform) {
      expect = asked;
      say(COPY.askPlatformForDetails);
      return;
    }
    if (asked.draftId && drafts[asked.draftId]) {
      setPlatform(asked.draftId, platform.name);
      say(`${updatedNote(['app'])} ${COPY.saveHint}`);
      showCardAgain(asked.draftId);
      return;
    }
    const account = { ...(asked.account || emptyAccount()), platform };
    await showDrafts([account], { ...plan, wantsNew: asked.wantsNew, wantsSave: asked.wantsSave });
  }

  async function makeDraft(account, plan) {
    const platform = account.platform || { name: '', usernameId: 'any', url: '', category: 'Gaming' };
    const mode = accountMode(account, plan);
    const prepared = await prepareAssistantDraft({
      intent: { platform, redacted: plan.redacted },
      access,
      credentials,
      displayName: snap.currentProfileName || '',
      identityEmail: snap.accessEmail || '',
      mintInbox: false,
      keepInbox: false,
      // The Android app skips AI name ideas; local suggestions still show.
      aiNames: !isAndroidApp(),
      mode,
      details: account
    });
    const id = `card-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const duplicate = findDuplicateAccount(snap.accounts, prepared.draft);
    drafts = {
      ...drafts,
      [id]: {
        ...prepared.draft,
        id,
        needsPlatform: !account.platform,
        wantsSignup: Boolean(plan.wantsNew),
        duplicateId: duplicate?.id || '',
        saved: false,
        saving: false,
        discarded: false,
        accountId: '',
        savedAt: '',
        error: ''
      }
    };
    return id;
  }

  async function showDrafts(accounts, plan) {
    const ids = [];
    for (const account of accounts) ids.push(await makeDraft(account, plan));
    batch = ids;
    expect = null;
    if (ids.length === 1) {
      const card = drafts[ids[0]];
      say(card.mode === 'create' ? readyCreateNote(card.platform) : readySaveNote(card.platform));
      push('assistant', { kind: 'draft', draftId: card.id });
      if (missingForSave(card) === 'password') {
        expect = { field: 'password', draftId: card.id };
        say(askPasswordNote(card.platform));
      }
      return;
    }
    say(readyManyNote(ids.length));
    for (const id of ids) push('assistant', { kind: 'draft', draftId: id });
    push('assistant', { kind: 'batch', ids });
    if (plan.truncated) say(truncatedNote(MAX_ACCOUNTS_PER_MESSAGE));
  }

  function applyFields(id, fields) {
    const card = drafts[id];
    if (!card || card.saved || card.discarded) return;
    const patch = {};
    const changed = [];
    for (const [key, value] of Object.entries(fields || {})) {
      if (!value) continue;
      if (key === 'notes') {
        // New notes replace the assistant's own note; the user's notes are kept.
        patch.notes = card.notesEdited || card.mode === 'save' ? [card.notes, value].filter(Boolean).join('\n') : value;
        patch.notesEdited = true;
      } else if (key === 'website') {
        patch.websiteUrl = value;
      } else {
        patch[key] = value;
      }
      if (key === 'username') patch.suggestions = [];
      if (key === 'username' || key === 'password') patch.guessed = { ...card.guessed, [key]: false };
      changed.push(key);
    }
    setDraft(id, { ...patch, error: '' });
    setDraft(id, { duplicateId: findDuplicateAccount(snap.accounts, drafts[id])?.id || '' });
    const next = drafts[id];
    if (missingForSave(next) === 'password') {
      expect = { field: 'password', draftId: id };
      say(`${updatedNote(changed)} ${askPasswordNote(next.platform)}`);
    } else {
      expect = null;
      say(`${updatedNote(changed)} ${COPY.saveHint}`);
    }
    showCardAgain(id);
  }

  function editDraft(id, { field, value }) {
    const card = drafts[id];
    if (!card || card.saved) return;
    const patch = { [field]: value, error: '' };
    if (field === 'username' || field === 'password') patch.guessed = { ...card.guessed, [field]: false };
    if (field === 'notes') patch.notesEdited = true;
    setDraft(id, patch);
    if (field === 'username' || field === 'email' || field === 'platform') {
      setDraft(id, { duplicateId: findDuplicateAccount(snap.accounts, drafts[id])?.id || '' });
    }
    if (field === 'password' && value && expect?.draftId === id) expect = null;
  }

  function setPlatform(id, name) {
    const platform = platformFromName(name);
    if (!platform) return;
    setDraft(id, {
      platform: platform.name,
      usernameId: platform.usernameId || 'any',
      category: platform.category || drafts[id]?.category || 'Gaming',
      websiteUrl: drafts[id]?.websiteUrl || platform.url || '',
      needsPlatform: false
    });
    setDraft(id, { duplicateId: findDuplicateAccount(snap.accounts, drafts[id])?.id || '' });
  }

  function newPassword(id) {
    const card = drafts[id];
    if (!card || card.saved) return;
    setDraft(id, { password: generateAssistantPassword(), guessed: { ...card.guessed, password: false } });
    if (expect?.draftId === id) expect = null;
  }

  async function runCommand(command) {
    if (command === 'save') {
      if (!pending.length) {
        say(COPY.clearedNote);
        return;
      }
      await saveDrafts(pending.map((card) => card.id));
      return;
    }
    if (command === 'cancel') {
      for (const card of pending) setDraft(card.id, { discarded: true });
      batch = [];
      expect = null;
      say(COPY.clearedNote);
      return;
    }
    if (command === 'new-password') {
      const id = expect?.draftId || (pending.length === 1 ? pending[0].id : '');
      if (!id) {
        say(COPY.whichCardNote);
        return;
      }
      newPassword(id);
      say(`${COPY.newPasswordNote} ${COPY.saveHint}`);
      showCardAgain(id);
    }
  }

  /** "Save all" for the cards from the latest reply. */
  async function handleSave() {
    if (busy || !pending.length) return;
    stopWatch();
    busy = true;
    try {
      await saveDrafts(pending.map((card) => card.id));
    } finally {
      busy = false;
    }
  }

  async function handleSaveOne(draftId) {
    if (busy) return;
    busy = true;
    try {
      await saveDrafts([draftId]);
    } finally {
      busy = false;
    }
  }

  async function saveDrafts(ids) {
    stopWatch();
    let count = 0;
    for (const draftId of ids) {
      if (!(await saveOne(draftId))) break;
      count += 1;
    }
    if (!count) return;
    expect = null;
    if (ids.length === 1) {
      const card = drafts[ids[0]];
      say(savedOneNote(card.platform, card.username));
      offerWatch(card);
    } else {
      say(savedManyNote(count));
    }
  }

  async function saveOne(draftId) {
    const draft = drafts[draftId];
    if (!draft || draft.saving || draft.saved) return false;
    const missing = missingForSave(draft);
    if (missing) {
      if (missing === 'password') {
        expect = { field: 'password', draftId };
        say(askPasswordNote(draft.platform));
      } else {
        say(missing === 'platform' ? COPY.askPlatformForDetails : COPY.emailInvalid);
      }
      return false;
    }
    stopWatch();
    setDraft(draftId, { saving: true, error: '' });
    try {
      const id = await confirmSave(vault, draft);
      setDraft(draftId, { saving: false, saved: true, accountId: id || '', savedAt: new Date().toISOString() });
      if (id) markJustAdded(id);
      const err = get(vault.accountCredentialError) || get(vault.platformFieldError);
      if (err) throw new Error(err);
      return true;
    } catch (err) {
      setDraft(draftId, { saving: false });
      // The Android app shows no plans (Google Play rules).
      error = err?.message || (isAndroidApp() ? COPY.appLimitPrompt : COPY.limitPrompt);
      if (snap.atAccountLimit || /account limit/i.test(error)) {
        if (!get(vault.state)?.accountLimitPromptOpen) {
          vault.openUpgrade?.('account_limit');
        }
        vault.form?.set?.(blankForm());
      }
      setDraft(draftId, { error });
      say(error);
      return false;
    }
  }

  /** After a new login is saved: offer to watch the LoginScout inbox for the code. */
  function offerWatch(card) {
    const signup = card.mode === 'create' || card.wantsSignup;
    if (!signup) return;
    if (access.isFree) {
      if (card.mode !== 'create' && !draftCanWatch(card)) return;
      watchDraftId = card.id;
      watchPhase = 'locked';
      push('assistant', { kind: 'watch', phase: 'locked' });
    } else if (draftCanWatch(card)) {
      watchDraftId = card.id;
      watchPhase = 'offer';
      push('assistant', { kind: 'watch', phase: 'offer' });
    }
  }

  async function handleMintInbox(draftId) {
    if (!access.canMint || minting) return;
    minting = 'inbox';
    mintDraftId = draftId;
    try {
      const minted = await mintInboxIfPaid(access, credentials, {
        displayName: snap.currentProfileName || ''
      });
      if (minted.mailbox?.address && drafts[draftId]) {
        setDraft(draftId, { email: minted.mailbox.address, mintedInbox: true });
      }
    } catch (err) {
      error = err?.message || COPY.freeInboxLock;
      say(error);
    } finally {
      minting = '';
      mintDraftId = '';
    }
  }

  async function handleKeepInbox(draftId) {
    const card = drafts[draftId];
    if (!access.canMint || !card?.email || minting) return;
    minting = 'inbox';
    mintDraftId = draftId;
    try {
      const minted = await keepInboxIfPaid(access, credentials, card.email, {
        label: card.platform || ''
      });
      if (minted.mailbox?.address) {
        setDraft(draftId, { email: minted.mailbox.address, keepInbox: true, mintedInbox: true });
      }
    } catch (err) {
      error = err?.message || COPY.freeInboxLock;
      say(error);
    } finally {
      minting = '';
      mintDraftId = '';
    }
  }

  async function handleMintBurner(draftId) {
    // No burner numbers in the Android app.
    if (!access.canMint || minting || isAndroidApp()) return;
    minting = 'burner';
    mintDraftId = draftId;
    try {
      const minted = await offerBurner(access, credentials, drafts[draftId]?.platform || '');
      const phone = minted.order?.phone || minted.order?.number || '';
      const burnerOrderId = minted.order?.id || minted.order?.orderId || '';
      if ((phone || burnerOrderId) && drafts[draftId]) setDraft(draftId, { phone, burnerOrderId });
      if (minted.code === 'quota_exceeded' || minted.order == null && !minted.skipped) {
        error = COPY.burnerQuota;
        say(error);
      }
    } catch (err) {
      error = err?.code === 'quota_exceeded' ? COPY.burnerQuota : err?.message || COPY.burnerQuota;
      say(error);
    } finally {
      minting = '';
      mintDraftId = '';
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
    const draft = watchDraft;
    const binding = captureWatchBinding({
      accountId: draft?.accountId || '',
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
      since: draft?.savedAt || '',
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
    focusVaultAccount(event.detail);
    open = false;
  }

  /** Chips offered after "Set up a new account". Typing any other name works too. */
  const NEW_ACCOUNT_PLATFORMS = ['Roblox', 'Discord', 'Steam', 'Fortnite', 'Epic Games', 'Minecraft', 'Xbox', 'PlayStation', 'Valorant', 'Twitch'];

  async function useQuick(kind) {
    if (kind === 'create') {
      push('assistant', { kind: 'platforms', text: COPY.quickCreateAsk });
      return;
    }
    say(kind === 'batch' ? COPY.quickBatchNote : COPY.quickSaveNote);
    input = '';
    await tick();
    resizeInput();
    inputEl?.focus();
  }

  async function pickPlatform(name) {
    input = `I need a new ${name} account`;
    await tick();
    handleSubmit();
  }

  function resizeInput() {
    if (!inputEl?.style) return;
    inputEl.style.height = 'auto';
    if (inputEl.scrollHeight) inputEl.style.height = `${inputEl.scrollHeight + 2}px`;
  }

  function keydown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  }

  function rootKeydown(event) {
    if (event.key === 'Escape') open = false;
  }

  function showAvatar(index) {
    const prev = messages[index - 1];
    return !prev || prev.role !== 'assistant' || prev.kind !== 'text';
  }
</script>

{#if open}
  <div
    class="aa-root"
    role="dialog"
    tabindex="-1"
    aria-modal="true"
    aria-labelledby="account-assistant-title"
    on:keydown={rootKeydown}
  >
    <button class="aa-scrim" type="button" tabindex="-1" aria-label={COPY.closeLabel} on:click={() => (open = false)}></button>
    <section class="aa-panel">
      <header class="aa-bar">
        <div class="aa-brand">
          <span class="aa-badge rd-btn-primary" aria-hidden="true"><IconSparkles size={18} stroke={1.9} /></span>
          <div class="aa-heading">
            <h2 id="account-assistant-title">{COPY.title}</h2>
            <p>{COPY.subtitle}</p>
          </div>
        </div>
        <div class="aa-bar-actions">
          <IconButton size="sm" label={COPY.newChatLabel} on:click={resetThread}>
            <IconRefresh size={16} stroke={1.8} />
          </IconButton>
          <IconButton size="sm" label={COPY.closeLabel} on:click={() => (open = false)}>
            <IconX size={17} stroke={1.8} />
          </IconButton>
        </div>
      </header>

      <div class="aa-thread" class:aa-fresh={fresh} bind:this={listEl} data-private="true">
        {#each messages as message, index (message.id)}
          {#if message.kind === 'draft'}
            {@const card = drafts[message.draftId]}
            {#if card}
              <div class="aa-rich">
                {#if card.saved}
                  <AssistantSavedCard draft={card} accountId={card.accountId} on:open-entry={onOpenEntry} />
                {:else if card.discarded}
                  <p class="aa-muted-line">{card.platform || 'Login'} · {COPY.discardedLabel}</p>
                {:else}
                  <AssistantDraftCard
                    draft={card}
                    busy={busy || card.saving}
                    saved={Boolean(card.saved)}
                    {access}
                    minting={mintDraftId === card.id ? minting : ''}
                    billingBusy={snap.billingBusy}
                    on:edit={(event) => editDraft(card.id, event.detail)}
                    on:platform={(event) => setPlatform(card.id, event.detail)}
                    on:generate={() => newPassword(card.id)}
                    on:save={() => handleSaveOne(card.id)}
                    on:trial={startTrial}
                    on:retry-billing={retryBilling}
                    on:mint-inbox={() => handleMintInbox(card.id)}
                    on:keep-inbox={() => handleKeepInbox(card.id)}
                    on:mint-burner={() => handleMintBurner(card.id)}
                  />
                {/if}
              </div>
            {/if}
          {:else if message.kind === 'batch'}
            {@const left = message.ids.filter((id) => drafts[id] && !drafts[id].saved && !drafts[id].discarded)}
            {#if left.length > 1}
              <div class="aa-rich aa-batch">
                <Button disabled={busy} on:click={handleSave}>{saveAllLabel(left.length)}</Button>
              </div>
            {/if}
          {:else if message.kind === 'watch'}
            <div class="aa-rich">
              <AssistantWatchCard
                phase={message.phase || watchPhase || 'offer'}
                draft={watchDraft || {}}
                result={message.result || watchResult}
                billingBusy={snap.billingBusy}
                on:watch={handleWatch}
                on:trial={startTrial}
                on:verify={handleVerify}
              />
            </div>
          {:else if message.kind === 'platforms'}
            <div class="aa-row">
              <span class="aa-avatar" aria-hidden="true"><IconSparkles size={13} stroke={2} /></span>
              <div class="aa-bubble assistant"><p>{message.text}</p></div>
            </div>
            <div class="aa-quick" role="group" aria-label="Pick a platform">
              {#each NEW_ACCOUNT_PLATFORMS as name (name)}
                <button type="button" disabled={busy} on:click={() => pickPlatform(name)}>{name}</button>
              {/each}
            </div>
          {:else}
            <div class="aa-row" class:user={message.role === 'user'}>
              {#if message.role === 'assistant'}
                <span class="aa-avatar" class:ghost={!showAvatar(index)} aria-hidden="true"><IconSparkles size={13} stroke={2} /></span>
              {/if}
              <div class="aa-bubble" class:user={message.role === 'user'} class:assistant={message.role === 'assistant'}>
                <p>{message.text}</p>
                {#if message.hint}<p class="aa-hint">{message.hint}</p>{/if}
              </div>
            </div>
          {/if}
        {/each}

        {#if fresh}
          <div class="aa-quick">
            <button type="button" on:click={() => useQuick('save')}><IconKey size={15} stroke={1.9} />{COPY.quickSaveLabel}</button>
            <button type="button" on:click={() => useQuick('create')}><IconPlus size={15} stroke={1.9} />{COPY.quickCreateLabel}</button>
            <button type="button" on:click={() => useQuick('batch')}><IconList size={15} stroke={1.9} />{COPY.quickBatchLabel}</button>
          </div>
        {/if}

        {#if busy}
          <div class="aa-row" role="status" aria-label={COPY.typingLabel}>
            <span class="aa-avatar" aria-hidden="true"><IconSparkles size={13} stroke={2} /></span>
            <div class="aa-bubble assistant aa-typing" aria-hidden="true"><i></i><i></i><i></i></div>
          </div>
        {/if}
      </div>

      <form class="aa-composer" on:submit|preventDefault={handleSubmit}>
        <div class="aa-input">
          <label class="sr-only" for="account-assistant-input">{COPY.placeholder}</label>
          <textarea
            id="account-assistant-input"
            bind:this={inputEl}
            bind:value={input}
            rows="3"
            maxlength={ASSISTANT_INPUT_MAX}
            placeholder={COPY.placeholder}
            disabled={busy}
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            data-private="true"
            aria-describedby="account-assistant-help"
            on:keydown={keydown}
            on:input={resizeInput}
          ></textarea>
          <button class="aa-send rd-btn-primary" type="submit" disabled={busy || !input.trim()} aria-label={COPY.sendLabel}>
            <IconArrowUp size={18} stroke={2.2} />
          </button>
        </div>
        <p class="aa-foot" id="account-assistant-help">
          <IconLock size={12} stroke={2} />
          <span>{COPY.privacyFootnote}</span>
          <span class="aa-keys">{COPY.composerKeys}</span>
          <span class="sr-only">{COPY.composerHelp}</span>
        </p>
      </form>
    </section>
  </div>
{/if}

<style>
  .aa-root {
    position: fixed;
    inset: 0;
    z-index: 60;
    display: flex;
    justify-content: flex-end;
    padding: 12px;
  }
  .aa-scrim {
    position: absolute;
    inset: 0;
    border: 0;
    background: color-mix(in oklab, var(--color-ink) 22%, transparent);
    backdrop-filter: blur(2px);
    cursor: default;
  }
  .aa-panel {
    position: relative;
    display: flex;
    width: min(100%, 600px);
    height: calc(100dvh - 24px);
    flex-direction: column;
    overflow: hidden;
    border: 1px solid var(--color-line);
    border-radius: 24px;
    background: var(--color-paper);
    box-shadow:
      0 30px 80px -20px color-mix(in oklab, var(--color-ink) 35%, transparent),
      0 0 0 1px color-mix(in oklab, var(--color-accent) 10%, transparent);
    animation: aa-panel-in 240ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .aa-panel::before {
    content: '';
    position: absolute;
    inset: 0 0 auto;
    height: 180px;
    background: radial-gradient(120% 100% at 0% 0%, color-mix(in oklab, var(--color-accent) 16%, transparent), transparent 70%);
    pointer-events: none;
  }
  .aa-bar {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    border-bottom: 1px solid color-mix(in oklab, var(--color-line) 75%, transparent);
    padding: 16px 14px 14px 18px;
  }
  .aa-brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .aa-badge {
    display: grid;
    flex: 0 0 auto;
    width: 40px;
    height: 40px;
    place-items: center;
    border-radius: 13px;
    box-shadow: 0 8px 22px -8px color-mix(in oklab, var(--color-accent) 60%, transparent);
  }
  .aa-heading { min-width: 0; }
  .aa-heading h2 { margin: 0; font-size: 16px; font-weight: 650; letter-spacing: -0.01em; }
  .aa-heading p { margin: 2px 0 0; color: var(--color-mute); font-size: 12.5px; }
  .aa-bar-actions { display: flex; gap: 2px; }
  .aa-thread {
    position: relative;
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 12px;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 18px 18px 22px;
    scroll-behavior: smooth;
  }
  /* A new chat has one greeting and three chips: sit them in the middle, not stranded at the top. */
  .aa-thread.aa-fresh { justify-content: center; }
  .aa-row { display: flex; align-items: flex-end; gap: 8px; }
  .aa-row.user { justify-content: flex-end; }
  .aa-avatar {
    display: grid;
    flex: 0 0 auto;
    width: 26px;
    height: 26px;
    place-items: center;
    border: 1px solid color-mix(in oklab, var(--color-accent) 35%, var(--color-line));
    border-radius: 9px;
    background: color-mix(in oklab, var(--color-accent) 14%, var(--color-paper));
    color: color-mix(in oklab, var(--color-accent) 75%, var(--color-ink));
  }
  .aa-avatar.ghost { visibility: hidden; }
  .aa-bubble {
    max-width: min(86%, 470px);
    border-radius: 18px;
    padding: 10px 14px;
    font-size: 14px;
    line-height: 1.5;
    animation: aa-msg-in 200ms ease-out;
  }
  .aa-bubble p { margin: 0; overflow-wrap: anywhere; white-space: pre-line; }
  .aa-bubble.assistant {
    border: 1px solid var(--color-line);
    border-bottom-left-radius: 6px;
    background: var(--color-paper-2);
  }
  .aa-bubble.user {
    border: 1px solid color-mix(in oklab, var(--color-accent) 40%, transparent);
    border-bottom-right-radius: 6px;
    background: color-mix(in oklab, var(--color-accent) 22%, var(--color-paper-2));
    color: var(--color-ink);
  }
  .aa-bubble.user p { white-space: pre-wrap; }
  .aa-hint {
    margin-top: 8px !important;
    border-top: 1px dashed var(--color-line);
    padding-top: 8px;
    color: var(--color-mute);
    font-size: 12.5px;
  }
  .aa-rich { display: flex; padding-left: 34px; }
  .aa-batch { padding-top: 2px; }
  .aa-muted-line { margin: 0; color: var(--color-mute); font-size: 12.5px; }
  .aa-quick { display: flex; flex-wrap: wrap; gap: 8px; padding-left: 34px; }
  .aa-quick button {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    background: var(--color-paper);
    padding: 8px 14px;
    color: var(--color-ink);
    font-size: 13px;
    font-weight: 550;
    transition: border-color 150ms ease, background-color 150ms ease, transform 150ms ease;
  }
  .aa-quick button:hover {
    border-color: color-mix(in oklab, var(--color-accent) 60%, var(--color-line));
    background: color-mix(in oklab, var(--color-accent) 10%, var(--color-paper));
  }
  .aa-quick button:active { transform: scale(0.98); }
  .aa-typing { display: inline-flex; align-items: center; gap: 4px; padding: 13px 14px; }
  .aa-typing i {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: var(--color-mute);
    animation: aa-dot 900ms ease-in-out infinite;
  }
  .aa-typing i:nth-child(2) { animation-delay: 120ms; }
  .aa-typing i:nth-child(3) { animation-delay: 240ms; }
  .aa-composer {
    position: relative;
    border-top: 1px solid color-mix(in oklab, var(--color-line) 75%, transparent);
    background: var(--color-paper);
    padding: 12px 14px calc(10px + env(safe-area-inset-bottom));
  }
  .aa-input {
    position: relative;
    border: 1px solid var(--color-line);
    border-radius: 20px;
    background: var(--color-paper-2);
    transition: border-color 150ms ease, box-shadow 150ms ease;
  }
  .aa-input:focus-within {
    border-color: color-mix(in oklab, var(--color-accent) 60%, var(--color-line));
    box-shadow: 0 0 0 4px color-mix(in oklab, var(--color-accent) 15%, transparent);
  }
  textarea {
    display: block;
    width: 100%;
    min-height: 96px;
    max-height: min(42dvh, 300px);
    resize: none;
    overflow-y: auto;
    border: 0;
    background: transparent;
    padding: 14px 62px 14px 16px;
    color: var(--color-ink);
    font: inherit;
    font-size: 15px;
    line-height: 1.5;
    outline: none;
  }
  textarea::placeholder { color: var(--color-mute); }
  .aa-send {
    position: absolute;
    right: 10px;
    bottom: 10px;
    display: grid;
    width: 42px;
    height: 42px;
    place-items: center;
    border-radius: 999px;
    transition: transform 150ms ease, opacity 150ms ease;
  }
  .aa-send:active:not(:disabled) { transform: scale(0.95); }
  .aa-send:disabled { cursor: not-allowed; opacity: 0.4; }
  .aa-send:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  .aa-foot {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 8px 2px 0;
    color: var(--color-mute);
    font-size: 11.5px;
  }
  .aa-keys { margin-left: auto; white-space: nowrap; opacity: 0.8; }
  @media (hover: none), (max-width: 900px) {
    .aa-foot { justify-content: center; }
    .aa-keys { display: none; }
  }
  @keyframes aa-panel-in {
    from { opacity: 0; transform: translateX(18px); }
    to { opacity: 1; transform: none; }
  }
  @keyframes aa-msg-in {
    from { opacity: 0; transform: translateY(4px); }
    to { opacity: 1; transform: none; }
  }
  @keyframes aa-dot {
    0%, 100% { transform: translateY(0); opacity: 0.4; }
    50% { transform: translateY(-3px); opacity: 1; }
  }
  @media (prefers-reduced-motion: reduce) {
    .aa-panel, .aa-bubble { animation: none; }
    .aa-typing i { animation: none; }
    .aa-thread { scroll-behavior: auto; }
  }
  @media (min-width: 1024px) {
    /* Desktop: a side panel next to the vault, which stays usable behind it. */
    .aa-root { padding: 16px; pointer-events: none; }
    .aa-scrim { display: none; }
    .aa-panel { height: calc(100dvh - 32px); pointer-events: auto; }
  }
  @media (max-width: 639px) {
    .aa-root { padding: 0; }
    .aa-panel { width: 100%; height: 100dvh; border-radius: 0; border: 0; }
    .aa-thread { padding: 14px 14px 18px; }
    .aa-rich, .aa-quick { padding-left: 0; }
    .aa-bubble { max-width: 90%; font-size: 15px; }
    textarea { min-height: 84px; font-size: 16px; }
  }
</style>
