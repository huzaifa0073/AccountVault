<script>
  import { createEventDispatcher, onMount, tick } from 'svelte';
  import { slide } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import Avatar from '../components/Avatar.svelte';
  import Button from '../components/Button.svelte';
  import Field from '../components/Field.svelte';
  import Label from '../components/Label.svelte';
  import LandingFooter from '../components/LandingFooter.svelte';
  import LandingHeader from '../components/LandingHeader.svelte';
  import PasswordField from '../components/PasswordField.svelte';
  import ProviderMark from '../components/ProviderMark.svelte';
  import EmailSignInForm from '../components/EmailSignInForm.svelte';
  import { deviceAccountName } from '../../../app/session/device-accounts.js';
  import { isBillingInterval, readCheckoutIntent, saveCheckoutIntent } from '../pricing.js';
  import { usernameProblem } from '../../username-rules.js';
  import { takeAccountDeletedNotice, takeLockNotice } from '../../../app/session/account-wipe.js';
  import { readReferral, referralCodeFromHref } from '../../referral.js';
  import { androidApp, isAndroidApp } from '../../../app/android-app-mode.js';
  import {
    IconAlertTriangle,
    IconArrowRight,
    IconBrandAppleFilled,
    IconBrandDiscordFilled,
    IconBrandGoogle,
    IconCheck,
    IconGift,
    IconChevronDown,
    IconKey,
    IconLock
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
  /** Set when a sign-in identity (Google, Apple, Discord, Microsoft) is already connected. */
  export let googleEmail = '';
  /** Which provider that identity came from. */
  export let accessProvider = 'google';
  /** @type {'login' | 'signup' | 'unlock' | 'setup' | 'migrate'} */
  export let vaultMode = '';
  export let onGoogle = () => {};
  export let onContinueGoogle = () => {};
  export let onSignOutGoogle = () => {};
  export let onMigrateGoogle = () => {};
  /** Start sign-in with a non-Google provider, e.g. onProvider('apple'). */
  export let onProvider = () => {};
  /** Accounts still signed in on this device (no secrets), offered as "Continue as". */
  export let deviceAccounts = [];
  /** Switch to one of those accounts. Throws with a message to show. */
  export let onSwitchAccount = async () => {};
  /** Email + password sign-in. Each throws an Error with a message to show. */
  export let onEmailSignIn = null;
  export let onEmailCode = async () => {};
  export let onEmailVerify = async () => {};

  let emailOpen = false;

  let switchingTo = '';
  let switchError = '';

  async function continueAs(account) {
    if (switchingTo) return;
    switchingTo = account.email;
    switchError = '';
    try {
      await onSwitchAccount(account.email);
    } catch (err) {
      switchError = err?.message || 'Could not open that account. Sign in again.';
      switchingTo = '';
    }
  }

  const dispatch = createEventDispatcher();

  /** Remembers which way this browser signed in last, so returning PIN users see their form open. */
  const METHOD_KEY = 'loginscout.auth-method.v1';

  // The Android app drops "no card needed": it hints at a paid plan (Google Play rules).
  $: points = [
    'Encrypted in your browser before it is stored',
    'Unlocks on this device with your PIN',
    $androidApp ? 'Free for 5 accounts' : 'Free for 5 accounts, no card needed'
  ];

  /** Providers beyond Google appear once the server reports their keys are configured. */
  const PROVIDERS = {
    apple: { name: 'Apple', label: 'Continue with Apple' },
    discord: { name: 'Discord', label: 'Continue with Discord' },
    microsoft: { name: 'Microsoft', label: 'Continue with Microsoft' }
  };
  const PROVIDER_NAMES = { google: 'Google', apple: 'Apple', discord: 'Discord', microsoft: 'Microsoft', email: 'email' };

  let pinOpen = false;
  let reducedMotion = false;
  /** 'yearly' | 'monthly' when the visitor picked Premium or the trial before signing up. */
  let premiumIntent = '';
  /** @type {string[]} */
  let extraProviders = [];
  let pendingProvider = '';

  $: isSignup = mode === 'signup';
  $: migrating = vaultMode === 'migrate';
  $: title = googleEmail
    ? migrating
      ? 'Move your vault to Google'
      : 'Open your vault'
    : isSignup
      ? 'Create your vault'
      : 'Welcome back';
  $: subtitle = googleEmail
    ? migrating
      ? 'Enter the old 4-digit PIN once to move this vault to Google.'
      : 'Continue to open your encrypted vault.'
    : isSignup
      ? premiumIntent === 'yearly'
        ? 'Create your vault, then start your 3-day free trial.'
        : premiumIntent === 'monthly'
          ? 'Create your vault, then finish upgrading to Premium.'
          : $androidApp
            ? 'Free for 5 accounts.'
            : 'Free for 5 accounts. No card needed.'
      : 'Sign in to open your vault.';
  $: submitLabel = busy
    ? migrating
      ? 'Opening vault…'
      : isSignup
        ? 'Creating vault…'
        : 'Unlocking…'
    : googleEmail
      ? migrating
        ? 'Unlock and migrate'
        : 'Continue'
      : isSignup
        ? 'Create vault'
        : 'Unlock vault';
  // A failed submit or a prefilled username means the PIN form is the one in use.
  $: if ((error || username) && !googleEmail) pinOpen = true;

  function readMethod() {
    try {
      return localStorage.getItem(METHOD_KEY);
    } catch {
      return null;
    }
  }

  function rememberMethod(method) {
    try {
      localStorage.setItem(METHOD_KEY, method);
    } catch {
      /* Private mode: nothing to remember. */
    }
  }

  let accountDeleted = false;
  /** Why the vault was locked, when the app locked it on its own. */
  let lockNotice = '';
  let invited = false;

  onMount(() => {
    accountDeleted = takeAccountDeletedNotice(sessionStorage);
    lockNotice = takeLockNotice(sessionStorage);
    invited = Boolean(referralCodeFromHref(window.location.href) || readReferral());
    reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (readMethod() === 'pin') pinOpen = true;
    // A direct /signup?plan=premium link (ads, emails) counts as picking Premium on /pricing.
    // Never in the Android app: nothing is sold there (Google Play rules).
    const inApp = isAndroidApp();
    const params = new URLSearchParams(window.location.search);
    if (isSignup && !inApp && params.get('plan') === 'premium') {
      const interval = params.get('interval');
      saveCheckoutIntent({ plan: 'premium', interval: isBillingInterval(interval) ? interval : 'yearly' });
    }
    premiumIntent = isSignup && !inApp ? readCheckoutIntent()?.interval || '' : '';
    fetch('/api/auth/providers')
      .then((response) => (response.ok ? response.json() : { providers: [] }))
      .then((data) => {
        extraProviders = (data?.providers ?? []).filter((id) => PROVIDERS[id]);
      })
      .catch(() => {
        /* Offline or no Functions: Google and username/PIN still work. */
      });
  });

  async function openPin() {
    pinOpen = true;
    await tick();
    document.getElementById('rd-auth-username')?.focus();
  }

  function digitsOnly(value) {
    return String(value || '')
      .replace(/\D/g, '')
      .slice(0, 4);
  }

  $: password = digitsOnly(password);
  $: confirmPassword = digitsOnly(confirmPassword);

  function google() {
    pendingProvider = 'google';
    rememberMethod('google');
    onGoogle();
    dispatch('google');
  }

  function signInWithProvider(id) {
    pendingProvider = id;
    rememberMethod(id);
    onProvider(id);
    dispatch('provider', id);
  }

  $: redirecting = googleBusy || Boolean(pendingProvider);

  function submit() {
    error = '';
    if (googleEmail) {
      if (migrating) {
        onMigrateGoogle();
        dispatch('migrateGoogle');
        return;
      }
      onContinueGoogle();
      dispatch('continueGoogle');
      return;
    }
    if (!username.trim()) {
      error = 'Enter the username that finds your vault.';
      return;
    }
    // Sign-in stays permissive so older local-only vaults can still open offline.
    if (isSignup) {
      const problem = usernameProblem(username);
      if (problem) {
        error = problem;
        return;
      }
    }
    if (password.length !== 4) {
      error = 'Enter your 4-digit PIN.';
      return;
    }
    if (isSignup && password !== confirmPassword) {
      error = 'Both PINs need to match.';
      return;
    }
    rememberMethod('pin');
    dispatch('submit', { username: username.trim(), pin: password, confirmPin: confirmPassword });
  }
</script>

<div class="auth-page">
  <LandingHeader />
  <main class="auth-stage">
    <div class="auth-card rd-enter">
      <aside class="auth-brand">
        <p class="auth-kicker">Private by design</p>
        <h2 class="auth-brand-title">Your gaming logins, locked on your device.</h2>
        <ul class="auth-points">
          {#each points as point}
            <li>
              <span class="auth-point-check" aria-hidden="true"><IconCheck size={13} stroke={2.6} /></span>
              {point}
            </li>
          {/each}
        </ul>
        <picture class="auth-mascot">
          <source type="image/webp" srcset="/raccoon-scout-560.webp?v=20260925" />
          <img src="/raccoon-scout-560.png?v=20260925" alt="" width="560" height="560" decoding="async" />
        </picture>
      </aside>

      <section class="auth-form-col" aria-labelledby="rd-auth-title">
        <header>
          <h1 id="rd-auth-title" class="auth-title">{title}</h1>
          <p class="auth-subtitle">{subtitle}</p>
        </header>

        {#if accountDeleted}
          <p class="auth-deleted-notice" role="status">
            <IconCheck size={15} stroke={2.4} />
            Your account and all of its data were permanently deleted.
          </p>
        {/if}

        {#if lockNotice}
          <p class="auth-deleted-notice" role="status">{lockNotice}</p>
        {/if}

        {#if isSignup && invited}
          <p class="auth-deleted-notice" role="status">
            <IconGift size={15} stroke={2} />
            A friend invited you. Create your vault and get 1 month of Premium free.
          </p>
        {/if}

        {#if googleEmail}
          <div class="auth-identity">
            <span class="auth-identity-icon" aria-hidden="true">
              {#if accessProvider === 'email'}
                <ProviderMark provider="email" size={16} />
              {:else if accessProvider === 'apple'}
                <IconBrandAppleFilled size={16} />
              {:else if accessProvider === 'discord'}
                <IconBrandDiscordFilled size={16} />
              {:else if accessProvider === 'microsoft'}
                <span class="auth-ms-logo"><span></span><span></span><span></span><span></span></span>
              {:else}
                <IconBrandGoogle size={16} stroke={2} />
              {/if}
            </span>
            <span class="min-w-0 flex-1">
              <span class="block text-[12px] text-mute">Signed in with {PROVIDER_NAMES[accessProvider] ?? 'Google'}</span>
              <span class="block truncate text-[13.5px] font-medium text-ink">{googleEmail}</span>
            </span>
            <button
              type="button"
              class="auth-link-btn"
              on:click={() => {
                onSignOutGoogle();
                dispatch('signOutGoogle');
              }}
            >
              Change
            </button>
          </div>
          <form class="grid gap-3.5" on:submit|preventDefault={submit}>
            {#if migrating}
              <div>
                <Label forId="rd-auth-migrate-pin" hint="4 digits">Old PIN</Label>
                <PasswordField
                  id="rd-auth-migrate-pin"
                  bind:value={password}
                  placeholder="••••"
                  inputmode="numeric"
                  autocomplete="current-password"
                  maxlength={4}
                  showGenerate={false}
                  showCopy={false}
                />
              </div>
            {/if}
            <Button type="submit" size="lg" block disabled={busy}>{submitLabel}</Button>
          </form>
        {:else}
          {#if deviceAccounts.length && !isSignup}
            <div class="auth-device" aria-label="Accounts signed in on this device">
              <p class="auth-device-label">Continue as</p>
              {#if switchError}<p class="auth-device-error" role="alert">{switchError}</p>{/if}
              {#each deviceAccounts as account (account.email)}
                <button
                  type="button"
                  class="auth-device-row"
                  disabled={Boolean(switchingTo) || busy}
                  on:click={() => continueAs(account)}
                >
                  <Avatar name={deviceAccountName(account)} src={account.picture} size={36} />
                  <span class="min-w-0 flex-1 text-left">
                    <span class="block truncate text-[14px] font-semibold text-ink">{deviceAccountName(account)}</span>
                    <span class="block truncate text-[12px] text-mute">{switchingTo === account.email ? 'Opening…' : account.email}</span>
                  </span>
                  <ProviderMark provider={account.provider} size={16} />
                </button>
              {/each}
              <div class="auth-divider"><span>or use another account</span></div>
            </div>
          {/if}
          <div class="auth-methods">
            <button type="button" class="auth-google" disabled={redirecting || busy} on:click={google}>
              <svg class="auth-google-logo" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              {googleBusy && (!pendingProvider || pendingProvider === 'google') ? 'Opening Google…' : 'Continue with Google'}
            </button>

            {#if extraProviders.length}
              <div class="auth-alt" class:is-single={extraProviders.length === 1} style="--alt-count: {extraProviders.length}">
                {#each extraProviders as id (id)}
                  <button
                    type="button"
                    class="auth-alt-btn auth-alt-{id}"
                    aria-label={PROVIDERS[id].label}
                    title={PROVIDERS[id].label}
                    disabled={redirecting || busy}
                    on:click={() => signInWithProvider(id)}
                  >
                    {#if id === 'apple'}
                      <IconBrandAppleFilled size={18} />
                    {:else if id === 'discord'}
                      <IconBrandDiscordFilled size={18} />
                    {:else}
                      <span class="auth-ms-logo" aria-hidden="true"><span></span><span></span><span></span><span></span></span>
                    {/if}
                    <span>{pendingProvider === id ? 'Opening…' : extraProviders.length === 1 ? PROVIDERS[id].label : PROVIDERS[id].name}</span>
                  </button>
                {/each}
              </div>
            {/if}

            {#if onEmailSignIn}
              {#if emailOpen}
                <div class="auth-email">
                  <EmailSignInForm
                    start={isSignup ? 'create' : 'signin'}
                    onSignIn={onEmailSignIn}
                    onSendCode={onEmailCode}
                    onVerify={onEmailVerify}
                  />
                </div>
              {:else}
                <button type="button" class="auth-pin-toggle" on:click={() => (emailOpen = true)}>
                  <ProviderMark provider="email" size={17} />
                  Continue with email
                </button>
              {/if}
            {/if}

            {#if !pinOpen}
              <button type="button" class="auth-pin-toggle" on:click={openPin}>
                <IconKey size={17} stroke={1.8} aria-hidden="true" />
                Continue with username & PIN
              </button>
            {/if}
          </div>

          {#if pinOpen}
            <form
              class="auth-pin-form"
              on:submit|preventDefault={submit}
              transition:slide={{ duration: reducedMotion ? 0 : 220, easing: cubicOut }}
            >
              <div class="auth-divider"><span>or with username & PIN</span></div>

              <Field
                id="rd-auth-username"
                label="Username"
                hint={isSignup ? '3+ characters: a–z, 0–9, dot, dash or underscore' : ''}
                placeholder="your-name"
                bind:value={username}
              />

              <div class="auth-pin-row" class:is-signup={isSignup}>
                <div>
                  <Label forId="rd-auth-password" hint="4 digits">PIN</Label>
                  <PasswordField
                    id="rd-auth-password"
                    bind:value={password}
                    placeholder="••••"
                    inputmode="numeric"
                    autocomplete={isSignup ? 'new-password' : 'current-password'}
                    maxlength={4}
                    showGenerate={false}
                    showCopy={false}
                  />
                </div>
                {#if isSignup}
                  <div>
                    <Label forId="rd-auth-confirm">Confirm PIN</Label>
                    <PasswordField
                      id="rd-auth-confirm"
                      bind:value={confirmPassword}
                      placeholder="••••"
                      inputmode="numeric"
                      autocomplete="new-password"
                      maxlength={4}
                      showGenerate={false}
                      showCopy={false}
                    />
                  </div>
                {/if}
              </div>

              <p class="auth-hint">
                <IconLock size={14} stroke={1.9} aria-hidden="true" />
                Your username finds the vault. Your PIN unlocks it on this device. We don't reset forgotten PINs.
              </p>

              <Button type="submit" size="lg" block disabled={busy}>
                {submitLabel}
                {#if !busy}<IconArrowRight size={16} stroke={2} />{/if}
              </Button>

              <button type="button" class="auth-collapse" on:click={() => (pinOpen = false)}>
                Hide username & PIN
                <IconChevronDown size={14} stroke={2} aria-hidden="true" />
              </button>
            </form>
          {/if}
        {/if}

        {#if error}
          <p class="auth-error" role="alert">
            <IconAlertTriangle size={16} stroke={1.8} aria-hidden="true" />
            {error}
          </p>
        {/if}

        <footer class="auth-footer">
          <p>
            {isSignup ? 'Already have a vault?' : 'New to LoginScout?'}
            <a href={isSignup ? '/login' : '/signup'} on:click={() => dispatch('switchMode')}>
              {isSignup ? 'Log in' : 'Create a free vault'}
            </a>
          </p>
          <a class="auth-tour" href="/onboarding">Take the quick tour</a>
        </footer>
      </section>
    </div>
  </main>
  <LandingFooter />
</div>

<style>
  .auth-page {
    display: flex;
    min-height: 100dvh;
    flex-direction: column;
    background:
      radial-gradient(46% 40% at 70% 30%, color-mix(in oklab, var(--color-accent) 9%, transparent), transparent 72%),
      var(--color-paper-2);
  }

  .auth-stage {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    padding: 28px 16px 56px;
  }

  .auth-card {
    display: grid;
    width: 100%;
    max-width: 880px;
    overflow: hidden;
    border: 1px solid var(--color-line);
    border-radius: 22px;
    background: var(--color-paper);
    box-shadow: 0 30px 80px -44px color-mix(in oklab, var(--color-ink) 45%, transparent);
  }

  @media (min-width: 860px) {
    .auth-card {
      grid-template-columns: 330px minmax(0, 1fr);
      min-height: 540px;
    }
  }

  /* ---------- brand panel ---------- */
  .auth-brand {
    display: none;
  }

  @media (min-width: 860px) {
    .auth-brand {
      display: flex;
      flex-direction: column;
      overflow: hidden;
      padding: 36px 32px 0;
      border-right: 1px solid var(--color-line);
      background:
        radial-gradient(120% 55% at 50% 100%, color-mix(in oklab, var(--color-accent) 16%, transparent), transparent 72%),
        color-mix(in oklab, var(--color-paper-2) 70%, var(--color-paper));
    }
  }

  .auth-kicker {
    color: color-mix(in oklab, var(--color-accent) 70%, var(--color-mute));
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .auth-brand-title {
    margin-top: 12px;
    color: var(--color-ink);
    font-size: 1.45rem;
    font-weight: 600;
    line-height: 1.18;
    letter-spacing: -0.025em;
  }

  .auth-points {
    display: grid;
    gap: 10px;
    margin-top: 20px;
  }

  .auth-points li {
    display: flex;
    align-items: center;
    gap: 10px;
    color: var(--color-ink-2);
    font-size: 13.5px;
  }

  .auth-point-check {
    display: inline-grid;
    width: 20px;
    height: 20px;
    flex: none;
    place-items: center;
    border-radius: 999px;
    background: color-mix(in oklab, var(--color-accent) 16%, transparent);
    color: color-mix(in oklab, var(--color-accent) 75%, var(--color-ink));
  }

  /* Stands on the panel's bottom edge, like the homepage hero. */
  .auth-mascot {
    display: block;
    width: 230px;
    margin: auto auto -10px;
    padding-top: 20px;
  }

  .auth-mascot img {
    display: block;
    width: 100%;
    height: auto;
    filter: drop-shadow(0 14px 22px color-mix(in oklab, var(--color-ink) 22%, transparent));
  }

  /* ---------- form column ---------- */
  .auth-form-col {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 18px;
    padding: 28px 22px;
  }

  @media (min-width: 640px) {
    .auth-form-col {
      padding: 40px 48px;
    }
  }

  .auth-title {
    color: var(--color-ink);
    font-size: 1.6rem;
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: -0.028em;
  }

  .auth-subtitle {
    margin-top: 6px;
    color: var(--color-mute);
    font-size: 14.5px;
  }

  .auth-deleted-notice {
    display: flex;
    align-items: center;
    gap: 8px;
    border: 1px solid color-mix(in oklab, var(--color-accent, #3fb950) 40%, transparent);
    border-radius: var(--radius-md);
    background: color-mix(in oklab, var(--color-accent, #3fb950) 10%, transparent);
    padding: 10px 12px;
    color: var(--color-ink);
    font-size: 13px;
  }

  .auth-methods {
    display: grid;
    gap: 10px;
  }

  .auth-google,
  .auth-pin-toggle {
    display: inline-flex;
    width: 100%;
    height: 48px;
    align-items: center;
    justify-content: center;
    gap: 10px;
    border-radius: 999px;
    font-size: 14.5px;
    font-weight: 600;
    letter-spacing: -0.01em;
    transition: background-color 150ms ease, border-color 150ms ease, transform 150ms ease, box-shadow 150ms ease;
  }

  .auth-google {
    border: 1px solid #dadce0;
    background: #ffffff;
    color: #1f1f1f;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
  }

  .auth-google:hover:not(:disabled) {
    background: #f7f8f8;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  .auth-google:disabled {
    opacity: 0.6;
    cursor: default;
  }

  .auth-google-logo {
    width: 18px;
    height: 18px;
    flex: none;
  }

  /* Apple, Discord, Microsoft: one compact row under Google, full labels when there is only one. */
  .auth-alt {
    display: grid;
    grid-template-columns: repeat(var(--alt-count, 1), minmax(0, 1fr));
    gap: 8px;
  }

  .auth-alt-btn {
    display: inline-flex;
    height: 44px;
    min-width: 0;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border-radius: 999px;
    font-size: 13.5px;
    font-weight: 600;
    white-space: nowrap;
    transition: filter 150ms ease, transform 150ms ease;
  }

  .auth-alt.is-single .auth-alt-btn {
    height: 48px;
    font-size: 14.5px;
  }

  .auth-alt-btn:hover:not(:disabled) {
    filter: brightness(1.08);
  }

  .auth-alt-btn:active:not(:disabled) {
    transform: scale(0.985);
  }

  .auth-alt-btn:disabled {
    opacity: 0.6;
    cursor: default;
  }

  .auth-alt-btn:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  /* Apple's guidelines: black on light backgrounds, white on dark. */
  .auth-alt-apple {
    border: 1px solid #000;
    background: #000;
    color: #fff;
  }

  :global(.rd-root.dark) .auth-alt-apple {
    border-color: #fff;
    background: #fff;
    color: #000;
  }

  .auth-alt-discord {
    border: 1px solid #5865f2;
    background: #5865f2;
    color: #fff;
  }

  .auth-alt-microsoft {
    border: 1px solid #8c8c8c;
    background: #fff;
    color: #5e5e5e;
  }

  .auth-ms-logo {
    display: grid;
    width: 16px;
    height: 16px;
    flex: none;
    grid-template-columns: 1fr 1fr;
    gap: 1.5px;
  }

  .auth-ms-logo span:nth-child(1) { background: #f25022; }
  .auth-ms-logo span:nth-child(2) { background: #7fba00; }
  .auth-ms-logo span:nth-child(3) { background: #00a4ef; }
  .auth-ms-logo span:nth-child(4) { background: #ffb900; }

  .auth-pin-toggle {
    border: 1px solid var(--color-line);
    background: transparent;
    color: var(--color-ink);
  }

  .auth-pin-toggle:hover {
    border-color: var(--color-mute-2);
    background: var(--color-paper-2);
  }

  .auth-google:active:not(:disabled),
  .auth-pin-toggle:active {
    transform: scale(0.985);
  }

  .auth-google:focus-visible,
  .auth-pin-toggle:focus-visible,
  .auth-collapse:focus-visible,
  .auth-link-btn:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .auth-pin-form {
    display: grid;
    gap: 14px;
  }

  .auth-email {
    border: 1px solid var(--color-line);
    border-radius: 18px;
    background: color-mix(in oklab, var(--color-paper-2) 60%, transparent);
    padding: 14px 16px 16px;
  }

  .auth-device {
    display: grid;
    gap: 8px;
    margin-bottom: 14px;
  }

  .auth-device-label {
    margin: 0;
    color: var(--color-mute);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
  }

  .auth-device-row {
    display: flex;
    align-items: center;
    gap: 12px;
    border: 1px solid var(--color-line);
    border-radius: 16px;
    background: color-mix(in oklab, var(--color-paper-2) 70%, transparent);
    padding: 10px 14px;
    transition: border-color 150ms ease, background-color 150ms ease, transform 150ms ease;
  }

  .auth-device-row:hover {
    border-color: color-mix(in oklab, var(--color-accent) 50%, var(--color-line));
    background: color-mix(in oklab, var(--color-accent) 9%, var(--color-paper-2));
  }

  .auth-device-row:active { transform: scale(0.99); }
  .auth-device-row:disabled { opacity: 0.6; }

  .auth-device-error {
    margin: 0;
    border: 1px solid color-mix(in oklab, var(--color-danger) 45%, var(--color-line));
    border-radius: 12px;
    background: color-mix(in oklab, var(--color-danger) 10%, transparent);
    padding: 8px 12px;
    font-size: 13px;
  }

  .auth-device .auth-divider { margin-top: 6px; }

  .auth-divider {
    display: flex;
    align-items: center;
    gap: 12px;
    color: var(--color-mute);
    font-size: 12px;
  }

  .auth-divider::before,
  .auth-divider::after {
    height: 1px;
    flex: 1;
    background: var(--color-line);
    content: '';
  }

  .auth-pin-row {
    display: grid;
    gap: 14px;
  }

  .auth-pin-row.is-signup {
    grid-template-columns: 1fr 1fr;
  }

  .auth-hint {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    color: var(--color-mute);
    font-size: 12.5px;
    line-height: 1.5;
  }

  .auth-hint :global(svg) {
    margin-top: 2px;
    flex: none;
  }

  .auth-collapse {
    display: inline-flex;
    align-items: center;
    justify-self: center;
    gap: 4px;
    border-radius: 6px;
    color: var(--color-mute);
    font-size: 12.5px;
  }

  .auth-collapse :global(svg) {
    transform: rotate(180deg);
  }

  .auth-collapse:hover {
    color: var(--color-ink);
  }

  .auth-identity {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 14px;
    border: 1px solid var(--color-line);
    border-radius: 14px;
    background: var(--color-paper-2);
  }

  .auth-identity-icon {
    display: inline-grid;
    width: 32px;
    height: 32px;
    flex: none;
    place-items: center;
    border-radius: 999px;
    background: var(--color-paper);
    color: var(--color-ink);
  }

  .auth-link-btn {
    border-radius: 6px;
    padding: 4px 8px;
    color: var(--color-ink);
    font-size: 13px;
    font-weight: 600;
  }

  .auth-link-btn:hover {
    background: var(--color-paper-3);
  }

  .auth-error {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 11px 14px;
    border: 1px solid color-mix(in oklab, var(--color-danger) 35%, var(--color-line));
    border-radius: 12px;
    background: color-mix(in oklab, var(--color-danger) 8%, transparent);
    color: var(--color-danger);
    font-size: 13px;
  }

  .auth-error :global(svg) {
    margin-top: 1px;
    flex: none;
  }

  .auth-footer {
    display: grid;
    gap: 8px;
    justify-items: center;
    padding-top: 4px;
    color: var(--color-mute);
    font-size: 13.5px;
    text-align: center;
  }

  .auth-footer a {
    color: var(--color-ink);
    font-weight: 600;
    text-decoration: underline;
    text-decoration-color: var(--color-line);
    text-underline-offset: 4px;
    transition: text-decoration-color 150ms ease;
  }

  .auth-footer a:hover {
    text-decoration-color: var(--color-ink);
  }

  .auth-footer .auth-tour {
    color: var(--color-mute);
    font-weight: 500;
    font-size: 13px;
  }

  @media (prefers-reduced-motion: reduce) {
    .auth-google,
    .auth-pin-toggle {
      transition: none;
    }
  }
</style>
