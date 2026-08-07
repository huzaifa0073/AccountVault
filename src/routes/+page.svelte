<script>
  import LandingScreen from '$redesign/screens/LandingScreen.svelte';
  import { getVaultContext } from '$lib/vault-context.js';

  const vault = getVaultContext();
  const { state } = vault;
  $: snap = $state ?? {};
  // Keep a build-visible string so hashed landing chunks change after cache incidents.
  const assetEpoch = '2026-07-31d';
</script>

<svelte:head>
  <title>Login Scout — Private encrypted account library</title>
  <meta
    name="description"
    content="Login Scout is a private encrypted vault for your own game and service logins. Device-side encryption, optional cloud sync, temp mail, and burner numbers. We never impersonate other brands."
  />
  <meta name="av-asset-epoch" content={assetEpoch} />
</svelte:head>

{#if !snap.appBooting && !snap.isUnlocked}
  <LandingScreen />
{/if}
