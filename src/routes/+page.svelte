<script>
  import LandingScreen from '$redesign/screens/LandingScreen.svelte';
  import { getVaultContext } from '$lib/vault-context.js';

  const vault = getVaultContext();
  const { state } = vault;
  $: snap = $state ?? {};
  // Keep a build-visible string so hashed landing chunks change after cache incidents.
  const assetEpoch = '2026-07-31c';
</script>

<svelte:head>
  <title>Account Vault</title>
  <meta name="av-asset-epoch" content={assetEpoch} />
</svelte:head>

{#if !snap.appBooting && !snap.isUnlocked}
  <LandingScreen />
{/if}
