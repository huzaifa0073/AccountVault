<script>
  import { createEventDispatcher } from 'svelte';
  import Button from '../components/Button.svelte';
  import CopyButton from '../components/CopyButton.svelte';
  import { COPY } from './copy.js';
  import { draftSaveControl } from './draft.js';
  import { androidApp } from '../../../app/android-app-mode.js';

  export let draft = {};
  export let busy = false;
  export let saved = false;
  export let editing = false;
  export let access = { showPaywall: false, canMint: false, mode: 'loading' };
  export let minting = '';
  export let billingBusy = '';

  const dispatch = createEventDispatcher();

  $: saveControl = draftSaveControl({ busy, saved });
</script>

<article class="aa-card" aria-label="Review {draft.platform || 'account'} details" class:saved>
  <header class="aa-head">
    <p class="aa-kicker">{saved ? COPY.savedLabel : 'Ready to save'}</p>
    <h3>{draft.platform || 'Account'}</h3>
  </header>

  <label class="aa-field">
    <span>Username</span>
    {#if editing}
      <input bind:value={draft.username} autocomplete="off" spellcheck="false" />
    {:else}
      <span class="aa-value">
        <strong>{draft.username || 'Add a username'}</strong>
        {#if draft.username}<CopyButton value={draft.username} label="Copy username" />{/if}
      </span>
    {/if}
  </label>
  {#if draft.suggestions?.length}
    <p class="aa-note">{COPY.suggestionsNote}</p>
    {#if editing}
      <div class="aa-chips">
        {#each draft.suggestions as name}
          <button type="button" class:active={draft.username === name} on:click={() => (draft.username = name)}>
            {name}
          </button>
        {/each}
      </div>
    {/if}
  {/if}

  <label class="aa-field">
    <span>Email</span>
    {#if editing}
      <input bind:value={draft.email} type="email" autocomplete="off" placeholder="Optional email" />
    {:else}
      <span class="aa-value">
        <strong>{draft.email || 'Optional email'}</strong>
        {#if draft.email}<CopyButton value={draft.email} label="Copy email" />{/if}
      </span>
    {/if}
  </label>

  <label class="aa-field">
    <span>Password</span>
    {#if editing}
      <input bind:value={draft.password} autocomplete="new-password" spellcheck="false" />
    {:else}
      <span class="aa-value">
        <strong class="aa-secret">{draft.password}</strong>
        <CopyButton value={draft.password} label="Copy password" />
      </span>
    {/if}
  </label>
  <p class="aa-note">{COPY.passwordLocal}</p>

  <label class="aa-field">
    <span>Notes</span>
    {#if editing}
      <textarea bind:value={draft.notes} rows="3"></textarea>
    {:else}
      <span class="aa-value wrap">{draft.notes}</span>
    {/if}
  </label>

  {#if access.mode === 'loading'}
    <p class="aa-note" role="status">{COPY.checkingPlan}</p>
  {:else if access.mode === 'retry'}
    <div class="aa-lock" data-assistant-plan="unknown">
      <p>{COPY.unknownPlan}</p>
      <p>{$androidApp ? COPY.appBillingRetry : COPY.billingRetry}</p>
      <Button size="sm" variant="secondary" on:click={() => dispatch('retry-billing')}>{COPY.retryLabel}</Button>
    </div>
  {:else if access.showPaywall && $androidApp}
    <!-- Android app (Google Play): no trial, price, or checkout button. -->
    <div class="aa-lock" data-assistant-lock="E001">
      <p class="sr-only">{COPY.lockedControl}</p>
      <p>{COPY.appInboxLock}</p>
    </div>
  {:else if access.showPaywall}
    <div class="aa-lock" data-assistant-lock="E001">
      <p class="sr-only">{COPY.lockedControl}</p>
      <p>{COPY.freeInboxLock}</p>
      <p class="aa-value muted">{COPY.sampleInbox} · {COPY.sampleLabel}</p>
      <p class="aa-value muted">{COPY.samplePhone} · {COPY.sampleLabel}</p>
      <Button
        size="sm"
        disabled={Boolean(billingBusy)}
        on:click={() => dispatch('trial')}
      >
        {COPY.trialCta}
      </Button>
      <p class="aa-fine">{COPY.trialFinePrint}</p>
    </div>
  {:else if access.canMint}
    <div class="aa-mint">
      {#if draft.mintedInbox}
        <p class="aa-note">{COPY.inboxReady}</p>
        <Button size="sm" variant="ghost" disabled={Boolean(minting)} on:click={() => dispatch('keep-inbox')}>
          {COPY.keepInboxLabel}
        </Button>
      {:else}
        <Button size="sm" variant="secondary" disabled={Boolean(minting)} on:click={() => dispatch('mint-inbox')}>
          {minting === 'inbox' ? COPY.mintingInbox : COPY.mintInboxLabel}
        </Button>
      {/if}
      {#if $androidApp}
        <!-- No burner numbers in the Android app. -->
      {:else if draft.phone}
        <p class="aa-note">{COPY.burnerReady} {draft.phone}</p>
      {:else}
        <Button size="sm" variant="ghost" disabled={Boolean(minting)} on:click={() => dispatch('mint-burner')}>
          {minting === 'burner' ? COPY.mintingBurner : COPY.mintBurnerLabel}
        </Button>
      {/if}
    </div>
  {/if}

  <div class="aa-actions">
    <Button disabled={saveControl.disabled} on:click={() => dispatch('save')}>
      {saveControl.label}
    </Button>
    <Button variant="secondary" disabled={busy || saved} on:click={() => dispatch('toggle-edit')}>
      {COPY.editLabel}
    </Button>
  </div>
</article>

<style>
  .aa-card {
    width: min(100%, 360px);
    border: 1px solid var(--chat-accent-line, var(--color-line));
    border-radius: 16px;
    background: var(--color-paper);
    padding: 14px;
  }
  .aa-kicker {
    margin: 0;
    color: var(--color-mute);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .aa-head h3 {
    margin: 2px 0 12px;
    font-size: 16px;
  }
  .aa-field {
    display: grid;
    gap: 4px;
    margin-bottom: 10px;
    font-size: 12px;
  }
  .aa-field > span:first-child {
    color: var(--color-mute);
    font-weight: 600;
  }
  .aa-value {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-width: 0;
  }
  .aa-value.wrap { display: block; overflow-wrap: anywhere; }
  .aa-value.muted { color: var(--color-mute); }
  .aa-secret { overflow-wrap: anywhere; font-family: ui-monospace, monospace; font-size: 12px; }
  input, textarea {
    width: 100%;
    border: 1px solid var(--color-line);
    border-radius: 10px;
    background: var(--color-paper-2);
    padding: 8px 10px;
    color: var(--color-ink);
    font: inherit;
  }
  .aa-note, .aa-fine {
    margin: 0 0 10px;
    color: var(--color-mute);
    font-size: 11px;
    line-height: 1.45;
  }
  .aa-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: -4px 0 10px; }
  .aa-chips button {
    border: 1px solid var(--color-line);
    border-radius: 999px;
    background: var(--color-paper-2);
    padding: 4px 8px;
    font-size: 11px;
  }
  .aa-chips button.active { border-color: var(--color-ink); background: var(--color-ink); color: var(--color-paper); }
  .aa-lock, .aa-mint {
    display: grid;
    gap: 8px;
    margin: 10px 0;
    border: 1px dashed var(--color-line);
    border-radius: 12px;
    padding: 10px;
  }
  .aa-actions { display: grid; grid-template-columns: 1.4fr 1fr; gap: 8px; }
  @media (max-width: 639px) {
    .aa-card { width: 100%; }
    .aa-actions { grid-template-columns: 1fr; }
  }
</style>
