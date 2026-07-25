<script>
  import { IconLock, IconShieldLock } from '@tabler/icons-svelte';
  import AuthWaveBackground from '../AuthWaveBackground.svelte';
  import PinRecovery from '../PinRecovery.svelte';

  export let appBooting = false;
  export let theme = 'light';
  export let vaultMode = 'setup';
  export let pinCode = '';
  export let confirmPinCode = '';
  export let authError = '';
  export let authBusy = false;
  export let googleLoginBusy = false;
  export let identityLoading = false;
  export let cloudUsername = '';
  export let accessEmail = '';
  export let hasLegacyData = false;
  export let GOOGLE_LOGO_URL = 'https://developers.google.com/static/identity/images/g-logo.png';
  export let vaultApi = null;
  export let getGoogleVaultKey = null;
  export let encryptVault = null;

  export let cleanPin = (value) => String(value ?? '').replace(/\D/g, '').slice(0, 4);
  export let onSetupVault = () => {};
  export let onUnlockVault = () => {};
  export let onMigrateGoogleVault = () => {};
  export let onOpenGoogleVault = () => {};
  export let onSignInWithGoogle = () => {};
  export let onSignOutGoogle = () => {};
  export let onToggleTheme = () => {};
  export let onOpenOnboarding = () => {};
  export let onSyncAuthLogRocketUser = () => {};
  export let onSwitchToUnlock = () => {};
  export let onSwitchToSetup = () => {};
</script>

{#if appBooting}
  <main class="app-boot" aria-busy="true" aria-label="Restoring your account vault">
    <span class="app-boot-mark" aria-hidden="true"><IconLock size={21} stroke={2.2} /></span>
  </main>
{:else}
  <main class="auth-shell">
    <AuthWaveBackground {theme} />

    <section class="auth-card">
      <header class="auth-header">
        <div class="auth-brand">
          <span class="auth-brand-mark" aria-hidden="true"><IconLock size={21} stroke={2} /></span>
          <span class="auth-brand-copy">
            <strong>Account Vault</strong>
            <small>Private account library</small>
          </span>
        </div>

        <button
          class="theme-toggle auth-theme-toggle"
          type="button"
          aria-pressed={theme === 'dark'}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          on:click={onToggleTheme}
        >
          <span class="theme-state theme-state-light" aria-hidden="true">Light</span>
          <span class="theme-state theme-state-dark" aria-hidden="true">Dark</span>
          <span class="theme-orb" aria-hidden="true">
            <span class="theme-orb-halo"></span>
            <span class="theme-icon theme-icon-sun"></span>
            <span class="theme-icon theme-icon-moon"></span>
          </span>
        </button>
      </header>

      <div class="auth-title-block">
        <p class="eyebrow">{vaultMode === 'migrate' ? 'One-time migration' : vaultMode === 'setup' ? 'Create your vault' : 'Secure sign in'}</p>
        <h1>{vaultMode === 'migrate' ? 'Move your Google vault' : vaultMode === 'setup' ? 'Start your account library' : 'Welcome back'}</h1>
        <p class="hero-copy">
          {vaultMode === 'migrate'
            ? 'Enter your old PIN once. Your vault will be decrypted locally and re-encrypted with your Google-managed key.'
            : accessEmail
              ? 'Google sign-in opens your vault without a PIN.'
              : vaultMode === 'setup'
                ? 'Choose a username, then protect your vault with a 4-digit PIN.'
                : 'Enter your username and PIN to unlock your private data.'}
        </p>
      </div>

      {#if accessEmail}
        <div class="connected-account">
          <span class="google-mark"><img src={GOOGLE_LOGO_URL} alt="" /></span>
          <span class="connected-account-copy">
            <small>Signed in with Google</small>
            <strong>{accessEmail}</strong>
          </span>
          <button class="auth-text-action" type="button" on:click={onSignOutGoogle}>Change</button>
        </div>
      {:else if identityLoading}
        <button class="google-login" type="button" disabled>
          <span class="google-mark"><img src={GOOGLE_LOGO_URL} alt="" /></span>
          <span class="google-login-copy">Checking Google sign-in</span>
        </button>
      {:else}
        <button class="google-login" type="button" disabled={googleLoginBusy} on:click={onSignInWithGoogle}>
          <span class="google-mark"><img src={GOOGLE_LOGO_URL} alt="" /></span>
          <span class="google-login-copy">{googleLoginBusy ? 'Opening Google...' : 'Sign in with Google'}</span>
        </button>

        <div class="divider"><span>or use your vault username</span></div>

        <label class="auth-field">
          Username
          <input
            bind:value={cloudUsername}
            autocapitalize="none"
            autocomplete="username"
            placeholder="your-name"
            on:blur={onSyncAuthLogRocketUser}
          />
        </label>
      {/if}

      <div class="auth-security-note">
        <span aria-hidden="true"><IconShieldLock size={19} stroke={1.9} /></span>
        <p>{accessEmail
          ? 'Convenience mode: Account Vault manages your encryption key, so Google vaults are not zero-knowledge.'
          : 'Your username finds your vault. Your PIN encrypts it and never leaves this browser.'}</p>
      </div>

      {#if vaultMode === 'setup'}
        {#if hasLegacyData}
          <div class="auth-notice onboarding-notice">
            <strong>Your saved entries are ready to move</strong>
            <span>They will be added after you create this vault.</span>
          </div>
        {/if}

        {#if !accessEmail}
          <div class="auth-pin-grid">
            <label class="auth-field">
              4-digit PIN
              <input
                value={pinCode}
                inputmode="numeric"
                maxlength="4"
                type="password"
                autocomplete="new-password"
                placeholder="1234"
                on:input={(event) => (pinCode = cleanPin(event.currentTarget.value))}
              />
            </label>

            <label class="auth-field">
              Confirm PIN
              <input
                value={confirmPinCode}
                inputmode="numeric"
                maxlength="4"
                type="password"
                autocomplete="new-password"
                placeholder="Type it again"
                on:input={(event) => (confirmPinCode = cleanPin(event.currentTarget.value))}
              />
            </label>
          </div>
        {/if}

        <button class="primary" type="button" disabled={authBusy} on:click={onSetupVault}>
          {authBusy ? 'Creating your account...' : accessEmail ? 'Create my Google vault' : 'Create my account library'}
        </button>

        <button class="auth-tour-link" type="button" on:click={() => onOpenOnboarding(0)}>
          New to Account Vault? Take the quick tour
        </button>

        {#if !accessEmail}
          <button
            class="ghost auth-switch"
            type="button"
            on:click={onSwitchToUnlock}
          >
            I already have an account
          </button>
        {/if}
      {:else if accessEmail && vaultMode === 'migrate'}
        <label class="auth-field">
          Old 4-digit PIN
          <input
            value={pinCode}
            inputmode="numeric"
            maxlength="4"
            type="password"
            autocomplete="current-password"
            placeholder="Used by the existing vault"
            on:input={(event) => (pinCode = cleanPin(event.currentTarget.value))}
            on:keydown={(event) => event.key === 'Enter' && onMigrateGoogleVault()}
          />
        </label>

        <button class="primary" type="button" disabled={authBusy} on:click={onMigrateGoogleVault}>
          {authBusy ? 'Migrating safely...' : 'Unlock once and migrate'}
        </button>

        <PinRecovery
          email={accessEmail}
          {vaultApi}
          {getGoogleVaultKey}
          {encryptVault}
        />
      {:else if accessEmail}
        <button class="primary" type="button" disabled={authBusy} on:click={onOpenGoogleVault}>
          {authBusy ? 'Opening your Google vault...' : 'Open my Google vault'}
        </button>
      {:else}
        <label class="auth-field">
          4-digit PIN
          <input
            value={pinCode}
            inputmode="numeric"
            maxlength="4"
            type="password"
            autocomplete="current-password"
            placeholder="Unlock your vault"
            on:input={(event) => (pinCode = cleanPin(event.currentTarget.value))}
            on:keydown={(event) => event.key === 'Enter' && onUnlockVault()}
          />
        </label>

        <button class="primary" type="button" disabled={authBusy} on:click={() => onUnlockVault()}>
          {authBusy ? 'Opening...' : 'Open my account library'}
        </button>

        <button
          class="ghost auth-switch"
          type="button"
          on:click={onSwitchToSetup}
        >
          Create a new account
        </button>
      {/if}

      {#if authError}
        <p class="auth-error" role="alert">{authError}</p>
      {/if}
    </section>
  </main>
{/if}
