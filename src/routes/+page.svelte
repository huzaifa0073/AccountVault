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
  <title>LoginScout | Private account library</title>
  <meta
    name="description"
    content="LoginScout is a private account library for credentials, recovery context, notes, and authenticator codes."
  />
  <link rel="canonical" href="https://loginscout.com/" />
  <meta property="og:title" content="LoginScout | Private account library" />
  <meta
    property="og:description"
    content="Keep the details around your accounts in one calm private vault."
  />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://loginscout.com/" />
  <meta property="og:image" content="https://loginscout.com/login-scout-vault-safebox-v1.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="av-asset-epoch" content={assetEpoch} />
</svelte:head>

{#if !snap.appBooting && !snap.isUnlocked}
  <LandingScreen />
{/if}
