<script>
  import IconButton from './IconButton.svelte';
  import { IconMoon, IconSun } from '../icons.js';

  /** @type {'light' | 'dark'} */
  export let theme = 'light';
  export let size = 'md';
</script>

<!-- Both icons render; <html data-theme> (set before first paint) picks the visible one,
     so prerendered pages never flash the wrong icon before hydration. -->
<IconButton label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'} {size} on:click>
  <span class="theme-icon theme-icon-moon" aria-hidden="true"><IconMoon size={18} stroke={1.7} /></span>
  <span class="theme-icon theme-icon-sun" aria-hidden="true"><IconSun size={18} stroke={1.7} /></span>
</IconButton>

<style>
  .theme-icon {
    display: none;
    line-height: 0;
  }

  /* Light theme shows the moon (switch to dark); dark theme shows the sun. */
  :global(:root[data-theme='light']) .theme-icon-moon,
  :global(:root:not([data-theme='light'])) .theme-icon-sun {
    display: inline-flex;
  }
</style>
