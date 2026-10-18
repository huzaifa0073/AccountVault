<script>
  import { createEventDispatcher } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import IconButton from './IconButton.svelte';
  import { IconX } from '../icons.js';

  export let open = false;
  export let title = '';
  export let subtitle = '';
  /** Accessible name when the visual header is provided via the header slot. */
  export let ariaLabel = '';
  export let width = 'max-w-[460px]';
  /** Dim the page behind the panel. Off for docked desktop panels. */
  export let backdrop = false;
  /** Extra classes for the backdrop, so it can be limited to small screens. */
  export let backdropClass = '';
  /**
   * overlay — slides/fades itself (mobile drawers)
   * docked — parent owns the width animation; panel content stays put
   */
  /** @type {'overlay' | 'docked'} */
  export let mode = 'overlay';

  const dispatch = createEventDispatcher();

  function close() {
    dispatch('close');
  }

  function onKeydown(e) {
    if (e.key === 'Escape' && open) {
      e.stopPropagation();
      close();
    }
  }
</script>

<svelte:window on:keydown={onKeydown} />

{#if open}
  {#if backdrop}
    <div
      class="fixed inset-0 z-30 bg-[color-mix(in_oklab,var(--color-ink)_38%,transparent)] {backdropClass}"
      transition:fade={{ duration: 200 }}
      on:click={close}
      on:keydown={(e) => e.key === 'Enter' && close()}
      role="presentation"
    ></div>
  {/if}

  <div
    class="relative z-30 flex h-full min-h-0 w-full max-h-full {width} flex-col border-l border-[var(--color-line)] bg-[var(--color-paper)] {mode ===
    'overlay'
      ? 'max-lg:border-l-0'
      : ''} {$$props.class || ''}"
    in:fly={mode === 'overlay' ? { x: 40, duration: 320, easing: cubicOut, opacity: 0 } : { x: 0, duration: 0 }}
    out:fly={mode === 'overlay' ? { x: 28, duration: 260, easing: cubicOut, opacity: 0 } : { x: 0, duration: 0 }}
    role="dialog"
    aria-modal={mode === 'overlay' && backdrop && !backdropClass ? 'true' : 'false'}
    aria-label={ariaLabel || title || 'Panel'}
  >
    <header
      class="flex items-start justify-between gap-3 border-b border-[var(--color-line)] px-5 py-4 {mode ===
      'overlay'
        ? 'max-lg:pt-[max(1rem,env(safe-area-inset-top,0px))]'
        : ''}"
    >
      <div class="min-w-0 flex-1">
        {#if title}
          <h2 class="truncate text-[17px] font-semibold tracking-[-0.03em] text-ink">{title}</h2>
        {/if}
        {#if subtitle}
          <p class="mt-0.5 truncate text-[13px] text-mute max-lg:whitespace-normal">{subtitle}</p>
        {/if}
        <slot name="header" />
      </div>
      <div class="flex shrink-0 items-center gap-0.5">
        <slot name="actions" />
        <IconButton label="Close panel" size="sm" class="relative z-10 shrink-0 max-lg:h-11 max-lg:w-11" on:click={close}>
          <IconX size={16} stroke={1.7} />
        </IconButton>
      </div>
    </header>

    <div class="flex-1 overflow-y-auto px-5 py-4">
      <slot />
    </div>

    {#if $$slots.footer}
      <footer class="border-t border-[var(--color-line)] px-5 py-4">
        <slot name="footer" />
      </footer>
    {/if}
  </div>
{/if}
