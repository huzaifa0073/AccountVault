<script>
  import Onboarding from '../../Onboarding.svelte';
  import { getVaultContext } from '$lib/vault-context.js';

  const vault = getVaultContext();
  const { state, onboardingStartStep } = vault;
  $: snap = $state ?? {};
</script>

<svelte:head>
  <title>Tour · Account Vault</title>
</svelte:head>

{#if !snap.appBooting}
  <Onboarding
    initialStep={$onboardingStartStep}
    isUnlocked={snap.isUnlocked}
    accountCount={snap.accounts?.length ?? 0}
    billing={snap.billing}
    billingBusy={snap.billingBusy}
    billingMessage={snap.billingMessage}
    onCreateVault={vault.createVaultFromOnboarding}
    onCheckout={vault.beginCheckout}
    onFinish={vault.finishOnboarding}
  />
{/if}
