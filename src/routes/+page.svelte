<script>
  import LandingScreen from '$redesign/screens/LandingScreen.svelte';
  import { getVaultContext } from '$lib/vault-context.js';

  const vault = getVaultContext();
  const { state } = vault;
  $: snap = $state ?? {};
</script>

<svelte:head>
  <title>Account Vault</title>
</svelte:head>

{#if !snap.appBooting && !snap.isUnlocked}
  <LandingScreen />
{/if}
