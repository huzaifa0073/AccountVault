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
  /**
   * Phones: rise from the bottom as a sheet that is only as tall as its content,
   * like the More menu, instead of covering the whole screen.
   */
  export let sheet = false;

  const dispatch = createEventDispatcher();

  let dragY = 0;
  let dragStart = null;

  function close() {
    dispatch('close');
  }

  function onKeydown(e) {
    if (e.key === 'Escape' && open) {
      e.stopPropagation();
      close();
    }
  }

  // Swipe the handle down to dismiss, like the More sheet.
  function onPointerDown(event) {
    if (event.target.closest('button, a, input, textarea')) return;
    dragStart = event.clientY;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }
  function onPointerMove(event) {
    if (dragStart == null) return;
    dragY = Math.max(0, event.clientY - dragStart);
  }
  function onPointerUp() {
    if (dragStart == null) return;
    const dismiss = dragY > 90;
    dragStart = null;
    dragY = 0;
    if (dismiss) close();
  }

  $: flyIn = sheet
    ? { y: 360, duration: 320, easing: cubicOut, opacity: 1 }
    : mode === 'overlay'
      ? { x: 40, duration: 320, easing: cubicOut, opacity: 0 }
      : { x: 0, duration: 0 };
  $: flyOut = sheet
    ? { y: 360, duration: 240, easing: cubicOut, opacity: 1 }
    : mode === 'overlay'
      ? { x: 28, duration: 260, easing: cubicOut, opacity: 0 }
      : { x: 0, duration: 0 };
</script>

<svelte:window on:keydown={onKeydown} />

{#if open}
  {#if backdrop}
    <div
      class="fixed inset-0 z-30 {sheet
        ? 'bg-[color-mix(in_oklab,#000_50%,transparent)] backdrop-blur-[2px]'
        : 'bg-[color-mix(in_oklab,var(--color-ink)_38%,transparent)]'} {backdropClass}"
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
      : ''} {sheet ? 'rd-slide-sheet' : ''} {$$props.class || ''}"
    style={sheet ? `--rd-sheet-drag: ${dragY}px; --rd-sheet-ease: ${dragStart == null ? '220ms' : '0ms'}` : undefined}
    in:fly={flyIn}
    out:fly={flyOut}
    role="dialog"
    aria-modal={mode === 'overlay' && backdrop && !backdropClass ? 'true' : 'false'}
    aria-label={ariaLabel || title || 'Panel'}
  >
    {#if sheet}
      <div
        class="rd-slide-sheet-grab lg:hidden"
        on:pointerdown={onPointerDown}
        on:pointermove={onPointerMove}
        on:pointerup={onPointerUp}
        on:pointercancel={onPointerUp}
        role="presentation"
      >
        <span class="rd-slide-sheet-handle" aria-hidden="true"></span>
      </div>
    {/if}
    <header
      class="flex items-start justify-between gap-3 border-b border-[var(--color-line)] px-5 py-4 {sheet
        ? 'rd-slide-sheet-header'
        : mode === 'overlay'
          ? 'max-lg:pt-[max(1rem,env(safe-area-inset-top,0px))]'
          : ''}"
      on:pointerdown={sheet ? onPointerDown : undefined}
      on:pointermove={sheet ? onPointerMove : undefined}
      on:pointerup={sheet ? onPointerUp : undefined}
      on:pointercancel={sheet ? onPointerUp : undefined}
    >
      <div class="min-w-0 flex-1">
        {#if title}
          <h2 class="truncate text-[17px] font-semibold tracking-[-0.03em] text-ink">{title}</h2>
        {/if}
        {#if subtitle}
          <p class="mt-0.5 truncate text-[13px] text-mute max-lg:whitespace-normal {sheet ? 'max-lg:hidden' : ''}">{subtitle}</p>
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

    <div class="flex-1 overflow-y-auto px-5 py-4 {sheet ? 'rd-slide-sheet-body' : ''}">
      <slot />
    </div>

    {#if $$slots.footer}
      <footer class="border-t border-[var(--color-line)] px-5 py-4 {sheet ? 'rd-slide-sheet-footer' : ''}">
        <slot name="footer" />
      </footer>
    {/if}
  </div>
{/if}

<style>
  .rd-slide-sheet-grab {
    display: none;
  }

  @media (max-width: 1023px) {
    .rd-slide-sheet {
      flex: 0 1 auto;
      align-self: flex-end;
      height: auto;
      max-height: calc(100% - 28px);
      max-width: none;
      border: 0;
      border-top: 1px solid var(--color-line);
      border-radius: 26px 26px 0 0;
      box-shadow: 0 -18px 50px color-mix(in oklab, #000 30%, transparent);
      overscroll-behavior: contain;
      transform: translateY(var(--rd-sheet-drag, 0px));
      transition: transform var(--rd-sheet-ease, 220ms) cubic-bezier(0.22, 1, 0.36, 1);
    }

    .rd-slide-sheet-grab {
      display: block;
      flex-shrink: 0;
      padding: 10px 0 2px;
      touch-action: none;
      cursor: grab;
    }

    .rd-slide-sheet-handle {
      display: block;
      width: 40px;
      height: 5px;
      margin: 0 auto;
      border-radius: 999px;
      background: color-mix(in oklab, var(--color-ink) 22%, transparent);
    }

    .rd-slide-sheet-header {
      align-items: center;
      padding: 6px 12px 10px 20px;
      border-bottom: 0;
      touch-action: none;
    }

    .rd-slide-sheet-header h2 {
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.035em;
    }

    .rd-slide-sheet-body {
      flex: 0 1 auto;
      min-height: 0;
      padding-top: 4px;
      overscroll-behavior: contain;
    }

    .rd-slide-sheet-footer {
      padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
    }
  }
</style>
