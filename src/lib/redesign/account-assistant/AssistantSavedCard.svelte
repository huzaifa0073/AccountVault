<script>
  import { createEventDispatcher } from 'svelte';
  import Button from '../components/Button.svelte';
  import CopyButton from '../components/CopyButton.svelte';
  import { COPY } from './copy.js';

  export let draft = {};
  export let accountId = '';
  const dispatch = createEventDispatcher();
</script>

<article class="aa-saved" aria-label="Saved {draft.platform || 'account'} credentials">
  <p class="aa-kicker">Saved</p>
  <h3>{draft.platform || 'Account'}</h3>
  <p class="aa-note">{COPY.savedNote}</p>

  <ul>
    {#if draft.username}
      <li>
        <span>Username</span>
        <strong>{draft.username}</strong>
        <CopyButton value={draft.username} label="Copy username" />
      </li>
    {/if}
    {#if draft.email}
      <li>
        <span>Email</span>
        <strong>{draft.email}</strong>
        <CopyButton value={draft.email} label="Copy email" />
      </li>
    {/if}
    {#if draft.password}
      <li>
        <span>Password</span>
        <strong class="mono">{draft.password}</strong>
        <CopyButton value={draft.password} label="Copy password" />
      </li>
    {/if}
    {#if draft.phone}
      <li>
        <span>Phone</span>
        <strong>{draft.phone}</strong>
        <CopyButton value={draft.phone} label="Copy phone" />
      </li>
    {/if}
  </ul>

  <div class="aa-links">
    {#if accountId}
      <Button size="sm" on:click={() => dispatch('open-entry', accountId)}>{COPY.openEntryLabel}</Button>
    {/if}
    {#if draft.signupUrl}
      <a
        class="aa-signup"
        href={draft.signupUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        {COPY.officialSignupLabel}
      </a>
    {/if}
  </div>
  <p class="aa-note">{COPY.officialSignupNote}</p>
</article>

<style>
  .aa-saved {
    width: min(100%, 360px);
    border: 1px solid var(--color-line);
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
  h3 { margin: 2px 0 8px; font-size: 16px; }
  ul { display: grid; gap: 8px; margin: 0 0 12px; padding: 0; list-style: none; }
  li {
    display: grid;
    grid-template-columns: 72px minmax(0, 1fr) auto;
    align-items: center;
    gap: 8px;
    font-size: 12px;
  }
  li span { color: var(--color-mute); }
  li strong { min-width: 0; overflow-wrap: anywhere; }
  .mono { font-family: ui-monospace, monospace; }
  .aa-links { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; }
  .aa-signup {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 36px;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    padding: 0 14px;
    font-size: 13px;
    font-weight: 600;
  }
  .aa-note { margin: 0 0 10px; color: var(--color-mute); font-size: 11px; line-height: 1.45; }
  @media (max-width: 639px) {
    .aa-saved { width: 100%; }
    li { grid-template-columns: 1fr auto; }
    li span { grid-column: 1 / -1; }
  }
</style>
