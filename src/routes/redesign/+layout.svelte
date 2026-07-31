<script>
  import { setContext } from 'svelte';
  import { writable } from 'svelte/store';
  import '$redesign/app.css';

  const theme = writable(/** @type {'light' | 'dark'} */ ('light'));

  function toggleTheme() {
    theme.update((t) => (t === 'light' ? 'dark' : 'light'));
  }

  setContext('rd-theme', { theme, toggleTheme });
</script>

<div class="rd-root min-h-[100dvh]" class:dark={$theme === 'dark'}>
  <slot />
</div>
