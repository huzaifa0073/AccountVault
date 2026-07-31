<script>
  export let value = 0;
  export let max = 100;
  export let label = '';
  export let caption = '';
  export let tone = 'ink';

  $: pct = Math.max(0, Math.min(100, max ? (value / max) * 100 : 0));
  $: fill = tone === 'warn' ? 'var(--color-warn)' : tone === 'danger' ? 'var(--color-danger)' : 'var(--color-ink)';
</script>

<div class={$$props.class || ''}>
  {#if label || caption}
    <div class="mb-1.5 flex items-baseline justify-between gap-3">
      {#if label}<span class="text-[12px] font-medium text-ink">{label}</span>{/if}
      {#if caption}<span class="text-[12px] text-mute">{caption}</span>{/if}
    </div>
  {/if}
  <div
    class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-paper-3)]"
    role="progressbar"
    aria-valuenow={value}
    aria-valuemin="0"
    aria-valuemax={max}
    aria-label={label || 'Progress'}
  >
    <div
      class="h-full rounded-full transition-[width] duration-300 ease-out"
      style="width:{pct}%;background:{fill}"
    ></div>
  </div>
</div>
