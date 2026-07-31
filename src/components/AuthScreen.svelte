<script>
  import {
    IconCloudLock,
    IconDeviceDesktop,
    IconLock,
    IconMail,
    IconShieldLock
  } from '@tabler/icons-svelte';
  import AuthWaveBackground from '../AuthWaveBackground.svelte';
  import PinRecovery from '../PinRecovery.svelte';
  import ThemeToggle from './ui/ThemeToggle.svelte';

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

  const highlights = [
    {
      icon: IconShieldLock,
      title: 'Encrypted on this device',
      body: 'Your PIN locks the vault in the browser before anything syncs.'
    },
    {
      icon: IconDeviceDesktop,
      title: 'Built for account libraries',
      body: 'Platforms, recovery codes, status, and notes in one place.'
    },
    {
      icon: IconMail,
      title: 'Temp mail included',
      body: 'Disposable inboxes for sign-ups, saved next to the account.'
    },
    {
      icon: IconCloudLock,
      title: 'Optional encrypted sync',
      body: 'Back up ciphertext to the cloud. Unlock still happens locally.'
    }
  ];

  $: isSetup = vaultMode === 'setup';
  $: isMigrate = vaultMode === 'migrate';
  $: title = isMigrate
    ? 'Move your Google vault'
    : isSetup
      ? 'Create your account'
      : 'Welcome back';
  $: eyebrow = isMigrate ? 'Migration' : isSetup ? 'Sign up' : 'Sign in';
  $: subtitle = isMigrate
    ? 'Enter your old PIN once. Your vault is decrypted locally and re-encrypted with your Google-managed key.'
    : accessEmail
      ? 'Continue with Google to open your vault.'
      : isSetup
        ? 'Choose a username and a 4-digit PIN to get started.'
        : 'Enter your username and PIN to continue.';
</script>

{#if appBooting}
  <main class="app-boot" aria-busy="true" aria-label="Restoring your account vault">
    <span class="app-boot-mark" aria-hidden="true"><IconLock size={21} stroke={2.2} /></span>
  </main>
{:else}
  <main class="auth-shell">
    <AuthWaveBackground {theme} />

    <div class="auth-stage">
      <aside class="auth-showcase" aria-label="Product highlights">
        <div class="auth-showcase-brand">
          <span class="auth-brand-mark" aria-hidden="true"><IconLock size={22} stroke={2} /></span>
          <div>
            <strong>Account Vault</strong>
            <small>Private account library</small>
          </div>
        </div>

        <div class="auth-showcase-copy">
          <p class="eyebrow">Private by design</p>
          <h2>Your accounts. Encrypted on this device.</h2>
          <p>
            A PIN-protected library for game logins, recovery codes, and notes — without sending secrets
            to the server in plaintext.
          </p>
        </div>

        <ul class="auth-highlights">
          {#each highlights as item}
            <li>
              <span class="auth-highlight-icon" aria-hidden="true">
                <svelte:component this={item.icon} size={18} stroke={1.9} />
              </span>
              <div>
                <strong>{item.title}</strong>
                <span>{item.body}</span>
              </div>
            </li>
          {/each}
        </ul>
      </aside>

      <section class="auth-card" aria-labelledby="auth-title">
        <header class="auth-header">
          <div class="auth-brand auth-brand-mobile">
            <span class="auth-brand-mark" aria-hidden="true"><IconLock size={20} stroke={2} /></span>
            <span class="auth-brand-copy">
              <strong>Account Vault</strong>
              <small>Private account library</small>
            </span>
          </div>
          <ThemeToggle class="auth-theme-toggle" {theme} onToggle={onToggleTheme} />
        </header>

        <div class="auth-title-block">
          <p class="eyebrow">{eyebrow}</p>
          <h1 id="auth-title">{title}</h1>
          <p class="hero-copy">{subtitle}</p>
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
            <span class="google-login-copy">{googleLoginBusy ? 'Opening Google...' : 'Continue with Google'}</span>
          </button>

          <div class="divider"><span>or use username</span></div>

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
          <span aria-hidden="true"><IconShieldLock size={18} stroke={1.9} /></span>
          <p>
            {accessEmail
              ? 'Convenience mode: Account Vault manages your encryption key, so Google vaults are not zero-knowledge.'
              : 'Your username finds your vault. Your PIN encrypts it and never leaves this browser.'}
          </p>
        </div>

        {#if isSetup}
          {#if hasLegacyData}
            <div class="auth-notice">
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
            {authBusy ? 'Creating account...' : accessEmail ? 'Create Google vault' : 'Sign up'}
          </button>

          <p class="auth-switch-row">
            Already have an account?
            <button class="auth-text-action" type="button" on:click={onSwitchToUnlock}>Log in</button>
          </p>

          <button class="auth-tour-link" type="button" on:click={() => onOpenOnboarding(0)}>
            Take the quick tour
          </button>
        {:else if accessEmail && isMigrate}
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
            {authBusy ? 'Migrating...' : 'Unlock and migrate'}
          </button>

          <PinRecovery email={accessEmail} {vaultApi} {getGoogleVaultKey} {encryptVault} />
        {:else if accessEmail}
          <button class="primary" type="button" disabled={authBusy} on:click={onOpenGoogleVault}>
            {authBusy ? 'Opening vault...' : 'Continue'}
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
              placeholder="••••"
              on:input={(event) => (pinCode = cleanPin(event.currentTarget.value))}
              on:keydown={(event) => event.key === 'Enter' && onUnlockVault()}
            />
          </label>

          <button class="primary" type="button" disabled={authBusy} on:click={() => onUnlockVault()}>
            {authBusy ? 'Signing in...' : 'Sign in'}
          </button>

          <p class="auth-switch-row">
            Don’t have an account?
            <button class="auth-text-action" type="button" on:click={onSwitchToSetup}>Sign up</button>
          </p>
        {/if}

        {#if authError}
          <p class="auth-error" role="alert">{authError}</p>
        {/if}
      </section>
    </div>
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
      overflow: auto;
      padding: 24px 16px;
      background:
        radial-gradient(circle at 12% 10%, color-mix(in srgb, var(--accent) 14%, transparent), transparent 30%),
        radial-gradient(circle at 88% 82%, color-mix(in srgb, var(--accent-2) 10%, transparent), transparent 28%),
        var(--page);
    }

    .auth-stage {
      position: relative;
      z-index: 1;
      display: grid;
      width: min(1040px, 100%);
      overflow: hidden;
      border: 1px solid color-mix(in srgb, var(--border) 90%, transparent);
      border-radius: 24px;
      background: color-mix(in srgb, var(--panel-strong) 94%, transparent);
      box-shadow:
        0 28px 80px color-mix(in srgb, var(--text) 10%, transparent),
        inset 0 1px 0 color-mix(in srgb, #fff 40%, transparent);
    }

    .auth-showcase {
      display: none;
      flex-direction: column;
      gap: 28px;
      padding: 36px 34px;
      background:
        radial-gradient(circle at 0% 0%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 46%),
        linear-gradient(
          165deg,
          color-mix(in srgb, var(--page-soft) 70%, var(--panel-strong)),
          var(--panel-strong)
        );
      border-right: 1px solid color-mix(in srgb, var(--border) 80%, transparent);
    }

    .auth-showcase-brand,
    .auth-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }

    .auth-showcase-brand strong,
    .auth-brand-copy strong {
      display: block;
      font-size: 1rem;
      letter-spacing: -0.02em;
    }

    .auth-showcase-brand small,
    .auth-brand-copy small {
      display: block;
      color: var(--muted);
      font-size: 0.72rem;
      font-weight: 650;
    }

    .auth-brand-mark {
      display: grid;
      width: 40px;
      height: 40px;
      flex: 0 0 auto;
      place-items: center;
      border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--border));
      border-radius: 12px;
      background: var(--accent-soft);
      color: var(--accent);
    }

    .auth-showcase-copy .eyebrow {
      margin: 0 0 10px;
    }

    .auth-showcase-copy h2 {
      margin: 0;
      font-size: clamp(1.7rem, 2.6vw, 2.2rem);
      font-weight: 780;
      letter-spacing: -0.035em;
      line-height: 1.12;
    }

    .auth-showcase-copy p:last-child {
      margin: 12px 0 0;
      max-width: 36ch;
      color: var(--muted);
      font-size: 0.95rem;
      line-height: 1.55;
    }

    .auth-highlights {
      list-style: none;
      margin: auto 0 0;
      padding: 0;
      display: grid;
      gap: 12px;
    }

    .auth-highlights li {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 12px;
      align-items: center;
      padding: 12px 13px;
      border: 1px solid color-mix(in srgb, var(--border) 88%, transparent);
      border-radius: 14px;
      background: color-mix(in srgb, var(--panel-strong) 72%, transparent);
    }

    .auth-highlight-icon {
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      flex: none;
      border-radius: 10px;
      color: var(--accent);
      background: color-mix(in srgb, var(--accent) 12%, transparent);
      line-height: 0;
    }

    .auth-highlight-icon :global(svg) {
      display: block;
      width: 18px;
      height: 18px;
    }

    .auth-highlights li > div {
      min-width: 0;
    }

    .auth-highlights li > div strong,
    .auth-highlights li > div span {
      display: block;
    }

    .auth-highlights li > div strong {
      margin-bottom: 2px;
      font-size: 0.88rem;
    }

    .auth-highlights li > div span {
      color: var(--muted);
      font-size: 0.78rem;
      line-height: 1.4;
    }

    .auth-shell .auth-card {
      display: grid;
      gap: 14px;
      align-content: start;
      min-width: 0;
      padding: 28px 22px;
      background: transparent;
      border: 0;
      border-radius: 0;
      box-shadow: none;
    }

    .auth-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .auth-brand-mobile {
      min-width: 0;
    }

    .auth-brand-copy {
      display: grid;
      gap: 2px;
      min-width: 0;
    }

    .auth-title-block {
      display: grid;
      gap: 6px;
      padding-top: 2px;
    }

    .auth-title-block .eyebrow {
      margin: 0;
    }

    .auth-card h1 {
      margin: 0;
      color: var(--text);
      font-size: clamp(1.85rem, 5vw, 2.2rem);
      line-height: 1.1;
      letter-spacing: -0.035em;
    }

    .auth-card .hero-copy {
      margin: 0;
      max-width: 42ch;
      color: var(--muted);
      font-size: 0.92rem;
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
      min-height: 48px;
      border: 1px solid #747775;
      border-radius: 12px;
      padding: 0 16px;
      background: #ffffff;
      color: #1f1f1f;
      box-shadow: 0 2px 5px rgba(30, 64, 110, 0.08);
      transition:
        background 180ms ease,
        border-color 180ms ease,
        box-shadow 180ms ease;
    }

    .google-login:hover {
      border-color: #5f6368;
      background: #f8fafc;
    }

    .google-login:disabled {
      cursor: wait;
      opacity: 0.72;
    }

    .google-login:focus-visible,
    .auth-text-action:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    .google-login-copy {
      font-size: 0.92rem;
      font-weight: 650;
    }

    .google-mark {
      display: grid;
      width: 22px;
      height: 22px;
      flex: 0 0 auto;
      place-items: center;
    }

    .google-mark img {
      display: block;
      width: 18px;
      height: 18px;
      object-fit: contain;
    }

    .connected-account {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
      border: 1px solid color-mix(in srgb, var(--active) 30%, var(--border));
      border-radius: 14px;
      padding: 11px 12px;
      background: color-mix(in srgb, var(--active) 8%, var(--panel-strong));
    }

    .connected-account-copy {
      display: grid;
      flex: 1;
      gap: 2px;
      min-width: 0;
    }

    .connected-account-copy small {
      color: var(--muted);
      font-size: 0.72rem;
      font-weight: 650;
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
      padding: 6px 8px;
      background: transparent;
      color: var(--accent);
      font-size: 0.84rem;
      font-weight: 750;
    }

    .auth-text-action:hover {
      background: var(--accent-soft);
    }

    .divider {
      display: flex;
      align-items: center;
      gap: 12px;
      color: var(--muted);
      font-size: 0.68rem;
      font-weight: 750;
      text-transform: uppercase;
      letter-spacing: 0.06em;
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
      align-items: flex-start;
      gap: 9px;
      color: var(--muted);
    }

    .auth-security-note > span {
      display: grid;
      width: 28px;
      height: 28px;
      flex: 0 0 auto;
      place-items: center;
      border-radius: 8px;
      background: var(--accent-soft);
      color: var(--accent);
    }

    .auth-security-note p {
      margin: 0;
      font-size: 0.76rem;
      font-weight: 600;
      line-height: 1.45;
    }

    .auth-pin-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    .auth-field {
      display: grid;
      gap: 7px;
      color: color-mix(in srgb, var(--text) 82%, var(--muted));
      font-size: 0.78rem;
      font-weight: 750;
    }

    .auth-field input {
      height: 48px;
      border-radius: 12px;
    }

    .auth-error {
      margin: 0;
      border: 1px solid color-mix(in srgb, #ef4444 34%, var(--border));
      border-radius: 12px;
      padding: 12px 14px;
      background: color-mix(in srgb, #ef4444 10%, var(--panel-strong));
      color: color-mix(in srgb, #ef4444 78%, var(--text));
      font-size: 0.82rem;
      font-weight: 700;
      line-height: 1.45;
    }

    .auth-card .primary {
      min-height: 48px;
      border-radius: 12px;
      background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 72%, var(--accent-2)));
      color: #ffffff;
      box-shadow: 0 10px 24px color-mix(in srgb, var(--accent) 24%, transparent);
    }

    .auth-card .primary:hover {
      filter: brightness(1.04);
    }

    .auth-switch-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 4px;
      margin: 0;
      color: var(--muted);
      font-size: 0.88rem;
      font-weight: 600;
    }

    .auth-tour-link {
      justify-self: center;
      margin-top: -2px;
    }

    :root[data-theme='dark'] .auth-stage {
      border-color: rgba(255, 255, 255, 0.08);
      background: rgba(17, 19, 26, 0.96);
      box-shadow:
        0 28px 80px rgba(0, 0, 0, 0.55),
        inset 0 1px 0 rgba(255, 255, 255, 0.04);
    }

    :root[data-theme='dark'] .auth-showcase {
      background:
        radial-gradient(circle at 0% 0%, rgba(59, 130, 246, 0.16), transparent 46%),
        linear-gradient(165deg, #12151d, #0e1117);
      border-right-color: rgba(255, 255, 255, 0.06);
    }

    :root[data-theme='dark'] .google-login {
      border-color: #8e918f;
      background: #131314;
      color: #e3e3e3;
      box-shadow: none;
    }

    :root[data-theme='dark'] .google-login:hover {
      border-color: #a9aca9;
      background: #1b1c1e;
    }

    @media (min-width: 900px) {
      .auth-shell {
        padding: 32px 24px;
      }

      .auth-stage {
        grid-template-columns: minmax(0, 1.05fr) minmax(360px, 0.95fr);
        min-height: min(680px, calc(100dvh - 64px));
      }

      .auth-showcase {
        display: flex;
      }

      .auth-brand-mobile {
        display: none;
      }

      .auth-header {
        justify-content: flex-end;
      }

      .auth-shell .auth-card {
        padding: 36px 34px;
        align-content: center;
      }
    }

    @media (max-width: 899px) {
      .auth-stage {
        width: min(460px, 100%);
      }

      .auth-pin-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 520px) {
      .auth-shell {
        padding: 10px;
        align-items: start;
      }

      .auth-stage {
        border-radius: 18px;
      }

      .auth-shell .auth-card {
        padding: 18px 16px;
        gap: 13px;
      }

      .auth-brand-copy small {
        display: none;
      }
    }
  }
</style>
