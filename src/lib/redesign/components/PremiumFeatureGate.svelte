<script>
  import { getVaultContext } from '$lib/vault-context.js';
  import AppShell from './AppShell.svelte';
  import Badge from './Badge.svelte';
  import Button from './Button.svelte';
  import IconButton from './IconButton.svelte';
  import ImportVaultDialog from '../panels/ImportVaultDialog.svelte';
  import PaywallDialog from '../panels/PaywallDialog.svelte';
  import PremiumLockedPreview from './PremiumLockedPreview.svelte';
  import { appNav, categoryGroups, platformGroups } from '../nav.js';
  import { IconMenu2, IconRefresh } from '../icons.js';
  import {
    BURNER_PREVIEW_SAMPLE,
    TEMP_MAIL_PREVIEW_SAMPLE,
    premiumFeatureGateMode,
    premiumPreviewFor
  } from '../premium-preview.js';

  /** @type {'temp-mail' | 'burner'} */
  export let feature = 'temp-mail';

  const vault = getVaultContext();
  const { state } = vault;

  let sidebarOpen = false;
  let paywallOpen = false;
  let importOpen = false;

  $: snap = $state ?? {};
  $: vaultAccounts = snap.accounts ?? [];
  $: nav = appNav(vaultAccounts);
  $: accountCount = vaultAccounts.length;
  $: accountLimit = Number.isFinite(snap.accountLimit) ? snap.accountLimit : 100;
  $: planName = snap.currentPlan?.name || 'Free';
  $: userName = snap.currentProfileName || 'Vault';
  $: userAvatar = snap.currentProfileAvatar || '';
  $: mode = premiumFeatureGateMode({
    billingReady: snap.billingReady,
    billingLoading: snap.billingLoading,
    billingStatusError: snap.billingStatusError,
    plan: snap.billing?.plan
  });
  $: copy = premiumPreviewFor(feature);
  $: mailSample = TEMP_MAIL_PREVIEW_SAMPLE;
  $: burnerSample = BURNER_PREVIEW_SAMPLE;

  function openUpgrade() {
    if (mode !== 'preview') return;
    vault.openUpgrade();
    paywallOpen = true;
  }

  function startYearlyTrial() {
    if (mode !== 'preview') return;
    void vault.beginCheckout('premium', 'yearly');
  }

  function retryBilling() {
    void vault.loadBillingStatus();
  }
</script>

{#if mode === 'live'}
  <slot />
{:else}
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
    on:upgrade={openUpgrade}
    on:lock={() => vault.lockVault()}
    on:export={() => vault.exportEncryptedBackup()}
    on:import={() => (importOpen = true)}
    on:signout={() => vault.signOutAccount()}
  >
    <header
      class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-4"
    >
      <div class="flex min-w-0 items-center gap-2">
        <IconButton label="Open menu" class="lg:hidden" on:click={() => (sidebarOpen = true)}>
          <IconMenu2 size={18} stroke={1.7} />
        </IconButton>
        <div class="min-w-0">
          <h1 class="truncate text-[20px] font-semibold tracking-[-0.03em] text-ink">{copy.pageTitle}</h1>
          <p class="truncate text-[13px] text-mute">{copy.pageSubtitle}</p>
        </div>
      </div>
    </header>

    {#if mode === 'loading'}
      <div class="pp-status" data-premium-preview-loading role="status" aria-live="polite">
        <span class="pp-spinner" aria-hidden="true"></span>
        <p>Checking your plan…</p>
      </div>
    {:else if mode === 'error'}
      <div class="pp-status" data-premium-preview-error>
        <p role="alert">{snap.billingStatusError || 'Could not refresh your plan. Try again shortly.'}</p>
        <Button variant="secondary" disabled={Boolean(snap.billingLoading)} on:click={retryBilling}>
          <IconRefresh size={16} stroke={1.7} />
          Retry
        </Button>
      </div>
    {:else}
    <PremiumLockedPreview
      headline={copy.headline}
      body={copy.body}
      busy={Boolean(snap.billingBusy)}
      message={snap.billingMessage || ''}
      startTrial={startYearlyTrial}
    >
      {#if feature === 'burner'}
        <div class="pp-burner">
          <div class="pp-quota">
            <span>Monthly <strong>{burnerSample.monthlyRemaining}/{burnerSample.monthlyLimit}</strong></span>
            <span>Credits <strong>0</strong></span>
          </div>
          <div class="pp-grid">
            <section>
              <div class="pp-row">
                <span class="pp-kicker">Active number</span>
                <Badge>{burnerSample.exampleLabel}</Badge>
              </div>
              <strong class="pp-phone">{burnerSample.phone}</strong>
              <p>{burnerSample.service} · {burnerSample.country}</p>
              <div class="pp-sms">
                <p class="pp-kicker">{burnerSample.status}</p>
                <p class="pp-code">{burnerSample.code}</p>
                <p><strong>{burnerSample.smsFrom}</strong> — {burnerSample.smsText}</p>
              </div>
            </section>
            <section>
              <div class="pp-row">
                <h3>Get a burner number</h3>
                <Badge>{burnerSample.exampleLabel}</Badge>
              </div>
              <p>Country · United States</p>
              <p>Service · Steam</p>
              <div class="pp-fake-btn">Buy number</div>
            </section>
          </div>
        </div>
      {:else}
        <div class="pp-mail">
          <aside>
            <div class="pp-row">
              <h3>Mailboxes</h3>
              <Badge>{mailSample.exampleLabel}</Badge>
            </div>
            <div class="pp-box">
              <span class="pp-avatar">{mailSample.local.slice(0, 1).toUpperCase()}</span>
              <span>
                <strong>{mailSample.local}</strong>
                <small>{mailSample.domain}</small>
              </span>
            </div>
          </aside>
          <section>
            <div class="pp-row">
              <h3>Inbox</h3>
              <Badge>{mailSample.exampleLabel}</Badge>
            </div>
            {#each mailSample.messages as message (message.id)}
              <div class="pp-msg" class:unread={message.unread}>
                <strong>{message.from}</strong>
                <span>{message.time}</span>
                <p>{message.subject}</p>
                <small>{message.preview}</small>
              </div>
            {/each}
          </section>
          <article>
            <div class="pp-row">
              <h3>{mailSample.reader.subject}</h3>
              <Badge>{mailSample.exampleLabel}</Badge>
            </div>
            <p class="pp-from">{mailSample.reader.from}</p>
            <p class="pp-code">{mailSample.reader.code}</p>
            <p>{mailSample.reader.body}</p>
          </article>
        </div>
      {/if}
    </PremiumLockedPreview>
    {/if}
  </AppShell>

  {#if mode === 'preview'}
    <PaywallDialog
      bind:open={paywallOpen}
      reason="Private temp inbox and burner SMS are included with Premium."
      busy={snap.billingBusy}
      message={snap.billingMessage}
      on:close={() => {
        paywallOpen = false;
        vault.closeUpgrade();
      }}
      on:checkout={(e) => vault.beginCheckout('premium', e.detail)}
    />
  {/if}
  <ImportVaultDialog bind:open={importOpen} />
{/if}

<style>
  .pp-status {
    display: flex;
    flex: 1;
    min-height: 0;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    padding: 32px 20px;
    text-align: center;
  }

  .pp-status p {
    margin: 0;
    max-width: 36ch;
    font-size: 14px;
    line-height: 1.5;
    color: var(--color-ink-2);
  }

  .pp-spinner {
    width: 22px;
    height: 22px;
    border: 2px solid var(--color-line);
    border-top-color: var(--color-ink);
    border-radius: 99px;
    animation: pp-spin 0.8s linear infinite;
  }

  @keyframes pp-spin {
    to {
      transform: rotate(360deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .pp-spinner {
      animation: none;
      border-top-color: var(--color-line);
      background: var(--color-paper-3);
    }
  }

  .pp-mail,
  .pp-burner {
    height: 100%;
    min-height: 28rem;
    padding: 16px 20px 24px;
  }

  .pp-mail {
    display: grid;
    grid-template-columns: minmax(160px, 0.7fr) minmax(200px, 1fr) minmax(180px, 0.9fr);
    gap: 12px;
  }

  .pp-mail aside,
  .pp-mail section,
  .pp-mail article,
  .pp-grid section {
    border: 1px solid var(--color-line);
    border-radius: var(--radius-md);
    background: var(--color-paper);
    padding: 12px;
    min-width: 0;
  }

  .pp-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 10px;
  }

  h3 {
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    color: var(--color-ink);
  }

  .pp-box,
  .pp-msg {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 2px 10px;
    align-items: center;
    padding: 8px 0;
    border-top: 1px solid var(--color-line);
  }

  .pp-box {
    border-top: 0;
  }

  .pp-avatar {
    display: flex;
    height: 28px;
    width: 28px;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    background: var(--color-paper-3);
    font-size: 12px;
    font-weight: 600;
  }

  .pp-box strong,
  .pp-msg strong {
    font-size: 13px;
    color: var(--color-ink);
  }

  .pp-box small,
  .pp-msg small,
  .pp-from {
    color: var(--color-mute);
    font-size: 12px;
  }

  .pp-msg {
    grid-template-columns: 1fr auto;
  }

  .pp-msg p {
    grid-column: 1 / -1;
    margin: 0;
    font-size: 13px;
    color: var(--color-ink);
  }

  .pp-msg.unread strong {
    font-weight: 700;
  }

  .pp-code {
    margin: 8px 0;
    font-size: 22px;
    font-weight: 650;
    letter-spacing: 0.12em;
    font-variant-numeric: tabular-nums;
    color: var(--color-ink);
  }

  .pp-quota {
    display: flex;
    gap: 20px;
    margin-bottom: 14px;
    color: var(--color-mute);
    font-size: 13px;
  }

  .pp-quota strong {
    color: var(--color-ink);
    margin-left: 6px;
  }

  .pp-grid {
    display: grid;
    grid-template-columns: 1.2fr 0.8fr;
    gap: 12px;
  }

  .pp-phone {
    display: block;
    margin: 6px 0 4px;
    font-size: 26px;
    letter-spacing: -0.04em;
    color: var(--color-ink);
  }

  .pp-kicker {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-mute);
  }

  .pp-sms {
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px solid var(--color-line);
  }

  .pp-fake-btn {
    margin-top: 16px;
    display: flex;
    height: 40px;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    background: var(--color-ink);
    color: var(--color-paper);
    font-size: 13px;
    font-weight: 600;
  }

  @media (max-width: 900px) {
    .pp-mail,
    .pp-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
