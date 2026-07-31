<script>
  import { IconMoon, IconSun } from '@tabler/icons-svelte';

  export let theme = 'light';
  export let onToggle = () => {};
  let className = '';
  export { className as class };
</script>

<button
  class="theme-toggle {className}"
  type="button"
  aria-pressed={theme === 'dark'}
  aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
  on:click={onToggle}
>
  <span class="theme-toggle-icon" aria-hidden="true">
    {#if theme === 'dark'}
      <IconMoon size={18} stroke={1.9} />
    {:else}
      <IconSun size={18} stroke={1.9} />
    {/if}
  </span>
</button>

<style>
  .theme-toggle {
    display: inline-grid;
    place-items: center;
    width: 40px;
    height: 40px;
    min-width: 40px;
    padding: 0;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: color-mix(in srgb, var(--panel-strong) 92%, transparent);
    color: var(--text);
    box-shadow: none;
    transition:
      border-color 180ms ease,
      background 180ms ease,
      color 180ms ease,
      transform 160ms ease;
  }

  .theme-toggle:hover {
    border-color: color-mix(in srgb, var(--accent) 36%, var(--border));
    background: color-mix(in srgb, var(--accent-soft) 55%, var(--panel-strong));
    color: var(--accent);
    transform: none;
  }

  .theme-toggle:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .theme-toggle:active {
    transform: scale(0.96);
  }

  .theme-toggle-icon {
    display: grid;
    place-items: center;
    line-height: 0;
  }

  :global(:root[data-theme='dark']) .theme-toggle {
    border-color: color-mix(in srgb, #93b4e8 28%, var(--border));
    background: color-mix(in srgb, #1a2230 88%, var(--panel-strong));
    color: #d7e3ff;
  }

  :global(:root[data-theme='dark']) .theme-toggle:hover {
    border-color: color-mix(in srgb, #93b4e8 48%, var(--border));
    background: color-mix(in srgb, #243044 80%, var(--panel-strong));
    color: #edf3ff;
  }
</style>
