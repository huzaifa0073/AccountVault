<script>
  import { goto } from '$app/navigation';
  import AuthScreen from '$redesign/screens/AuthScreen.svelte';
  import { getVaultContext } from '$lib/vault-context.js';

  const vault = getVaultContext();
  const { state, pinCode, confirmPinCode, authError, cloudUsername } = vault;
  $: snap = $state ?? {};

  let username = '';
  let password = '';
  let confirmPassword = '';
  $: error = $authError || '';

  async function onSubmit(event) {
    const { username: name, pin, confirmPin } = event.detail;
    cloudUsername.set(name);
    pinCode.set(pin);
    confirmPinCode.set(confirmPin || '');
    vault.setAuthError('');
    await vault.unlockVault();
  }
</script>

<svelte:head>
  <title>Sign in · Login Scout</title>
  <meta
    name="description"
    content="Sign in to your Login Scout vault. Continue with Google’s official OAuth or unlock with your Login Scout username and PIN. We never ask for third-party passwords."
  />
</svelte:head>

{#if !snap.appBooting && !snap.isUnlocked}
  <AuthScreen
    mode="login"
    bind:username
    bind:password
    bind:confirmPassword
    {error}
    busy={snap.authBusy}
    googleBusy={snap.googleLoginBusy}
    googleEmail={snap.accessEmail || ''}
    on:submit={onSubmit}
    on:google={() => vault.signInWithGoogle()}
    on:continueGoogle={() => vault.openGoogleVault()}
    on:signOutGoogle={() => vault.signOutGoogle()}
    on:switchMode={() => {
      vault.setAuthError('');
      vault.setVaultMode('setup');
      void goto('/signup');
    }}
  />
{/if}
