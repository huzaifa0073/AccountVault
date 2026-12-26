<script>
  import { createEventDispatcher, onDestroy } from 'svelte';
  import IconButton from './IconButton.svelte';
  import { brandForPlatform, brandMarkStyle } from '../admin-shared-brand.js';
  import {
    IconCheck,
    IconCopy,
    IconExternalLink,
    IconEye,
    IconEyeOff,
    IconPencil,
    IconTrash,
    IconWorld
  } from '../icons.js';

  /** @type {any} */
  export let account = {};
  /** @type {(value: string, label: string) => Promise<boolean | void> | boolean | void} */
  export let onCopy = () => {};
  /** @type {() => Promise<void>} Throws with a message to show. */
  export let onDelete = async () => {};
  export let editDisabled = false;
  export let deleteDisabled = false;

  const dispatch = createEventDispatcher();

  let revealed = false;
  let copiedKey = '';
  let copyTimer;
  let copyError = '';
  let confirming = false;
  let deleteError = '';
  let copyRequest = 0;

  $: brand = brandForPlatform(account.platform);
  $: mark = brandMarkStyle(brand);
  $: title = account.title || account.platform || 'Untitled login';
  /** Agents can fill in the link, so anything that isn't a web address is not clickable. */
  $: link = /^https?:\/\//i.test(account.url || '') ? account.url : '';
  $: credentials = [
    { key: 'username', label: 'Username', value: account.username },
    { key: 'email', label: 'Email', value: account.email },
    { key: 'password', label: 'Password', value: account.password }
  ].filter((field) => field.value);

  onDestroy(() => {
    copyRequest += 1;
    clearTimeout(copyTimer);
  });

  function maskSecret(value) {
    const text = String(value || '');
    if (!text) return '';
    return '•'.repeat(Math.min(12, Math.max(8, text.length)));
  }

  function askDelete() {
    confirming = !confirming;
    deleteError = '';
  }

  async function remove() {
    deleteError = '';
    try {
      await onDelete();
    } catch (err) {
      deleteError = err?.message || 'Could not delete this login. Try again.';
    }
  }

  async function copyValue(key, value, label) {
    const text = String(value || '');
    if (!text) return;
    const request = ++copyRequest;
    copiedKey = '';
    copyError = '';
    clearTimeout(copyTimer);
    try {
      const success = await onCopy(text, `${label} copied`);
      if (request !== copyRequest) return;
      if (success === false) throw new Error('Copy failed');
      copiedKey = key;
      copyTimer = setTimeout(() => (copiedKey = ''), 1600);
    } catch {
      if (request === copyRequest) copyError = `Could not copy ${label.toLowerCase()}. Try again.`;
    }
  }
</script>

<article class="shared-card">
  <div class="shared-card-top">
    <div
      class="shared-brand"
      style:--brand-icon={mark.iconColor}
      style:--brand-fill={mark.background}
      style:--brand-stroke={mark.border}
      style:--brand-glow={mark.glow}
      aria-hidden="true"
    >
      {#if brand?.icon}
        <svg viewBox="0 0 24 24" fill="currentColor" focusable="false">
          <path d={brand.icon.path}></path>
        </svg>
      {:else if brand?.letter}
        <span class="shared-letter">{brand.letter}</span>
      {:else}
        <IconWorld size={18} stroke={1.8} />
      {/if}
    </div>

    <div class="shared-heading">
      <div class="shared-title-row">
        <h3 class="shared-title" title={title}>{title}</h3>
        {#if link}
          <a class="shared-link" href={link} target="_blank" rel="noreferrer" aria-label="Open login page">
            <IconExternalLink size={14} stroke={1.8} />
          </a>
        {/if}
      </div>
      <p class="shared-meta">
        {account.platform || 'Unknown'}
        {#if account.category}
          <span aria-hidden="true">·</span>
          {account.category}
        {/if}
      </p>
    </div>

    <div class="shared-actions">
      <IconButton label={`Edit ${title}`} size="sm" disabled={editDisabled} on:click={() => dispatch('edit')}>
        <IconPencil size={15} stroke={1.7} />
      </IconButton>
      <IconButton label={`Remove ${title}`} size="sm" disabled={deleteDisabled} on:click={askDelete}>
        <IconTrash size={15} stroke={1.7} />
      </IconButton>
    </div>
  </div>

  {#if confirming}
    <div class="shared-confirm" role="alert">
      <p>Delete {title} for every admin? This can't be undone.</p>
      <div>
        <button type="button" on:click={() => (confirming = false)}>Keep it</button>
        <button type="button" class="is-danger" disabled={deleteDisabled} on:click={remove}>Delete login</button>
      </div>
      {#if deleteError}<p class="text-danger">{deleteError}</p>{/if}
    </div>
  {/if}

  <div class="shared-fields">
    {#each credentials as field (field.key)}
      <div class="shared-field" class:has-reveal={field.key === 'password'}>
        <button
          type="button"
          class="shared-copy"
          class:is-copied={copiedKey === field.key}
          aria-label={`Copy ${field.label.toLowerCase()} for ${title}`}
          on:click={() => copyValue(field.key, field.value, field.label)}
        >
          <span class="shared-label">{field.label}</span>
          <span class="shared-value" class:shared-secret={field.key === 'password'}>
            {field.key === 'password' && !revealed ? maskSecret(field.value) : field.value}
          </span>
          <span class="shared-copy-action" aria-hidden="true">
            {#if copiedKey === field.key}
              <IconCheck size={16} stroke={1.8} />
              Copied
            {:else}
              <IconCopy size={16} stroke={1.7} />
              Copy
            {/if}
          </span>
        </button>
        {#if field.key === 'password'}
          <button
            type="button"
            class="shared-reveal"
            aria-label={`${revealed ? 'Hide' : 'Show'} password for ${title}`}
            aria-pressed={revealed}
            on:click={() => (revealed = !revealed)}
          >
            {#if revealed}
              <IconEyeOff size={17} stroke={1.7} />
            {:else}
              <IconEye size={17} stroke={1.7} />
            {/if}
          </button>
        {/if}
      </div>
    {/each}

    {#if !credentials.length}
      <p class="shared-empty-fields">No credentials saved for this login.</p>
    {/if}
  </div>

  {#if account.notes}
    <details class="shared-notes">
      <summary>Notes</summary>
      <p>{account.notes}</p>
    </details>
  {/if}
  <span class="sr-only" role="status">{copiedKey ? `${copiedKey} copied` : ''}</span>
  {#if copyError}
    <p class="text-[12px] text-danger" role="alert">{copyError}</p>
  {/if}
</article>

<style>
  .shared-card {
    display: flex;
    flex-direction: column;
    min-width: 0;
    gap: 10px;
    padding: 12px;
    border: 1px solid var(--color-line);
    border-radius: 16px;
    background: var(--color-paper);
    transition: border-color 150ms ease, background-color 150ms ease;
  }

  .shared-card:hover {
    border-color: color-mix(in oklab, var(--color-line) 70%, var(--color-ink));
    background: color-mix(in oklab, var(--color-paper) 88%, var(--color-paper-2));
  }

  .shared-confirm {
    display: grid;
    gap: 8px;
    padding: 10px 12px;
    border: 1px solid color-mix(in oklab, var(--color-danger) 45%, var(--color-line));
    border-radius: 12px;
    font-size: 12px;
    color: var(--color-ink);
    overflow-wrap: anywhere;
  }

  .shared-confirm div {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .shared-confirm button {
    height: 36px;
    padding: 0 12px;
    border: 1px solid var(--color-line);
    border-radius: 10px;
    font-weight: 600;
  }

  .shared-confirm button:hover {
    background: var(--color-paper-3);
  }

  .shared-confirm button:disabled {
    opacity: 0.5;
    pointer-events: none;
  }

  .shared-confirm button:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .shared-confirm .is-danger {
    color: var(--color-danger);
  }

  .shared-card-top {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
  }

  .shared-brand {
    display: inline-flex;
    height: 34px;
    width: 34px;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--brand-stroke);
    border-radius: 12px;
    background: var(--brand-fill);
    box-shadow: var(--brand-glow);
    color: var(--brand-icon);
  }

  .shared-brand svg {
    width: 18px;
    height: 18px;
  }

  .shared-letter {
    font-size: 13px;
    font-weight: 800;
    letter-spacing: -0.04em;
    line-height: 1;
  }

  .shared-heading {
    min-width: 0;
  }

  .shared-title-row {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 6px;
  }

  .shared-title {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--color-ink);
    font-size: 13px;
    font-weight: 650;
    letter-spacing: -0.01em;
    line-height: 1.3;
  }

  .shared-link {
    display: inline-flex;
    color: var(--color-mute);
  }

  .shared-link:hover,
  .shared-link:focus-visible {
    color: var(--color-ink);
  }

  .shared-meta {
    margin-top: 2px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--color-mute);
    font-size: 11px;
    line-height: 1.4;
  }

  .shared-actions {
    display: inline-flex;
    align-items: center;
    gap: 2px;
  }

  .shared-fields {
    display: grid;
    gap: 6px;
  }

  .shared-field {
    display: grid;
    min-width: 0;
    gap: 4px;
  }

  .shared-field.has-reveal {
    grid-template-columns: minmax(0, 1fr) 44px;
  }

  .shared-copy,
  .shared-reveal {
    min-height: 44px;
    border: 1px solid var(--color-line);
    border-radius: 9px;
    background: var(--color-paper-2);
    color: var(--color-ink);
    cursor: pointer;
  }

  .shared-copy {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: 10px;
    align-items: center;
    min-width: 0;
    padding: 6px 10px;
    text-align: left;
  }

  .shared-copy-action {
    grid-column: 2;
    grid-row: 1 / 3;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-width: 60px;
    font-size: 11px;
    font-weight: 600;
  }

  .shared-reveal {
    display: grid;
    place-items: center;
  }

  .shared-copy:hover,
  .shared-reveal:hover {
    border-color: var(--color-accent);
    background: var(--color-paper-3);
  }

  .shared-copy:focus-visible,
  .shared-reveal:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .shared-copy.is-copied .shared-copy-action {
    color: var(--color-ok);
  }

  .shared-label {
    color: var(--color-mute);
    font-size: 10px;
    font-weight: 650;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    line-height: 1.2;
  }

  .shared-value {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--color-ink);
    font-size: 13px;
    line-height: 1.4;
  }

  .shared-secret {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    letter-spacing: 0.04em;
  }

  .shared-empty-fields,
  .shared-notes {
    color: var(--color-mute);
    font-size: 12px;
    line-height: 1.45;
  }

  .shared-notes {
    border-top: 1px solid var(--color-line);
    padding-top: 7px;
  }

  .shared-notes summary {
    cursor: pointer;
    font-size: 11px;
  }

  .shared-notes summary:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .shared-notes p {
    margin-top: 6px;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }

  @media (max-width: 639px) {
    .shared-actions {
      gap: 0;
    }
  }
</style>
