<script>
  import OnboardingScreen from '$redesign/screens/OnboardingScreen.svelte';
  import { getVaultContext } from '$lib/vault-context.js';

  const vault = getVaultContext();
  const { state, onboardingStartStep } = vault;
  $: snap = $state ?? {};
  $: step = $onboardingStartStep || 0;
</script>

<svelte:head>
  <title>Tour · LoginScout</title>
</svelte:head>

{#if !snap.appBooting}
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
