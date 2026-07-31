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
<style>
  :global {
    .app-boot {
      display: grid;
      min-height: 100dvh;
      place-items: center;
      background: var(--page);
    }

    .app-boot-mark {
      display: grid;
      width: 42px;
      height: 42px;
      place-items: center;
      border: 1px solid color-mix(in srgb, var(--accent) 42%, var(--border));
      border-radius: 14px;
      color: var(--accent);
      background: color-mix(in srgb, var(--panel-strong) 88%, transparent);
      box-shadow: 0 8px 28px color-mix(in srgb, var(--accent) 16%, transparent);
      animation: app-boot-pulse 1.2s ease-in-out infinite;
    }

    @keyframes app-boot-pulse {
      50% {
        transform: scale(1.06);
        opacity: 0.72;
      }
    }

    .auth-shell {
      position: relative;
      display: grid;
      min-height: 100dvh;
      place-items: center;
      isolation: isolate;
      overflow: hidden;
      padding: 32px 20px;
      background:
        radial-gradient(circle at 12% 10%, rgba(115, 77, 214, 0.1), transparent 28%),
        radial-gradient(circle at 88% 82%, rgba(83, 58, 165, 0.08), transparent 26%),
        #f5f3fb;
    }

    :root[data-theme="dark"] .auth-shell {
      background:
        radial-gradient(circle at 12% 10%, rgba(115, 77, 214, 0.13), transparent 26%),
        radial-gradient(circle at 88% 82%, rgba(83, 58, 165, 0.1), transparent 25%),
        #080a0f;
    }

    .auth-shell .auth-card {
      position: relative;
      z-index: 1;
      display: grid;
      width: min(520px, 100%);
      gap: 15px;
      overflow: hidden;
      border: 1px solid color-mix(in srgb, var(--accent) 18%, var(--border));
      border-radius: 22px;
      padding: 25px;
      background: color-mix(in srgb, var(--panel-strong) 94%, transparent);
      box-shadow:
        0 28px 70px rgba(38, 78, 138, 0.14),
        0 1px 2px rgba(15, 23, 42, 0.05),
        inset 0 1px 0 rgba(255, 255, 255, 0.72);
      transform: none;
    }

    .auth-shell .auth-card::before {
      display: none;
    }

    .auth-header,
    .auth-brand,
    .connected-account {
      display: flex;
      align-items: center;
    }

    .auth-header {
      justify-content: space-between;
      gap: 16px;
    }

    .auth-brand {
      min-width: 0;
      gap: 11px;
    }

    .auth-brand-mark {
      display: grid;
      width: 38px;
      height: 38px;
      flex: 0 0 auto;
      place-items: center;
      border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--border));
      border-radius: 11px;
      background: var(--accent-soft);
      color: var(--accent);
    }

    .auth-brand-copy,
    .connected-account-copy {
      display: grid;
      min-width: 0;
    }

    .auth-brand-copy {
      gap: 2px;
    }

    .auth-brand-copy strong {
      color: var(--text);
      font-size: 0.98rem;
      letter-spacing: -0.02em;
    }

    .auth-brand-copy small,
    .connected-account-copy small {
      color: var(--muted);
      font-size: 0.72rem;
      font-weight: 650;
    }

    .auth-title-block {
      display: grid;
      gap: 6px;
      padding-top: 3px;
    }

    .auth-title-block .eyebrow {
      margin: 0;
    }

    .auth-card h1 {
      max-width: none;
      margin: 0;
      color: var(--text);
      font-size: clamp(2rem, 7vw, 2.55rem);
      line-height: 1.06;
      letter-spacing: -0.05em;
    }

    .auth-card .hero-copy {
      max-width: 48ch;
      color: var(--muted);
      font-size: 0.9rem;
      line-height: 1.5;
    }

    .auth-notice {
      display: grid;
      gap: 4px;
      border: 1px solid color-mix(in srgb, var(--accent) 24%, var(--border));
      border-radius: 14px;
      padding: 12px 13px;
      background: var(--accent-soft);
      color: var(--text);
    }

    .google-login {
      display: flex;
      width: 100%;
      align-items: center;
      justify-content: center;
      gap: 11px;
      min-height: 56px;
      border: 1px solid #747775;
      border-radius: 13px;
      padding: 0 16px;
      background: #ffffff;
      color: #1f1f1f;
      text-align: center;
      box-shadow: 0 2px 5px rgba(30, 64, 110, 0.08);
      transition:
        background 180ms ease,
        border-color 180ms ease,
        box-shadow 180ms ease,
        transform 120ms ease;
    }

    .google-login:hover {
      border-color: #5f6368;
      background: #f8fafc;
      box-shadow: 0 5px 14px rgba(37, 99, 235, 0.12);
    }

    .google-login:active {
      transform: scale(0.99);
    }

    .google-login:disabled {
      cursor: wait;
      opacity: 0.72;
    }

    .google-login:focus-visible,
    .auth-text-action:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 3px;
    }

    .google-login-copy {
      color: inherit;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 0.95rem;
      font-weight: 600;
      letter-spacing: 0;
    }

    .google-mark {
      display: grid;
      width: 24px;
      height: 24px;
      flex: 0 0 auto;
      place-items: center;
      background: transparent;
    }

    .google-mark img {
      display: block;
      width: 20px;
      height: 20px;
      object-fit: contain;
    }

    .connected-account {
      min-width: 0;
      gap: 12px;
      border: 1px solid color-mix(in srgb, var(--active) 30%, var(--border));
      border-radius: 14px;
      padding: 11px 12px;
      background: color-mix(in srgb, var(--active) 8%, var(--panel-strong));
    }

    .connected-account-copy {
      flex: 1;
      gap: 2px;
    }

    .connected-account-copy strong {
      overflow: hidden;
      color: var(--text);
      font-size: 0.84rem;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .auth-text-action {
      border: 0;
      border-radius: 9px;
      padding: 8px 9px;
      background: transparent;
      color: var(--accent);
      font-size: 0.75rem;
      font-weight: 800;
    }

    .auth-text-action:hover {
      background: var(--accent-soft);
    }

    .divider {
      display: flex;
      align-items: center;
      gap: 12px;
      color: var(--muted);
      font-size: 0.7rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.07em;
    }

    .divider::before,
    .divider::after {
      content: '';
      height: 1px;
      flex: 1;
      background: var(--border);
    }

    .auth-security-note {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 2px 1px;
      color: var(--muted);
    }

    .auth-security-note > span {
      display: grid;
      width: 27px;
      height: 27px;
      flex: 0 0 auto;
      place-items: center;
      border-radius: 8px;
      background: var(--accent-soft);
      color: var(--accent);
    }

    .auth-security-note p {
      margin: 0;
      font-size: 0.74rem;
      font-weight: 650;
      line-height: 1.4;
    }

    .auth-pin-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    .auth-field {
      gap: 7px;
      color: color-mix(in srgb, var(--text) 82%, var(--muted));
      font-size: 0.78rem;
      font-weight: 750;
    }

    .auth-field input {
      height: 50px;
      border-radius: 13px;
    }

    .auth-error {
      margin: 0;
      border: 1px solid color-mix(in srgb, #ef4444 34%, var(--border));
      border-radius: 13px;
      padding: 12px 14px;
      background: color-mix(in srgb, #ef4444 10%, var(--panel-strong));
      color: color-mix(in srgb, #ef4444 78%, var(--text));
      font-size: 0.82rem;
      font-weight: 750;
      line-height: 1.45;
    }

    .auth-switch {
      min-height: 46px;
    }

    .auth-card .primary {
      min-height: 50px;
      border-radius: 14px;
      background: #2563eb;
      color: #ffffff;
      box-shadow: 0 10px 24px rgba(37, 99, 235, 0.22);
    }

    .auth-card .primary:hover {
      background: #1d4ed8;
      box-shadow: 0 12px 28px rgba(37, 99, 235, 0.26);
    }

    .auth-card .ghost {
      min-height: 46px;
      border: 1px solid var(--border);
      border-radius: 14px;
      background: #ffffff;
      color: var(--text);
    }

    .auth-card .theme-toggle.theme-toggle {
      width: 104px;
      height: 36px;
    }

    .auth-card .theme-orb {
      top: 3px;
      left: 3px;
      width: 28px;
      height: 28px;
      transform: translateX(70px);
    }

    .auth-card .theme-state {
      font-size: 0.55rem;
    }

    .auth-card .theme-state-light {
      left: 13px;
    }

    .auth-card .theme-state-dark {
      right: 11px;
    }

    :root[data-theme="dark"] .auth-card .theme-orb {
      transform: translateX(0);
    }

    .auth-card .theme-toggle.theme-toggle:active .theme-orb {
      transform: translateX(70px) scale(0.94);
    }

    :root[data-theme="dark"] .auth-card .theme-toggle.theme-toggle:active .theme-orb {
      transform: translateX(0) scale(0.94);
    }

    :root[data-theme="dark"] .auth-shell .auth-card {
      border-color: rgba(168, 132, 241, 0.18);
      background: rgba(17, 19, 26, 0.94);
      background-size: auto;
      box-shadow:
        0 28px 80px rgba(0, 0, 0, 0.55),
        0 0 48px rgba(118, 81, 213, 0.08),
        inset 0 1px 0 rgba(255, 255, 255, 0.05);
    }

    :root[data-theme="dark"] .google-login {
      border-color: #8e918f;
      background: #131314;
      color: #e3e3e3;
      box-shadow: none;
    }

    :root[data-theme="dark"] .google-login:hover {
      border-color: #a9aca9;
      background: #1b1c1e;
      box-shadow: 0 6px 18px rgba(118, 81, 213, 0.14);
    }

    :root[data-theme="dark"] .auth-card .primary {
      background: #7651d5;
      color: #faf9ff;
      box-shadow: 0 10px 26px rgba(118, 81, 213, 0.24);
    }

    :root[data-theme="dark"] .auth-card .primary:hover {
      background: #8460e0;
    }

    :root[data-theme="dark"] .auth-card .ghost {
      background: #1b1c1e;
    }

    :root[data-theme="dark"] .auth-brand-mark {
      border-color: rgba(168, 132, 241, 0.3);
      background: rgba(118, 81, 213, 0.16);
      color: #a884f1;
    }

    :root[data-theme="dark"] .auth-title-block .eyebrow {
      color: #9a76ee;
    }

    @media (prefers-reduced-transparency: reduce) {
      .auth-shell .auth-card {
        background: var(--panel-strong);
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
      }

      :root[data-theme="dark"] .auth-shell .auth-card {
        background: #11131a;
      }
    }
  

    @media (max-width: 520px) {
      .library-editor .copy-field-row:not(.credential-action-row) {
        max-width: none;
        grid-template-columns: minmax(0, 1fr) 44px;
      }

      .library-editor .editor-password-field .password-row:not(.credential-action-row) {
        max-width: none;
        grid-template-columns: minmax(0, 1fr) 44px 62px;
      }

      .library-editor .editor-email-field .credential-action-row {
        max-width: none;
        grid-template-columns: minmax(0, 1fr) auto 44px;
      }

      .library-editor .editor-password-field .credential-action-row {
        max-width: none;
        grid-template-columns: minmax(0, 1fr) auto 44px auto;
      }
      .auth-shell {
        align-items: start;
        padding: 10px;
      }

      .auth-shell .auth-card {
        gap: 14px;
        border-radius: 18px;
        padding: 17px;
      }

      .auth-header {
        gap: 10px;
      }

      .auth-brand-copy small {
        display: none;
      }

      .auth-card h1 {
        font-size: clamp(1.85rem, 10vw, 2.25rem);
      }

      .auth-pin-grid {
        grid-template-columns: 1fr;
      }

      .google-login {
        min-height: 54px;
      }

      .connected-account {
        align-items: center;
      }

      .auth-security-note {
        padding: 2px 1px;
      }

      .hero-command-center .theme-toggle.theme-toggle {
        width: 96px;
      }

      .hero-command-center .theme-orb {
        transform: translateX(66px);
      }

      :root[data-theme="dark"] .hero-command-center .theme-orb {
        transform: translateX(0);
      }

      .hero-command-center .theme-toggle.theme-toggle:active .theme-orb {
        transform: translateX(66px) scale(0.94);
      }

      :root[data-theme="dark"] .hero-command-center .theme-toggle.theme-toggle:active .theme-orb {
        transform: translateX(0) scale(0.94);
      }

      .hero h1 {
        font-size: clamp(1.75rem, 10vw, 2.25rem);
      }

      .hero-main {
        grid-template-columns: 1fr;
        gap: 7px;
        padding: 12px 14px;
      }

      .hero-context {
        border-left: 0;
        padding-left: 0;
      }

      .hero-command-center {
        min-height: 0;
        padding: 9px 12px 11px;
      }

      .hero-action-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .hero-action-grid.has-sign-out {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .hero-action-grid .sign-out-action {
        grid-column: 1 / -1;
      }
    }
  
  }
</style>
