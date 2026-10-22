<script>
  import { goto } from '$app/navigation';
  import { shouldSkipOnboardingForAppLaunch } from '../../../app/onboarding-route.js';
  import OnboardingScreen from '$redesign/screens/OnboardingScreen.svelte';
  import { getVaultContext } from '$lib/vault-context.js';

  const vault = getVaultContext();
  const { state, onboardingStartStep } = vault;
  $: snap = $state ?? {};
  $: step = $onboardingStartStep || 0;

  // Android app opens here every launch; returning users go to their vault.
  const skipToVault = shouldSkipOnboardingForAppLaunch(window.location, localStorage);
  if (skipToVault) void goto('/app', { replaceState: true });
</script>

<svelte:head>
  <title>Tour · LoginScout</title>
</svelte:head>

{#if !snap.appBooting && !skipToVault}
  <OnboardingScreen
    bind:step
    isUnlocked={snap.isUnlocked}
    billingBusy={snap.billingBusy}
    billingMessage={snap.billingMessage}
    on:createVault={(e) => vault.createVaultFromOnboarding(e.detail)}
    on:checkout={(e) => vault.beginCheckout('premium', e.detail)}
    on:finish={(e) => vault.finishOnboarding(e.detail)}
  />
{/if}
