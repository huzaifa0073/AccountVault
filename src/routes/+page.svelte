<script>
  import { goto } from '$app/navigation';
  import LandingPage from '$lib/LandingPage.svelte';
  import { getVaultContext } from '$lib/vault-context.js';

  const vault = getVaultContext();
  const { state, theme } = vault;
  $: snap = $state ?? {};
</script>

<svelte:head>
  <title>Account Vault</title>
</svelte:head>

{#if !snap.appBooting && !snap.isUnlocked}
  <LandingPage
    theme={$theme}
    onToggleTheme={vault.toggleTheme}
    onLogin={() => {
      vault.setVaultMode('unlock');
      void goto('/login');
    }}
    onSignup={() => {
      vault.setVaultMode('setup');
      void goto('/signup');
    }}
    onOpenOnboarding={() => vault.openOnboarding(0)}
  />
{/if}
