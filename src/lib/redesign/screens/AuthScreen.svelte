<script>
  import { createEventDispatcher } from 'svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import ThemeToggle from '../components/ThemeToggle.svelte';
  import { getRedesignTheme } from '../theme.js';
  import {
    IconAlertTriangle,
    IconBrandGoogle,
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
      : 'Enter your username and vault PIN. This page unlocks Login Scout only.';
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
        <p>
          A PIN-protected library for game logins, recovery notes, and linked profiles — secrets are encrypted
          locally.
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
        <ThemeToggle theme={$theme} on:click={toggleTheme} />
      </header>

      <div class="auth-panel-copy">
        <p class="auth-eyebrow">{eyebrow}</p>
        <h1 id="rd-auth-title">{title}</h1>
        <p class="auth-sub">{subtitle}</p>
      </div>

      {#if googleEmail}
        <div class="auth-google-session">
          <span class="auth-google-avatar">
            <IconBrandGoogle size={16} stroke={2} />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-[12px] text-mute">Signed in with Google</span>
            <span class="block truncate text-[13px] font-medium text-ink">{googleEmail}</span>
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
          <IconBrandGoogle size={18} stroke={2} />
          {googleBusy ? 'Opening Google…' : 'Continue with Google'}
        </button>

        <div class="auth-divider" role="separator">
          <span>or continue with username</span>
        </div>

        <form class="auth-form" on:submit|preventDefault={submit}>
          <div class="auth-field" class:focused={usernameFocused} class:filled={Boolean(username)}>
            <div class="auth-label-row">
              <label for="rd-auth-username">Username</label>
              <span>Vault name</span>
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
</style>
