<script>
  import { page } from '$app/stores';
  import VaultAppProvider from '$lib/VaultAppProvider.svelte';

  $: isRedesign = $page.url.pathname.startsWith('/redesign');
</script>

{#if isRedesign}
  <slot />
{:else}
  <VaultAppProvider>
    <slot />
  </VaultAppProvider>
{/if}
