<script>
  import { createEventDispatcher } from 'svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import ThemeToggle from '../components/ThemeToggle.svelte';
  import { getRedesignTheme } from '../theme.js';
  import {
    IconAlertTriangle,
    IconCloud,
    IconDeviceGamepad2,
    IconEye,
    IconEyeOff,
    IconLock,
    IconMail,
    IconShieldLock,
    IconUser
  } from '../icons.js';

  /** @type {'login' | 'signup'} */
  export let mode = 'login';
  export let username = '';
  /** PIN is stored as a string of up to 4 digits — vault crypto still uses PIN. */
  export let password = '';
  export let confirmPassword = '';
  export let error = '';
  export let busy = false;
  export let googleBusy = false;
  /** Set when a Google identity is already connected. */
  export let googleEmail = '';

  const dispatch = createEventDispatcher();
  const { theme, toggleTheme } = getRedesignTheme();

  let usernameFocused = false;
  let pinFocused = false;
  let confirmFocused = false;
  let pinRevealed = false;
  let confirmRevealed = false;
  let usernamePulse = 0;
  let pinPulse = 0;
  let confirmPulse = 0;

  const highlights = [
    {
      icon: IconShieldLock,
      title: 'Encrypted on this device',
      body: 'Your PIN locks the vault in the browser before anything syncs.'
    },
    {
      icon: IconDeviceGamepad2,
      title: 'Built for account libraries',
      body: 'Platforms, recovery notes, status, and tags in one place.'
    },
    {
      icon: IconMail,
      title: 'Temporary email included',
      body: 'Disposable inboxes for sign-ups, saved next to the account.'
    },
    {
      icon: IconCloud,
      title: 'Optional encrypted sync',
      body: 'Back up ciphertext to the cloud. Unlock still happens locally.'
    }
  ];

  $: isSignup = mode === 'signup';
  $: eyebrow = isSignup ? 'Sign up' : 'Sign in';
  $: title = isSignup ? 'Create your Login Scout vault' : 'Unlock your Login Scout vault';
  $: subtitle = googleEmail
    ? 'Continue with your Google account to open this Login Scout vault.'
    : isSignup
      ? 'Choose a username and a 4-digit vault PIN to get started.'
      : 'Enter your Login Scout username and vault PIN. This page unlocks Login Scout only, not other websites.';
  $: submitLabel = busy
    ? isSignup
      ? 'Creating vault…'
      : 'Unlocking…'
    : googleEmail
      ? 'Continue'
      : isSignup
        ? 'Create vault'
        : 'Unlock vault';

  function digitsOnly(value) {
    return String(value || '')
      .replace(/\D/g, '')
      .slice(0, 4);
  }

  $: password = digitsOnly(password);
  $: confirmPassword = digitsOnly(confirmPassword);

  function onUsernameInput(event) {
    username = event.currentTarget.value;
    usernamePulse += 1;
  }

  function onPinInput(event, which) {
    const next = digitsOnly(event.currentTarget.value);
    if (which === 'pin') {
      password = next;
      pinPulse += 1;
    } else {
      confirmPassword = next;
      confirmPulse += 1;
    }
  }

  function submit() {
    error = '';
    if (googleEmail) {
      dispatch('continueGoogle');
      return;
    }
    if (!username.trim()) {
      error = 'Enter the username that finds your vault.';
      return;
    }
    if (password.length !== 4) {
      error = 'Enter your 4-digit PIN.';
      return;
    }
    if (isSignup && password !== confirmPassword) {
      error = 'Both PINs need to match.';
      return;
    }
    dispatch('submit', { username: username.trim(), pin: password, confirmPin: confirmPassword });
  }
</script>

<main class="auth-page">
  <div class="auth-glow" aria-hidden="true"></div>

  <div class="auth-shell-page">
    <div class="auth-shell-controls">
      <ThemeToggle theme={$theme} size="sm" on:click={toggleTheme} />
    </div>

    <aside class="auth-hero" aria-label="Product highlights">
      <a href="/" class="auth-brand">
        <span class="auth-brand-mark">
          <LogoMark size={28} />
        </span>
        <span>
          <span class="auth-brand-name">Login Scout</span>
          <span class="auth-brand-tag">Private account library</span>
        </span>
      </a>

      <div class="auth-hero-copy">
        <span class="auth-badge">
          <IconShieldLock size={13} stroke={2} />
          Private by design
        </span>
        <h2>Your accounts, protected on this device.</h2>
        <p class="auth-hero-description">
          A PIN-protected library for game logins, recovery notes, and linked profiles. Your secrets are encrypted
          locally before anything syncs.
        </p>
      </div>

      <ul class="auth-features">
        {#each highlights as item}
          <li>
            <span class="auth-feature-icon" aria-hidden="true">
              <svelte:component this={item.icon} size={17} stroke={1.7} />
            </span>
            <span>
              <strong>{item.title}</strong>
              <small>{item.body}</small>
            </span>
          </li>
        {/each}
      </ul>
    </aside>

    <section class="auth-panel" aria-labelledby="rd-auth-title">
      <header class="auth-panel-top">
        <a href="/" class="auth-brand auth-brand-mobile">
          <span class="auth-brand-mark">
            <LogoMark size={24} />
          </span>
          <span class="auth-brand-name">Login Scout</span>
        </a>
      </header>

      <div class="auth-panel-copy">
        <p class="auth-eyebrow">{eyebrow}</p>
        <h1 id="rd-auth-title">{title}</h1>
        <p class="auth-sub">{subtitle}</p>
      </div>

      {#if googleEmail}
        <div class="auth-google-session">
          <span class="auth-google-avatar">
            <img src="/import-brands/google-g.png" alt="" />
          </span>
          <span class="auth-google-session-copy">
            <span class="auth-google-session-label">Signed in with Google</span>
            <span class="auth-google-session-email">{googleEmail}</span>
          </span>
          <button type="button" class="auth-link-btn" on:click={() => dispatch('signOutGoogle')}>Change</button>
        </div>
        <button type="button" class="auth-cta" disabled={busy} on:click={submit}>
          <IconLock size={16} stroke={2} />
          {submitLabel}
        </button>
      {:else}
        <button
          type="button"
          class="auth-google"
          disabled={googleBusy || busy}
          on:click={() => dispatch('google')}
        >
          <img class="auth-google-logo" src="/import-brands/google-g.png" alt="" />
          {googleBusy ? 'Opening Google…' : 'Continue with Google'}
        </button>

        <div class="auth-divider" role="separator">
          <span>or continue with username</span>
        </div>

        <form class="auth-form" on:submit|preventDefault={submit}>
          <div class="auth-field" class:focused={usernameFocused} class:filled={Boolean(username)}>
            <div class="auth-label-row">
              <label for="rd-auth-username">Username</label>
            </div>
            <div class="auth-input-shell" data-pulse={usernamePulse}>
              <span class="auth-leading" aria-hidden="true">
                <IconUser size={16} stroke={1.8} />
              </span>
              <input
                id="rd-auth-username"
                class="auth-input"
                type="text"
                placeholder="Enter your username"
                autocomplete="username"
                spellcheck="false"
                bind:value={username}
                on:input={onUsernameInput}
                on:focus={() => (usernameFocused = true)}
                on:blur={() => (usernameFocused = false)}
              />
            </div>
          </div>

          <div class="auth-field" class:focused={pinFocused} class:filled={password.length > 0}>
            <div class="auth-label-row">
              <label for="rd-auth-password">Vault PIN</label>
              <span>4 digits</span>
            </div>
            <div class="auth-input-shell auth-input-shell-pin" data-pulse={pinPulse}>
              <span class="auth-leading" aria-hidden="true">
                <IconLock size={15} stroke={1.8} />
              </span>
              <input
                id="rd-auth-password"
                class="auth-input auth-input-pin"
                type={pinRevealed ? 'text' : 'password'}
                placeholder="••••"
                inputmode="numeric"
                autocomplete={isSignup ? 'new-password' : 'current-password'}
                maxlength="4"
                value={password}
                on:input={(e) => onPinInput(e, 'pin')}
                on:focus={() => (pinFocused = true)}
                on:blur={() => (pinFocused = false)}
              />
              <button
                type="button"
                class="auth-reveal"
                aria-label={pinRevealed ? 'Hide PIN' : 'Show PIN'}
                on:click={() => (pinRevealed = !pinRevealed)}
              >
                {#if pinRevealed}
                  <IconEyeOff size={15} stroke={1.7} />
                {:else}
                  <IconEye size={15} stroke={1.7} />
                {/if}
              </button>
            </div>
            <div class="auth-pin-dots" aria-hidden="true">
              {#each [0, 1, 2, 3] as i}
                <span class:on={password.length > i} class:active={pinFocused && password.length === i}></span>
              {/each}
            </div>
          </div>

          {#if isSignup}
            <div class="auth-field" class:focused={confirmFocused} class:filled={confirmPassword.length > 0}>
              <div class="auth-label-row">
                <label for="rd-auth-confirm">Confirm PIN</label>
                <span>Match both</span>
              </div>
              <div class="auth-input-shell auth-input-shell-pin" data-pulse={confirmPulse}>
                <span class="auth-leading" aria-hidden="true">
                  <IconLock size={15} stroke={1.8} />
                </span>
                <input
                  id="rd-auth-confirm"
                  class="auth-input auth-input-pin"
                  type={confirmRevealed ? 'text' : 'password'}
                  placeholder="••••"
                  inputmode="numeric"
                  autocomplete="new-password"
                  maxlength="4"
                  value={confirmPassword}
                  on:input={(e) => onPinInput(e, 'confirm')}
                  on:focus={() => (confirmFocused = true)}
                  on:blur={() => (confirmFocused = false)}
                />
                <button
                  type="button"
                  class="auth-reveal"
                  aria-label={confirmRevealed ? 'Hide PIN' : 'Show PIN'}
                  on:click={() => (confirmRevealed = !confirmRevealed)}
                >
                  {#if confirmRevealed}
                    <IconEyeOff size={15} stroke={1.7} />
                  {:else}
                    <IconEye size={15} stroke={1.7} />
                  {/if}
                </button>
              </div>
              <div class="auth-pin-dots" aria-hidden="true">
                {#each [0, 1, 2, 3] as i}
                  <span
                    class:on={confirmPassword.length > i}
                    class:active={confirmFocused && confirmPassword.length === i}
                    class:mismatch={confirmPassword.length === 4 && confirmPassword !== password}
                  ></span>
                {/each}
              </div>
            </div>
          {/if}

          <div class="auth-secure-note">
            <IconShieldLock size={15} stroke={1.8} />
            <p>Your PIN never leaves the browser. Secrets stay encrypted on this device.</p>
          </div>

          {#if error}
            <p class="auth-error" role="alert">
              <IconAlertTriangle size={16} stroke={1.8} />
              {error}
            </p>
          {/if}

          <button type="submit" class="auth-cta" disabled={busy}>
            <IconLock size={16} stroke={2} />
            {submitLabel}
          </button>
        </form>
      {/if}

      <p class="auth-switch">
        {isSignup ? 'Already have an account?' : "Don't have an account?"}
        <a href={isSignup ? '/login' : '/signup'} on:click={() => dispatch('switchMode')}>
          {isSignup ? 'Sign in' : 'Sign up'}
        </a>
      </p>

      <nav class="auth-legal">
        <a href="/privacy">Privacy</a>
        <span aria-hidden="true">|</span>
        <a href="/terms">Terms</a>
        <span aria-hidden="true">|</span>
        <a href="/onboarding">Product tour</a>
      </nav>
    </section>
  </div>
</main>

<style>
  .auth-page {
    position: relative;
    min-height: 100dvh;
    display: grid;
    place-items: center;
    padding: 1.5rem 1rem;
    overflow: hidden;
    background:
      radial-gradient(900px 480px at 12% 0%, color-mix(in oklab, #3b82f6 18%, transparent), transparent 60%),
      radial-gradient(700px 420px at 90% 20%, color-mix(in oklab, #6366f1 12%, transparent), transparent 55%),
      var(--color-paper-2);
  }

  .auth-glow {
    pointer-events: none;
    position: absolute;
    inset: 0;
    background:
      radial-gradient(circle at 20% 30%, color-mix(in oklab, #60a5fa 10%, transparent), transparent 35%),
      radial-gradient(circle at 80% 70%, color-mix(in oklab, #818cf8 8%, transparent), transparent 40%);
  }

  .auth-shell-page {
    position: relative;
    z-index: 1;
    width: min(1100px, 100%);
    display: grid;
    gap: 1.25rem;
  }

  @media (min-width: 1024px) {
    .auth-shell-page {
      grid-template-columns: 1.08fr 0.92fr;
      gap: 1.75rem;
      align-items: stretch;
    }
  }

  .auth-hero {
    display: none;
    flex-direction: column;
    justify-content: space-between;
    gap: 2rem;
    padding: 2rem 1.75rem 1.75rem;
    border-radius: 28px;
    border: 1px solid color-mix(in oklab, var(--color-line) 80%, transparent);
    background: color-mix(in oklab, var(--color-paper) 72%, transparent);
    box-shadow: 0 30px 80px -40px color-mix(in oklab, var(--color-ink) 40%, transparent);
    backdrop-filter: blur(10px);
  }

  @media (min-width: 1024px) {
    .auth-hero {
      display: flex;
    }
  }

  .auth-brand {
    display: inline-flex;
    align-items: center;
    gap: 0.7rem;
    text-decoration: none;
    color: inherit;
  }

  .auth-brand-mark {
    display: grid;
    place-items: center;
    width: 2.55rem;
    height: 2.55rem;
    border-radius: 14px;
    background: linear-gradient(145deg, color-mix(in oklab, #60a5fa 35%, transparent), transparent);
    box-shadow:
      0 0 0 1px color-mix(in oklab, #60a5fa 35%, transparent),
      0 10px 30px -16px color-mix(in oklab, #3b82f6 70%, transparent);
  }

  .auth-brand-name {
    display: block;
    font-size: 0.98rem;
    font-weight: 650;
    letter-spacing: -0.02em;
  }

  .auth-brand-tag {
    display: block;
    margin-top: 0.1rem;
    font-size: 0.68rem;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: color-mix(in oklab, #60a5fa 70%, var(--color-mute));
  }

  .auth-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.35rem 0.7rem;
    border-radius: 999px;
    border: 1px solid color-mix(in oklab, #60a5fa 28%, var(--color-line));
    background: color-mix(in oklab, #3b82f6 10%, transparent);
    color: color-mix(in oklab, #93c5fd 55%, var(--color-ink));
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .auth-hero-copy h2 {
    margin: 0.9rem 0 0;
    max-width: 14ch;
    font-size: clamp(2rem, 3vw, 2.55rem);
    line-height: 1.05;
    letter-spacing: -0.045em;
    font-weight: 650;
  }

  .auth-hero-copy p {
    margin: 0.85rem 0 0;
    max-width: 36ch;
    color: var(--color-mute);
    font-size: 0.95rem;
    line-height: 1.55;
  }

  .auth-features {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .auth-features li {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.7rem;
    align-items: start;
    padding: 0.85rem;
    border-radius: 16px;
    border: 1px solid var(--color-line);
    background: color-mix(in oklab, var(--color-paper-2) 80%, transparent);
  }

  .auth-feature-icon {
    display: grid;
    place-items: center;
    width: 2.1rem;
    height: 2.1rem;
    border-radius: 10px;
    background: color-mix(in oklab, #3b82f6 12%, var(--color-paper-3));
    color: color-mix(in oklab, #93c5fd 40%, var(--color-ink));
  }

  .auth-features strong {
    display: block;
    font-size: 0.8rem;
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  .auth-features small {
    display: block;
    margin-top: 0.2rem;
    color: var(--color-mute);
    font-size: 0.72rem;
    line-height: 1.35;
  }

  .auth-panel {
    display: flex;
    flex-direction: column;
    gap: 1.1rem;
    padding: 1.35rem 1.25rem 1.25rem;
    border-radius: 28px;
    border: 1px solid var(--color-line);
    background: color-mix(in oklab, var(--color-paper) 92%, transparent);
    box-shadow:
      0 24px 70px -34px color-mix(in oklab, var(--color-ink) 55%, transparent),
      inset 0 1px 0 color-mix(in oklab, white 4%, transparent);
    backdrop-filter: blur(12px);
  }

  @media (min-width: 640px) {
    .auth-panel {
      padding: 1.75rem 1.7rem 1.5rem;
    }
  }

  .auth-panel-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .auth-brand-mobile {
    display: inline-flex;
  }

  @media (min-width: 1024px) {
    .auth-brand-mobile {
      visibility: hidden;
    }
  }

  .auth-eyebrow {
    margin: 0;
    color: color-mix(in oklab, #60a5fa 65%, var(--color-mute));
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }

  .auth-panel-copy h1 {
    margin: 0.45rem 0 0;
    font-size: clamp(1.7rem, 3.4vw, 2rem);
    line-height: 1.1;
    letter-spacing: -0.04em;
    font-weight: 650;
  }

  .auth-sub {
    margin: 0.55rem 0 0;
    color: var(--color-mute);
    font-size: 0.9rem;
    line-height: 1.5;
  }

  .auth-google,
  .auth-cta,
  .auth-link-btn {
    border: 0;
    cursor: pointer;
    font: inherit;
  }

  .auth-google {
    display: inline-flex;
    width: 100%;
    align-items: center;
    justify-content: center;
    gap: 0.55rem;
    height: 2.9rem;
    border-radius: 999px;
    border: 1px solid var(--color-line);
    background: color-mix(in oklab, var(--color-paper-2) 88%, transparent);
    color: var(--color-ink);
    font-size: 0.92rem;
    font-weight: 550;
    transition:
      background-color 150ms ease,
      border-color 150ms ease,
      transform 150ms ease;
  }

  .auth-google:hover:not(:disabled) {
    background: var(--color-paper-3);
    border-color: color-mix(in oklab, var(--color-ink) 18%, var(--color-line));
  }

  .auth-google:disabled,
  .auth-cta:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .auth-divider {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 0.75rem;
    color: var(--color-mute);
    font-size: 0.78rem;
  }

  .auth-divider::before,
  .auth-divider::after {
    content: '';
    height: 1px;
    background: var(--color-line);
  }

  .auth-form {
    display: grid;
    gap: 1rem;
  }

  .auth-label-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.75rem;
    margin-bottom: 0.4rem;
  }

  .auth-label-row label {
    font-size: 0.82rem;
    font-weight: 600;
  }

  .auth-label-row span {
    color: var(--color-mute);
    font-size: 0.75rem;
  }

  .auth-input-shell {
    position: relative;
    display: flex;
    align-items: center;
    border-radius: 14px;
    transition:
      transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
      box-shadow 220ms ease;
  }

  .auth-field.focused .auth-input-shell {
    transform: translateY(-1px);
    box-shadow:
      0 0 0 1px color-mix(in oklab, #60a5fa 45%, transparent),
      0 0 0 6px color-mix(in oklab, #3b82f6 14%, transparent),
      0 14px 28px -18px color-mix(in oklab, #2563eb 45%, transparent);
  }

  .auth-leading {
    position: absolute;
    left: 0.85rem;
    display: grid;
    place-items: center;
    color: var(--color-mute);
    pointer-events: none;
  }

  .auth-input {
    width: 100%;
    height: 2.9rem;
    border-radius: 14px;
    border: 1px solid var(--color-line);
    background: color-mix(in oklab, var(--color-paper-2) 92%, transparent);
    color: var(--color-ink);
    padding: 0 0.95rem 0 2.55rem;
    font-size: 0.92rem;
    transition:
      border-color 160ms ease,
      background-color 160ms ease,
      letter-spacing 150ms ease;
  }

  .auth-input::placeholder {
    color: var(--color-mute-2);
  }

  .auth-input:focus {
    outline: none;
    border-color: color-mix(in oklab, #60a5fa 55%, var(--color-ink));
    background: color-mix(in oklab, var(--color-paper) 40%, var(--color-paper-2));
  }

  .auth-input-pin {
    padding-right: 2.7rem;
    font-family: var(--font-mono);
    font-size: 1.15rem;
    letter-spacing: 0.42em;
  }

  .auth-input-pin:focus {
    letter-spacing: 0.5em;
  }

  .auth-reveal {
    position: absolute;
    top: 50%;
    right: 0.4rem;
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--color-mute);
    transform: translateY(-50%);
    cursor: pointer;
  }

  .auth-reveal:hover {
    background: var(--color-paper-3);
    color: var(--color-ink);
  }

  .auth-pin-dots {
    display: flex;
    gap: 0.4rem;
    margin-top: 0.55rem;
    padding-left: 0.15rem;
  }

  .auth-pin-dots span {
    width: 0.45rem;
    height: 0.45rem;
    border-radius: 999px;
    background: color-mix(in oklab, var(--color-mute-2) 65%, transparent);
    transform: scale(0.85);
    transition:
      background-color 160ms ease,
      transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
      box-shadow 180ms ease;
  }

  .auth-pin-dots span.on {
    background: #93c5fd;
    transform: scale(1);
  }

  .auth-pin-dots span.active {
    background: #60a5fa;
    box-shadow: 0 0 0 3px color-mix(in oklab, #3b82f6 22%, transparent);
    transform: scale(1.18);
  }

  .auth-pin-dots span.mismatch {
    background: var(--color-danger);
  }

  .auth-secure-note {
    display: flex;
    align-items: flex-start;
    gap: 0.65rem;
    padding: 0.8rem 0.9rem;
    border-radius: 14px;
    border: 1px solid var(--color-line);
    background: color-mix(in oklab, var(--color-paper-2) 85%, transparent);
    color: var(--color-mute);
    font-size: 0.78rem;
    line-height: 1.45;
  }

  .auth-secure-note :global(svg) {
    margin-top: 0.1rem;
    flex-shrink: 0;
    color: color-mix(in oklab, #93c5fd 45%, var(--color-ink));
  }

  .auth-secure-note p {
    margin: 0;
  }

  .auth-error {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    margin: 0;
    padding: 0.8rem 0.9rem;
    border-radius: 14px;
    border: 1px solid color-mix(in oklab, var(--color-danger) 35%, var(--color-line));
    background: color-mix(in oklab, var(--color-danger) 8%, transparent);
    color: var(--color-danger);
    font-size: 0.84rem;
  }

  .auth-cta {
    display: inline-flex;
    width: 100%;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    height: 3rem;
    border-radius: 999px;
    background: linear-gradient(180deg, #f8fafc 0%, #dbeafe 100%);
    color: #0b1220;
    font-size: 0.95rem;
    font-weight: 650;
    letter-spacing: -0.01em;
    box-shadow:
      0 14px 30px -18px color-mix(in oklab, #93c5fd 70%, transparent),
      inset 0 1px 0 rgba(255, 255, 255, 0.65);
    transition:
      filter 150ms ease,
      transform 150ms ease;
  }

  :global(.rd-root:not(.dark)) .auth-cta {
    background: linear-gradient(180deg, #111827 0%, #1e293b 100%);
    color: #f8fafc;
    box-shadow: 0 14px 30px -18px rgba(15, 23, 42, 0.55);
  }

  .auth-cta:hover:not(:disabled) {
    filter: brightness(1.03);
    transform: translateY(-1px);
  }

  .auth-switch {
    margin: 0.15rem 0 0;
    text-align: center;
    color: var(--color-mute);
    font-size: 0.86rem;
  }

  .auth-switch a,
  .auth-legal a {
    color: color-mix(in oklab, #60a5fa 55%, var(--color-ink));
    text-decoration: none;
    font-weight: 600;
  }

  .auth-switch a:hover,
  .auth-legal a:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .auth-legal {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.55rem;
    color: var(--color-mute);
    font-size: 0.75rem;
  }

  .auth-legal a {
    font-weight: 500;
    color: var(--color-mute);
  }

  .auth-google-session {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.8rem 0.9rem;
    border-radius: 14px;
    border: 1px solid var(--color-line);
    background: var(--color-paper-2);
  }

  .auth-google-avatar {
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border-radius: 999px;
    background: var(--color-paper);
  }

  .auth-link-btn {
    background: transparent;
    color: var(--color-ink);
    font-size: 0.82rem;
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .auth-input-shell[data-pulse] {
    animation: auth-key-tap 160ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  @keyframes auth-key-tap {
    0% {
      transform: scale(1);
    }
    35% {
      transform: scale(0.991);
    }
    100% {
      transform: scale(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .auth-input-shell,
    .auth-input,
    .auth-pin-dots span,
    .auth-cta,
    .auth-google {
      transition: none;
    }
    .auth-input-shell[data-pulse] {
      animation: none;
    }
  }
  /*
   * Login Scout authentication uses a restrained, trust-first palette in both
   * themes. One calm cobalt accent and a single framed layout keep the form as
   * the focal point on every desktop size.
   */
  .auth-page {
    --auth-canvas: #07101d;
    --auth-frame: #0a1524;
    --auth-panel: #0d1a2c;
    --auth-field: #0b1727;
    --auth-border: #263b57;
    --auth-border-strong: #3b5476;
    --auth-text: #f3f7ff;
    --auth-muted: #a9b9d3;
    --auth-subtle: #7184a3;
    --auth-accent: #7ea4ff;
    --auth-accent-soft: #bdd0ff;
    --auth-cta: #e8f0ff;
    --auth-cta-text: #0b182c;

    min-height: 100dvh;
    padding: clamp(1rem, 3vw, 2.5rem);
    overflow: auto;
    color: var(--auth-text);
    background:
      radial-gradient(860px 480px at 8% 4%, rgba(44, 93, 180, 0.16), transparent 64%),
      radial-gradient(780px 500px at 92% 98%, rgba(27, 67, 132, 0.12), transparent 66%),
      var(--auth-canvas);
  }

  :global(.rd-root:not(.dark)) .auth-page {
    --auth-canvas: #eef3f9;
    --auth-frame: #e4ebf4;
    --auth-panel: #f8faff;
    --auth-field: #f2f6fb;
    --auth-border: #b9c7d9;
    --auth-border-strong: #95a9c2;
    --auth-text: #14243a;
    --auth-muted: #4e627d;
    --auth-subtle: #667b96;
    --auth-accent: #315fae;
    --auth-accent-soft: #244f98;
    --auth-cta: #173b6d;
    --auth-cta-text: #f5f8ff;

    background:
      radial-gradient(860px 480px at 8% 4%, rgba(58, 104, 177, 0.12), transparent 64%),
      radial-gradient(780px 500px at 92% 98%, rgba(83, 125, 191, 0.1), transparent 66%),
      var(--auth-canvas);
  }

  .auth-glow {
    display: none;
  }

  .auth-shell-page {
    width: min(1380px, 100%);
    min-height: 0;
    gap: 0;
    overflow: hidden;
    border: 1px solid var(--auth-border);
    border-radius: 22px;
    background: var(--auth-frame);
    box-shadow:
      0 32px 92px rgba(1, 8, 19, 0.42),
      inset 0 1px 0 rgba(229, 238, 255, 0.06);
  }

  .auth-shell-controls {
    position: absolute;
    z-index: 4;
    top: 1.55rem;
    right: 2rem;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .auth-shell-controls :global(button) {
    border-color: var(--auth-border);
    background: color-mix(in srgb, var(--auth-panel) 88%, transparent);
    color: var(--auth-text);
    box-shadow: inset 0 1px 0 rgba(235, 242, 255, 0.08);
  }

  .auth-shell-controls :global(button:hover) {
    border-color: var(--auth-border-strong);
  }

  @media (min-width: 1024px) {
    .auth-shell-page {
      grid-template-columns: minmax(0, 1.03fr) minmax(480px, 0.97fr);
      align-items: stretch;
    }
  }

  .auth-hero {
    position: relative;
    isolation: isolate;
    justify-content: center;
    gap: 0;
    padding: 2.25rem clamp(2.3rem, 3vw, 3.25rem) 2.1rem;
    border: 0;
    border-right: 1px solid var(--auth-border);
    border-radius: 0;
    background:
      radial-gradient(600px 380px at 20% 16%, rgba(53, 104, 204, 0.12), transparent 68%),
      linear-gradient(145deg, #091728 0%, #071320 100%);
    box-shadow: none;
    backdrop-filter: none;
  }

  .auth-hero::after {
    position: absolute;
    z-index: -1;
    right: -14%;
    bottom: -18%;
    width: 126%;
    height: 62%;
    content: '';
    opacity: 0.72;
    background:
      repeating-radial-gradient(
        ellipse 96% 46% at 44% 106%,
        transparent 0 21px,
        rgba(87, 133, 225, 0.075) 22px 23px,
        transparent 24px 43px
      );
    pointer-events: none;
  }

  .auth-hero > * {
    position: relative;
    z-index: 1;
  }

  .auth-brand {
    gap: 0.9rem;
    color: var(--auth-text);
  }

  .auth-brand-mark {
    width: 3.5rem;
    height: 3.5rem;
    border: 1px solid rgba(126, 164, 255, 0.54);
    border-radius: 14px;
    background:
      linear-gradient(145deg, rgba(115, 150, 255, 0.24), rgba(66, 91, 201, 0.14)),
      #111d4b;
    color: #e8edff;
    box-shadow:
      inset 0 1px 0 rgba(238, 243, 255, 0.18),
      0 14px 30px rgba(42, 76, 178, 0.22);
  }

  .auth-brand-name {
    font-size: 1.55rem;
    font-weight: 640;
    letter-spacing: -0.045em;
  }

  .auth-brand-tag {
    margin-top: 0.2rem;
    color: #a7bce6;
    font-size: 0.78rem;
    font-weight: 640;
    letter-spacing: 0.14em;
  }

  .auth-hero-copy {
    align-self: auto;
    max-width: 37rem;
    margin-top: clamp(1.6rem, 3vh, 2.25rem);
  }

  .auth-badge {
    gap: 0.5rem;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--auth-accent);
    font-size: 0.74rem;
    letter-spacing: 0.15em;
  }

  .auth-hero-copy h2 {
    max-width: 20ch;
    margin-top: 0.8rem;
    color: var(--auth-text);
    font-size: clamp(2.15rem, 3vw, 2.85rem);
    font-weight: 640;
    line-height: 1.06;
    letter-spacing: -0.06em;
  }

  .auth-hero-description {
    max-width: 38ch;
    margin: 0.85rem 0 0;
    color: var(--auth-muted);
    font-size: 0.92rem;
    line-height: 1.5;
  }

  .auth-features {
    gap: 0.65rem;
    margin-top: 1.5rem;
  }

  .auth-features li {
    gap: 0.7rem;
    min-height: 5.05rem;
    padding: 0.75rem;
    border-color: rgba(81, 109, 150, 0.52);
    border-radius: 12px;
    background: rgba(11, 28, 49, 0.62);
  }

  .auth-feature-icon {
    width: 2.1rem;
    height: 2.1rem;
    border: 1px solid rgba(111, 150, 255, 0.32);
    border-radius: 10px;
    background: rgba(72, 114, 222, 0.14);
    color: var(--auth-accent-soft);
    box-shadow: inset 0 1px 0 rgba(219, 230, 255, 0.08);
  }

  .auth-features strong {
    color: var(--auth-text);
    font-size: 0.82rem;
    font-weight: 620;
  }

  .auth-features small {
    margin-top: 0.18rem;
    color: var(--auth-muted);
    font-size: 0.72rem;
    line-height: 1.36;
  }

  .auth-panel {
    align-self: center;
    gap: 0.75rem;
    margin: 1rem 1.25rem;
    padding: clamp(1.25rem, 2vw, 1.6rem);
    border: 1px solid var(--auth-border);
    border-radius: 24px;
    background:
      linear-gradient(150deg, rgba(21, 36, 63, 0.98), rgba(10, 23, 40, 0.98)),
      var(--auth-panel);
    box-shadow:
      0 22px 52px rgba(1, 9, 22, 0.25),
      inset 0 1px 0 rgba(227, 236, 255, 0.06);
    backdrop-filter: none;
  }

  .auth-panel-top {
    display: none;
  }

  .auth-panel-copy {
    display: grid;
    gap: 0;
  }

  .auth-eyebrow {
    color: var(--auth-accent);
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.16em;
  }

  .auth-panel-copy h1 {
    max-width: 15ch;
    margin-top: 0.65rem;
    color: var(--auth-text);
    font-size: clamp(2rem, 2.65vw, 2.55rem);
    font-weight: 640;
    line-height: 1.05;
    letter-spacing: -0.055em;
  }

  .auth-sub {
    max-width: 42ch;
    margin-top: 0.75rem;
    color: var(--auth-muted);
    font-size: 0.92rem;
    line-height: 1.5;
  }

  .auth-google,
  .auth-cta,
  .auth-link-btn {
    font-family: inherit;
  }

  .auth-google {
    height: 3rem;
    gap: 0.65rem;
    border-color: var(--auth-border-strong);
    border-radius: 13px;
    background: rgba(10, 22, 38, 0.76);
    color: var(--auth-text);
    font-size: 0.92rem;
    font-weight: 610;
    box-shadow: inset 0 1px 0 rgba(236, 242, 255, 0.04);
  }

  .auth-google-logo {
    width: 1.25rem;
    height: 1.25rem;
    object-fit: contain;
  }

  .auth-google:hover:not(:disabled) {
    border-color: #536f9b;
    background: rgba(18, 36, 61, 0.84);
    transform: translateY(-1px);
  }

  .auth-google:focus-visible,
  .auth-cta:focus-visible,
  .auth-reveal:focus-visible,
  .auth-link-btn:focus-visible,
  .auth-switch a:focus-visible,
  .auth-legal a:focus-visible {
    outline: 2px solid #b9ceff;
    outline-offset: 3px;
  }

  .auth-divider {
    gap: 0.8rem;
    color: var(--auth-muted);
    font-size: 0.78rem;
  }

  .auth-divider::before,
  .auth-divider::after {
    background: var(--auth-border);
  }

  .auth-form {
    gap: 0.8rem;
  }

  .auth-label-row {
    margin-bottom: 0.35rem;
  }

  .auth-label-row label {
    color: var(--auth-text);
    font-size: 0.85rem;
    font-weight: 620;
  }

  .auth-label-row span {
    color: var(--auth-muted);
    font-size: 0.78rem;
  }

  .auth-input-shell {
    border-radius: 13px;
  }

  .auth-field.focused .auth-input-shell {
    transform: none;
    box-shadow: 0 0 0 3px rgba(101, 144, 244, 0.2);
  }

  .auth-leading {
    left: 0.85rem;
    color: var(--auth-muted);
  }

  .auth-input {
    height: 3.05rem;
    border-color: var(--auth-border-strong);
    border-radius: 13px;
    background: var(--auth-field);
    color: var(--auth-text);
    padding-left: 2.65rem;
    font-size: 0.92rem;
  }

  .auth-input::placeholder {
    color: var(--auth-subtle);
  }

  .auth-input:focus {
    border-color: #85a9fb;
    background: #0d1c2f;
  }

  .auth-input:-webkit-autofill,
  .auth-input:-webkit-autofill:hover,
  .auth-input:-webkit-autofill:focus {
    -webkit-text-fill-color: var(--auth-text);
    caret-color: var(--auth-text);
    box-shadow: 0 0 0 1000px var(--auth-field) inset;
  }

  .auth-input-pin {
    font-size: 0.96rem;
    letter-spacing: 0.42em;
  }

  .auth-reveal {
    right: 0.55rem;
    border-radius: 9px;
    color: var(--auth-muted);
  }

  .auth-reveal:hover {
    background: rgba(102, 136, 199, 0.16);
    color: var(--auth-text);
  }

  .auth-pin-dots {
    gap: 0.45rem;
    margin-top: 0.45rem;
  }

  .auth-pin-dots span {
    width: 0.48rem;
    height: 0.48rem;
    background: #627695;
  }

  .auth-pin-dots span.on,
  .auth-pin-dots span.active {
    background: #e3edff;
    box-shadow: none;
  }

  .auth-pin-dots span.active {
    transform: scale(1.05);
  }

  .auth-secure-note {
    gap: 0.6rem;
    padding: 0.7rem 0.8rem;
    border-color: var(--auth-border);
    border-radius: 13px;
    background: rgba(13, 28, 49, 0.76);
    color: var(--auth-muted);
    font-size: 0.78rem;
    line-height: 1.42;
  }

  .auth-secure-note :global(svg) {
    color: var(--auth-accent-soft);
  }

  .auth-error {
    border-color: rgba(254, 130, 130, 0.45);
    border-radius: 13px;
    background: rgba(124, 34, 34, 0.18);
    color: #ffbebc;
  }

  :global(.rd-root) .auth-page .auth-cta {
    height: 3.1rem;
    border: 1px solid #c4d6ff;
    border-radius: 13px;
    background: var(--auth-cta);
    color: var(--auth-cta-text);
    font-size: 0.94rem;
    font-weight: 700;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.76),
      0 10px 24px rgba(10, 28, 59, 0.22);
  }

  :global(.rd-root) .auth-page .auth-cta:hover:not(:disabled) {
    background: #f4f7ff;
    filter: none;
    transform: translateY(-1px);
  }

  .auth-switch {
    margin: 0;
    color: var(--auth-muted);
    font-size: 0.82rem;
  }

  .auth-switch a,
  .auth-legal a {
    color: var(--auth-accent-soft);
    font-weight: 620;
  }

  .auth-switch a:hover,
  .auth-legal a:hover {
    color: var(--auth-text);
  }

  .auth-legal {
    gap: 0.55rem;
    margin-top: 0;
    color: var(--auth-subtle);
    font-size: 0.72rem;
  }

  .auth-legal a {
    color: var(--auth-muted);
    font-weight: 520;
  }

  .auth-google-session {
    gap: 0.8rem;
    padding: 0.95rem 1rem;
    border-color: var(--auth-border);
    border-radius: 13px;
    background: var(--auth-field);
  }

  .auth-google-avatar {
    width: 2.3rem;
    height: 2.3rem;
    border-radius: 9px;
    background: rgba(234, 240, 255, 0.94);
  }

  .auth-google-avatar img {
    width: 1.1rem;
    height: 1.1rem;
    object-fit: contain;
  }

  .auth-google-session-copy {
    display: grid;
    min-width: 0;
    flex: 1;
    gap: 0.16rem;
  }

  .auth-google-session-label {
    color: var(--auth-muted);
    font-size: 0.76rem;
  }

  .auth-google-session-email {
    overflow: hidden;
    color: var(--auth-text);
    font-size: 0.88rem;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .auth-link-btn {
    color: var(--auth-accent-soft);
  }

  :global(.rd-root:not(.dark)) .auth-shell-page {
    box-shadow:
      0 28px 72px rgba(36, 55, 82, 0.18),
      inset 0 1px 0 rgba(250, 252, 255, 0.9);
  }

  :global(.rd-root:not(.dark)) .auth-hero {
    background:
      radial-gradient(600px 380px at 20% 16%, rgba(71, 119, 192, 0.12), transparent 68%),
      linear-gradient(145deg, #f8faff 0%, #edf3fa 100%);
  }

  :global(.rd-root:not(.dark)) .auth-hero::after {
    opacity: 0.58;
    background:
      repeating-radial-gradient(
        ellipse 96% 46% at 44% 106%,
        transparent 0 21px,
        rgba(57, 98, 164, 0.075) 22px 23px,
        transparent 24px 43px
      );
  }

  :global(.rd-root:not(.dark)) .auth-brand-mark {
    border-color: rgba(49, 95, 174, 0.34);
    background:
      linear-gradient(145deg, rgba(79, 124, 208, 0.16), rgba(71, 101, 184, 0.08)),
      #eef3ff;
    color: #294f96;
    box-shadow:
      inset 0 1px 0 rgba(250, 252, 255, 0.92),
      0 12px 26px rgba(65, 94, 146, 0.14);
  }

  :global(.rd-root:not(.dark)) .auth-brand-tag {
    color: #526c97;
  }

  :global(.rd-root:not(.dark)) .auth-features li {
    border-color: rgba(103, 129, 164, 0.42);
    background: rgba(248, 251, 255, 0.7);
  }

  :global(.rd-root:not(.dark)) .auth-feature-icon {
    border-color: rgba(49, 95, 174, 0.24);
    background: rgba(74, 119, 201, 0.1);
    box-shadow: inset 0 1px 0 rgba(250, 252, 255, 0.9);
  }

  :global(.rd-root:not(.dark)) .auth-panel {
    background:
      linear-gradient(150deg, rgba(250, 252, 255, 0.98), rgba(240, 245, 252, 0.98)),
      var(--auth-panel);
    box-shadow:
      0 20px 48px rgba(48, 70, 103, 0.16),
      inset 0 1px 0 rgba(250, 252, 255, 0.96);
  }

  :global(.rd-root:not(.dark)) .auth-google {
    background: rgba(248, 251, 255, 0.82);
    box-shadow: inset 0 1px 0 rgba(250, 252, 255, 0.96);
  }

  :global(.rd-root:not(.dark)) .auth-google:hover:not(:disabled) {
    border-color: #6e86a5;
    background: #edf3fa;
  }

  :global(.rd-root:not(.dark)) .auth-input:focus {
    border-color: #4c78be;
    background: #f8faff;
  }

  :global(.rd-root:not(.dark)) .auth-reveal:hover {
    background: rgba(68, 103, 160, 0.1);
  }

  :global(.rd-root:not(.dark)) .auth-pin-dots span {
    background: #8394aa;
  }

  :global(.rd-root:not(.dark)) .auth-pin-dots span.on,
  :global(.rd-root:not(.dark)) .auth-pin-dots span.active {
    background: #244f98;
  }

  :global(.rd-root:not(.dark)) .auth-secure-note {
    background: rgba(237, 243, 250, 0.82);
  }

  :global(.rd-root:not(.dark)) .auth-error {
    border-color: rgba(177, 66, 66, 0.42);
    background: rgba(177, 66, 66, 0.08);
    color: #8d2929;
  }

  :global(.rd-root:not(.dark)) .auth-page .auth-cta {
    border-color: #173b6d;
    box-shadow:
      inset 0 1px 0 rgba(245, 248, 255, 0.2),
      0 10px 24px rgba(27, 60, 107, 0.2);
  }

  :global(.rd-root:not(.dark)) .auth-page .auth-cta:hover:not(:disabled) {
    background: #214a82;
  }

  @media (max-width: 1023px) {
    .auth-shell-controls {
      top: 1.55rem;
      right: 1.4rem;
    }

    .auth-shell-page {
      max-width: 640px;
      min-height: 0;
    }

    .auth-panel {
      margin: 0;
      border: 0;
      border-radius: 0;
      box-shadow: none;
    }

    .auth-panel-top {
      display: flex;
      min-height: 3.2rem;
      align-items: center;
    }

    .auth-brand-mobile .auth-brand-mark {
      width: 2.8rem;
      height: 2.8rem;
      border-radius: 12px;
    }

    .auth-brand-mobile .auth-brand-name {
      font-size: 1.15rem;
    }
  }

  @media (max-width: 639px) {
    .auth-page {
      padding: 0.75rem;
    }

    .auth-shell-page {
      border-radius: 18px;
    }

    .auth-shell-controls {
      top: 1.3rem;
      right: 1.2rem;
    }

    .auth-panel {
      gap: 1.05rem;
      padding: 1.45rem 1.2rem 1.35rem;
    }

    .auth-panel-copy h1 {
      font-size: 2rem;
    }

    .auth-sub {
      font-size: 0.92rem;
    }

    .auth-divider {
      gap: 0.65rem;
      font-size: 0.75rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .auth-google,
    .auth-cta,
    .auth-input,
    .auth-input-shell,
    .auth-pin-dots span {
      transition: none;
    }
  }
</style>
