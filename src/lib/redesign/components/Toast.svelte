<script>
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { IconAlertTriangle, IconCheck, IconInfoCircle } from '../icons.js';

  export let message = '';
  /** @type {'ok' | 'info' | 'danger'} */
  export let tone = 'ok';
</script>

{#if message}
  <div
    class="rd-toast pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
    transition:fly={{ y: 12, duration: 200, easing: cubicOut }}
    role="status"
    aria-live="polite"
  >
    <div
      class="pointer-events-auto flex items-center gap-2.5 rounded-full border border-[var(--color-line)] bg-[var(--color-paper)] py-2 pl-3 pr-4 text-[13px] text-ink"
    >
      <span class={tone === 'danger' ? 'text-danger' : tone === 'info' ? 'text-mute' : 'text-ok'}>
        {#if tone === 'danger'}
          <IconAlertTriangle size={16} stroke={1.8} />
        {:else if tone === 'info'}
          <IconInfoCircle size={16} stroke={1.8} />
        {:else}
          <IconCheck size={16} stroke={2} />
        {/if}
      </span>
      {message}
    </div>
  </div>
{/if}
