<script>
  import { SettingsPage } from '../../../components/index.js';
  import { getVaultContext } from '$lib/vault-context.js';

  const vault = getVaultContext();
  const {
    state,
    profileStore,
    showProfileLink,
    currentPinCode,
    newPinCode,
    confirmNewPinCode,
    showCurrentPin,
    pinChangeBusy,
    pinChangeMessage,
    theme,
    cloudUsername
  } = vault;

  $: snap = $state ?? {};
</script>

<svelte:head>
  <title>Settings · Account Vault</title>
</svelte:head>

<SettingsPage
  bind:profile={$profileStore}
  bind:showProfileLink={$showProfileLink}
  bind:currentPinCode={$currentPinCode}
  bind:newPinCode={$newPinCode}
  bind:confirmNewPinCode={$confirmNewPinCode}
  profileMessage={snap.profileMessage}
  profileSaving={snap.profileSaving}
  currentProfileAvatar={snap.currentProfileAvatar}
  currentProfileInitial={snap.currentProfileInitial}
  currentProfileName={snap.currentProfileName}
  accessEmail={snap.accessEmail}
  accountCount={snap.accounts?.length ?? 0}
  currentPlan={snap.currentPlan}
  accountAllowanceLabel={snap.accountAllowanceLabel}
  cloudBackupSummary={snap.cloudBackupSummary}
  syncStatus={snap.syncStatus}
  billing={snap.billing}
  billingLoading={snap.billingLoading}
  billingBusy={snap.billingBusy}
  billingMessage={snap.billingMessage}
  accountLimit={snap.accountLimit}
  showCurrentPin={$showCurrentPin}
  pinChangeBusy={$pinChangeBusy}
  pinChangeMessage={$pinChangeMessage}
  theme={$theme}
  displayNamePlaceholder={vault.displayNameFromIdentity(snap.accessEmail || $cloudUsername)}
  sessionIdentity={vault.normalizedCloudUsername()}
  signOutAccount={vault.signOutAccount}
  uploadProfilePicture={vault.uploadProfilePicture}
  clearProfilePicture={vault.clearProfilePicture}
  saveProfile={vault.saveProfile}
  openBillingPortal={vault.openBillingPortal}
  openUpgrade={vault.openUpgrade}
  revealCurrentPin={vault.revealCurrentPin}
  hideCurrentPin={vault.hideCurrentPin}
  currentSessionPin={vault.currentSessionPin}
  changePin={vault.changePin}
  setTheme={vault.setTheme}
  exportEncryptedBackup={vault.exportEncryptedBackup}
  importEncryptedBackup={vault.importEncryptedBackup}
  lockVault={vault.lockVault}
/>
