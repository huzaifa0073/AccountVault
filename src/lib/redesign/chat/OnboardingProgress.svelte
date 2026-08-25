<script>
  export let progress = null;
  $: percent = progress ? Math.round((progress.current / progress.total) * 100) : 0;
</script>

{#if progress}
  <div class="progress-wrap" aria-label="{progress.label}: step {progress.current} of {progress.total}">
    <div class="flex items-center justify-between gap-3 text-[10px] font-semibold text-mute">
      <span>{progress.label}</span>
      <span>Step {progress.current} of {progress.total}</span>
    </div>
    <div class="progress-segments" aria-hidden="true">
      {#each Array(progress.total) as _, index}
        <span class:complete={index < progress.current}></span>
      {/each}
    </div>
    <span class="sr-only">{percent}% complete</span>
  </div>
{/if}

<style>
  .progress-wrap { padding: 9px 14px 0; }
  .progress-segments { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 5px; margin-top: 7px; }
  .progress-segments span { height: 3px; border-radius: 999px; background: var(--chat-line-strong); }
  .progress-segments span.complete { background: var(--chat-accent); }
  @media (max-width: 639px) { .progress-wrap { padding-inline: 16px; } }
</style>
