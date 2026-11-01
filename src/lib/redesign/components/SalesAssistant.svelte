<script>
  import { afterNavigate, goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { getContext, onDestroy, onMount, tick } from 'svelte';
  import { get } from 'svelte/store';
  import { fly } from 'svelte/transition';
  import { trackProductEvent } from '$lib/product-events.js';
  import { androidApp, isAndroidApp } from '../../../app/android-app-mode.js';
  import { IconX } from '../icons.js';
  import { backLayer, isCompactScreen } from '../back-layers.js';
  import ChatComposer from '../chat/ChatComposer.svelte';
  import ChatHeader from '../chat/ChatHeader.svelte';
  import ChatMessage from '../chat/ChatMessage.svelte';
  import OnboardingProgress from '../chat/OnboardingProgress.svelte';
  import QuickReplies from '../chat/QuickReplies.svelte';
  import TypingIndicator from '../chat/TypingIndicator.svelte';
  import { CHAT_AGENT } from '../chat/agent.js';
  import ChatAvatar from '../chat/ChatAvatar.svelte';
  import { VAULT_CONTEXT_KEY } from '$lib/vault-context.js';
  import { isValidEmail } from '../../../app/accounts.js';
  import { toAddForm } from '../account-adapter.js';
  import {
    duplicateAccount,
    isAccountCreationIntent,
    missingAccountDraftField,
    missingAccountDraftPrompt,
    parseAccountDraft,
    publicAccountDraft
  } from '../chat/account-draft.js';
  import { applyAction, createMessage, getAction, getNode, matchCasualConversation, matchIntent } from '../chat/conversation.js';
  import { SCROLL_TARGET_ROUTES, zoneFromPath } from '../chat/route-zone.js';
  import { buildSupportDraft, isSupportIntent } from '../chat/support-draft.js';
  import { supportApi, supportPrefill, supportUnread } from '$lib/support-client.js';
  import {
    ATTENTION_DELAY_MS,
    attentionBadgeVisible,
    clearChatSession,
    dismissTeaserForSession,
    isTeaserDismissed,
    loadAttentionState,
    loadChatSession,
    saveAttentionState,
    saveChatSession
  } from '../chat/session.js';

  let open = false;
  let typing = false;
  let introduced = false;
  let teaserVisible = false;
  let reducedMotion = false;
  let nodeId = 'welcome';
  let context = { zone: 'default' };
  let messages = [];
  let replies = [];
  let progress = null;
  let messagesElement;
  let composer;
  let launcher;
  let nearBottom = true;
  let sequenceId = 0;
  let zoneObserver;
  let mediaQuery;
  let zoneVisibility = { pricing: false, closing: false };
  let ready = false;
  let suppressed = false;
  let attentionState = '';
  const vault = getContext(VAULT_CONTEXT_KEY);
  let accountDraft = null;
  let accountDraftAwaiting = '';
  let accountDraftMode = '';
  let accountSaveBusy = false;
  let lastAccountSaveAt = 0;
  let supportDraftMode = '';
  let supportBusy = false;
  let supportTicketId = 0;
  let vaultSessionUnsubscribe = () => {};
  let uiObserver;
  $: pagePath = $page.url.pathname;
  // Keep the launcher compact on screens with a bottom reply box so it never covers Send.
  $: supportTabOpen = pagePath === '/app/settings' && $page.url.searchParams.get('tab') === 'support';
  $: compactLauncher = pagePath === '/app/burner' || supportTabOpen;
  $: attentionVisible = attentionBadgeVisible({ state: attentionState, open, suppressed });
  /** @type {ReturnType<typeof setTimeout>[]} */
  let timers = [];

  $: teaserCopy =
    context.zone === 'pricing'
      ? 'Need help choosing between Free and Premium?'
      : context.zone === 'closing'
        ? 'Want help creating the right vault?'
        : context.zone === 'auth'
          ? 'Need help signing in or creating a vault?'
        : context.zone === 'dashboard'
          ? 'Need help adding or managing accounts?'
        : context.zone === 'settings'
          ? $androidApp
            ? 'Need help with your PIN or vault settings?'
            : 'Need help with billing, PIN, or vault settings?'
        : context.zone === 'onboarding'
          ? 'Want a quick walkthrough of setup?'
            : 'Not sure where to start? I can point you in the right direction.';

  onMount(() => {
    mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotion = mediaQuery.matches;
    const updateMotion = (event) => (reducedMotion = event.matches);
    mediaQuery.addEventListener?.('change', updateMotion);

    const saved = loadChatSession();
    const initialZone = zoneFromPath($page.url.pathname);
    if (saved) {
      messages = saved.messages;
      nodeId = saved.nodeId;
      context = { ...saved.context, zone: initialZone };
      introduced = saved.introduced;
      // Keep conversation across remounts, but do not reopen over login/signup forms.
      open = saved.open && initialZone !== 'auth';
      applyNodeUi(getNode(nodeId, context));
    } else {
      context = { zone: initialZone };
      initializeConversation(false);
    }

    ready = true;
    if (vault?.sessionStore) {
      vaultSessionUnsubscribe = vault.sessionStore.subscribe((session) => {
        if (!session.isUnlocked && accountDraft) {
          messages = messages.filter((message) => message.kind !== 'account-draft');
          clearAccountDraft();
          persist();
        }
      });
    }
    applyRouteZone($page.url.pathname);
    installPriorityUiObserver();
    scheduleAttentionBadge();

    if (!isTeaserDismissed()) {
      const teaserTimer = setTimeout(() => {
        if (!open && !suppressed && context.zone !== 'auth') teaserVisible = true;
      }, 10000);
      timers = [...timers, teaserTimer];
    }

    return () => {
      mediaQuery?.removeEventListener?.('change', updateMotion);
      vaultSessionUnsubscribe();
    };
  });

  afterNavigate(() => {
    if (!ready) return;
    applyRouteZone($page.url.pathname);
  });

  onDestroy(() => {
    sequenceId += 1;
    timers.forEach((timer) => clearTimeout(timer));
    zoneObserver?.disconnect();
    uiObserver?.disconnect();
  });

  function applyRouteZone(pathname) {
    const zone = zoneFromPath(pathname);
    if (zone === 'home') {
      installZoneObserver();
      return;
    }
    zoneObserver?.disconnect();
    zoneObserver = null;
    if (zone !== 'dashboard' && accountDraft) {
      messages = messages.filter((message) => message.kind !== 'account-draft');
      clearAccountDraft();
    }
    if (context.zone !== zone) {
      context = { ...context, zone };
      persist();
    }
    if (zone === 'auth' && open) {
      open = false;
      persist();
    }
  }

  function installZoneObserver() {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;
    zoneObserver?.disconnect();
    zoneObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target.id === 'pricing') zoneVisibility.pricing = entry.isIntersecting;
          if (entry.target.classList.contains('closing-section')) zoneVisibility.closing = entry.isIntersecting;
        });
        const zone = zoneVisibility.closing ? 'closing' : zoneVisibility.pricing ? 'pricing' : 'default';
        if (zone !== context.zone) {
          context = { ...context, zone };
          persist();
        }
      },
      { rootMargin: '-18% 0px -34% 0px', threshold: 0.08 }
    );
    const pricing = document.getElementById('pricing');
    const closing = document.querySelector('.closing-section');
    if (pricing) zoneObserver.observe(pricing);
    if (closing) zoneObserver.observe(closing);
  }

  function blockingPriorityUi() {
    const nodes = document.querySelectorAll('[role="dialog"], [aria-modal="true"]');
    return [...nodes].some((el) => {
      if (el.closest('.sales-widget')) return false;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      return el.getClientRects().length > 0;
    });
  }

  function syncPriorityUi() {
    const blocking = blockingPriorityUi();
    if (blocking && open) {
      open = false;
      typing = false;
      sequenceId += 1;
      persist();
    }
    suppressed = blocking;
    if (blocking) teaserVisible = false;
  }

  function installPriorityUiObserver() {
    if (typeof MutationObserver === 'undefined') return;
    let frame = 0;
    uiObserver = new MutationObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        syncPriorityUi();
      });
    });
    uiObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'hidden', 'open', 'aria-hidden']
    });
    syncPriorityUi();
  }

  function initializeConversation(persistNow = true) {
    sequenceId += 1;
    context = { zone: context.zone || 'default' };
    const welcome = getNode('welcome', context);
    messages = [createMessage('assistant', welcome.messages[0])];
    nodeId = 'welcome';
    replies = [];
    progress = null;
    introduced = false;
    typing = false;
    nearBottom = true;
    clearAccountDraft();
    supportDraftMode = '';
    if (persistNow) persist();
  }

  function clearAccountDraft() {
    accountDraft = null;
    accountDraftAwaiting = '';
    accountDraftMode = '';
    accountSaveBusy = false;
  }

  function removeDraftCards() {
    messages = messages.filter((message) => message.kind !== 'account-draft');
    persist();
  }

  function canCreateVaultAccount() {
    return Boolean(vault && get(vault.sessionStore)?.isUnlocked && context.zone === 'dashboard');
  }

  function nextDraftField(draft) {
    const missing = missingAccountDraftField(draft);
    if (missing) return missing;
    return isValidEmail(draft.email) ? '' : 'email';
  }

  async function addLillyReply(payload) {
    const run = sequenceId;
    typing = true;
    await scrollToLatest(nearBottom);
    await wait(typingDelay(payload));
    if (run !== sequenceId) return false;
    typing = false;
    await addMessage(createMessage('assistant', payload), true);
    return true;
  }

  async function showDraftConfirmation() {
    accountDraftAwaiting = '';
    accountDraftMode = 'confirm';
    removeDraftCards();
    if (!(await addLillyReply('I have the details. Please take a quick look before I save anything.'))) return;
    await addMessage(
      createMessage('assistant', {
        kind: 'account-draft',
        draft: publicAccountDraft(accountDraft),
        busy: false
      }),
      true
    );
  }

  async function continueAccountDraft(value, expectedField = '') {
    accountDraft = parseAccountDraft(value, { expectedField, base: accountDraft || {} });
    const missing = nextDraftField(accountDraft);
    if (missing) {
      accountDraftAwaiting = missing;
      accountDraftMode = 'collecting';
      await addLillyReply(missingAccountDraftPrompt(missing));
      return;
    }
    await showDraftConfirmation();
  }

  async function beginAccountDraft(value) {
    if (!canCreateVaultAccount()) {
      const node = getNode(context.zone === 'auth' ? 'authHelp' : 'dashboardHelp', context);
      await runNode(node);
      return;
    }
    const snap = get(vault.state) || {};
    if (snap.atAccountLimit) {
      vault.openUpgrade?.('account_limit');
      // The Android app shows no plans (Google Play rules).
      const limitText = isAndroidApp()
        ? 'Your vault is at its account limit.'
        : 'Your vault is at its account limit. Open Plans to add more room.';
      await addMessage(createMessage('assistant', limitText), true);
      return;
    }
    clearAccountDraft();
    await continueAccountDraft(value);
  }

  async function handleAccountDraftAction(actionId) {
    if (actionId === 'start-account-draft') {
      if (!canCreateVaultAccount()) return false;
      clearAccountDraft();
      accountDraftMode = 'collecting';
      accountDraftAwaiting = 'platform';
      await addMessage(createMessage('assistant', missingAccountDraftPrompt('platform')), true);
      await tick();
      composer?.focus();
      return true;
    }
    if (actionId === 'cancel-account-draft') {
      removeDraftCards();
      clearAccountDraft();
      await addMessage(createMessage('assistant', 'Canceled. Nothing was saved.'), true);
      return true;
    }
    if (actionId === 'edit-account-draft') {
      removeDraftCards();
      accountDraftMode = 'editing';
      await addMessage(createMessage('assistant', 'Tell me what to change, such as “email: new@example.com” or “category: Work”.'), true);
      await tick();
      composer?.focus();
      return true;
    }
    if (actionId !== 'confirm-account-draft') return false;
    if (!accountDraft || accountSaveBusy) return true;
    if (!canCreateVaultAccount()) {
      removeDraftCards();
      clearAccountDraft();
      await addMessage(createMessage('assistant', 'Your vault is locked. Sign in again, then send the account details once more.'), true);
      return true;
    }
    if (Date.now() - lastAccountSaveAt < 3000) return true;

    const snap = get(vault.state) || {};
    const duplicate = duplicateAccount(snap.accounts || [], accountDraft);
    if (duplicate) {
      removeDraftCards();
      accountDraftMode = 'editing';
      await addMessage(createMessage('assistant', `That ${accountDraft.platform} login already appears to be in your vault. Change the email or username if this is a different account.`), true);
      return true;
    }

    accountSaveBusy = true;
    messages = messages.map((message) =>
      message.kind === 'account-draft' ? { ...message, busy: true } : message
    );
    await scrollToLatest(true);
    try {
      vault.form.set(
        toAddForm({
          title: accountDraft.platform,
          platform: accountDraft.platform,
          username: accountDraft.username || accountDraft.displayName || '',
          email: accountDraft.email,
          password: accountDraft.password,
          category: accountDraft.category,
          tags: accountDraft.tags,
          websiteUrl: accountDraft.websiteUrl,
          notes: accountDraft.notes,
          status: 'Active'
        })
      );
      const saved = await vault.addAccount();
      const error = get(vault.accountCredentialError) || get(vault.platformFieldError);
      if (saved === false || error) {
        if (get(vault.state)?.accountLimitPromptOpen) {
          accountSaveBusy = false;
          messages = messages.map((message) =>
            message.kind === 'account-draft' ? { ...message, busy: false } : message
          );
          persist();
          return true;
        }
        throw new Error(error || 'Could not save this account.');
      }
      const platform = accountDraft.platform;
      lastAccountSaveAt = Date.now();
      removeDraftCards();
      clearAccountDraft();
      trackProductEvent('chat_account_created', { context: context.zone });
      await addMessage(createMessage('assistant', `${platform} was added to Saved accounts.`), true);
    } catch (error) {
      accountSaveBusy = false;
      messages = messages.map((message) =>
        message.kind === 'account-draft' ? { ...message, busy: false } : message
      );
      persist();
      await addMessage(createMessage('assistant', error?.message || 'I could not save that account. Your draft is still here so you can try again.'), true);
    }
    return true;
  }

  function canUseSupport() {
    return Boolean(vault && get(vault.sessionStore)?.isUnlocked);
  }

  function supportCredentials() {
    return (vault && get(vault.state)?.mailCredentials) || {};
  }

  function removeSupportCards() {
    messages = messages.filter((message) => message.kind !== 'support-draft');
    persist();
  }

  function latestSupportDraft() {
    return [...messages].reverse().find((message) => message.kind === 'support-draft')?.draft || null;
  }

  async function askForSupportDetails() {
    supportDraftMode = 'collecting';
    replies = [];
    await addLillyReply("Sure. What's going on? Describe it in a sentence or two and I'll prepare a ticket for you to review.");
    await tick();
    composer?.focus();
  }

  async function showSupportDraft(draft) {
    supportDraftMode = '';
    replies = [];
    removeSupportCards();
    if (!(await addLillyReply('I can send this to support for you. Take a look first.'))) return;
    await addMessage(createMessage('assistant', { kind: 'support-draft', draft, busy: false }), true);
  }

  async function beginSupportDraft(value) {
    if (!canUseSupport()) {
      await runNode(getNode('supportSignedOut', context));
      return;
    }
    const draft = buildSupportDraft(value);
    if (draft.needsDetails) await askForSupportDetails();
    else await showSupportDraft(draft);
  }

  async function openSupportTicket(id) {
    await closeChat();
    await goto(id ? `/app/settings?tab=support&ticket=${id}` : '/app/settings?tab=support');
  }

  async function handleSupportAction(actionId, label = '') {
    if (actionId === 'create-support-ticket' || actionId === 'contact-support') {
      if (!canUseSupport()) return false;
      nearBottom = true;
      await addMessage(createMessage('user', label || 'Create a support ticket'), true);
      await askForSupportDetails();
      return true;
    }
    if (actionId === 'open-support-ticket') {
      await openSupportTicket(supportTicketId);
      return true;
    }
    if (actionId === 'cancel-support-draft') {
      removeSupportCards();
      await addMessage(createMessage('assistant', 'Canceled. Nothing was sent.'), true);
      return true;
    }
    if (actionId === 'edit-support-draft') {
      const draft = latestSupportDraft();
      removeSupportCards();
      supportPrefill.set(draft);
      await closeChat();
      await goto('/app/settings?tab=support&new=1');
      return true;
    }
    if (actionId !== 'confirm-support-draft') return false;
    const draft = latestSupportDraft();
    if (!draft || supportBusy) return true;
    if (!canUseSupport()) {
      removeSupportCards();
      await addMessage(createMessage('assistant', 'Your vault is locked. Sign in again and I can send it.'), true);
      return true;
    }
    supportBusy = true;
    messages = messages.map((message) => (message.kind === 'support-draft' ? { ...message, busy: true } : message));
    try {
      const data = await supportApi(
        'create',
        { category: draft.category, subject: draft.subject, description: draft.description, attachmentIds: [] },
        supportCredentials()
      );
      supportTicketId = data.ticket.id;
      removeSupportCards();
      trackProductEvent('chat_support_ticket_created', { context: context.zone });
      await addMessage(
        createMessage('assistant', `Ticket #${data.ticket.number} was sent to support. Replies will show up in Settings → Support.`),
        true
      );
      replies = [{ id: 'open-support-ticket', label: 'View ticket', tone: 'primary' }];
    } catch (error) {
      messages = messages.map((message) => (message.kind === 'support-draft' ? { ...message, busy: false } : message));
      persist();
      await addMessage(createMessage('assistant', error?.message || 'I could not send that. Your draft is still here.'), true);
    } finally {
      supportBusy = false;
    }
    return true;
  }

  /** One gentle in-chat note per new support reply; never pops the widget open. */
  async function announceSupportReply() {
    const { count, latestTicketId } = get(supportUnread);
    if (!count || !latestTicketId || !canUseSupport()) return;
    const key = `${latestTicketId}:${count}`;
    try {
      if (sessionStorage.getItem('ls-support-announced') === key) return;
      sessionStorage.setItem('ls-support-announced', key);
    } catch {
      /* storage unavailable: announce anyway */
    }
    supportTicketId = latestTicketId;
    await addMessage(createMessage('assistant', `You have a new reply on support ticket #${latestTicketId}.`), true);
    replies = [{ id: 'open-support-ticket', label: 'View reply', tone: 'primary' }];
  }

  async function restart() {
    clearChatSession();
    initializeConversation();
    await scrollToLatest(true);
    await finishIntroduction();
    composer?.focus();
  }

  function scheduleAttentionBadge() {
    const savedAttention = loadAttentionState();
    if (open || savedAttention === 'dismissed') {
      attentionState = 'dismissed';
      saveAttentionState('dismissed');
      return;
    }
    if (savedAttention === 'shown') {
      attentionState = 'shown';
      return;
    }
    const attentionTimer = setTimeout(() => {
      if (open || attentionState === 'dismissed') return;
      attentionState = 'shown';
      saveAttentionState('shown');
    }, ATTENTION_DELAY_MS);
    timers = [...timers, attentionTimer];
  }

  function dismissAttentionBadge() {
    if (attentionState === 'dismissed') return;
    attentionState = 'dismissed';
    saveAttentionState('dismissed');
  }

  function persist() {
    saveChatSession({ messages, nodeId, context, introduced, open });
  }

  function applyNodeUi(node) {
    nodeId = node.id;
    replies = node.replies || [];
    progress = node.progress || null;
  }

  function typingDelay(payload) {
    if (reducedMotion) return 0;
    const length = payload?.text?.length || 40;
    return Math.min(850, Math.max(380, 340 + length * 4));
  }

  function wait(duration) {
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, duration);
      timers = [...timers, timer];
    });
  }

  async function addMessage(message, forceScroll = false) {
    const shouldScroll = forceScroll || nearBottom;
    messages = [...messages, message];
    persist();
    await scrollToLatest(shouldScroll);
  }

  async function runNode(node, focusAfter = false) {
    const run = ++sequenceId;
    replies = [];
    progress = node.progress || null;

    for (const payload of node.messages) {
      if (run !== sequenceId) return;
      typing = true;
      await scrollToLatest(nearBottom);
      await wait(typingDelay(payload));
      if (run !== sequenceId) return;
      typing = false;
      await addMessage(createMessage('assistant', payload));
      if (payload !== node.messages[node.messages.length - 1]) await wait(reducedMotion ? 0 : 160);
    }

    if (run !== sequenceId) return;
    applyNodeUi(node);
    persist();
    await scrollToLatest(nearBottom);
    if (focusAfter) {
      await tick();
      composer?.focus();
    }
  }

  async function finishIntroduction() {
    if (introduced || typing) return;
    const welcome = getNode('welcome', context);
    await runNode({ ...welcome, messages: welcome.messages.slice(1) });
    introduced = true;
    applyNodeUi(welcome);
    persist();
  }

  async function openChat() {
    if (suppressed) return;
    open = true;
    teaserVisible = false;
    dismissTeaserForSession();
    dismissAttentionBadge();
    persist();
    trackProductEvent('chatbot_opened', { context: context.zone });
    await tick();
    await scrollToLatest(true);
    if (!introduced) await finishIntroduction();
    await announceSupportReply();
    await tick();
    composer?.focus();
  }

  // Phones: Back closes the chat.
  const chatLayer = backLayer(() => void closeChat(), isCompactScreen);
  $: chatLayer.sync(open);

  async function closeChat() {
    open = false;
    typing = false;
    sequenceId += 1;
    persist();
    await tick();
    launcher?.focus();
  }

  async function handleAction(actionId, fallbackLabel = '') {
    if (typing) return;
    if (await handleAccountDraftAction(actionId)) return;
    if (await handleSupportAction(actionId, fallbackLabel)) return;
    const action = getAction(actionId);
    if (!action) return;

    nearBottom = true;
    await addMessage(createMessage('user', fallbackLabel || action.label), true);
    const result = applyAction(actionId, context);
    context = result.context;

    if (action.event) {
      trackProductEvent(action.event, { plan: context.plan || '', goal: context.goal || '', context: context.zone });
    }

    await runNode(result.node, Boolean(action.focusComposer));

    if (action.scrollTarget) {
      const target = document.getElementById(action.scrollTarget);
      if (target) {
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        await closeChat();
      } else {
        await closeChat();
        await goto(SCROLL_TARGET_ROUTES[action.scrollTarget] || '/');
      }
    } else if (action.destination) {
      await closeChat();
      await goto(action.destination);
    }
  }

  async function submitQuestion(value) {
    if (typing) return;
    nearBottom = true;
    const accountDraftRequest = Boolean(accountDraftMode) || isAccountCreationIntent(value);
    await addMessage(
      createMessage('user', accountDraftRequest ? 'Account details provided.' : value),
      true
    );
    if (accountDraftMode === 'collecting') {
      await continueAccountDraft(value, accountDraftAwaiting);
      return;
    }
    if (accountDraftMode === 'editing') {
      await continueAccountDraft(value);
      return;
    }
    if (supportDraftMode === 'collecting') {
      await showSupportDraft({ ...buildSupportDraft(value), needsDetails: false });
      return;
    }
    if (isAccountCreationIntent(value)) {
      await beginAccountDraft(value);
      return;
    }
    if (isSupportIntent(value)) {
      await beginSupportDraft(value);
      return;
    }
    const userTurn = messages.filter((message) => message.role === 'user').length;
    const casual = matchCasualConversation(value, { turn: userTurn });
    if (casual) {
      await runNode(casual, true);
      return;
    }
    const intent = matchIntent(value);
    const node = getNode(intent.node, context);
    await runNode(node, intent.id === 'fallback');
  }

  function updateNearBottom() {
    if (!messagesElement) return;
    nearBottom = messagesElement.scrollHeight - messagesElement.scrollTop - messagesElement.clientHeight < 92;
  }

  async function scrollToLatest(shouldScroll) {
    await tick();
    if (!shouldScroll || !messagesElement) return;
    messagesElement.scrollTo({ top: messagesElement.scrollHeight, behavior: reducedMotion ? 'auto' : 'smooth' });
  }

  function dismissTeaser() {
    teaserVisible = false;
    dismissTeaserForSession();
  }

  function handleWindowKeydown(event) {
    if (event.key === 'Escape' && open) void closeChat();
  }
</script>

<svelte:window on:keydown={handleWindowKeydown} />

<div class:sales-widget-open={open} class:burner-widget={compactLauncher} class="sales-widget" data-marcel-root="true" hidden={suppressed && !open}>
  {#if teaserVisible && !open && !suppressed && context.zone !== 'auth' && !supportTabOpen}
    <div class="chat-teaser" role="status" transition:fly={{ y: 8, duration: reducedMotion ? 0 : 180 }}>
      <button type="button" class="teaser-message" aria-label={CHAT_AGENT.openLabel} on:click={openChat}>
        <ChatAvatar tone="ring" size={34} />
        <span class="teaser-copy">
          <strong>{CHAT_AGENT.name}</strong>
          <span>{teaserCopy}</span>
        </span>
      </button>
      <button type="button" class="teaser-close" aria-label="Dismiss assistant suggestion" on:click={dismissTeaser}><IconX size={14} stroke={2} /></button>
    </div>
  {/if}

  {#if open}
    <div
      id="sales-assistant-panel"
      class="sales-panel"
      role="dialog"
      aria-modal="false"
      aria-labelledby="sales-assistant-title"
      aria-describedby="assistant-disclosure"
      transition:fly={{ y: 12, duration: reducedMotion ? 0 : 190 }}
    >
      <ChatHeader on:restart={restart} on:minimize={closeChat} on:close={closeChat} />
      <p id="assistant-disclosure" class="sr-only">This is an automated product guide, not a live human support agent.</p>

      <div class="sales-messages" bind:this={messagesElement} role="log" aria-live="polite" aria-relevant="additions" on:scroll={updateNearBottom}>
        <div class="grid gap-2.5">
          {#each messages as message, index (message.id)}
            <ChatMessage
              {message}
              showAvatar={message.role === 'assistant' && (index === 0 || messages[index - 1]?.role !== 'assistant')}
              on:action={(event) => handleAction(event.detail)}
            />
          {/each}
          {#if typing}<TypingIndicator />{/if}
        </div>
      </div>

      <div class="conversation-controls">
        <OnboardingProgress {progress} />
        <QuickReplies {replies} disabled={typing} on:choose={(event) => handleAction(event.detail.id, event.detail.label)} />
      </div>

      <ChatComposer bind:this={composer} disabled={typing} on:submit={(event) => submitQuestion(event.detail)} />
    </div>
  {/if}

  {#if !open && !suppressed}
    <button
      bind:this={launcher}
      type="button"
      class="sales-trigger"
      aria-expanded="false"
      aria-controls="sales-assistant-panel"
      aria-label={attentionVisible ? `${CHAT_AGENT.openLabel}. 1 unread` : CHAT_AGENT.openLabel}
      title={attentionVisible ? 'Need help?' : undefined}
      on:click={openChat}
    >
      <span class="sales-trigger-avatar">
        <ChatAvatar tone="launcher" size={28} />
        {#if attentionVisible}
          <span class="sales-attention-badge" aria-hidden="true">1</span>
        {/if}
      </span>
      <span class="sales-trigger-label">{CHAT_AGENT.launcherLabel}</span>
    </button>
  {/if}
</div>

<style>
  .sales-widget {
    --chat-bg: var(--color-paper);
    --chat-header: var(--color-paper-2);
    --chat-composer: var(--color-paper-2);
    --chat-card: var(--color-paper);
    --chat-input: var(--color-paper);
    --chat-chip: var(--color-paper);
    --chat-hover: var(--color-paper-3);
    --chat-line: var(--color-line);
    --chat-line-strong: color-mix(in oklab, var(--color-line) 72%, var(--color-ink));
    --chat-accent: var(--color-accent);
    --chat-accent-line: color-mix(in oklab, var(--color-accent) 44%, var(--color-line));
    --chat-accent-soft: color-mix(in oklab, var(--color-accent) 14%, var(--color-paper));
    --chat-accent-ink: color-mix(in oklab, var(--color-accent) 68%, var(--color-ink));
    --chat-avatar: var(--color-paper-3);
    --chat-assistant-bubble: var(--color-paper-3);
    --chat-user-bubble: color-mix(in oklab, var(--color-accent) 58%, #16331f);
    --chat-user-text: #f5faf6;
    --chat-cta: var(--color-accent);
    --chat-cta-hover: color-mix(in oklab, var(--color-accent) 88%, white);
    --chat-cta-text: #08150b;
    position: fixed;
    right: 16px;
    bottom: calc(16px + env(safe-area-inset-bottom));
    z-index: 40;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
  }

  .sales-panel {
    display: grid;
    width: min(404px, calc(100vw - 32px));
    height: min(600px, calc(100dvh - 104px));
    grid-template-rows: auto minmax(0, 1fr) auto auto;
    overflow: hidden;
    border: 1px solid var(--chat-line);
    border-radius: 18px;
    background: var(--chat-bg);
    box-shadow: var(--lp-shadow-lg, 0 24px 70px color-mix(in oklab, var(--color-ink) 20%, transparent));
  }

  .sales-messages {
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 16px 14px;
    scrollbar-width: thin;
    scrollbar-color: var(--chat-line-strong) transparent;
  }

  .conversation-controls {
    min-width: 0;
    border-top: 1px solid var(--chat-line);
    background: var(--chat-header);
  }

  /* Launcher pill: same fill as the site's primary buttons, photo filling the left end. */
  .sales-trigger {
    display: inline-flex;
    min-height: 48px;
    min-width: 48px;
    align-items: center;
    justify-content: center;
    gap: 10px;
    border: 1px solid color-mix(in oklab, #000 12%, var(--color-cta, var(--color-accent)));
    border-radius: 999px;
    background: var(--color-cta, var(--color-accent));
    padding: 0 18px 0 5px;
    color: var(--color-cta-fg, #040b01);
    font-size: 14px;
    font-weight: 650;
    overflow: visible;
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.22),
      0 8px 22px rgba(0, 0, 0, 0.28);
    transition: transform 160ms ease, background-color 160ms ease, box-shadow 160ms ease;
  }

  .sales-trigger-label {
    letter-spacing: -0.01em;
    white-space: nowrap;
  }

  .sales-trigger-avatar {
    position: relative;
    display: inline-flex;
    flex: 0 0 auto;
    --chat-avatar-size: 36px;
  }

  /* A fine dark edge instead of the old light border and ring. */
  .sales-trigger .sales-trigger-avatar :global(.chat-agent-avatar) {
    border: 0;
    box-shadow: 0 0 0 1px rgba(4, 11, 1, 0.22);
  }

  .sales-attention-badge {
    position: absolute;
    top: -4px;
    right: -5px;
    z-index: 1;
    display: inline-flex;
    min-width: 16px;
    height: 16px;
    align-items: center;
    justify-content: center;
    padding: 0 4px;
    border: 2px solid var(--color-cta, var(--color-accent));
    border-radius: 999px;
    background: #e11d2a;
    color: #fff;
    font-size: 9px;
    font-weight: 800;
    line-height: 1;
    box-shadow: 0 0 0 1px color-mix(in oklab, #fb923c 80%, white);
    pointer-events: none;
    animation: sales-attention-pop 280ms ease-out, sales-attention-pulse 1.6s ease-out 280ms 2;
  }

  .sales-trigger:hover {
    transform: translateY(-1px);
    background: var(--color-cta-hover, var(--color-accent));
    box-shadow:
      0 2px 4px rgba(0, 0, 0, 0.24),
      0 12px 28px rgba(0, 0, 0, 0.32);
  }
  .sales-trigger:active { transform: translateY(0) scale(0.98); }
  .sales-trigger:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 3px; }

  .chat-teaser {
    position: relative;
    width: min(306px, calc(100vw - 32px));
    margin-bottom: 10px;
    border: 1px solid var(--chat-line);
    border-radius: 14px;
    background: var(--chat-bg);
    box-shadow: var(--lp-shadow-md, 0 16px 44px color-mix(in oklab, var(--color-ink) 16%, transparent));
  }

  .teaser-message {
    display: grid;
    grid-template-columns: 34px minmax(0, 1fr);
    align-items: center;
    width: 100%;
    gap: 10px;
    padding: 13px 38px 13px 14px;
    text-align: left;
  }

  .teaser-copy { display: grid; min-width: 0; gap: 2px; }
  .teaser-copy strong { color: var(--color-ink); font-size: 12px; }
  .teaser-copy > span { color: var(--color-mute); font-size: 11px; line-height: 1.45; }
  .teaser-message:focus-visible { border-radius: inherit; outline: 2px solid var(--color-focus); outline-offset: 2px; }

  .teaser-close {
    position: absolute;
    top: 8px;
    right: 8px;
    display: inline-flex;
    height: 26px;
    width: 26px;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    color: var(--color-mute);
  }
  .teaser-close:hover { background: var(--chat-hover); color: var(--color-ink); }
  .teaser-close:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .sales-widget {
    --chat-bg: #fbfdfb;
    --chat-header: #f0f5f1;
    --chat-composer: #f4f7f5;
    --chat-card: #ffffff;
    --chat-input: #ffffff;
    --chat-chip: #ffffff;
    --chat-hover: #e8efea;
    --chat-line: #cbd6ce;
    --chat-line-strong: #afc0b4;
    --chat-accent: #238638;
    --chat-accent-line: #8eb99a;
    --chat-accent-soft: #e4f2e7;
    --chat-accent-ink: #195f2a;
    --chat-avatar: #e8efea;
    --chat-assistant-bubble: #edf3ef;
    --chat-user-bubble: #255f34;
    --chat-user-text: #f8fbf8;
    --chat-cta: #1d6f31;
    --chat-cta-hover: #175c29;
    --chat-cta-text: #f8fbf8;
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .sales-panel {
    box-shadow: 0 24px 70px rgba(31, 58, 39, 0.2), 0 3px 9px rgba(31, 58, 39, 0.08);
  }

  /* Light theme keeps the same green fill; only the shadow softens. */
  :global(:root[data-theme='light'] .rd-root:not(.dark)) .sales-trigger {
    box-shadow: 0 1px 2px rgba(31, 58, 39, 0.14), 0 8px 22px rgba(31, 58, 39, 0.18);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .sales-trigger:hover {
    box-shadow: 0 2px 4px rgba(31, 58, 39, 0.16), 0 12px 28px rgba(31, 58, 39, 0.22);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .sales-attention-badge {
    box-shadow: 0 0 0 1px rgba(255, 196, 120, 0.9);
  }

  @media (min-width: 640px) {
    .sales-widget { right: 24px; bottom: calc(24px + env(safe-area-inset-bottom)); }
  }

  @media (min-width: 768px) and (max-width: 1023px) {
    .sales-widget { right: 20px; bottom: calc(20px + env(safe-area-inset-bottom)); }
  }

  :global(.rd-root) > .sales-widget {
    position: fixed;
    z-index: 40;
  }

  @media (max-width: 768px) {
    .sales-widget {
      right: 12px;
      bottom: calc(12px + env(safe-area-inset-bottom));
      z-index: 30;
    }
    .sales-widget.sales-widget-open { inset: 0; z-index: 70; display: block; }
    .sales-panel {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100dvh;
      border: 0;
      border-radius: 0;
      grid-template-rows: auto minmax(0, 1fr) auto auto;
    }
    .sales-messages { padding: 18px 16px; }
    .sales-trigger {
      min-height: 42px;
      height: 42px;
      width: 42px;
      min-width: 42px;
      padding: 0;
      border-radius: 9999px;
      justify-content: center;
      gap: 0;
    }
    .sales-trigger-label { display: none; }
    .sales-trigger-avatar { display: flex; align-items: center; justify-content: center; }
    /* Icon-only launcher: the photo fills the whole circle, no ring of button background. */
    .sales-trigger-avatar { width: 100%; height: 100%; --chat-avatar-size: 100%; }
    .sales-trigger .sales-trigger-avatar :global(.chat-agent-avatar) { border: 0; box-shadow: none; }
    :global(.chat-header) { padding-top: calc(12px + env(safe-area-inset-top)); }
  }

  @media (max-width: 1023px) {
    .burner-widget .chat-teaser { display: none; }
    .burner-widget:not(.sales-widget-open) { bottom: calc(12px + env(safe-area-inset-bottom)); right: 12px; }
    .burner-widget .sales-trigger { width: 44px; min-width: 44px; height: 44px; min-height: 44px; padding: 0; justify-content: center; }
    .burner-widget .sales-trigger-label { display: none; }
    .burner-widget .sales-trigger-avatar { width: 100%; height: 100%; --chat-avatar-size: 100%; }
    .burner-widget .sales-trigger .sales-trigger-avatar :global(.chat-agent-avatar) { border: 0; box-shadow: none; }
  }
  /* Typing on a phone: the closed launcher would ride on top of the keyboard. An open chat stays. */
  :global(html[data-keyboard]) .sales-widget:not(.sales-widget-open) { display: none; }

  @media (prefers-reduced-motion: reduce) {
    .sales-trigger { transition: none; }
    .sales-attention-badge { animation: none; }
  }

  @keyframes sales-attention-pop {
    0% { transform: scale(0.45); opacity: 0; }
    72% { transform: scale(1.14); opacity: 1; }
    100% { transform: scale(1); opacity: 1; }
  }

  @keyframes sales-attention-pulse {
    0%, 100% { box-shadow: 0 0 0 1px color-mix(in oklab, #fb923c 80%, white); }
    50% { box-shadow: 0 0 0 5px color-mix(in oklab, #fb923c 0%, transparent); }
  }
</style>
