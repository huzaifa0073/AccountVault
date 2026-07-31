<script>
  export let label = '';
</script>

{#if label}
  <div class="flex items-center gap-3 {$$props.class || ''}" role="separator">
    <div class="h-px flex-1 bg-[var(--color-line)]"></div>
    <span class="text-[12px] text-mute">{label}</span>
    <div class="h-px flex-1 bg-[var(--color-line)]"></div>
  </div>
{:else}
  <div class="h-px w-full bg-[var(--color-line)] {$$props.class || ''}" role="separator"></div>
{/if}
