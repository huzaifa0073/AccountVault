<script>
  import { createEventDispatcher } from 'svelte';
  import { builtinAccountLogo, isFullBleedLogo } from '../../../app/catalog.js';
  import { IconCheck, IconPencil, IconX } from '../icons.js';

  export let draft = {};
  export let busy = false;
  const dispatch = createEventDispatcher();
  $: logo = builtinAccountLogo(draft.platform || '');
  $: isFullBleed = isFullBleedLogo(logo, draft.platform);
</script>

<article class="draft-card" aria-label={`Review ${draft.platform || 'account'} account`}>
  <div class="draft-heading">
    <span class="draft-logo" class:full-bleed={isFullBleed} aria-hidden="true">
      {#if logo}<img src={logo} alt="" />{:else}{(draft.platform || 'A').slice(0, 1).toUpperCase()}{/if}
    </span>
    <span class="draft-title">
      <small>Ready to add</small>
      <strong>{draft.platform || 'Account'}</strong>
    </span>
  </div>

  <dl>
    {#if draft.displayName}<div><dt>Display name</dt><dd>{draft.displayName}</dd></div>{/if}
    <div><dt>Email</dt><dd>{draft.email}</dd></div>
    {#if draft.username}<div><dt>Username / ID</dt><dd>{draft.username}</dd></div>{/if}
    <div><dt>Password</dt><dd aria-label="Password hidden">••••••••</dd></div>
    <div><dt>Category</dt><dd>{draft.category}</dd></div>
    {#if draft.websiteUrl}<div><dt>Website</dt><dd class="truncate">{draft.websiteUrl}</dd></div>{/if}
    {#if draft.tags?.length}<div><dt>Tags</dt><dd>{draft.tags.join(', ')}</dd></div>{/if}
  </dl>

  <div class="draft-actions">
    <button class="confirm" type="button" disabled={busy} on:click={() => dispatch('action', 'confirm-account-draft')}>
      <IconCheck size={15} stroke={2} /><span>{busy ? 'Adding…' : 'Add account'}</span>
    </button>
    <button type="button" disabled={busy} on:click={() => dispatch('action', 'edit-account-draft')}>
      <IconPencil size={15} stroke={2} /><span>Edit</span>
    </button>
    <button type="button" disabled={busy} on:click={() => dispatch('action', 'cancel-account-draft')}>
      <IconX size={15} stroke={2} /><span>Cancel</span>
    </button>
  </div>
</article>

<style>
  .draft-card { width: min(100%, 316px); border: 1px solid var(--chat-accent-line); border-radius: 14px; background: var(--chat-card); padding: 13px; color: var(--color-ink); }
  .draft-heading { display: flex; align-items: center; gap: 10px; padding-bottom: 11px; }
  .draft-logo { display: grid; width: 38px; height: 38px; flex: 0 0 auto; place-items: center; overflow: hidden; border: 1px solid var(--chat-line); border-radius: 10px; background: var(--chat-hover); font-weight: 700; }
  .draft-logo img { width: 24px; height: 24px; object-fit: contain; }
  .draft-logo.full-bleed { background: #2b72e6; }
  .draft-logo.full-bleed img { width: 100%; height: 100%; object-fit: cover; }
  .draft-title { display: grid; min-width: 0; gap: 1px; }
  .draft-title small { color: var(--color-mute); font-size: 10px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
  .draft-title strong { overflow: hidden; font-size: 15px; text-overflow: ellipsis; white-space: nowrap; }
  dl { display: grid; gap: 7px; margin: 0; border-top: 1px solid var(--chat-line); padding: 11px 0; }
  dl div { display: grid; grid-template-columns: 86px minmax(0, 1fr); gap: 9px; font-size: 11.5px; line-height: 1.35; }
  dt { color: var(--color-mute); }
  dd { min-width: 0; margin: 0; overflow-wrap: anywhere; font-weight: 600; }
  .truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .draft-actions { display: grid; grid-template-columns: 1.5fr 1fr 1fr; gap: 6px; }
  button { display: inline-flex; min-width: 0; min-height: 36px; align-items: center; justify-content: center; gap: 5px; border: 1px solid var(--chat-line-strong); border-radius: 9px; background: var(--chat-chip); color: var(--color-ink); font-size: 10.5px; font-weight: 700; transition: background-color 150ms ease, border-color 150ms ease, transform 150ms ease; }
  button:hover:not(:disabled) { border-color: var(--chat-accent-line); background: var(--chat-hover); }
  button:active:not(:disabled) { transform: scale(.98); }
  button:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  button:disabled { cursor: wait; opacity: .55; }
  button.confirm { border-color: var(--chat-accent-line); background: var(--chat-cta); color: var(--chat-cta-text); }
  button.confirm:hover:not(:disabled) { background: var(--chat-cta-hover); }
</style>
