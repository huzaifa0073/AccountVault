<script>
  import { IconLock, IconShieldLock, IconKey } from '@tabler/icons-svelte';
  import AuthWaveBackground from '../AuthWaveBackground.svelte';

  export let theme = 'light';
  export let onToggleTheme = () => {};
  export let onLogin = () => {};
  export let onSignup = () => {};
  export let onOpenOnboarding = () => {};
</script>

<main class="auth-shell landing-shell">
  <AuthWaveBackground {theme} />

  <section class="auth-card landing-card">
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
      <p class="eyebrow">Private by design</p>
      <h1>Your accounts.<br />Encrypted on this device.</h1>
      <p class="hero-copy">
        Store game logins, recovery codes, and notes in a PIN-protected vault that never sends your secrets to the server in plaintext.
      </p>
    </div>

    <div class="landing-actions">
      <button class="primary landing-cta" type="button" on:click={onSignup}>Create your vault</button>
      <button class="ghost landing-cta" type="button" on:click={onLogin}>Sign in</button>
    </div>

    <div class="landing-points" aria-label="Product highlights">
      <div class="landing-point">
        <span class="landing-point-icon" aria-hidden="true"><IconShieldLock size={18} stroke={1.9} /></span>
        <div>
          <strong>Local encryption</strong>
          <span>Your PIN encrypts the vault in the browser before sync.</span>
        </div>
      </div>
      <div class="landing-point">
        <span class="landing-point-icon" aria-hidden="true"><IconKey size={18} stroke={1.9} /></span>
        <div>
          <strong>Built for accounts</strong>
          <span>Platforms, status, linked emails, and recovery notes in one place.</span>
        </div>
      </div>
    </div>

    <button class="auth-text-action landing-tour" type="button" on:click={onOpenOnboarding}>
      New here? Take the quick tour
    </button>
  </section>
</main>

<style>
  .landing-card {
    gap: 22px;
  }

  .landing-actions {
    display: grid;
    grid-template-columns: 1.2fr 0.8fr;
    gap: 10px;
  }

  .landing-cta {
    min-height: 46px;
    border-radius: 12px;
    font-weight: 750;
  }

  .landing-points {
    display: grid;
    gap: 12px;
  }

  .landing-point {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 12px;
    align-items: start;
    padding: 12px 14px;
    border: 1px solid color-mix(in srgb, var(--border) 88%, transparent);
    border-radius: 14px;
    background: color-mix(in srgb, var(--panel-soft) 70%, transparent);
  }

  .landing-point-icon {
    display: inline-grid;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--accent) 14%, transparent);
    color: var(--accent);
  }

  .landing-point strong,
  .landing-point span {
    display: block;
  }

  .landing-point strong {
    margin-bottom: 2px;
    font-size: 0.88rem;
  }

  .landing-point span {
    color: var(--muted);
    font-size: 0.78rem;
    line-height: 1.45;
  }

  .landing-tour {
    justify-self: start;
  }

  @media (max-width: 560px) {
    .landing-actions {
      grid-template-columns: 1fr;
    }
  }
</style>
