<script>
  import { goto } from '$app/navigation';
  import AuthScreen from '$redesign/screens/AuthScreen.svelte';
  import { getVaultContext } from '$lib/vault-context.js';

  const vault = getVaultContext();
  const { state, pinCode, confirmPinCode, authError, cloudUsername, vaultMode } = vault;
  $: snap = $state ?? {};
  $: currentVaultMode = $vaultMode || snap.vaultMode || '';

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
    vault.setVaultMode('setup');
    await vault.setupVault();
  }
</script>

<svelte:head>
  <title>Sign up · LoginScout</title>
</svelte:head>

{#if !snap.appBooting && !snap.isUnlocked}
  <AuthScreen
    mode="signup"
    bind:username
    bind:password
    bind:confirmPassword
    {error}
    busy={snap.authBusy}
    googleBusy={snap.googleLoginBusy}
    googleEmail={snap.accessEmail || ''}
    accessProvider={snap.accessProvider || 'google'}
    onEmailSignIn={(details) => vault.signInWithEmail(details)}
    onEmailCode={(address) => vault.requestEmailCode(address)}
    onEmailVerify={(details) => vault.finishEmailSignIn(details)}
    vaultMode={currentVaultMode}
    onContinueGoogle={() =>
      currentVaultMode === 'setup' ? vault.setupGoogleVault() : vault.openGoogleVault()}
    onMigrateGoogle={() => {
      pinCode.set(password);
      return vault.migrateGoogleVault();
    }}
    onGoogle={() => vault.signInWithGoogle()}
    onSignOutGoogle={() => vault.signOutGoogle()}
    on:submit={onSubmit}
    on:google={() => vault.signInWithGoogle()}
    on:provider={(e) => vault.signInWith(e.detail)}
    on:continueGoogle={() =>
      currentVaultMode === 'setup' ? vault.setupGoogleVault() : vault.openGoogleVault()}
    on:signOutGoogle={() => vault.signOutGoogle()}
    on:switchMode={() => {
      vault.setForceCloudUnlock(true);
      vault.setAuthError('');
      vault.setVaultMode('unlock');
      void goto('/login');
    }}
  />
{/if}
