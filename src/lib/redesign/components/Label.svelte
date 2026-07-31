<script>
  export let forId = '';
  export let hint = '';
</script>

<div class="mb-1.5 flex items-baseline justify-between gap-3 {$$props.class || ''}">
  <label for={forId} class="text-[13px] font-medium text-ink">
    <slot />
  </label>
  {#if hint}
    <span class="text-[12px] text-mute">{hint}</span>
  {/if}
</div>
