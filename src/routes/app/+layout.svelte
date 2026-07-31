<script>
  import { browser } from '$app/environment';
  import { goto } from '$app/navigation';
  import { getVaultContext } from '$lib/vault-context.js';

  const vault = getVaultContext();
  const { state } = vault;
  $: snap = $state ?? {};

  $: if (browser && snap && !snap.appBooting && snap.isUnlocked === false) {
    void goto('/login', { replaceState: true });
  }
</script>

{#if snap?.isUnlocked}
  <slot />
{/if}
