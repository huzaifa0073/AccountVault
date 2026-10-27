<script>
  import { goto } from '$app/navigation';
  import PremiumFeatureGate from '$redesign/components/PremiumFeatureGate.svelte';
  import BurnerNumberScreen from '$redesign/screens/BurnerNumberScreen.svelte';
  import { isAndroidApp } from '../../../app/android-app-mode.js';

  // The Android app has no burner numbers (they are bought per number). Go to the vault.
  const hiddenInApp = isAndroidApp();
  if (hiddenInApp) void goto('/app', { replaceState: true });
</script>

<svelte:head>
  <title>Burner number · LoginScout</title>
</svelte:head>

{#if !hiddenInApp}
  <PremiumFeatureGate feature="burner">
    <BurnerNumberScreen />
  </PremiumFeatureGate>
{/if}
