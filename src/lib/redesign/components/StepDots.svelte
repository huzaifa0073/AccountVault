<script>
  export let total = 3;
  export let current = 0;
</script>

<div class="flex items-center gap-1.5 {$$props.class || ''}" aria-label={`Step ${current + 1} of ${total}`}>
  {#each Array(total) as _, i}
    <span
      class="h-1.5 rounded-full transition-all duration-200 {i === current
        ? 'w-6 bg-[var(--color-ink)]'
        : 'w-1.5 bg-[var(--color-line)]'}"
    ></span>
  {/each}
</div>
