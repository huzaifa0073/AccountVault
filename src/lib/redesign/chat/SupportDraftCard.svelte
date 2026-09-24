<script>
  import { createEventDispatcher } from 'svelte';
  import { IconCheck, IconHeadset, IconPencil, IconX } from '../icons.js';

  export let draft = {};
  export let busy = false;
  const dispatch = createEventDispatcher();
</script>

<article class="draft-card" aria-label="Review support ticket">
  <div class="draft-heading">
    <span class="draft-logo" aria-hidden="true"><IconHeadset size={19} stroke={1.8} /></span>
    <span class="draft-title">
      <small>Send to support</small>
      <strong>{draft.categoryLabel || 'Support ticket'}</strong>
    </span>
  </div>

  <dl>
    <div><dt>Subject</dt><dd>{draft.subject}</dd></div>
    <div><dt>Message</dt><dd class="clamp">{draft.description}</dd></div>
  </dl>

  <div class="draft-actions">
    <button class="confirm" type="button" disabled={busy} on:click={() => dispatch('action', 'confirm-support-draft')}>
      <IconCheck size={15} stroke={2} /><span>{busy ? 'Sending…' : 'Create ticket'}</span>
    </button>
    <button type="button" disabled={busy} on:click={() => dispatch('action', 'edit-support-draft')}>
      <IconPencil size={15} stroke={2} /><span>Edit</span>
    </button>
    <button type="button" disabled={busy} on:click={() => dispatch('action', 'cancel-support-draft')}>
      <IconX size={15} stroke={2} /><span>Cancel</span>
    </button>
  </div>
</article>

<style>
  .draft-card { width: min(100%, 316px); border: 1px solid var(--chat-accent-line); border-radius: 14px; background: var(--chat-card); padding: 13px; color: var(--color-ink); }
  .draft-heading { display: flex; align-items: center; gap: 10px; padding-bottom: 11px; }
  .draft-logo { display: grid; width: 38px; height: 38px; flex: 0 0 auto; place-items: center; border: 1px solid var(--chat-line); border-radius: 10px; background: var(--chat-hover); }
  .draft-title { display: grid; min-width: 0; gap: 1px; }
  .draft-title small { color: var(--color-mute); font-size: 10px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
  .draft-title strong { overflow: hidden; font-size: 15px; text-overflow: ellipsis; white-space: nowrap; }
  dl { display: grid; gap: 7px; margin: 0; border-top: 1px solid var(--chat-line); padding: 11px 0; }
  dl div { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 9px; font-size: 11.5px; line-height: 1.35; }
  dt { color: var(--color-mute); }
  dd { min-width: 0; margin: 0; overflow-wrap: anywhere; font-weight: 600; white-space: pre-wrap; }
  .clamp { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 5; line-clamp: 5; font-weight: 500; }
  .draft-actions { display: grid; grid-template-columns: 1.5fr 1fr 1fr; gap: 6px; }
  button { display: inline-flex; min-width: 0; min-height: 36px; align-items: center; justify-content: center; gap: 5px; border: 1px solid var(--chat-line-strong); border-radius: 9px; background: var(--chat-chip); color: var(--color-ink); font-size: 10.5px; font-weight: 700; transition: background-color 150ms ease, border-color 150ms ease, transform 150ms ease; }
  button:hover:not(:disabled) { border-color: var(--chat-accent-line); background: var(--chat-hover); }
  button:active:not(:disabled) { transform: scale(.98); }
  button:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  button:disabled { cursor: wait; opacity: .55; }
  button.confirm { border-color: var(--chat-accent-line); background: var(--chat-cta); color: var(--chat-cta-text); }
  button.confirm:hover:not(:disabled) { background: var(--chat-cta-hover); }
</style>
