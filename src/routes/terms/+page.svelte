<script>
  import { browser } from '$app/environment';
  import { onMount } from 'svelte';

  onMount(() => {
    if (browser) location.replace('/terms.html');
  });
</script>

<svelte:head>
  <title>Terms of Service · Login Scout</title>
  <meta http-equiv="refresh" content="0;url=/terms.html" />
</svelte:head>

<p><a href="/terms.html">Continue to Terms of Service</a></p>
