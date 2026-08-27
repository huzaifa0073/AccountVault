<script>
  import { onMount } from 'svelte';
  import { SESSION_AUTH_KEY, SESSION_PIN_KEY } from '../app/constants.js';

  onMount(() => {
    try {
      if (sessionStorage.getItem(SESSION_AUTH_KEY) || sessionStorage.getItem(SESSION_PIN_KEY)) {
        location.replace('/app');
      }
    } catch {
      // Private mode or blocked storage should still show the landing page.
    }
  });
</script>
