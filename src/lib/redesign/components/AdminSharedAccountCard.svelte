<script>
  import { createEventDispatcher } from 'svelte';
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
  /** @type {(value: string, label: string) => void} */
  export let onCopy = () => {};
  export let editDisabled = false;
  export let deleteDisabled = false;

  const dispatch = createEventDispatcher();

  let revealed = false;
  let copiedKey = '';
  let copyTimer;

  $: brand = brandForPlatform(account.platform);
  $: mark = brandMarkStyle(brand);
  $: title = account.title || account.platform || 'Untitled login';
  $: identity = account.email || account.username || '';

  function maskSecret(value) {
    const text = String(value || '');
    if (!text) return '';
    return '•'.repeat(Math.min(12, Math.max(8, text.length)));
  }

  async function copyValue(key, value, label) {
    const text = String(value || '');
    if (!text) return;
    copiedKey = key;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      if (copiedKey === key) copiedKey = '';
    }, 1400);
    onCopy(text, label);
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
        <h3 class="shared-title">{title}</h3>
        {#if account.url}
          <a class="shared-link" href={account.url} target="_blank" rel="noreferrer" aria-label="Open login page">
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
      <IconButton label={`Remove ${title}`} size="sm" disabled={deleteDisabled} on:click={() => dispatch('delete')}>
        <IconTrash size={15} stroke={1.7} />
      </IconButton>
    </div>
  </div>

  <div class="shared-fields">
    {#if account.username}
      <div class="shared-field">
        <span class="shared-label">Username</span>
        <p class="shared-value">{account.username}</p>
        <IconButton
          label={copiedKey === 'username' ? 'Username copied' : 'Copy username'}
          size="sm"
          on:click={() => copyValue('username', account.username, `Copied ${account.username}`)}
        >
          {#if copiedKey === 'username'}
            <IconCheck size={14} stroke={1.8} class="text-ok" />
          {:else}
            <IconCopy size={14} stroke={1.7} />
          {/if}
        </IconButton>
      </div>
    {/if}

    {#if account.email}
      <div class="shared-field">
        <span class="shared-label">Email</span>
        <p class="shared-value">{account.email}</p>
        <IconButton
          label={copiedKey === 'email' ? 'Email copied' : 'Copy email'}
          size="sm"
          on:click={() => copyValue('email', account.email, `Copied ${account.email}`)}
        >
          {#if copiedKey === 'email'}
            <IconCheck size={14} stroke={1.8} class="text-ok" />
          {:else}
            <IconCopy size={14} stroke={1.7} />
          {/if}
        </IconButton>
      </div>
    {/if}

    {#if account.password}
      <div class="shared-field">
        <span class="shared-label">Password</span>
        <p class="shared-value shared-secret">{revealed ? account.password : maskSecret(account.password)}</p>
        <IconButton
          label={revealed ? 'Hide password' : 'Show password'}
          size="sm"
          on:click={() => (revealed = !revealed)}
        >
          {#if revealed}
            <IconEyeOff size={14} stroke={1.7} />
          {:else}
            <IconEye size={14} stroke={1.7} />
          {/if}
        </IconButton>
        <IconButton
          label={copiedKey === 'password' ? 'Password copied' : 'Copy password'}
          size="sm"
          on:click={() => copyValue('password', account.password, 'Copied password')}
        >
          {#if copiedKey === 'password'}
            <IconCheck size={14} stroke={1.8} class="text-ok" />
          {:else}
            <IconCopy size={14} stroke={1.7} />
          {/if}
        </IconButton>
      </div>
    {/if}

    {#if !account.username && !account.email && !account.password}
      <p class="shared-empty-fields">{identity || 'No credentials saved for this login.'}</p>
    {/if}
  </div>

  {#if account.notes}
    <p class="shared-notes">{account.notes}</p>
  {/if}
</article>

<style>
  .shared-card {
    display: grid;
    gap: 10px;
    padding: 12px 12px 12px 12px;
    border: 1px solid var(--color-line);
    border-radius: 16px;
    background: var(--color-paper);
    transition: border-color 150ms ease, background-color 150ms ease;
  }

  .shared-card:hover {
    border-color: color-mix(in oklab, var(--color-line) 70%, var(--color-ink));
    background: color-mix(in oklab, var(--color-paper) 88%, var(--color-paper-2));
  }

  .shared-card-top {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
  }

  .shared-brand {
    display: inline-flex;
    height: 40px;
    width: 40px;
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
    gap: 4px;
  }

  .shared-field {
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr) auto auto;
    align-items: center;
    min-height: 32px;
    padding: 0 2px 0 4px;
    border-radius: 10px;
  }

  .shared-label {
    color: var(--color-mute);
    font-size: 10px;
    font-weight: 650;
    letter-spacing: 0.06em;
    text-transform: uppercase;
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
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  @media (max-width: 639px) {
    .shared-card-top {
      grid-template-columns: auto minmax(0, 1fr);
    }

    .shared-actions {
      grid-column: 1 / -1;
      justify-content: flex-end;
    }

    .shared-field {
      grid-template-columns: 72px minmax(0, 1fr) auto auto;
    }
  }
</style>
