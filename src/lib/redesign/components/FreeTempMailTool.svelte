<script>
  import { onDestroy, onMount } from 'svelte';
  import { ensureMarketingAuth, marketingAuth } from '$lib/auth-session.js';
  import { MAIL_POLL_MS, startVisiblePoll } from '$lib/visible-poll.js';
  import Button from './Button.svelte';
  import CopyButton from './CopyButton.svelte';
  import PaywallDialog from '../panels/PaywallDialog.svelte';
  import { saveCheckoutIntent, signupHrefFor } from '../pricing.js';
  import { saveHandoff } from '../first-account-handoff.js';
  import { IconClock, IconLock, IconMail } from '../icons.js';
  import {
    clearFreeTempMail,
    formatRemaining,
    readFreeTempMail,
    writeFreeTempMail
  } from '../free-temp-mail-client.js';

  const POLL_MS = MAIL_POLL_MS;
  const PAYWALL_FEATURES = [
    'A private inbox that stays in your vault',
    'Read every email, then send and reply',
    'Keep this address next to the login it belongs to',
    'One burner SMS number a month for verification codes'
  ];

  let mailbox = null;
  let token = '';
  let busy = false;
  let error = '';
  let limited = false;
  let now = Date.now();
  let paywallOpen = false;
  let paywallReason = '';
  let seenLocked = 0;
  let pollTimer;
  let clockTimer;

  $: remainingMs = mailbox ? Date.parse(mailbox.expiresAt) - now : 0;
  $: expired = Boolean(mailbox) && (mailbox.expired || remainingMs <= 0);
  $: readable = mailbox?.messages?.filter((message) => !message.locked) || [];
  $: locked = mailbox?.messages?.filter((message) => message.locked) || [];

  async function api(action, extra = {}) {
    const response = await fetch('/api/mail/free', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ action, token, ...extra })
    });
    const data = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, data };
  }

  function apply(data) {
    if (data.token) token = data.token;
    mailbox = data.mailbox || null;
    if (mailbox) writeFreeTempMail({ token, address: mailbox.address });
    const lockedNow = mailbox?.lockedCount || 0;
    if (lockedNow > seenLocked) {
      const latest = mailbox.messages.filter((message) => message.locked).at(-1);
      const from = latest?.fromDomain ? ` from ${latest.fromDomain}` : '';
      openPaywall(
        `You just got another email${from}. Free inboxes only show the first one. Upgrade to read it and keep this address.`
      );
    }
    seenLocked = lockedNow;
  }

  async function createInbox() {
    busy = true;
    error = '';
    limited = false;
    // An expired inbox from an earlier day must not block today's new one.
    if (expired) {
      if (typeof pollTimer === 'function') pollTimer();
      else clearInterval(pollTimer);
      pollTimer = undefined;
      forget();
    }
    try {
      const { ok, data } = await api('create');
      if (!ok) {
        error = data.error || 'Could not create a free inbox.';
        limited = Boolean(data.upgrade);
        if (limited) openPaywall(error);
        return;
      }
      seenLocked = data.mailbox?.lockedCount || 0;
      apply(data);
      startPolling();
    } catch {
      error = 'Could not reach LoginScout. Check your connection and try again.';
    } finally {
      busy = false;
    }
  }

  async function refresh() {
    if (!token || expired) return;
    try {
      const { ok, data } = await api('status');
      if (ok && data.mailbox) apply(data);
      else if (ok) forget();
    } catch {
      /* next poll retries */
    }
  }

  function forget() {
    mailbox = null;
    token = '';
    clearFreeTempMail();
  }

  function startPolling() {
    if (typeof pollTimer === 'function') pollTimer();
    else clearInterval(pollTimer);
    pollTimer = startVisiblePoll(refresh, { intervalMs: POLL_MS });
  }

  function openPaywall(reason) {
    paywallReason = reason;
    paywallOpen = true;
  }

  function keepPermanent() {
    openPaywall(
      mailbox
        ? `Keep ${mailbox.address} in your vault and read every email it gets with Premium.`
        : 'Keep a private inbox in your vault with Premium.'
    );
  }

  /** Free path: save the account this inbox was used for in a free vault. */
  function saveAccountToVault() {
    if (!mailbox) return;
    saveHandoff({
      email: mailbox.address,
      notes: 'Signed up with a free LoginScout temp inbox. Free inboxes stop receiving mail after 15 minutes, so change the email on this account if you plan to keep it.',
      source: 'free-temp-mail'
    });
  }

  function checkout(event) {
    const interval = event.detail;
    if ($marketingAuth.authenticated) {
      // Signed-in vaults upgrade from the vault's own temp mail screen, which then adopts this inbox.
      window.location.href = '/app/temp-mail';
      return;
    }
    saveCheckoutIntent({ plan: 'premium', interval });
    window.location.href = signupHrefFor('premium', interval);
  }

  onMount(async () => {
    clockTimer = setInterval(() => (now = Date.now()), 1000);
    const saved = readFreeTempMail();
    if (!saved?.token) return;
    token = saved.token;
    await ensureMarketingAuth().catch(() => false);
    if ($marketingAuth.authenticated) {
      const adopted = await api('adopt').catch(() => null);
      if (adopted?.ok) {
        clearFreeTempMail();
        window.location.href = '/app/temp-mail';
        return;
      }
    }
    const { ok, data } = await api('status').catch(() => ({ ok: false, data: {} }));
    if (ok && data.mailbox) {
      seenLocked = data.mailbox.lockedCount || 0;
      apply(data);
      startPolling();
    } else if (ok) {
      forget();
    }
  });

  onDestroy(() => {
    if (typeof pollTimer === 'function') pollTimer();
    else clearInterval(pollTimer);
    clearInterval(clockTimer);
  });
</script>

<div class="min-w-0 max-w-full overflow-hidden rounded-[22px] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-5 md:p-7">
  {#if !mailbox}
    <div class="flex flex-col items-start gap-4">
      <p class="text-[15px] leading-relaxed text-mute">
        One free inbox per day. It receives email for 15 minutes and shows the first message. No signup.
      </p>
      <Button size="lg" on:click={createInbox} disabled={busy}>
        {busy ? 'Creating inbox…' : 'Get a free inbox'}
      </Button>
      {#if error}
        <div class="w-full rounded-[14px] border border-[var(--color-line)] bg-[var(--color-paper)] p-4" role="alert">
          <p class="text-[15px] text-ink">{error}</p>
          {#if limited}
            <div class="mt-3"><Button variant="secondary" on:click={keepPermanent}>See Premium inboxes</Button></div>
          {/if}
        </div>
      {/if}
    </div>
  {:else}
    <div class="flex min-w-0 flex-col gap-4">
      <div>
        <p class="text-[12px] font-medium uppercase tracking-[0.12em] text-mute">Your free inbox</p>
        <div class="mt-2 flex items-center gap-2">
          <code class="select-all break-all rounded-[10px] bg-[var(--color-paper)] px-2.5 py-2 text-[13px] font-semibold text-ink sm:px-3 sm:text-[16px] md:text-[18px]"
            >{mailbox.address}</code
          >
          <CopyButton value={mailbox.address} label="Copy address" />
        </div>
        <p class="mt-2 flex items-center gap-1.5 text-[13px] text-mute" aria-live="polite">
          <IconClock size={15} stroke={1.8} />
          {expired ? 'Expired. This address no longer receives mail.' : `Receiving for ${formatRemaining(remainingMs)}`}
        </p>
      </div>

      <div class="flex flex-wrap gap-3">
        <Button on:click={keepPermanent}>Keep email permanent</Button>
      </div>

      <div class="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3" aria-live="polite">
        {#if !mailbox.messages.length && !expired}
          <p class="flex items-center gap-2 rounded-[14px] border border-dashed border-[var(--color-line)] p-4 text-[14px] text-mute">
            <IconMail size={17} stroke={1.8} /> Waiting for email… this checks every few seconds.
          </p>
        {/if}

        {#each readable as message (message.id)}
          <article class="min-w-0 rounded-[14px] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
            <p class="text-[13px] text-mute">
              {#if message.fromName}<span class="font-medium text-ink-2">{message.fromName}</span> · {/if}{message.from}
            </p>
            <h3 class="mt-1 text-[16px] font-semibold tracking-[-0.02em] text-ink">{message.subject}</h3>
            {#if message.code}
              <p class="mt-3 flex flex-wrap items-center gap-2 text-[14px] text-ink-2">
                Code: <code class="rounded-[8px] bg-[var(--color-paper-2)] px-2 py-1 text-[18px] font-semibold text-ink">{message.code}</code>
                <CopyButton value={message.code} label="Copy code" />
              </p>
            {/if}
            <p class="mt-3 whitespace-pre-line break-words text-[14px] leading-relaxed text-ink-2" style="overflow-wrap: anywhere">{message.text}</p>
          </article>
        {/each}

        {#if readable.length && !$marketingAuth.authenticated}
          <div class="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-4">
            <p class="min-w-0 text-[14px] text-ink">
              Made an account? Save its login in a free vault so you can find it later. Free for 5 accounts, no card.
            </p>
            <Button size="sm" href="/signup" on:click={saveAccountToVault}>Save it free</Button>
          </div>
        {/if}

        {#each locked as message (message.id)}
          <button
            type="button"
            class="flex w-full items-center gap-3 rounded-[14px] border border-[var(--color-line)] bg-[var(--color-paper)] p-4 text-left hover:border-[var(--color-mute-2)]"
            on:click={() =>
              openPaywall(
                `Upgrade to read this email${message.fromDomain ? ` from ${message.fromDomain}` : ''} and keep ${mailbox.address}.`
              )}
          >
            <IconLock size={18} stroke={1.8} class="shrink-0 text-mute" />
            <span class="min-w-0">
              <span class="block text-[15px] font-semibold text-ink"
                >New email{message.fromDomain ? ` from ${message.fromDomain}` : ''}</span
              >
              <span class="block text-[13px] text-mute">Locked on the free inbox. Upgrade to read it.</span>
            </span>
          </button>
        {/each}

        {#if expired}
          <div class="rounded-[14px] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
            <p class="text-[15px] text-ink">This free inbox has expired.</p>
            <p class="mt-1 text-[14px] text-mute">Upgrade within 24 hours to move this address into your vault and keep it.</p>
            <div class="mt-3">
              <Button variant="secondary" on:click={createInbox} disabled={busy}>
                {busy ? 'Checking…' : 'Get a new free inbox'}
              </Button>
            </div>
            {#if error}
              <p class="mt-3 text-[14px] text-ink" role="alert">{error}</p>
            {/if}
          </div>
        {/if}
      </div>
    </div>
  {/if}
</div>

<PaywallDialog
  bind:open={paywallOpen}
  reason={paywallReason}
  features={PAYWALL_FEATURES}
  on:close={() => (paywallOpen = false)}
  on:checkout={checkout}
/>
