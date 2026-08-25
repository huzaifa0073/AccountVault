<script>
  import { createEventDispatcher } from 'svelte';
  import { IconChevronRight } from '../icons.js';

  export let replies = [];
  export let disabled = false;
  const dispatch = createEventDispatcher();
</script>

{#if replies.length}
  <div class="quick-replies" aria-label="Suggested replies">
    {#each replies as item (item.id)}
      <button type="button" class:primary-reply={item.tone === 'primary'} disabled={disabled} on:click={() => dispatch('choose', item)}>
        <span>{item.label}</span>
        <IconChevronRight size={14} stroke={2} />
      </button>
    {/each}
  </div>
{/if}

<style>
  .quick-replies {
    display: flex;
    gap: 7px;
    overflow-x: auto;
    padding: 10px 14px 9px;
    scrollbar-width: none;
  }
  .quick-replies::-webkit-scrollbar { display: none; }
  button {
    display: inline-flex;
    min-height: 34px;
    flex: 0 0 auto;
    align-items: center;
    gap: 6px;
    border: 1px solid var(--chat-line-strong);
    border-radius: 999px;
    background: var(--chat-chip);
    padding: 0 10px 0 12px;
    color: var(--color-ink);
    font-size: 11px;
    font-weight: 650;
    transition: background-color 150ms ease, border-color 150ms ease, transform 150ms ease;
  }
  button:hover { border-color: var(--chat-accent-line); background: var(--chat-hover); }
  button:active { transform: scale(0.98); }
  button:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  button:disabled { cursor: wait; opacity: 0.52; }
  button.primary-reply { border-color: var(--chat-accent-line); background: var(--chat-accent-soft); color: var(--chat-accent-ink); }
  @media (max-width: 639px) {
    .quick-replies { padding-inline: 16px; }
    button { min-height: 40px; font-size: 12px; }
  }
</style>
