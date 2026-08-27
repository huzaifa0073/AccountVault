<script>
  import VaultAppProvider from './VaultAppProvider.svelte';
</script>

<svelte:head>
  <title>LoginScout</title>
  <meta name="robots" content="noindex, nofollow" />
  <meta name="googlebot" content="noindex, nofollow" />
</svelte:head>

<VaultAppProvider>
  <slot />
</VaultAppProvider>
