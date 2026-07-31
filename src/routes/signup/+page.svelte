<script>
  import { goto } from '$app/navigation';
  import { AuthScreen } from '../../components/index.js';
  import { getVaultContext } from '$lib/vault-context.js';

  const vault = getVaultContext();
  const { state, theme, vaultMode, pinCode, confirmPinCode, authError, cloudUsername } = vault;
  $: snap = $state ?? {};
</script>

<svelte:head>
  <title>Sign up · Account Vault</title>
</svelte:head>

{#if !snap.appBooting && !snap.isUnlocked}
  <AuthScreen
    theme={$theme}
    bind:vaultMode={$vaultMode}
    bind:pinCode={$pinCode}
    bind:confirmPinCode={$confirmPinCode}
    bind:authError={$authError}
    bind:cloudUsername={$cloudUsername}
    authBusy={snap.authBusy}
    googleLoginBusy={snap.googleLoginBusy}
    identityLoading={snap.identityLoading}
    accessEmail={snap.accessEmail}
    hasLegacyData={snap.hasLegacyData}
    GOOGLE_LOGO_URL={vault.GOOGLE_LOGO_URL}
    vaultApi={vault.vaultApi}
    getGoogleVaultKey={vault.getGoogleVaultKey}
    encryptVault={vault.encryptVault}
    cleanPin={vault.cleanPin}
    onSetupVault={vault.setupVault}
    onUnlockVault={vault.unlockVault}
    onMigrateGoogleVault={vault.migrateGoogleVault}
    onOpenGoogleVault={vault.openGoogleVault}
    onSignInWithGoogle={vault.signInWithGoogle}
    onSignOutGoogle={vault.signOutGoogle}
    onToggleTheme={vault.toggleTheme}
    onOpenOnboarding={vault.openOnboarding}
    onSyncAuthLogRocketUser={vault.syncAuthLogRocketUser}
    onSwitchToUnlock={() => {
      vault.setForceCloudUnlock(true);
      vault.setAuthError('');
      void goto('/login');
    }}
    onSwitchToSetup={() => {
      vault.setAuthError('');
      void goto('/signup');
    }}
  />
{/if}
