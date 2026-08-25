<script>
  import { createEventDispatcher } from 'svelte';
  import { IconMinus, IconRefresh, IconSparkles, IconX } from '../icons.js';

  const dispatch = createEventDispatcher();
</script>

<header class="chat-header">
  <div class="flex min-w-0 items-center gap-3">
    <span class="assistant-mark" aria-hidden="true"><IconSparkles size={18} stroke={1.9} /></span>
    <div class="min-w-0">
      <h2 id="sales-assistant-title" class="truncate text-[14px] font-semibold tracking-[-0.02em] text-ink">LoginScout Assistant</h2>
      <p class="mt-0.5 truncate text-[11px] text-mute">Automated guide · Ready</p>
    </div>
  </div>

  <div class="flex shrink-0 items-center gap-1">
    <button type="button" class="restart-button" aria-label="Start the conversation over" title="Start over" on:click={() => dispatch('restart')}>
      <IconRefresh size={16} stroke={1.8} />
      <span class="hidden min-[390px]:inline">Start over</span>
    </button>
    <button type="button" class="header-icon-button" aria-label="Minimize LoginScout Assistant" title="Minimize" on:click={() => dispatch('minimize')}>
      <IconMinus size={17} stroke={1.8} />
    </button>
    <button type="button" class="header-icon-button" aria-label="Close LoginScout Assistant" title="Close" on:click={() => dispatch('close')}>
      <IconX size={17} stroke={1.8} />
    </button>
  </div>
</header>

<style>
  .chat-header {
    display: flex;
    min-height: 64px;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    border-bottom: 1px solid var(--chat-line);
    background: var(--chat-header);
    padding: 12px 14px;
  }

  .assistant-mark {
    display: inline-flex;
    height: 34px;
    width: 34px;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--chat-accent-line);
    border-radius: 11px;
    background: var(--chat-accent-soft);
    color: var(--chat-accent-ink);
  }

  .header-icon-button,
  .restart-button {
    display: inline-flex;
    min-height: 34px;
    align-items: center;
    justify-content: center;
    border-radius: 9px;
    color: var(--color-mute);
    transition: background-color 150ms ease, color 150ms ease, transform 150ms ease;
  }

  .header-icon-button {
    width: 34px;
  }

  .restart-button {
    gap: 6px;
    padding: 0 8px;
    font-size: 11px;
    font-weight: 600;
  }

  .header-icon-button:hover,
  .restart-button:hover {
    background: var(--chat-hover);
    color: var(--color-ink);
  }

  .header-icon-button:active,
  .restart-button:active {
    transform: scale(0.97);
  }

  .header-icon-button:focus-visible,
  .restart-button:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  @media (max-width: 370px) {
    .chat-header { padding-inline: 10px; }
    .restart-button { width: 34px; padding: 0; }
    .restart-button span { display: none; }
  }
</style>
