<script>
  export let title = '';
  export let body = '';
</script>

<div
  class="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--color-line)] bg-[var(--color-paper)] px-6 py-14 text-center {$$props.class ||
    ''}"
>
  {#if $$slots.icon}
    <span
      class="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-paper-3)] text-mute"
      aria-hidden="true"
    >
      <slot name="icon" />
    </span>
  {/if}
  <h3 class="text-[15px] font-semibold tracking-[-0.02em] text-ink">{title}</h3>
  {#if body}
    <p class="mt-1.5 max-w-[42ch] text-[13px] leading-relaxed text-mute">{body}</p>
  {/if}
  {#if $$slots.default}
    <div class="mt-5 flex flex-wrap items-center justify-center gap-2">
      <slot />
    </div>
  {/if}
</div>
