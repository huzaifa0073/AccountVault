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
  let triedGoogleContinue = false;
  $: error = $authError || '';

  function continueGoogle() {
    if (currentVaultMode === 'setup') return vault.setupGoogleVault();
    return vault.openGoogleVault();
  }

  function migrateGoogle() {
    pinCode.set(password);
    return vault.migrateGoogleVault();
  }

  $: if (
    !triedGoogleContinue &&
    !snap.appBooting &&
    snap.accessEmail &&
    !snap.isUnlocked &&
    snap.vaultMode !== 'migrate' &&
    currentVaultMode !== 'migrate'
  ) {
    triedGoogleContinue = true;
    void continueGoogle();
  }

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
  <title>Sign in · LoginScout</title>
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
    accessProvider={snap.accessProvider || 'google'}
    onEmailSignIn={(details) => vault.signInWithEmail(details)}
    onEmailCode={(address) => vault.requestEmailCode(address)}
    onEmailVerify={(details) => vault.finishEmailSignIn(details)}
    deviceAccounts={snap.accessEmail ? [] : snap.deviceAccounts || []}
    onSwitchAccount={(email) => vault.switchSignedInAccount(email)}
    vaultMode={currentVaultMode}
    onContinueGoogle={continueGoogle}
    onMigrateGoogle={migrateGoogle}
    onGoogle={() => vault.signInWithGoogle()}
    onSignOutGoogle={() => vault.signOutGoogle()}
    on:submit={onSubmit}
    on:google={() => vault.signInWithGoogle()}
    on:provider={(e) => vault.signInWith(e.detail)}
    on:continueGoogle={continueGoogle}
    on:migrateGoogle={migrateGoogle}
    on:signOutGoogle={() => vault.signOutGoogle()}
    on:switchMode={() => {
      vault.setAuthError('');
      vault.setVaultMode('setup');
      void goto('/signup');
    }}
  />
{/if}
