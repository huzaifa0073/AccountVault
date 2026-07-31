<script>
  import IconButton from './IconButton.svelte';
  import { IconMoon, IconSun } from '../icons.js';

  /** @type {'light' | 'dark'} */
  export let theme = 'light';
  export let size = 'md';
</script>

<IconButton label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'} {size} on:click>
  {#if theme === 'light'}
    <IconMoon size={18} stroke={1.7} />
  {:else}
    <IconSun size={18} stroke={1.7} />
  {/if}
</IconButton>
