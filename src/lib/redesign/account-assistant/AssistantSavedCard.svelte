<script>
  import { createEventDispatcher } from 'svelte';
  import Avatar from '../components/Avatar.svelte';
  import Button from '../components/Button.svelte';
  import CopyButton from '../components/CopyButton.svelte';
  import { IconCheck, IconExternalLink } from '../icons.js';
  import { COPY } from './copy.js';
  import { defaultGameIcon } from '../../../app/catalog.js';

  export let draft = {};
  export let accountId = '';
  const dispatch = createEventDispatcher();

  $: logo = draft.platform ? defaultGameIcon(draft.platform) : '';
  // New logins still need the official signup, so keep the details handy.
  $: signup = Boolean(draft.signupUrl) && (draft.mode !== 'save' || draft.wantsSignup);
</script>

<article class="aa-saved" aria-label="Saved {draft.platform || 'account'} credentials">
  <div class="aa-row">
    <Avatar name={draft.platform || '?'} src={logo} size={38} rounded="sm" />
    <div class="aa-text">
      <p class="aa-kicker"><IconCheck size={12} stroke={2.4} />Saved to vault</p>
      <h3>{draft.platform || 'Account'}</h3>
      {#if draft.username || draft.email}<p class="aa-sub">{draft.username || draft.email}</p>{/if}
    </div>
    {#if accountId}
      <Button size="sm" variant="secondary" on:click={() => dispatch('open-entry', accountId)}>{COPY.openEntryLabel}</Button>
    {/if}
  </div>

  {#if signup}
    <ul>
      {#if draft.username}
        <li><span>Username</span><strong>{draft.username}</strong><CopyButton value={draft.username} label="Copy username" /></li>
      {/if}
      {#if draft.email}
        <li><span>Email</span><strong>{draft.email}</strong><CopyButton value={draft.email} label="Copy email" /></li>
      {/if}
      {#if draft.password}
        <li><span>Password</span><strong class="mono">{'\u2022'.repeat(10)}</strong><CopyButton value={draft.password} label="Copy password" /></li>
      {/if}
      {#if draft.phone}
        <li><span>Phone</span><strong>{draft.phone}</strong><CopyButton value={draft.phone} label="Copy phone" /></li>
      {/if}
    </ul>
    <a class="aa-signup" href={draft.signupUrl} target="_blank" rel="noopener noreferrer">
      {COPY.officialSignupLabel}
      <IconExternalLink size={14} stroke={1.9} />
    </a>
    <p class="aa-note">{COPY.officialSignupNote}</p>
  {/if}
</article>

<style>
  .aa-saved {
    width: 100%;
    max-width: 480px;
    border: 1px solid color-mix(in oklab, var(--color-ok, #37bb3d) 40%, var(--color-line));
    border-radius: 20px;
    background: color-mix(in oklab, var(--color-ok, #37bb3d) 7%, var(--color-paper));
    padding: 14px 16px;
    animation: aa-saved-in 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .aa-row { display: flex; align-items: center; gap: 12px; }
  .aa-text { flex: 1; min-width: 0; }
  .aa-kicker {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    margin: 0;
    color: color-mix(in oklab, var(--color-ok, #37bb3d) 80%, var(--color-ink));
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  h3 { margin: 1px 0 0; font-size: 16px; font-weight: 650; }
  .aa-sub {
    margin: 1px 0 0;
    overflow: hidden;
    color: var(--color-mute);
    font-size: 12.5px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  ul { display: grid; gap: 6px; margin: 12px 0; padding: 0; list-style: none; }
  li {
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr) auto;
    align-items: center;
    gap: 8px;
    font-size: 13px;
  }
  li span { color: var(--color-mute); font-size: 12px; }
  li strong { min-width: 0; overflow-wrap: anywhere; font-weight: 600; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.08em; }
  .aa-signup {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: color-mix(in oklab, var(--color-accent) 75%, var(--color-ink));
    font-size: 13px;
    font-weight: 600;
  }
  .aa-signup:hover { text-decoration: underline; }
  .aa-note { margin: 6px 0 0; color: var(--color-mute); font-size: 11.5px; line-height: 1.45; }
  @keyframes aa-saved-in {
    from { opacity: 0; transform: scale(0.98); }
    to { opacity: 1; transform: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    .aa-saved { animation: none; }
  }
</style>
