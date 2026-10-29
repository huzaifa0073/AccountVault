<script>
  import { createEventDispatcher } from 'svelte';
  import Avatar from '../components/Avatar.svelte';
  import Button from '../components/Button.svelte';
  import CopyButton from '../components/CopyButton.svelte';
  import IconButton from '../components/IconButton.svelte';
  import { IconAlertTriangle, IconExternalLink, IconEye, IconEyeOff, IconRefresh } from '../icons.js';
  import { COPY, duplicateNote, openSignupLabel } from './copy.js';
  import { draftSaveControl, missingForSave } from './draft.js';
  import { androidApp } from '../../../app/android-app-mode.js';
  import { defaultGameIcon } from '../../../app/catalog.js';

  export let draft = {};
  export let busy = false;
  export let saved = false;
  export let access = { showPaywall: false, canMint: false, mode: 'loading' };
  export let minting = '';
  export let billingBusy = '';

  const dispatch = createEventDispatcher();
  const uid = Math.random().toString(36).slice(2, 8);
  let reveal = false;

  $: create = draft.mode !== 'save';
  $: missing = missingForSave(draft);
  $: saveControl = draftSaveControl({ busy, saved, missing, duplicate: Boolean(draft.duplicateId) });
  $: logo = draft.platform && !draft.needsPlatform ? defaultGameIcon(draft.platform) : '';
  $: showSignup = Boolean(draft.signupUrl) && (create || draft.wantsSignup);
  $: guessed = Boolean(draft.guessed?.username || draft.guessed?.password);
  $: typedPassword = Array.isArray(draft.provided) && draft.provided.includes('password');

  function edit(field, value) {
    dispatch('edit', { field, value });
  }
</script>

<article class="aa-card" class:create aria-label="Review {draft.platform || 'account'} details">
  <header class="aa-head">
    <Avatar name={draft.platform || '?'} src={logo} size={42} rounded="sm" />
    <div class="aa-title">
      <p class="aa-kicker">{saved ? COPY.savedLabel : create ? COPY.newLoginKicker : COPY.fromMessageKicker}</p>
      {#if draft.needsPlatform}
        <input
          class="aa-platform"
          value={draft.platform}
          placeholder={COPY.platformPlaceholder}
          aria-label={COPY.platformPlaceholder}
          autocomplete="off"
          on:input={(event) => edit('platform', event.currentTarget.value)}
          on:change={(event) => dispatch('platform', event.currentTarget.value)}
        />
      {:else}
        <h3>{draft.platform || 'Account'}</h3>
      {/if}
    </div>
    {#if draft.category && !draft.needsPlatform}
      <span class="aa-tag">{draft.category}</span>
    {/if}
  </header>

  {#if draft.duplicateId}
    <p class="aa-alert"><IconAlertTriangle size={15} stroke={2} />{duplicateNote(draft.platform)}</p>
  {/if}
  {#if guessed}
    <p class="aa-alert soft"><IconAlertTriangle size={15} stroke={2} />{COPY.guessedNote}</p>
  {/if}

  <div class="aa-fields">
    <div class="aa-field" class:hint={draft.guessed?.username}>
      <label for="aa-user-{uid}">Username</label>
      <div class="aa-control">
        <input
          id="aa-user-{uid}"
          value={draft.username}
          placeholder={create ? 'Pick a name below' : 'Optional'}
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          data-private="true"
          on:input={(event) => edit('username', event.currentTarget.value)}
        />
        {#if draft.username}<CopyButton value={draft.username} label="Copy username" />{/if}
      </div>
      {#if draft.suggestions?.length}
        <div class="aa-chips" role="group" aria-label="Username ideas">
          {#each draft.suggestions as name}
            <button type="button" class:active={draft.username === name} on:click={() => edit('username', name)}>
              {name}
            </button>
          {/each}
        </div>
        <p class="aa-note">{COPY.suggestionsNote}</p>
      {/if}
    </div>

    <div class="aa-field" class:bad={missing === 'email'}>
      <label for="aa-email-{uid}">Email</label>
      <div class="aa-control">
        <input
          id="aa-email-{uid}"
          type="email"
          inputmode="email"
          value={draft.email}
          placeholder="Optional"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          data-private="true"
          aria-invalid={missing === 'email'}
          on:input={(event) => edit('email', event.currentTarget.value)}
        />
        {#if draft.email}<CopyButton value={draft.email} label="Copy email" />{/if}
      </div>
      {#if missing === 'email'}<p class="aa-error">{COPY.emailInvalid}</p>{/if}
    </div>

    <div class="aa-field" class:need={missing === 'password'} class:hint={draft.guessed?.password}>
      <label for="aa-pass-{uid}">Password</label>
      <div class="aa-control">
        <input
          id="aa-pass-{uid}"
          class="mono"
          type={reveal ? 'text' : 'password'}
          value={draft.password}
          placeholder="Password"
          autocomplete="new-password"
          autocapitalize="off"
          spellcheck="false"
          data-private="true"
          on:input={(event) => edit('password', event.currentTarget.value)}
        />
        <IconButton size="sm" label={reveal ? COPY.hidePasswordLabel : COPY.showPasswordLabel} on:click={() => (reveal = !reveal)}>
          {#if reveal}<IconEyeOff size={16} stroke={1.8} />{:else}<IconEye size={16} stroke={1.8} />{/if}
        </IconButton>
        <IconButton size="sm" label={COPY.generatePasswordLabel} on:click={() => dispatch('generate')}>
          <IconRefresh size={16} stroke={1.8} />
        </IconButton>
        {#if draft.password}<CopyButton value={draft.password} label="Copy password" />{/if}
      </div>
      <p class="aa-note">
        {missing === 'password' ? COPY.needPassword : typedPassword || !create ? COPY.passwordTyped : COPY.passwordLocal}
      </p>
    </div>

    {#if draft.phone}
      <div class="aa-field">
        <label for="aa-phone-{uid}">Phone</label>
        <div class="aa-control">
          <input
            id="aa-phone-{uid}"
            type="tel"
            value={draft.phone}
            autocomplete="off"
            data-private="true"
            on:input={(event) => edit('phone', event.currentTarget.value)}
          />
          <CopyButton value={draft.phone} label="Copy phone" />
        </div>
      </div>
    {/if}

    <div class="aa-field">
      <label for="aa-notes-{uid}">Notes</label>
      <textarea
        id="aa-notes-{uid}"
        rows="2"
        value={draft.notes}
        placeholder="Optional"
        data-private="true"
        on:input={(event) => edit('notes', event.currentTarget.value)}
      ></textarea>
    </div>
  </div>

  {#if create}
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
        <p class="aa-sample">{COPY.sampleInbox} · {COPY.sampleLabel}</p>
        <p class="aa-sample">{COPY.samplePhone} · {COPY.sampleLabel}</p>
        <Button size="sm" disabled={Boolean(billingBusy)} on:click={() => dispatch('trial')}>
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
  {/if}

  <div class="aa-actions">
    <Button disabled={saveControl.disabled} on:click={() => dispatch('save')}>
      {saveControl.label}
    </Button>
    {#if showSignup}
      <a class="aa-link" href={draft.signupUrl} target="_blank" rel="noopener noreferrer">
        {openSignupLabel(draft.platform)}
        <IconExternalLink size={14} stroke={1.9} />
      </a>
    {/if}
  </div>
</article>

<style>
  .aa-card {
    width: 100%;
    max-width: 480px;
    border: 1px solid var(--color-line);
    border-radius: 20px;
    background: color-mix(in oklab, var(--color-paper-2) 72%, var(--color-paper));
    padding: 16px;
    box-shadow: 0 10px 30px -18px color-mix(in oklab, var(--color-ink) 40%, transparent);
    animation: aa-card-in 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .aa-head {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 14px;
  }
  .aa-title { flex: 1; min-width: 0; }
  .aa-kicker {
    margin: 0;
    color: color-mix(in oklab, var(--color-accent) 70%, var(--color-ink));
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .aa-head h3 {
    margin: 2px 0 0;
    overflow: hidden;
    font-size: 18px;
    font-weight: 650;
    letter-spacing: -0.01em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .aa-platform {
    width: 100%;
    margin-top: 4px;
    height: 36px;
    border: 1px solid color-mix(in oklab, var(--color-accent) 55%, var(--color-line));
    border-radius: 10px;
    background: var(--color-paper);
    padding: 0 10px;
    color: var(--color-ink);
    font: inherit;
    font-size: 15px;
    font-weight: 600;
  }
  .aa-tag {
    flex: 0 0 auto;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    padding: 3px 9px;
    color: var(--color-mute);
    font-size: 11px;
    font-weight: 600;
  }
  .aa-alert {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin: 0 0 12px;
    border: 1px solid color-mix(in oklab, var(--color-warn, #d9a400) 45%, var(--color-line));
    border-radius: 12px;
    background: color-mix(in oklab, var(--color-warn, #d9a400) 10%, transparent);
    padding: 9px 11px;
    font-size: 12.5px;
    line-height: 1.45;
  }
  .aa-alert.soft {
    border-color: var(--color-line);
    background: var(--color-paper);
    color: var(--color-mute);
  }
  .aa-alert :global(svg) { flex: 0 0 auto; margin-top: 1px; }
  .aa-fields { display: grid; gap: 12px; }
  .aa-field { display: grid; gap: 6px; min-width: 0; }
  .aa-field > label {
    color: var(--color-mute);
    font-size: 12px;
    font-weight: 600;
  }
  .aa-control {
    display: flex;
    align-items: center;
    gap: 2px;
    border: 1px solid var(--color-line);
    border-radius: 12px;
    background: var(--color-paper);
    padding: 0 4px 0 0;
    transition: border-color 150ms ease, box-shadow 150ms ease;
  }
  .aa-control:focus-within {
    border-color: color-mix(in oklab, var(--color-accent) 60%, var(--color-line));
    box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-accent) 16%, transparent);
  }
  .aa-field.need .aa-control {
    border-color: color-mix(in oklab, var(--color-accent) 70%, var(--color-line));
    border-style: dashed;
  }
  .aa-field.hint .aa-control { border-color: color-mix(in oklab, var(--color-warn, #d9a400) 55%, var(--color-line)); }
  .aa-field.bad .aa-control { border-color: color-mix(in oklab, var(--color-danger, #d33) 65%, var(--color-line)); }
  .aa-control input {
    flex: 1;
    min-width: 0;
    height: 42px;
    border: 0;
    background: transparent;
    padding: 0 12px;
    color: var(--color-ink);
    font: inherit;
    font-size: 14.5px;
    outline: none;
  }
  .aa-control input.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13.5px; }
  textarea {
    width: 100%;
    min-height: 64px;
    resize: vertical;
    border: 1px solid var(--color-line);
    border-radius: 12px;
    background: var(--color-paper);
    padding: 10px 12px;
    color: var(--color-ink);
    font: inherit;
    font-size: 14px;
    line-height: 1.45;
    outline: none;
    transition: border-color 150ms ease, box-shadow 150ms ease;
  }
  textarea:focus {
    border-color: color-mix(in oklab, var(--color-accent) 60%, var(--color-line));
    box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-accent) 16%, transparent);
  }
  .aa-note, .aa-fine, .aa-sample {
    margin: 0;
    color: var(--color-mute);
    font-size: 11.5px;
    line-height: 1.45;
  }
  .aa-error { margin: 0; color: var(--color-danger, #d33); font-size: 12px; }
  .aa-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .aa-chips button {
    border: 1px solid var(--color-line);
    border-radius: 999px;
    background: var(--color-paper);
    padding: 5px 10px;
    color: var(--color-ink);
    font-size: 12px;
    transition: border-color 150ms ease, background-color 150ms ease;
  }
  .aa-chips button:hover { border-color: color-mix(in oklab, var(--color-accent) 55%, var(--color-line)); }
  .aa-chips button.active {
    border-color: color-mix(in oklab, var(--color-accent) 70%, var(--color-line));
    background: color-mix(in oklab, var(--color-accent) 18%, var(--color-paper));
  }
  .aa-lock, .aa-mint {
    display: grid;
    gap: 8px;
    margin-top: 14px;
    border: 1px dashed var(--color-line);
    border-radius: 14px;
    padding: 12px;
    font-size: 13px;
  }
  .aa-lock p { margin: 0; }
  .aa-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 14px;
    margin-top: 16px;
  }
  .aa-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: color-mix(in oklab, var(--color-accent) 75%, var(--color-ink));
    font-size: 13px;
    font-weight: 600;
  }
  .aa-link:hover { text-decoration: underline; }
  @keyframes aa-card-in {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    .aa-card { animation: none; }
  }
  @media (max-width: 639px) {
    .aa-card { padding: 14px; border-radius: 18px; }
    .aa-control input { font-size: 16px; }
    textarea { font-size: 16px; }
    .aa-actions :global(button) { flex: 1 1 100%; }
  }
</style>
