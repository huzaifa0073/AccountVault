<script>
  import { browser } from '$app/environment';
  import { page } from '$app/stores';
  import { getContext, onMount } from 'svelte';
  import Button from '$redesign/components/Button.svelte';
  import EmailSignInForm from '$redesign/components/EmailSignInForm.svelte';
  import LogoMark from '$redesign/components/LogoMark.svelte';
  import { IconCheck, IconKey, IconPencil, IconSearch } from '$redesign/icons.js';

  /** Consent page for AI apps (MCP connector). /oauth/authorize sends people here with ?request=<id>. */
  const { theme } = getContext('rd-theme');

  const LINK_ERRORS = {
    unknown_app: 'This AI app is not registered with LoginScout. Remove the connector in your AI app and add it again.',
    bad_redirect: "This AI app's sign-in link is broken. Remove the connector in your AI app and add it again.",
    bad_request: "This AI app's sign-in request isn't valid. Remove the connector in your AI app and add it again.",
    slow_down: 'Too many sign-in attempts from your network. Wait a few minutes, then try again.'
  };
  const PROVIDER_LABELS = { apple: 'Apple', discord: 'Discord', microsoft: 'Microsoft' };

  let loading = true;
  let error = '';
  let info = null;
  let busy = false;
  let decided = false;
  let extraProviders = [];
  let emailOpen = false;
  /** Signed in, but wants to connect a different LoginScout account. */
  let switching = false;
  /**
   * Allow stays off for a moment after the question appears, so a click meant for
   * another page (a popup opened under the cursor) can't land on it.
   */
  let allowReady = false;
  let allowTimer;
  $: if (info?.signedIn && info.vault === 'ready' && !switching) {
    clearTimeout(allowTimer);
    allowReady = false;
    allowTimer = setTimeout(() => (allowReady = true), 700);
  }

  $: requestId = $page.url.searchParams.get('request') || '';
  $: next = `/connect?request=${encodeURIComponent(requestId)}`;

  async function load() {
    loading = true;
    error = '';
    const linkError = $page.url.searchParams.get('error');
    if (linkError || !requestId) {
      error = LINK_ERRORS[linkError] || 'This sign-in link is missing or broken. Start connecting again from your AI app.';
      loading = false;
      return;
    }
    try {
      const response = await fetch(`/api/connect?request=${encodeURIComponent(requestId)}`, { credentials: 'same-origin' });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not load this request. Try again.');
      info = data;
      switching = false;
    } catch (err) {
      error = err.message;
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    void load();
    fetch('/api/auth/providers')
      .then((response) => (response.ok ? response.json() : { providers: [] }))
      .then((data) => {
        extraProviders = (data?.providers ?? []).filter((id) => PROVIDER_LABELS[id]);
      })
      .catch(() => {});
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
    busy = true;
    error = '';
    try {
      const response = await fetch('/api/connect', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ request: requestId, decision })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.redirect) throw new Error(data.error || 'Something went wrong. Try again.');
      decided = decision === 'allow';
      window.location.assign(data.redirect);
    } catch (err) {
      error = err.message;
      busy = false;
    }
  }

  $: appHost = info?.app?.host || '';
  $: knownApp = Boolean(info?.app?.known);
  // An unrecognized app is named by where it sends you, not by the name it chose for itself.
  $: appName = knownApp ? info?.app?.name || 'AI app' : 'this app';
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
      {:else if !info}
        <h1 class="text-[20px] font-semibold tracking-[-0.02em] text-ink">Can't connect</h1>
        <p class="mt-2 text-[14px] leading-relaxed text-mute">{error}</p>
      {:else if !info.signedIn || switching}
        <h1 class="text-[20px] font-semibold tracking-[-0.02em] text-ink">Sign in to connect {appName}</h1>
        <p class="mt-2 text-[14px] leading-relaxed text-mute">
          Use the account that holds your LoginScout vault. Next you'll choose whether {appName} can use it.
        </p>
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
        <p class="mt-4 text-[12px] leading-relaxed text-mute">
          Username and PIN vaults can't connect to AI apps. Sign in with one of the options above.
        </p>
      {:else if info.vault !== 'ready'}
        <h1 class="text-[20px] font-semibold tracking-[-0.02em] text-ink">Set up your vault first</h1>
        <p class="mt-2 text-[14px] leading-relaxed text-mute">
          {info.vault === 'pin'
            ? `Your vault still uses a PIN. Open LoginScout and finish moving it to ${info.email}, then connect again.`
            : `${info.email} doesn't have a vault yet. Open LoginScout once to create it, then connect again.`}
        </p>
        <div class="mt-5">
          <Button href="/app">Open LoginScout</Button>
        </div>
      {:else}
        <h1 class="text-[20px] font-semibold tracking-[-0.02em] text-ink">
          {knownApp ? `Allow ${appName} to use your vault?` : 'Allow an unrecognized app to use your vault?'}
        </h1>
        {#if knownApp}
          <p class="mt-1.5 text-[13px] text-mute">You'll go back to <span class="font-medium text-ink">{appHost}</span> after this.</p>
        {:else}
          <div
            class="mt-3 rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--color-warn)_45%,var(--color-line))] bg-[color-mix(in_oklab,var(--color-warn)_10%,var(--color-paper))] px-3.5 py-3 text-[13px] leading-relaxed text-ink"
            role="alert"
          >
            It calls itself <span class="font-semibold">"{info.app.name}"</span> and will get your vault at
            <span class="font-semibold">{appHost || 'an unknown address'}</span>. LoginScout doesn't recognize that address.
            Only continue if you started connecting from there yourself.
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

        <p class="mt-5 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] px-3.5 py-3 text-[13px] leading-relaxed text-mute">
          It won't ask you again before reading a password. Only allow AI apps you trust. You can disconnect it any time
          in Settings, under Connected AI apps.
        </p>

        {#if error}
          <p class="mt-4 text-[13px] text-[var(--color-danger)]" role="alert">{error}</p>
        {/if}

        <div class="mt-6 flex gap-2">
          <Button variant="secondary" class="flex-1" disabled={busy} on:click={() => decide('deny')}>Cancel</Button>
          <Button class="flex-1" disabled={busy || !allowReady} on:click={() => decide('allow')}>
            {#if decided}<IconCheck size={16} stroke={2} />{/if}
            {busy ? 'Connecting…' : 'Allow'}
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
  </main>
</div>
