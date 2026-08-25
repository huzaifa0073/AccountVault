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
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 7px;
    padding: 10px 14px 9px;
  }
  button {
    display: flex;
    width: 100%;
    min-width: 0;
    min-height: 42px;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    border: 1px solid var(--chat-line-strong);
    border-radius: 10px;
    background: var(--chat-chip);
    padding: 8px 10px 8px 11px;
    color: var(--color-ink);
    font-size: 11.5px;
    font-weight: 650;
    line-height: 1.25;
    text-align: left;
    transition: background-color 150ms ease, border-color 150ms ease, transform 150ms ease;
  }
  button:last-child:nth-child(odd) { grid-column: 1 / -1; }
  button span { min-width: 0; }
  button :global(svg) { flex: 0 0 auto; }
  button:hover { border-color: var(--chat-accent-line); background: var(--chat-hover); }
  button:active { transform: scale(0.98); }
  button:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  button:disabled { cursor: wait; opacity: 0.52; }
  button.primary-reply { border-color: var(--chat-accent-line); background: var(--chat-accent-soft); color: var(--chat-accent-ink); }
  @media (max-width: 639px) {
    .quick-replies {
      grid-template-columns: 1fr;
      padding-inline: 16px;
    }
    button,
    button:last-child:nth-child(odd) {
      grid-column: auto;
      min-height: 42px;
      font-size: 12px;
    }
  }
</style>
