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
  import { IconDeviceMobile, IconMail, IconMenu2, IconRefresh } from '../icons.js';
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
      features={copy.features}
      alsoIncluded={copy.alsoIncluded}
      exampleCaption={copy.exampleCaption}
      busy={Boolean(snap.billingBusy)}
      message={snap.billingMessage || ''}
      startTrial={startYearlyTrial}
      seePlans={openUpgrade}
    >
      {#if feature === 'burner'}
        <div class="ex-card">
          <div class="ex-head">
            <span class="ex-title">
              <IconDeviceMobile size={15} stroke={1.8} />
              <strong>{burnerSample.phone}</strong>
            </span>
            <span class="ex-tag">{burnerSample.exampleLabel}</span>
          </div>
          <div class="ex-facts">
            <span><small>Service</small>{burnerSample.service}</span>
            <span><small>Country</small>{burnerSample.country}</span>
            <span><small>This month</small>{burnerSample.monthlyRemaining} of {burnerSample.monthlyLimit} left</span>
          </div>
          <div class="ex-sms">
            <div class="ex-line">
              <strong>{burnerSample.smsFrom}</strong>
              <span>now</span>
            </div>
            <p>{burnerSample.smsText}</p>
          </div>
          <div class="ex-code-row">
            <span>Code</span>
            <span class="ex-code ex-code-big">{burnerSample.code}</span>
          </div>
        </div>
      {:else}
        <div class="ex-card">
          <div class="ex-head">
            <span class="ex-title">
              <IconMail size={15} stroke={1.8} />
              <strong>{mailSample.local}</strong><span class="ex-domain">{mailSample.domain}</span>
            </span>
            <span class="ex-tag">{mailSample.exampleLabel}</span>
          </div>
          <ul class="ex-list">
            {#each mailSample.messages as message, index (message.id)}
              <li class:ex-open={index === 0}>
                <span class="ex-avatar">{message.from.slice(0, 1)}</span>
                <span class="ex-msg">
                  <span class="ex-line">
                    <strong>{message.from}</strong>
                    <span>{message.time}</span>
                  </span>
                  <span class="ex-subject">{message.subject}</span>
                  <span class="ex-preview">{message.preview}</span>
                </span>
                {#if message.code}
                  <span class="ex-code">{message.code}</span>
                {/if}
              </li>
            {/each}
          </ul>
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

  .ex-card {
    overflow: hidden;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-lg);
    background: var(--color-paper-2);
    box-shadow:
      0 1px 0 color-mix(in oklab, var(--color-ink) 4%, transparent) inset,
      0 24px 48px -24px color-mix(in oklab, #000 55%, transparent);
  }

  .ex-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 16px;
    border-bottom: 1px solid var(--color-line);
  }

  .ex-title {
    display: inline-flex;
    min-width: 0;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    color: var(--color-ink);
  }

  .ex-title :global(svg) {
    flex-shrink: 0;
    color: var(--color-mute);
  }

  .ex-title strong {
    font-weight: 600;
  }

  .ex-domain {
    margin-left: -8px;
    color: var(--color-mute);
  }

  .ex-tag {
    flex-shrink: 0;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    padding: 2px 9px;
    font-size: 11.5px;
    font-weight: 500;
    color: var(--color-mute);
  }

  .ex-list {
    margin: 0;
    padding: 6px;
    list-style: none;
  }

  .ex-list li {
    display: grid;
    grid-template-columns: 32px minmax(0, 1fr) auto;
    gap: 12px;
    align-items: center;
    border-radius: var(--radius-md);
    padding: 11px 10px;
  }

  .ex-list li + li {
    margin-top: 2px;
  }

  .ex-list li.ex-open {
    background: var(--color-paper-3);
  }

  .ex-avatar {
    display: inline-flex;
    height: 32px;
    width: 32px;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    background: var(--color-paper);
    border: 1px solid var(--color-line);
    font-size: 13px;
    font-weight: 600;
    color: var(--color-ink);
  }

  .ex-msg {
    display: grid;
    min-width: 0;
    gap: 1px;
  }

  .ex-line {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    font-size: 13.5px;
    color: var(--color-ink);
  }

  .ex-line strong {
    font-weight: 600;
  }

  .ex-line span {
    flex-shrink: 0;
    font-size: 12px;
    color: var(--color-mute);
  }

  .ex-subject,
  .ex-preview {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .ex-subject {
    font-size: 13px;
    color: var(--color-ink-2);
  }

  .ex-preview {
    font-size: 12.5px;
    color: var(--color-mute);
  }

  .ex-code {
    border-radius: 8px;
    background: color-mix(in oklab, var(--color-accent) 16%, transparent);
    padding: 5px 9px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.08em;
    color: var(--color-accent);
  }

  .ex-code-big {
    font-size: 18px;
    padding: 6px 12px;
  }

  .ex-facts {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    padding: 14px 16px;
    border-bottom: 1px solid var(--color-line);
    font-size: 13px;
    color: var(--color-ink);
  }

  .ex-facts small {
    display: block;
    margin-bottom: 2px;
    font-size: 11.5px;
    color: var(--color-mute);
  }

  .ex-sms {
    margin: 16px;
    border-radius: 14px 14px 14px 4px;
    background: var(--color-paper-3);
    padding: 12px 14px;
  }

  .ex-sms p {
    margin: 4px 0 0;
    font-size: 13px;
    line-height: 1.5;
    color: var(--color-ink-2);
  }

  .ex-code-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 0 16px 16px;
    font-size: 13px;
    color: var(--color-mute);
  }

  @media (max-width: 520px) {
    .ex-facts {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
