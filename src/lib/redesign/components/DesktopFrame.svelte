<script>
  export let title = 'LoginScout';
  export let url = 'loginscout.com/app';
  export let contentClass = '';
</script>

<div
  class="desktop-frame overflow-hidden rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] {$$props.class ||
    ''}"
>
  <div
    class="flex items-center gap-3 border-b border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2.5"
  >
    <div class="flex items-center gap-1.5">
      <span class="h-2.5 w-2.5 rounded-full bg-[#FF5F57]"></span>
      <span class="h-2.5 w-2.5 rounded-full bg-[#FEBC2E]"></span>
      <span class="h-2.5 w-2.5 rounded-full bg-[#28C840]"></span>
    </div>
    <div
      class="min-w-0 flex-1 truncate rounded-full bg-[var(--color-paper)] px-3 py-1 text-center text-[11px] text-mute"
    >
      {url}
    </div>
    <span class="hidden text-[11px] text-mute sm:inline">{title}</span>
  </div>
  <div class="relative bg-[var(--color-paper-2)] {contentClass || 'min-h-[280px] md:min-h-[360px]'}">
    <slot />
  </div>
</div>

<style>
  .desktop-frame {
    box-shadow: var(--lp-frame-shadow, 0 24px 80px rgba(0, 0, 0, 0.18));
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .desktop-frame {
    border-color: #c5d1c9;
    background: var(--lp-surface-raised, var(--color-paper));
  }
</style>
