<script>
  import { browser } from '$app/environment';
  import { onMount } from 'svelte';

  // Prefer the static HTML document so crawlers always see full policy text.
  onMount(() => {
    if (browser) location.replace('/privacy.html');
  });
</script>

<svelte:head>
  <title>Privacy Policy · Login Scout</title>
  <meta http-equiv="refresh" content="0;url=/privacy.html" />
</svelte:head>

<p><a href="/privacy.html">Continue to Privacy Policy</a></p>
