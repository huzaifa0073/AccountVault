<script>
  import { createEventDispatcher } from 'svelte';
  import Button from '../components/Button.svelte';
  import Divider from '../components/Divider.svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import ThemeToggle from '../components/ThemeToggle.svelte';
  import { getRedesignTheme } from '../theme.js';
  import {
    IconAlertTriangle,
    IconBrandGoogle,
    IconDeviceGamepad2,
    IconEye,
    IconEyeOff,
    IconMail,
    IconShieldLock,
    IconWorld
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
      title: 'Temp mail included',
      body: 'Disposable inboxes for sign-ups, saved next to the account.'
    },
    {
      icon: IconWorld,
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
      ? 'Choose a Login Scout username and a 4-digit vault PIN. This is not a Google, Steam, or bank login.'
      : 'Enter your Login Scout username and vault PIN. This page only unlocks Login Scout — not other websites.';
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

<main class="flex min-h-[100dvh] items-center justify-center bg-[var(--color-paper-2)] px-4 py-8">
  <div
    class="rd-enter grid w-full max-w-[1040px] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] lg:grid-cols-[1.05fr_0.95fr]"
  >
    <aside
      class="flex flex-col justify-between gap-8 border-r border-[var(--color-line)] bg-[var(--color-paper-2)] p-9 max-lg:hidden"
      aria-label="Product highlights"
    >
      <a href="/" class="flex items-center gap-2.5">
        <LogoMark size={34} />
        <span>
          <span class="block text-[15px] font-semibold tracking-[-0.02em] text-ink">Login Scout</span>
          <span class="block text-[11px] uppercase tracking-[0.1em] text-mute">Private account library</span>
        </span>
      </a>

      <div>
        <p class="text-[11px] font-medium uppercase tracking-[0.1em] text-mute">Private by design</p>
        <h2 class="mt-3 text-[clamp(1.7rem,2.4vw,2.15rem)] font-semibold leading-[1.1] tracking-[-0.04em] text-ink">
          Your accounts. Encrypted on this device.
        </h2>
        <p class="mt-3 max-w-[38ch] text-[14px] leading-relaxed text-mute">
          A PIN-protected library for game logins, recovery notes, and linked profiles — without sending secrets to
          the server in plaintext.
        </p>
      </div>

      <ul class="grid gap-2.5">
        {#each highlights as item}
          <li
            class="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] px-3.5 py-3"
          >
            <span
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-paper-3)] text-ink"
              aria-hidden="true"
            >
              <svelte:component this={item.icon} size={18} stroke={1.7} />
            </span>
            <span class="min-w-0">
              <span class="block text-[13px] font-medium text-ink">{item.title}</span>
              <span class="block text-[12px] leading-snug text-mute">{item.body}</span>
            </span>
          </li>
        {/each}
      </ul>
    </aside>

    <section class="flex flex-col justify-center gap-4 p-6 sm:p-9" aria-labelledby="rd-auth-title">
      <header class="flex items-center justify-between gap-3">
        <a href="/" class="flex items-center gap-2.5 lg:invisible">
          <LogoMark size={30} />
          <span class="text-[14px] font-semibold tracking-[-0.02em] text-ink">Login Scout</span>
        </a>
        <ThemeToggle theme={$theme} on:click={toggleTheme} />
      </header>

      <div>
        <p class="text-[11px] font-medium uppercase tracking-[0.1em] text-mute">{eyebrow}</p>
        <h1
          id="rd-auth-title"
          class="mt-2 text-[clamp(1.8rem,4vw,2.1rem)] font-semibold leading-[1.1] tracking-[-0.04em] text-ink"
        >
          {title}
        </h1>
        <p class="mt-2 max-w-[42ch] text-[14px] leading-relaxed text-mute">{subtitle}</p>
      </div>

      {#if googleEmail}
        <div
          class="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 py-3"
        >
          <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-paper)] text-ink">
            <IconBrandGoogle size={16} stroke={2} />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-[12px] text-mute">Signed in with Google</span>
            <span class="block truncate text-[13px] font-medium text-ink">{googleEmail}</span>
          </span>
          <button
            type="button"
            class="rounded-[var(--radius-sm)] px-2 py-1 text-[13px] font-medium text-ink underline-offset-4 transition-colors duration-150 hover:bg-[var(--color-paper-3)]"
            on:click={() => dispatch('signOutGoogle')}
          >
            Change
          </button>
        </div>
        <Button size="lg" block disabled={busy} on:click={submit}>{submitLabel}</Button>
      {:else}
        <Button
          variant="secondary"
          block
          size="lg"
          disabled={googleBusy || busy}
          on:click={() => dispatch('google')}
        >
          <IconBrandGoogle size={18} stroke={2} />
          {googleBusy ? 'Opening Google…' : 'Continue with Google'}
        </Button>

        <Divider label="or continue with username" />

        <form class="grid gap-4" on:submit|preventDefault={submit}>
          <div class="auth-field" class:focused={usernameFocused} class:filled={Boolean(username)}>
            <div class="mb-1.5 flex items-baseline justify-between gap-3">
              <label for="rd-auth-username" class="text-[13px] font-medium text-ink">Username</label>
              <span class="text-[12px] text-mute">Vault name</span>
            </div>
            <div class="auth-shell" data-pulse={usernamePulse}>
              <input
                id="rd-auth-username"
                class="auth-input"
                type="text"
                placeholder="username"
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
            <div class="mb-1.5 flex items-baseline justify-between gap-3">
              <label for="rd-auth-password" class="text-[13px] font-medium text-ink">Vault PIN</label>
              <span class="text-[12px] text-mute">4 digits</span>
            </div>
            <div class="auth-shell auth-shell-pin" data-pulse={pinPulse}>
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
              <div class="mb-1.5 flex items-baseline justify-between gap-3">
                <label for="rd-auth-confirm" class="text-[13px] font-medium text-ink">Confirm PIN</label>
                <span class="text-[12px] text-mute">Match both</span>
              </div>
              <div class="auth-shell auth-shell-pin" data-pulse={confirmPulse}>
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

          <div class="flex items-start gap-2.5 text-mute">
            <span
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-paper-3)] text-ink"
              aria-hidden="true"
            >
              <IconShieldLock size={15} stroke={1.8} />
            </span>
            <p class="text-[12px] leading-relaxed">
              Your PIN encrypts the vault on this device and never leaves the browser.
            </p>
          </div>

          <Button type="submit" size="lg" block disabled={busy}>{submitLabel}</Button>
        </form>
      {/if}

      {#if error}
        <p
          class="flex items-start gap-2 rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--color-danger)_35%,var(--color-line))] bg-[color-mix(in_oklab,var(--color-danger)_8%,transparent)] px-3.5 py-3 text-[13px] text-danger"
          role="alert"
        >
          <IconAlertTriangle size={16} stroke={1.8} class="mt-0.5 shrink-0" />
          {error}
        </p>
      {/if}

      <p class="flex flex-wrap items-center justify-center gap-1.5 text-[13px] text-mute">
        {isSignup ? 'Already have an account?' : 'Don’t have an account?'}
        <a
          href={isSignup ? '/login' : '/signup'}
          class="font-medium text-ink underline decoration-[var(--color-line)] underline-offset-4 transition-colors duration-150 hover:decoration-[var(--color-ink)]"
          on:click={() => dispatch('switchMode')}
        >
          {isSignup ? 'Log in' : 'Sign up'}
        </a>
      </p>

      <div class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[12px] text-mute">
        <a href="/privacy" class="underline decoration-[var(--color-line)] underline-offset-4 hover:text-ink"
          >Privacy</a
        >
        <a href="/terms" class="underline decoration-[var(--color-line)] underline-offset-4 hover:text-ink">Terms</a>
        <a
          href="/onboarding"
          class="underline decoration-[var(--color-line)] underline-offset-4 hover:text-ink"
          >Product tour</a
        >
      </div>
    </section>
  </div>
</main>

<style>
  .auth-shell {
    position: relative;
    border-radius: calc(var(--radius-md) + 2px);
    transition:
      transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
      box-shadow 220ms ease;
  }

  .auth-field.focused .auth-shell {
    transform: translateY(-1px);
    box-shadow:
      0 0 0 1px color-mix(in oklab, var(--color-ink) 28%, transparent),
      0 10px 28px -18px color-mix(in oklab, var(--color-ink) 55%, transparent),
      0 0 0 6px color-mix(in oklab, var(--color-accent, #7c6af5) 12%, transparent);
  }

  .auth-input {
    width: 100%;
    height: 2.85rem;
    border-radius: var(--radius-md);
    border: 1px solid var(--color-line);
    background: var(--color-paper-2);
    color: var(--color-ink);
    padding: 0 0.95rem;
    font-size: 0.925rem;
    letter-spacing: -0.01em;
    transition:
      border-color 180ms ease,
      background-color 180ms ease,
      letter-spacing 160ms ease,
      box-shadow 180ms ease;
  }

  .auth-input::placeholder {
    color: var(--color-mute-2);
    letter-spacing: 0;
  }

  .auth-input:focus {
    outline: none;
    border-color: var(--color-ink);
    background: color-mix(in oklab, var(--color-paper-2) 86%, var(--color-paper));
    letter-spacing: 0.02em;
  }

  .auth-field.filled .auth-input {
    letter-spacing: 0.015em;
  }

  .auth-shell-pin .auth-input {
    padding-right: 2.75rem;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 1.15rem;
    letter-spacing: 0.42em;
    text-indent: 0.12em;
  }

  .auth-shell-pin .auth-input:focus {
    letter-spacing: 0.52em;
  }

  .auth-reveal {
    position: absolute;
    top: 50%;
    right: 0.45rem;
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
    transition:
      background-color 150ms ease,
      color 150ms ease,
      transform 150ms ease;
  }

  .auth-reveal:hover {
    background: var(--color-paper-3);
    color: var(--color-ink);
  }

  .auth-reveal:active {
    transform: translateY(-50%) scale(0.94);
  }

  .auth-pin-dots {
    display: flex;
    gap: 0.4rem;
    margin-top: 0.55rem;
    padding-left: 0.1rem;
  }

  .auth-pin-dots span {
    width: 0.48rem;
    height: 0.48rem;
    border-radius: 999px;
    background: color-mix(in oklab, var(--color-mute-2) 70%, transparent);
    transform: scale(0.85);
    transition:
      background-color 160ms ease,
      transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
      box-shadow 180ms ease;
  }

  .auth-pin-dots span.on {
    background: var(--color-ink);
    transform: scale(1);
  }

  .auth-pin-dots span.active {
    background: color-mix(in oklab, var(--color-accent, #7c6af5) 70%, var(--color-ink));
    box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-accent, #7c6af5) 18%, transparent);
    transform: scale(1.15);
  }

  .auth-pin-dots span.mismatch {
    background: var(--color-danger);
  }

  .auth-shell[data-pulse] {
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
    .auth-shell,
    .auth-input,
    .auth-pin-dots span,
    .auth-reveal {
      transition: none;
    }
    .auth-shell[data-pulse] {
      animation: none;
    }
  }
</style>
