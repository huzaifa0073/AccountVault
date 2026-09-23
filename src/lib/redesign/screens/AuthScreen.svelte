<script>
  import { createEventDispatcher } from 'svelte';
  import Button from '../components/Button.svelte';
  import Divider from '../components/Divider.svelte';
  import Field from '../components/Field.svelte';
  import Label from '../components/Label.svelte';
  import LandingFooter from '../components/LandingFooter.svelte';
  import LandingHeader from '../components/LandingHeader.svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import PasswordField from '../components/PasswordField.svelte';
  import {
    IconAlertTriangle,
    IconBrandDiscord,
    IconBrandGoogle,
    IconDeviceGamepad2,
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
  export let discordBusy = false;
  /** Set when a Google or Discord identity is already connected. */
  export let googleEmail = '';
  /** @type {'google' | 'discord' | ''} */
  export let authProvider = '';
  /** @type {'login' | 'signup' | 'unlock' | 'setup' | 'migrate'} */
  export let vaultMode = '';
  export let onGoogle = () => {};
  export let onDiscord = () => {};
  export let onContinueGoogle = () => {};
  export let onSignOutGoogle = () => {};
  export let onMigrateGoogle = () => {};

  const dispatch = createEventDispatcher();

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
  $: providerLabel = authProvider === 'discord' ? 'Discord' : 'Google';
  $: oauthBusy = googleBusy || discordBusy;
  $: eyebrow = isSignup ? 'Sign up' : 'Sign in';
  $: title = isSignup ? 'Create your account' : 'Welcome back';
  $: subtitle = googleEmail
    ? migrating
      ? `Enter the old 4-digit PIN once to move this vault to ${providerLabel}.`
      : 'Continue to open your encrypted vault.'
    : isSignup
      ? 'Choose a username and a 4-digit PIN to get started.'
      : 'Enter your username and 4-digit PIN to continue.';
  $: migrating = vaultMode === 'migrate';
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

<div class="flex min-h-[100dvh] flex-col bg-[var(--color-paper-2)]">
  <LandingHeader />
  <main class="flex flex-1 items-center justify-center px-4 py-8">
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
          <span class="block text-[15px] font-semibold tracking-[-0.02em] text-ink">LoginScout</span>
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
          <span
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full {authProvider === 'discord'
              ? 'bg-[#5865F2] text-white'
              : 'bg-[var(--color-paper)] text-ink'}"
          >
            {#if authProvider === 'discord'}
              <IconBrandDiscord size={16} stroke={2} />
            {:else}
              <IconBrandGoogle size={16} stroke={2} />
            {/if}
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-[12px] text-mute">Signed in with {providerLabel}</span>
            <span class="block truncate text-[13px] font-medium text-ink">{googleEmail}</span>
          </span>
          <button
            type="button"
            class="rounded-[var(--radius-sm)] px-2 py-1 text-[13px] font-medium text-ink underline-offset-4 transition-colors duration-150 hover:bg-[var(--color-paper-3)]"
            on:click={() => {
              onSignOutGoogle();
              dispatch('signOutGoogle');
            }}
          >
            Change
          </button>
        </div>
        {#if migrating}
          <form class="grid gap-3.5" on:submit|preventDefault={submit}>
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
            <p class="text-[12px] leading-relaxed text-mute">
              This {providerLabel} account still has a PIN-encrypted vault. Enter that PIN once to move it over.
            </p>
            <Button type="submit" size="lg" block disabled={busy}>{submitLabel}</Button>
          </form>
        {:else}
          <form on:submit|preventDefault={submit}>
            <Button type="submit" size="lg" block disabled={busy}>{submitLabel}</Button>
          </form>
        {/if}
      {:else}
        <div class="grid gap-2.5">
          <Button
            variant="secondary"
            block
            size="lg"
            disabled={oauthBusy || busy}
            onclick={() => {
              onGoogle();
              dispatch('google');
            }}
          >
            <IconBrandGoogle size={18} stroke={2} />
            {googleBusy ? 'Opening Google…' : 'Continue with Google'}
          </Button>

          <Button
            variant="secondary"
            block
            size="lg"
            class="!border-transparent !bg-[#5865F2] !text-white hover:!bg-[#4752C4]"
            disabled={oauthBusy || busy}
            onclick={() => {
              onDiscord();
              dispatch('discord');
            }}
          >
            <IconBrandDiscord size={18} stroke={2} />
            {discordBusy ? 'Opening Discord…' : 'Continue with Discord'}
          </Button>
        </div>

        <Divider label="or continue with username" />

        <form class="grid gap-3.5" on:submit|preventDefault={submit}>
          <Field
            id="rd-auth-username"
            label="Username"
            placeholder="your-name"
            bind:value={username}
            hint="Finds your vault"
          />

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

          <div class="flex items-start gap-2.5 text-mute">
            <span
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-paper-3)] text-ink"
              aria-hidden="true"
            >
              <IconShieldLock size={15} stroke={1.8} />
            </span>
            <p class="text-[12px] leading-relaxed">
              Your username finds your vault. Your PIN encrypts it and never leaves this browser.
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

      <a
        href="/onboarding"
        class="text-center text-[13px] text-mute underline decoration-[var(--color-line)] underline-offset-4 transition-colors duration-150 hover:text-ink"
      >
        Take the quick tour
      </a>
    </section>
  </div>
  </main>
  <LandingFooter />
</div>
