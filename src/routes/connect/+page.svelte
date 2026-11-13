<script>
  import { browser } from '$app/environment';
  import { page } from '$app/stores';
  import { getContext, onDestroy, onMount, tick } from 'svelte';
  import Button from '$redesign/components/Button.svelte';
  import EmailSignInForm from '$redesign/components/EmailSignInForm.svelte';
  import LogoMark from '$redesign/components/LogoMark.svelte';
  import { IconAlertTriangle, IconCheck, IconKey, IconMail, IconPencil, IconSearch } from '$redesign/icons.js';
  import { readFirstTouch } from '$lib/attribution.js';
  import { readReferral } from '$lib/referral.js';
  import { CONNECT_RETURN_KEY, STORAGE_KEY, USERNAME_KEY } from '../../app/constants.js';

  /** Consent page for AI apps (MCP connector). /oauth/authorize sends people here with ?request=<id>. */
  const { theme } = getContext('rd-theme');

  const GUIDE = '/guides/connect-ai-apps';
  const OFFLINE = "Couldn't reach LoginScout. Check your connection and try again.";
  const EXPIRED = 'This sign-in link expired. Start connecting again from your AI app.';
  const LINK_ERRORS = {
    unknown_app: 'This AI app is not registered with LoginScout. Remove the connector in your AI app and add it again.',
    app_unreachable: "LoginScout couldn't reach this AI app's website to check it. Try connecting again in a moment.",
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

  /*
   * Allow stays off until the page has been visible AND focused for a moment, and turns off
   * again whenever focus leaves. Mouse clicks also need real mouse movement over the page first.
   * That stops a click (or the second half of a double-click) meant for a popup that just
   * closed over this page from landing on Allow ("double-clickjacking").
   */
  let allowReady = false;
  let allowHint = '';
  let allowTimer;
  let armedAt = 0;
  let movedSinceArmed = false;
  let lastPointerType = '';
  let wasAllowScreen = false;

  $: requestId = $page.url.searchParams.get('request') || '';
  $: next = `/connect?request=${encodeURIComponent(requestId)}`;
  $: appHost = info?.app?.host || '';
  $: knownApp = Boolean(info?.app?.known);
  // An unrecognized app is named by where it sends you, not by the name it chose for itself.
  $: appName = knownApp ? info?.app?.name || 'AI app' : 'this app';
  $: allowScreen = Boolean(info && !info.answered && !done && info.signedIn && !switching && info.vault !== 'pin');
  $: if (browser && allowScreen !== wasAllowScreen) {
    wasAllowScreen = allowScreen;
    if (allowScreen) arm();
    else disarm();
  }

  function disarm() {
    allowReady = false;
    hintShownAt = 0;
    clearTimeout(allowTimer);
  }

  function arm() {
    disarm();
    if (!allowScreen || document.visibilityState !== 'visible' || !document.hasFocus()) return;
    armedAt = Date.now();
    movedSinceArmed = false;
    allowTimer = setTimeout(() => {
      if (document.hasFocus() && document.visibilityState === 'visible') allowReady = true;
    }, 700);
  }

  function onVisibility() {
    if (document.visibilityState === 'visible') arm();
    else disarm();
  }

  function onPointerMove(event) {
    if (event.pointerType === 'mouse' && (event.movementX || event.movementY) && Date.now() >= armedAt) movedSinceArmed = true;
  }

  function onPointerDown(event) {
    lastPointerType = event.pointerType || '';
  }

  function onKeyDown() {
    movedSinceArmed = true;
  }

  /** Focus each screen's heading as it appears, so keyboard and screen reader users follow along. */
  function focusOnMount(node) {
    if (browser) queueMicrotask(() => node.focus({ preventScroll: true }));
  }

  let emailForm;

  /** Opening the email form moves focus to its first field. A screen that reappears with the form already open keeps focus on its heading. */
  async function openEmailForm() {
    emailOpen = true;
    await tick();
    emailForm?.querySelector('input')?.focus();
  }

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

  function friendly(err) {
    return err instanceof TypeError ? OFFLINE : err?.message || 'Something went wrong. Try again.';
  }

  async function load() {
    error = '';
    loading = true;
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
        fatal = data.error || EXPIRED;
        return;
      }
      if (!response.ok) throw new Error(data.error || 'Could not load this request. Try again.');
      info = data;
      switching = false;
    } catch (err) {
      error = friendly(err);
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

    window.addEventListener('focus', arm);
    window.addEventListener('blur', disarm);
    window.addEventListener('pageshow', arm);
    window.addEventListener('pagehide', disarm);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('pointermove', onPointerMove, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('focus', arm);
      window.removeEventListener('blur', disarm);
      window.removeEventListener('pageshow', arm);
      window.removeEventListener('pagehide', disarm);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('pointermove', onPointerMove, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  });

  onDestroy(() => {
    clearTimeout(allowTimer);
    clearTimeout(fallbackTimer);
  });

  function signInWith(provider) {
    window.location.assign(`/api/auth/${encodeURIComponent(provider)}/start?next=${encodeURIComponent(next)}`);
  }

  async function passwordAuth(action, payload) {
    let response;
    try {
      response = await fetch('/api/auth/password', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, ...payload })
      });
    } catch {
      throw new Error(OFFLINE);
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Email sign-in failed. Try again.');
    return data;
  }

  let hintShownAt = 0;

  /** Is this click on Allow really the person's? See the note on allowReady above. */
  function allowClickIsReal(event) {
    if (!allowReady || !document.hasFocus()) return false;
    if (event?.detail > 1) return false; // the second click of a double-click
    const byPointer = event ? event.detail > 0 : false; // detail 0: keyboard
    if (byPointer && lastPointerType !== 'touch' && lastPointerType !== 'pen' && !movedSinceArmed) {
      // A deliberate second click after the hint is fine (some remote desktops report no movement).
      if (hintShownAt && Date.now() - hintShownAt > 1000) return true;
      allowHint = 'Move your mouse, then click Allow.';
      hintShownAt = Date.now();
      return false;
    }
    return true;
  }

  async function decide(decision, event) {
    if (busy) return;
    if (decision === 'allow' && !allowClickIsReal(event)) return;
    // The button is disabled while busy, which drops focus; it goes back there after an error.
    const trigger = document.activeElement;
    busy = decision;
    error = '';
    allowHint = '';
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
        signInError = 'Your sign-in ended. Sign in again to finish connecting.';
        await load();
        return;
      }
      if (response.status === 404) {
        info = null;
        fatal = data.error || EXPIRED;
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
      error = friendly(err);
      busy = '';
      await tick();
      // Only if focus was lost (the button was disabled while busy), never away from where the person moved it.
      const current = document.activeElement;
      if (trigger instanceof HTMLElement && trigger.isConnected && (!current || current === document.body)) trigger.focus();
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
        <p class="text-[14px] text-mute" role="status">Loading…</p>
      {:else if fatal}
        <h1 tabindex="-1" use:focusOnMount class="text-[20px] font-semibold tracking-[-0.02em] text-ink outline-none">Can't connect</h1>
        <p class="mt-2 text-[14px] leading-relaxed text-mute">{fatal}</p>
      {:else if !info}
        <h1 tabindex="-1" use:focusOnMount class="text-[20px] font-semibold tracking-[-0.02em] text-ink outline-none">
          Couldn't load this request
        </h1>
        <p class="mt-2 text-[14px] leading-relaxed text-mute" role="alert">{error}</p>
        <div class="mt-5"><Button variant="secondary" on:click={load}>Try again</Button></div>
      {:else if done}
        {#if done.decision === 'allow'}
          <h1 tabindex="-1" use:focusOnMount class="flex items-center gap-2 text-[20px] font-semibold tracking-[-0.02em] text-ink outline-none">
            <IconCheck size={20} stroke={2.2} class="text-[var(--color-ok)]" /> Connected
          </h1>
          <p class="mt-2 text-[14px] leading-relaxed text-mute" role="status">Taking you back to {appName}…</p>
        {:else}
          <h1 tabindex="-1" use:focusOnMount class="text-[20px] font-semibold tracking-[-0.02em] text-ink outline-none">Not connected</h1>
          <p class="mt-2 text-[14px] leading-relaxed text-mute" role="status">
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
        <h1 tabindex="-1" use:focusOnMount class="text-[20px] font-semibold tracking-[-0.02em] text-ink outline-none">
          {info.answered === 'allow' ? 'Already connected' : 'Already answered'}
        </h1>
        <p class="mt-2 text-[14px] leading-relaxed text-mute">
          {info.answered === 'allow'
            ? `You already allowed ${appName}. You can close this tab and go back to it.`
            : 'You already said no to this request. You can close this tab.'}
        </p>
      {:else if !info.signedIn || switching}
        <h1 tabindex="-1" use:focusOnMount class="text-[20px] font-semibold tracking-[-0.02em] text-ink outline-none">
          Sign in to connect {appName}
        </h1>
        <p class="mt-2 text-[14px] leading-relaxed text-mute">
          Use the LoginScout account you want {appName} to use. Next you'll choose whether to allow it. New to LoginScout?
          Sign in with any option below. Your free vault is made when you click Allow.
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
            <div class="mt-2" bind:this={emailForm}>
              <EmailSignInForm
                compact
                onSignIn={async ({ email, password }) => {
                  await passwordAuth('login', { email, password });
                  signInError = '';
                  await load();
                }}
                onSendCode={(email) => passwordAuth('code', { email })}
                onVerify={async ({ email, code, password }) => {
                  await passwordAuth('verify', { email, code, password });
                  signInError = '';
                  await load();
                }}
              />
            </div>
          {:else}
            <Button variant="ghost" block on:click={openEmailForm}>Use email and password</Button>
          {/if}
        </div>
        {#if pinOnDevice}
          <p class="mt-4 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] px-3.5 py-3 text-[12px] leading-relaxed text-mute">
            This device has a username + PIN vault. AI apps can't use a PIN vault, and it stays separate from the vault you
            sign in to here. Add the logins you want the AI app to use to your signed-in vault.
          </p>
        {/if}
        <div class="mt-4 grid gap-2">
          {#if switching}
            <Button variant="ghost" block on:click={() => (switching = false)}>Back to {info.email}</Button>
          {/if}
          <Button variant="ghost" block disabled={Boolean(busy)} on:click={() => decide('deny')}>
            {busy === 'deny' ? 'Cancelling…' : 'Cancel, don’t connect'}
          </Button>
        </div>
      {:else if info.vault === 'pin'}
        <h1 tabindex="-1" use:focusOnMount class="text-[20px] font-semibold tracking-[-0.02em] text-ink outline-none">
          Finish setting up your vault
        </h1>
        <p class="mt-2 text-[14px] leading-relaxed text-mute">
          Your vault for {info.email} still uses an old PIN. Open LoginScout, enter your PIN once to move it to your sign-in, and
          you'll come straight back here.
        </p>
        {#if error}
          <p class="mt-4 text-[13px] text-[var(--color-danger)]" role="alert">{error}</p>
        {/if}
        <div class="mt-5 grid gap-2">
          <Button block on:click={finishInLoginScout}>Open LoginScout</Button>
          <Button variant="ghost" block on:click={() => (switching = true)}>Use another account</Button>
          <Button variant="ghost" block disabled={Boolean(busy)} on:click={() => decide('deny')}>
            {busy === 'deny' ? 'Cancelling…' : 'Cancel, don’t connect'}
          </Button>
        </div>
      {:else}
        <h1 tabindex="-1" use:focusOnMount class="text-[20px] font-semibold tracking-[-0.02em] text-ink outline-none">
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

        {#if signInError}
          <p class="mt-4 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] px-3.5 py-2.5 text-[13px] text-ink" role="alert">
            {signInError} You're still signed in as {info.email}.
          </p>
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
          <li class="flex gap-3">
            <span class="mt-0.5 text-mute"><IconMail size={17} stroke={1.8} /></span>
            <span>Read your temporary inboxes, to pick up verification codes</span>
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
          <Button class="flex-1" disabled={Boolean(busy) || !allowReady} onclick={(event) => decide('allow', event)}>
            {busy === 'allow' ? 'Connecting…' : 'Allow'}
          </Button>
        </div>
        <!-- Below the buttons, with its line always there, so Allow never moves out from under the pointer. -->
        <p class="mt-2 min-h-5 text-center text-[13px] leading-5 text-ink" role="status">{allowHint}</p>

        <p class="mt-2 text-center text-[12px] text-mute">
          Signed in as {info.email}.
          <button
            type="button"
            class="font-medium text-ink underline-offset-2 hover:underline"
            on:click={() => {
              signInError = '';
              switching = true;
            }}
          >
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
