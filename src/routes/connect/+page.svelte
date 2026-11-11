<script>
  import { browser } from '$app/environment';
  import { page } from '$app/stores';
  import { getContext, onDestroy, onMount } from 'svelte';
  import Button from '$redesign/components/Button.svelte';
  import EmailSignInForm from '$redesign/components/EmailSignInForm.svelte';
  import LogoMark from '$redesign/components/LogoMark.svelte';
  import { IconAlertTriangle, IconCheck, IconKey, IconPencil, IconSearch } from '$redesign/icons.js';
  import { readFirstTouch } from '$lib/attribution.js';
  import { readReferral } from '$lib/referral.js';
  import { CONNECT_RETURN_KEY, STORAGE_KEY, USERNAME_KEY } from '../../app/constants.js';

  /** Consent page for AI apps (MCP connector). /oauth/authorize sends people here with ?request=<id>. */
  const { theme } = getContext('rd-theme');

  const GUIDE = '/guides/connect-ai-apps';
  const LINK_ERRORS = {
    unknown_app: 'This AI app is not registered with LoginScout. Remove the connector in your AI app and add it again.',
    bad_redirect: "This AI app's sign-in link is broken. Remove the connector in your AI app and add it again.",
    bad_request: "This AI app's sign-in request isn't valid. Remove the connector in your AI app and add it again.",
    slow_down: 'Too many sign-in attempts from your network. Try again within the hour.'
  };
  const PROVIDER_LABELS = { google: 'Google', apple: 'Apple', discord: 'Discord', microsoft: 'Microsoft' };

  let loading = true;
  /** Nothing more can happen on this page (expired or broken link). */
  let fatal = '';
  /** A problem on the current screen. */
  let error = '';
  let info = null;
  /** '' | 'allow' | 'deny' while the answer is being sent. */
  let busy = '';
  /** Set once answered here: { decision, redirect, closed }. */
  let done = null;
  let showFallback = false;
  let fallbackTimer;
  let extraProviders = [];
  let emailOpen = false;
  /** Signed in, but wants to connect a different LoginScout account. */
  let switching = false;
  let signInError = '';
  let pinOnDevice = false;
  /**
   * Allow stays off for a moment after the question appears, so a click meant for
   * another page (a popup opened under the cursor) can't land on it.
   */
  let allowReady = false;
  let allowArmed = false;
  let allowTimer;

  $: requestId = $page.url.searchParams.get('request') || '';
  $: next = `/connect?request=${encodeURIComponent(requestId)}`;
  $: appHost = info?.app?.host || '';
  $: knownApp = Boolean(info?.app?.known);
  // An unrecognized app is named by where it sends you, not by the name it chose for itself.
  $: appName = knownApp ? info?.app?.name || 'AI app' : 'this app';
  $: allowScreen = Boolean(info && !info.answered && !done && info.signedIn && !switching && info.vault !== 'pin');
  $: if (allowScreen && !allowArmed) {
    allowArmed = true;
    allowReady = false;
    clearTimeout(allowTimer);
    allowTimer = setTimeout(() => (allowReady = true), 700);
  }
  $: if (!allowScreen) allowArmed = false;

  function signInErrorMessage(code) {
    const [provider, reason] = String(code || '').split('_');
    const name = PROVIDER_LABELS[provider] || 'That';
    if (reason === 'cancelled') return `${name} sign-in was cancelled. Try again, or pick another way to sign in.`;
    if (reason === 'identity') return `${name} didn't share a verified email address. Try another way to sign in.`;
    return `${name} sign-in didn't finish. Please try again.`;
  }

  /** A username + PIN vault on this device can't connect, and signing in starts a separate vault. */
  function hasPinVaultOnDevice() {
    try {
      const username = localStorage.getItem(USERNAME_KEY) || '';
      if (username && !username.includes('@')) return true;
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')?.keyMode === 'pin';
    } catch {
      return false;
    }
  }

  async function load() {
    error = '';
    const linkError = $page.url.searchParams.get('error');
    if (linkError || !requestId) {
      fatal = LINK_ERRORS[linkError] || 'This sign-in link is missing or broken. Start connecting again from your AI app.';
      loading = false;
      return;
    }
    try {
      const response = await fetch(`/api/connect?request=${encodeURIComponent(requestId)}`, { credentials: 'same-origin' });
      const data = await response.json().catch(() => ({}));
      if (response.status === 404) {
        info = null;
        fatal = data.error || 'This sign-in link expired. Start connecting again from your AI app.';
        return;
      }
      if (!response.ok) throw new Error(data.error || 'Could not load this request. Check your connection and try again.');
      info = data;
      switching = false;
    } catch (err) {
      error = err.message;
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    pinOnDevice = hasPinVaultOnDevice();
    const authError = $page.url.searchParams.get('auth_error');
    if (authError) {
      signInError = signInErrorMessage(authError);
      const url = new URL(window.location.href);
      url.searchParams.delete('auth_error');
      history.replaceState(history.state, '', `${url.pathname}${url.search}`);
    }
    void load();
    fetch('/api/auth/providers')
      .then((response) => (response.ok ? response.json() : { providers: [] }))
      .then((data) => {
        extraProviders = (data?.providers ?? []).filter((id) => PROVIDER_LABELS[id] && id !== 'google');
      })
      .catch(() => {});
  });

  onDestroy(() => {
    clearTimeout(allowTimer);
    clearTimeout(fallbackTimer);
  });

  function signInWith(provider) {
    window.location.assign(`/api/auth/${encodeURIComponent(provider)}/start?next=${encodeURIComponent(next)}`);
  }

  async function passwordAuth(action, payload) {
    const response = await fetch('/api/auth/password', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, ...payload })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Email sign-in failed. Try again.');
    return data;
  }

  async function decide(decision) {
    busy = decision;
    error = '';
    try {
      const response = await fetch('/api/connect', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ request: requestId, decision, attribution: readFirstTouch(), referral: readReferral() })
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401 && data.code === 'signed_out') {
        busy = '';
        await load();
        return;
      }
      if (response.status === 404) {
        info = null;
        fatal = data.error || 'This sign-in link expired. Start connecting again from your AI app.';
        return;
      }
      if (response.status === 409 && data.code === 'answered') {
        info = { ...info, answered: data.answered };
        busy = '';
        return;
      }
      if (!response.ok) throw new Error(data.error || 'Something went wrong. Try again.');
      done = { decision, redirect: data.redirect || '', closed: Boolean(data.closed) };
      if (data.redirect) {
        // replace, so Back from the AI app doesn't land on an answered request.
        window.location.replace(data.redirect);
        fallbackTimer = setTimeout(() => (showFallback = true), 1500);
      }
    } catch (err) {
      error = err.message;
      busy = '';
    }
  }

  function finishInLoginScout() {
    try {
      sessionStorage.setItem(CONNECT_RETURN_KEY, JSON.stringify({ path: next, at: Date.now() }));
    } catch {
      /* Storage blocked: the person starts again from the AI app afterwards. */
    }
    window.location.assign('/app');
  }
</script>

<svelte:head>
  <title>Connect an AI app · LoginScout</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="rd-root min-h-[100dvh]" class:dark={browser ? $theme === 'dark' : true} data-cta="accent">
  <main class="mx-auto flex min-h-[100dvh] w-full max-w-[440px] flex-col justify-center px-4 py-10">
    <div class="mb-6 flex items-center gap-2.5">
      <LogoMark size={30} />
      <span class="text-[15px] font-semibold tracking-[-0.02em] text-ink">LoginScout</span>
    </div>

    <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-6">
      {#if loading}
        <p class="text-[14px] text-mute">Loading…</p>
      {:else if fatal}
        <h1 class="text-[20px] font-semibold tracking-[-0.02em] text-ink">Can't connect</h1>
        <p class="mt-2 text-[14px] leading-relaxed text-mute">{fatal}</p>
      {:else if !info}
        <h1 class="text-[20px] font-semibold tracking-[-0.02em] text-ink">Couldn't load this request</h1>
        <p class="mt-2 text-[14px] leading-relaxed text-mute">{error}</p>
        <div class="mt-5"><Button variant="secondary" on:click={load}>Try again</Button></div>
      {:else if done}
        {#if done.decision === 'allow'}
          <h1 class="flex items-center gap-2 text-[20px] font-semibold tracking-[-0.02em] text-ink">
            <IconCheck size={20} stroke={2.2} class="text-[var(--color-ok)]" /> Connected
          </h1>
          <p class="mt-2 text-[14px] leading-relaxed text-mute">Taking you back to {appName}…</p>
        {:else}
          <h1 class="text-[20px] font-semibold tracking-[-0.02em] text-ink">Not connected</h1>
          <p class="mt-2 text-[14px] leading-relaxed text-mute">
            Nothing was shared. {done.closed ? 'You can close this tab.' : `Taking you back to ${appName}…`}
          </p>
        {/if}
        {#if showFallback && done.redirect}
          <p class="mt-4 text-[13px] leading-relaxed text-mute">
            Still here? <a class="font-medium text-ink underline underline-offset-2" href={done.redirect}>Open {appName}</a>,
            or close this tab and go back to it.
          </p>
        {/if}
      {:else if info.answered}
        <h1 class="text-[20px] font-semibold tracking-[-0.02em] text-ink">
          {info.answered === 'allow' ? 'Already connected' : 'Already answered'}
        </h1>
        <p class="mt-2 text-[14px] leading-relaxed text-mute">
          {info.answered === 'allow'
            ? `You already allowed ${appName}. You can close this tab and go back to it.`
            : 'You already said no to this request. You can close this tab.'}
        </p>
      {:else if !info.signedIn || switching}
        <h1 class="text-[20px] font-semibold tracking-[-0.02em] text-ink">Sign in to connect {appName}</h1>
        <p class="mt-2 text-[14px] leading-relaxed text-mute">
          Use the LoginScout account you want {appName} to use. Next you'll choose whether to allow it. New here? Signing in
          creates your free vault.
        </p>
        {#if signInError}
          <p class="mt-4 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] px-3.5 py-2.5 text-[13px] text-ink" role="alert">
            {signInError}
          </p>
        {/if}
        {#if error}
          <p class="mt-4 text-[13px] text-[var(--color-danger)]" role="alert">{error}</p>
        {/if}
        <div class="mt-5 grid gap-2">
          <Button variant="secondary" block on:click={() => signInWith('google')}>Continue with Google</Button>
          {#each extraProviders as id (id)}
            <Button variant="secondary" block on:click={() => signInWith(id)}>Continue with {PROVIDER_LABELS[id]}</Button>
          {/each}
          {#if emailOpen}
            <div class="mt-2">
              <EmailSignInForm
                compact
                onSignIn={async ({ email, password }) => {
                  await passwordAuth('login', { email, password });
                  await load();
                }}
                onSendCode={(email) => passwordAuth('code', { email })}
                onVerify={async ({ email, code, password }) => {
                  await passwordAuth('verify', { email, code, password });
                  await load();
                }}
              />
            </div>
          {:else}
            <Button variant="ghost" block on:click={() => (emailOpen = true)}>Use email and password</Button>
          {/if}
        </div>
        {#if pinOnDevice}
          <p class="mt-4 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] px-3.5 py-3 text-[12px] leading-relaxed text-mute">
            This device has a username + PIN vault. AI apps can only use a vault you sign in to with one of the options above,
            and that is a separate vault. To bring your logins along, use Export and Import in Settings, under Vault data.
          </p>
        {/if}
        <p class="mt-4 text-center text-[12px] text-mute">
          {#if switching}
            <button type="button" class="font-medium text-ink underline-offset-2 hover:underline" on:click={() => (switching = false)}>
              Back to {info.email}
            </button>
            ·
          {/if}
          <button
            type="button"
            class="font-medium text-ink underline-offset-2 hover:underline"
            disabled={Boolean(busy)}
            on:click={() => decide('deny')}
          >
            {busy === 'deny' ? 'Cancelling…' : 'Cancel, don’t connect'}
          </button>
        </p>
      {:else if info.vault === 'pin'}
        <h1 class="text-[20px] font-semibold tracking-[-0.02em] text-ink">Finish setting up your vault</h1>
        <p class="mt-2 text-[14px] leading-relaxed text-mute">
          Your vault for {info.email} still uses an old PIN. Open LoginScout, enter your PIN once to move it to your sign-in, and
          you'll come straight back here.
        </p>
        <div class="mt-5 grid gap-2">
          <Button block on:click={finishInLoginScout}>Open LoginScout</Button>
          <Button variant="ghost" block on:click={() => (switching = true)}>Use another account</Button>
        </div>
      {:else}
        <h1 class="text-[20px] font-semibold tracking-[-0.02em] text-ink">
          {knownApp ? `Allow ${appName} to use your vault?` : 'Allow an unrecognized app to use your vault?'}
        </h1>
        {#if knownApp}
          <p class="mt-1.5 flex items-center gap-1.5 text-[13px] text-mute">
            {#if info.app.via === 'document'}
              <IconCheck size={14} stroke={2.2} class="shrink-0 text-[var(--color-ok)]" />
              <span>Checked: this app is published by <span class="font-medium text-ink">{appHost}</span>.</span>
            {:else}
              <span>You'll go back to <span class="font-medium text-ink">{appHost}</span> after this.</span>
            {/if}
          </p>
        {:else}
          <div
            class="mt-3 flex gap-2.5 rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--color-warn)_45%,var(--color-line))] bg-[color-mix(in_oklab,var(--color-warn)_10%,var(--color-paper))] px-3.5 py-3 text-[13px] leading-relaxed text-ink"
            role="alert"
          >
            <IconAlertTriangle size={16} stroke={1.9} class="mt-0.5 shrink-0 text-[var(--color-warn)]" />
            <span>
              It calls itself <span class="font-semibold">"{info.app.name}"</span> and will get your vault at
              <span class="font-semibold">{appHost || 'an unknown address'}</span>. LoginScout doesn't recognize that address.
              Only continue if you started connecting from there yourself.
            </span>
          </div>
        {/if}

        <ul class="mt-5 grid gap-3 text-[14px] text-ink">
          <li class="flex gap-3">
            <span class="mt-0.5 text-mute"><IconSearch size={17} stroke={1.8} /></span>
            <span>See and search all your saved logins</span>
          </li>
          <li class="flex gap-3">
            <span class="mt-0.5 text-mute"><IconKey size={17} stroke={1.8} /></span>
            <span>Read your passwords, recovery codes and notes</span>
          </li>
          <li class="flex gap-3">
            <span class="mt-0.5 text-mute"><IconPencil size={17} stroke={1.8} /></span>
            <span>Add new logins and change saved ones</span>
          </li>
        </ul>

        {#if info.vault === 'none'}
          <p class="mt-5 text-[13px] leading-relaxed text-mute">
            You don't have a vault yet. Allowing creates your free LoginScout vault for
            <span class="font-medium text-ink">{info.email}</span>.
          </p>
        {/if}

        <p class="mt-5 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] px-3.5 py-3 text-[13px] leading-relaxed text-mute">
          It won't ask you again before reading a password. Only allow AI apps you trust. You can see what it did, and disconnect
          it, any time in Settings, under Connected AI apps.
        </p>

        {#if error}
          <p class="mt-4 text-[13px] text-[var(--color-danger)]" role="alert">{error}</p>
        {/if}

        <div class="mt-6 flex gap-2">
          <Button variant="secondary" class="flex-1" disabled={Boolean(busy)} on:click={() => decide('deny')}>
            {busy === 'deny' ? 'Cancelling…' : 'Cancel'}
          </Button>
          <Button class="flex-1" disabled={Boolean(busy) || !allowReady} on:click={() => decide('allow')}>
            {busy === 'allow' ? 'Connecting…' : 'Allow'}
          </Button>
        </div>

        <p class="mt-4 text-center text-[12px] text-mute">
          Signed in as {info.email}.
          <button type="button" class="font-medium text-ink underline-offset-2 hover:underline" on:click={() => (switching = true)}>
            Use another account
          </button>
        </p>
      {/if}
    </section>

    <p class="mt-5 text-center text-[12px] text-mute">
      <a class="underline underline-offset-2 hover:text-ink" href={GUIDE} target="_blank" rel="noopener">How AI apps connect to LoginScout</a>
    </p>
  </main>
</div>
