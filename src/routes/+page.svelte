<script>
  import LandingScreen from '$redesign/screens/LandingScreen.svelte';
  import { getVaultContext } from '$lib/vault-context.js';

  const vault = getVaultContext();
  const { state } = vault;
  $: snap = $state ?? {};
</script>

<svelte:head>
  <title>Account Vault</title>
  <!-- cache-bust: force new module hashes after immutable MIME poison -->
</svelte:head>

{#if !snap.appBooting && !snap.isUnlocked}
  <LandingScreen />
{/if}
