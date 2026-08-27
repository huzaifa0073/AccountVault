<script>
  import VaultShell from '$lib/VaultShell.svelte';
  import AppUnlockedGate from '$lib/AppUnlockedGate.svelte';
</script>

<VaultShell>
  <AppUnlockedGate>
    <slot />
  </AppUnlockedGate>
</VaultShell>
