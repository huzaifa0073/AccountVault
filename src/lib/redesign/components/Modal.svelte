<script>
  import { createEventDispatcher } from 'svelte';
  import { fade, fly, scale } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import IconButton from './IconButton.svelte';
  import { backLayer, isCompactScreen } from '../back-layers.js';
  import { IconX } from '../icons.js';

  export let open = false;
  export let title = '';
  export let subtitle = '';
  export let width = 'max-w-lg';
  export let dismissible = true;
  /** Svelte 5 callback prop; `on:close` still maps here. */
  export let onclose = undefined;

  const dispatch = createEventDispatcher();

  function close() {
    if (!dismissible) return;
    if (typeof onclose === 'function') {
      onclose();
      return;
    }
    dispatch('close');
  }

  // Phones get a bottom sheet that slides up; larger screens keep the centered dialog.
  function enter(node) {
    return window.matchMedia('(max-width: 639px)').matches
      ? fly(node, { y: 320, duration: 280, easing: cubicOut, opacity: 1 })
      : scale(node, { start: 0.97, duration: 200, easing: cubicOut });
  }

  // Phones: Back closes the dialog instead of leaving the page.
  const layer = backLayer(() => close(), () => dismissible && isCompactScreen());
  $: layer.sync(open);

  function onKeydown(e) {
    if (e.key === 'Escape' && open) close();
  }
</script>

<svelte:window on:keydown={onKeydown} />

{#if open}
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 max-sm:items-end max-sm:p-0" role="presentation">
    <div
      class="absolute inset-0 bg-[color-mix(in_oklab,var(--color-ink)_45%,transparent)]"
      transition:fade={{ duration: 150 }}
      on:click={close}
      on:keydown={(e) => e.key === 'Enter' && close()}
      role="presentation"
    ></div>

    <div
      class="relative w-full {width} overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] max-sm:flex max-sm:max-h-[92dvh] max-sm:max-w-none max-sm:flex-col max-sm:rounded-b-none max-sm:rounded-t-[26px] max-sm:border-x-0 max-sm:border-b-0 max-sm:pb-[env(safe-area-inset-bottom)]"
      transition:enter
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Dialog'}
    >
      <span class="mx-auto mt-2.5 block h-[5px] w-10 shrink-0 rounded-full bg-[color-mix(in_oklab,var(--color-ink)_22%,transparent)] sm:hidden" aria-hidden="true"></span>
      {#if title || dismissible}
        <header class="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--color-line)] px-5 py-4">
          <div class="min-w-0">
            {#if title}
              <h2 class="text-[17px] font-semibold tracking-[-0.03em] text-ink">{title}</h2>
            {/if}
            {#if subtitle}
              <p class="mt-0.5 text-[13px] text-mute">{subtitle}</p>
            {/if}
          </div>
          {#if dismissible}
            <IconButton label="Close dialog" size="sm" on:click={close}>
              <IconX size={16} stroke={1.7} />
            </IconButton>
          {/if}
        </header>
      {/if}

      <!-- Phones: only the middle scrolls, so the title and buttons stay in view. -->
      <div class="px-5 py-4 max-sm:min-h-0 max-sm:flex-1 max-sm:overflow-y-auto max-sm:overscroll-contain">
        <slot />
      </div>

      {#if $$slots.footer}
        <footer class="shrink-0 border-t border-[var(--color-line)] px-5 py-4">
          <slot name="footer" />
        </footer>
      {/if}
    </div>
  </div>
{/if}
