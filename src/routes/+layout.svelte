<script>
  import '../styles.css';
  import VaultAppProvider from '$lib/VaultAppProvider.svelte';
</script>

<VaultAppProvider>
  <slot />
</VaultAppProvider>
