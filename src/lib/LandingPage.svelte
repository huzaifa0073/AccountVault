<script>
  import {
    IconCheck,
    IconCloudLock,
    IconDeviceDesktop,
    IconKey,
    IconLock,
    IconMail,
    IconMenu2,
    IconShieldLock,
    IconX
  } from '@tabler/icons-svelte';

  export let theme = 'light';
  export let onToggleTheme = () => {};
  export let onLogin = () => {};
  export let onSignup = () => {};
  export let onOpenOnboarding = () => {};

  let menuOpen = false;
  let scrolled = false;

  const platforms = [
    { name: 'Steam', logo: '/brands/steam.png', email: 'player@steam…', status: 'Active' },
    { name: 'Fortnite', logo: '/brands/fortnite.png', email: 'epic@priv…', status: 'Active' },
    { name: 'PlayStation', logo: '/brands/playstation.png', email: 'psn@mail…', status: 'Active' },
    { name: 'Xbox', logo: '/brands/xbox.png', email: 'xbox@live…', status: 'Recovery' },
    { name: 'Battle.net', logo: '/brands/battle-net.png', email: 'bnet@mail…', status: 'Active' },
    { name: 'Roblox', logo: '/brands/roblox.png', email: 'rbx@mail…', status: 'Active' }
  ];

  const features = [
    {
      icon: IconShieldLock,
      title: 'Encrypted on this device',
      body: 'Your PIN encrypts the vault in the browser. Secrets never leave plaintext for the server.'
    },
    {
      icon: IconDeviceDesktop,
      title: 'Built for account libraries',
      body: 'Platforms, status, linked emails, recovery codes, and notes organized like a real library.'
    },
    {
      icon: IconMail,
      title: 'Temp mail when you need it',
      body: 'Spin up disposable inboxes for sign-ups and verification codes, then save them to an account.'
    },
    {
      icon: IconCloudLock,
      title: 'Optional encrypted sync',
      body: 'Back up a ciphertext blob to the cloud. Unlock still happens locally with your PIN.'
    }
  ];

  const plans = [
    {
      id: 'free',
      name: 'Free',
      price: '$0',
      period: 'forever',
      blurb: 'Start a private library with everything you need for a handful of accounts.',
      features: ['Up to 5 accounts', 'Local PIN encryption', 'Temp mail inbox', 'Encrypted backups'],
      cta: 'Create free vault',
      featured: false
    },
    {
      id: 'premium',
      name: 'Premium',
      price: '$4.99',
      period: '/month',
      note: 'or $49/year · 3-day free trial',
      blurb: 'Room for a full gaming and services library with encrypted cloud sync.',
      features: [
        'Up to 100 accounts',
        'Encrypted cloud sync',
        'Quick links & reminders',
        'Priority vault features'
      ],
      cta: 'Start with Premium',
      featured: true
    },
    {
      id: 'pro',
      name: 'Pro',
      price: 'Unlimited',
      period: 'accounts',
      blurb: 'For collectors and power users who refuse to prune their library.',
      features: ['Unlimited accounts', 'Everything in Premium', 'Highest allowance', 'Same local encryption'],
      cta: 'Go Pro',
      featured: false
    }
  ];

  function onScroll() {
    scrolled = (window.scrollY || 0) > 12;
  }

  function go(hash) {
    menuOpen = false;
    const el = document.querySelector(hash);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleSignup() {
    menuOpen = false;
    onSignup();
  }

  function handleLogin() {
    menuOpen = false;
    onLogin();
  }
</script>

<svelte:head>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
  <link
    href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=Outfit:wght@600;700;800&display=swap"
    rel="stylesheet"
  />
  <title>Account Vault — Private account library</title>
</svelte:head>

<svelte:window on:scroll={onScroll} />

<div class="lp" data-theme={theme}>
  <div class="lp-atmosphere" aria-hidden="true">
    <span class="lp-glow lp-glow-a"></span>
    <span class="lp-glow lp-glow-b"></span>
    <span class="lp-grid"></span>
  </div>

  <header class="lp-nav" class:scrolled>
    <div class="lp-nav-inner">
      <a class="lp-brand" href="#top" on:click|preventDefault={() => go('#top')}>
        <img class="lp-brand-mark" src="/vault-icon.svg" alt="" width="36" height="36" />
        <span class="lp-brand-text">
          <strong>Account Vault</strong>
          <small>Private account library</small>
        </span>
      </a>

      <nav class="lp-nav-links" aria-label="Primary">
        <a href="#features" on:click|preventDefault={() => go('#features')}>Features</a>
        <a href="#how" on:click|preventDefault={() => go('#how')}>How it works</a>
        <a href="#pricing" on:click|preventDefault={() => go('#pricing')}>Pricing</a>
      </nav>

      <div class="lp-nav-actions">
        <button
          class="theme-toggle auth-theme-toggle lp-theme"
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
        <button class="lp-btn lp-btn-ghost" type="button" on:click={handleLogin}>Log in</button>
        <button class="lp-btn lp-btn-primary" type="button" on:click={handleSignup}>Sign up</button>
        <button
          class="lp-menu-btn"
          type="button"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          on:click={() => (menuOpen = !menuOpen)}
        >
          {#if menuOpen}
            <IconX size={22} stroke={2} />
          {:else}
            <IconMenu2 size={22} stroke={2} />
          {/if}
        </button>
      </div>
    </div>

    {#if menuOpen}
      <div class="lp-mobile-menu">
        <a href="#features" on:click|preventDefault={() => go('#features')}>Features</a>
        <a href="#how" on:click|preventDefault={() => go('#how')}>How it works</a>
        <a href="#pricing" on:click|preventDefault={() => go('#pricing')}>Pricing</a>
        <button class="lp-btn lp-btn-ghost" type="button" on:click={handleLogin}>Log in</button>
        <button class="lp-btn lp-btn-primary" type="button" on:click={handleSignup}>Sign up</button>
      </div>
    {/if}
  </header>

  <main id="top">
    <section class="lp-hero">
      <div class="lp-hero-copy">
        <p class="lp-kicker">
          <IconLock size={15} stroke={2.2} />
          Private by design
        </p>
        <h1 class="lp-brand-hero">Account Vault</h1>
        <p class="lp-headline">Your accounts. Encrypted on this device.</p>
        <p class="lp-lede">
          Store game logins, recovery codes, and notes in a PIN-protected library that never sends your
          secrets to the server in plaintext.
        </p>
        <div class="lp-hero-cta">
          <button class="lp-btn lp-btn-primary lp-btn-lg" type="button" on:click={handleSignup}>
            Create your vault
          </button>
          <button class="lp-btn lp-btn-ghost lp-btn-lg" type="button" on:click={handleLogin}>
            Log in
          </button>
        </div>
        <p class="lp-hero-note">
          Free for 5 accounts ·
          <button class="lp-text-link" type="button" on:click={onOpenOnboarding}>Take the quick tour</button>
        </p>
      </div>

      <div class="lp-hero-visual" aria-hidden="true">
        <div class="lp-mock">
          <div class="lp-mock-chrome">
            <span></span><span></span><span></span>
            <em>library · account vault</em>
          </div>
          <div class="lp-mock-body">
            <aside class="lp-mock-side">
              <strong>Library</strong>
              <small class="on">All accounts</small>
              <small>Favorites</small>
              <small>Temp mail</small>
            </aside>
            <div class="lp-mock-grid">
              {#each platforms as item, i}
                <article class="lp-mock-card" style={`--delay: ${i * 70}ms`}>
                  <img src={item.logo} alt="" width="36" height="36" loading="lazy" />
                  <div>
                    <strong>{item.name}</strong>
                    <span>{item.email}</span>
                  </div>
                  <em class:warn={item.status === 'Recovery'}>{item.status}</em>
                </article>
              {/each}
            </div>
          </div>
        </div>
        <div class="lp-logo-ribbon">
          {#each platforms as item}
            <img src={item.logo} alt={item.name} width="40" height="40" loading="lazy" />
          {/each}
        </div>
      </div>
    </section>

    <section class="lp-section" id="features">
      <div class="lp-section-head">
        <p class="lp-kicker">Why Account Vault</p>
        <h2>A private library for every login you keep.</h2>
        <p>Built for gamers and power users who need more than a password field.</p>
      </div>
      <div class="lp-feature-grid">
        {#each features as feature}
          <article class="lp-feature">
            <span class="lp-feature-icon" aria-hidden="true">
              <svelte:component this={feature.icon} size={22} stroke={1.85} />
            </span>
            <h3>{feature.title}</h3>
            <p>{feature.body}</p>
          </article>
        {/each}
      </div>
    </section>

    <section class="lp-section lp-section-alt" id="how">
      <div class="lp-section-head">
        <p class="lp-kicker">How it works</p>
        <h2>Three steps to a locked library.</h2>
      </div>
      <ol class="lp-steps">
        <li>
          <span>01</span>
          <div>
            <h3>Create a username</h3>
            <p>Pick a vault identity. No email required to start on Free.</p>
          </div>
        </li>
        <li>
          <span>02</span>
          <div>
            <h3>Set a 4-digit PIN</h3>
            <p>Your PIN encrypts the vault in the browser and never leaves the device in plaintext.</p>
          </div>
        </li>
        <li>
          <span>03</span>
          <div>
            <h3>Add accounts</h3>
            <p>Save platforms, credentials, recovery notes, and temp mail in one place.</p>
          </div>
        </li>
      </ol>
    </section>

    <section class="lp-section" id="pricing">
      <div class="lp-section-head">
        <p class="lp-kicker">Pricing</p>
        <h2>Start free. Upgrade when the library grows.</h2>
        <p>Same encryption on every plan. Pay only when you need more room.</p>
      </div>
      <div class="lp-pricing">
        {#each plans as plan}
          <article class="lp-plan" class:featured={plan.featured}>
            {#if plan.featured}
              <p class="lp-plan-badge">Most popular</p>
            {/if}
            <h3>{plan.name}</h3>
            <p class="lp-plan-price">
              <strong>{plan.price}</strong>
              <small>{plan.period}</small>
            </p>
            {#if plan.note}
              <p class="lp-plan-note">{plan.note}</p>
            {/if}
            <p class="lp-plan-blurb">{plan.blurb}</p>
            <ul>
              {#each plan.features as item}
                <li>
                  <IconCheck size={16} stroke={2.4} />
                  {item}
                </li>
              {/each}
            </ul>
            <button
              class="lp-btn"
              class:lp-btn-primary={plan.featured}
              class:lp-btn-ghost={!plan.featured}
              type="button"
              on:click={handleSignup}
            >
              {plan.cta}
            </button>
          </article>
        {/each}
      </div>
    </section>

    <section class="lp-cta-band">
      <div class="lp-cta-band-inner">
        <IconKey size={28} stroke={1.7} />
        <div>
          <h2>Lock your account library today.</h2>
          <p>Create a free vault in under a minute. Upgrade later if you need more than five accounts.</p>
        </div>
        <div class="lp-hero-cta">
          <button class="lp-btn lp-btn-primary lp-btn-lg" type="button" on:click={handleSignup}>
            Sign up free
          </button>
          <button class="lp-btn lp-btn-ghost lp-btn-lg" type="button" on:click={handleLogin}>
            Log in
          </button>
        </div>
      </div>
    </section>
  </main>

  <footer class="lp-footer">
    <div class="lp-footer-inner">
      <div class="lp-footer-brand">
        <img src="/vault-icon.svg" alt="" width="32" height="32" />
        <div>
          <strong>Account Vault</strong>
          <p>PIN-protected account library with local encryption.</p>
        </div>
      </div>
      <div class="lp-footer-cols">
        <div>
          <h4>Product</h4>
          <a href="#features" on:click|preventDefault={() => go('#features')}>Features</a>
          <a href="#pricing" on:click|preventDefault={() => go('#pricing')}>Pricing</a>
          <button type="button" on:click={onOpenOnboarding}>Tour</button>
        </div>
        <div>
          <h4>Account</h4>
          <button type="button" on:click={handleLogin}>Log in</button>
          <button type="button" on:click={handleSignup}>Sign up</button>
        </div>
        <div>
          <h4>Trust</h4>
          <p>Vault ciphertext only. PIN stays on your device.</p>
          <p>Checkout powered by Stripe.</p>
        </div>
      </div>
    </div>
    <div class="lp-footer-bottom">
      <span>© {new Date().getFullYear()} Account Vault</span>
      <span>privatesolution.org</span>
    </div>
  </footer>
</div>

<style>
  .lp {
    --lp-display: 'Outfit', 'Manrope', ui-sans-serif, system-ui, sans-serif;
    --lp-sans: 'Manrope', ui-sans-serif, system-ui, sans-serif;
    --lp-max: 1120px;
    position: relative;
    min-height: 100dvh;
    color: var(--text);
    font-family: var(--lp-sans);
    background: var(--page);
    overflow-x: clip;
  }

  .lp-atmosphere {
    position: fixed;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    overflow: hidden;
  }

  .lp-glow {
    position: absolute;
    border-radius: 50%;
    filter: blur(80px);
    opacity: 0.45;
  }

  .lp-glow-a {
    top: -12%;
    left: -8%;
    width: min(52vw, 520px);
    height: min(52vw, 520px);
    background: color-mix(in srgb, var(--accent) 34%, transparent);
    animation: lp-drift 16s ease-in-out infinite;
  }

  .lp-glow-b {
    top: 8%;
    right: -10%;
    width: min(44vw, 440px);
    height: min(44vw, 440px);
    background: color-mix(in srgb, var(--accent-2) 22%, transparent);
    animation: lp-drift 20s ease-in-out infinite reverse;
  }

  .lp-grid {
    position: absolute;
    inset: 0;
    opacity: 0.28;
    background-image:
      linear-gradient(color-mix(in srgb, var(--border) 70%, transparent) 1px, transparent 1px),
      linear-gradient(90deg, color-mix(in srgb, var(--border) 70%, transparent) 1px, transparent 1px);
    background-size: 64px 64px;
    mask-image: radial-gradient(ellipse 70% 55% at 50% 0%, #000 20%, transparent 75%);
  }

  .lp-nav,
  main,
  .lp-footer {
    position: relative;
    z-index: 1;
  }

  .lp-nav {
    position: sticky;
    top: 0;
    z-index: 40;
    backdrop-filter: blur(16px);
    background: color-mix(in srgb, var(--page) 78%, transparent);
    border-bottom: 1px solid transparent;
    transition:
      border-color 200ms ease,
      background 200ms ease,
      box-shadow 200ms ease;
  }

  .lp-nav.scrolled {
    border-bottom-color: color-mix(in srgb, var(--border) 85%, transparent);
    box-shadow: 0 10px 40px color-mix(in srgb, var(--text) 6%, transparent);
  }

  .lp-nav-inner {
    width: min(var(--lp-max), calc(100% - 32px));
    margin: 0 auto;
    min-height: 72px;
    display: flex;
    align-items: center;
    gap: 20px;
  }

  .lp-brand {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    text-decoration: none;
    color: inherit;
    min-width: 0;
  }

  .lp-brand-mark {
    border-radius: 11px;
    flex: none;
  }

  .lp-brand-text {
    display: grid;
    line-height: 1.15;
  }

  .lp-brand-text strong {
    font-family: var(--lp-display);
    font-size: 1.05rem;
    font-weight: 700;
    letter-spacing: -0.015em;
  }

  .lp-brand-text small {
    color: var(--muted);
    font-size: 0.72rem;
    font-weight: 600;
  }

  .lp-nav-links {
    display: none;
    align-items: center;
    gap: 4px;
    margin-left: auto;
  }

  .lp-nav-links a {
    padding: 10px 12px;
    border-radius: 10px;
    color: var(--muted);
    text-decoration: none;
    font-size: 0.92rem;
    font-weight: 650;
    transition:
      color 160ms ease,
      background 160ms ease;
  }

  .lp-nav-links a:hover {
    color: var(--text);
    background: color-mix(in srgb, var(--panel-soft) 80%, transparent);
  }

  .lp-nav-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
  }

  .lp-nav-links + .lp-nav-actions {
    margin-left: 0;
  }

  .lp-theme {
    transform: scale(0.92);
    transform-origin: center;
  }

  .lp-menu-btn {
    display: inline-grid;
    place-items: center;
    width: 42px;
    height: 42px;
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--panel-strong);
    color: var(--text);
  }

  .lp-mobile-menu {
    display: grid;
    gap: 8px;
    width: min(var(--lp-max), calc(100% - 32px));
    margin: 0 auto 14px;
    padding: 12px;
    border: 1px solid var(--border);
    border-radius: 18px;
    background: var(--panel-strong);
  }

  .lp-mobile-menu a,
  .lp-mobile-menu button {
    min-height: 44px;
  }

  .lp-mobile-menu a {
    display: grid;
    place-items: center;
    text-decoration: none;
    color: var(--text);
    font-weight: 650;
    border-radius: 12px;
  }

  .lp-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 42px;
    padding: 0 16px;
    border-radius: 12px;
    border: 1px solid transparent;
    font-weight: 750;
    font-size: 0.92rem;
    letter-spacing: -0.01em;
    transition:
      transform 160ms ease,
      background 160ms ease,
      border-color 160ms ease,
      box-shadow 160ms ease;
  }

  .lp-btn:hover {
    transform: translateY(-1px);
  }

  .lp-btn:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .lp-btn-primary {
    background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 70%, var(--accent-2)));
    color: #fff;
    box-shadow: 0 10px 28px color-mix(in srgb, var(--accent) 28%, transparent);
  }

  .lp-btn-ghost {
    background: color-mix(in srgb, var(--panel-strong) 88%, transparent);
    border-color: var(--border);
    color: var(--text);
  }

  .lp-btn-lg {
    min-height: 50px;
    padding: 0 22px;
    font-size: 0.98rem;
  }

  .lp-nav-actions .lp-btn-ghost,
  .lp-nav-actions .lp-btn-primary {
    display: none;
  }

  .lp-hero {
    width: min(var(--lp-max), calc(100% - 32px));
    margin: 0 auto;
    padding: 40px 0 72px;
    display: grid;
    gap: 40px;
    align-items: center;
  }

  .lp-kicker {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 14px;
    color: var(--accent);
    font-size: 0.78rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .lp-brand-hero {
    margin: 0;
    font-family: var(--lp-display);
    font-size: clamp(2.6rem, 6.5vw, 4rem);
    font-weight: 700;
    letter-spacing: -0.025em;
    line-height: 1.05;
  }

  .lp-headline {
    margin: 14px 0 0;
    max-width: 22ch;
    font-family: var(--lp-sans);
    font-size: clamp(1.2rem, 2.8vw, 1.55rem);
    font-weight: 650;
    letter-spacing: -0.015em;
    line-height: 1.35;
    color: color-mix(in srgb, var(--text) 88%, var(--muted));
  }

  .lp-lede {
    margin: 16px 0 0;
    max-width: 38ch;
    color: var(--muted);
    font-size: 1.05rem;
    line-height: 1.55;
  }

  .lp-hero-cta {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 28px;
  }

  .lp-hero-note {
    margin: 16px 0 0;
    color: var(--muted);
    font-size: 0.88rem;
  }

  .lp-text-link {
    border: 0;
    padding: 0;
    background: none;
    color: var(--accent);
    font: inherit;
    font-weight: 750;
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .lp-hero-visual {
    position: relative;
    animation: lp-rise 700ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .lp-hero-copy {
    animation: lp-rise 560ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .lp-mock {
    border: 1px solid color-mix(in srgb, var(--border) 90%, transparent);
    border-radius: 22px;
    overflow: hidden;
    background:
      linear-gradient(180deg, color-mix(in srgb, var(--panel-strong) 92%, transparent), var(--panel-soft));
    box-shadow:
      0 30px 80px color-mix(in srgb, var(--text) 12%, transparent),
      inset 0 1px 0 color-mix(in srgb, #fff 12%, transparent);
  }

  .lp-mock-chrome {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 12px 14px;
    border-bottom: 1px solid var(--border);
    background: color-mix(in srgb, var(--panel-strong) 90%, transparent);
  }

  .lp-mock-chrome span {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--muted) 35%, transparent);
  }

  .lp-mock-chrome em {
    margin-left: 8px;
    color: var(--muted);
    font-size: 0.72rem;
    font-style: normal;
    font-weight: 650;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .lp-mock-body {
    display: grid;
    grid-template-columns: 118px minmax(0, 1fr);
    min-height: 320px;
  }

  .lp-mock-side {
    display: grid;
    align-content: start;
    gap: 10px;
    padding: 16px 12px;
    border-right: 1px solid var(--border);
    background: color-mix(in srgb, var(--page-soft) 70%, transparent);
  }

  .lp-mock-side strong {
    font-size: 0.78rem;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .lp-mock-side small {
    color: var(--muted);
    font-size: 0.78rem;
    font-weight: 650;
  }

  .lp-mock-side small.on {
    color: var(--accent);
  }

  .lp-mock-grid {
    display: grid;
    gap: 10px;
    padding: 14px;
  }

  .lp-mock-card {
    display: grid;
    grid-template-columns: 36px minmax(0, 1fr) auto;
    gap: 10px;
    align-items: center;
    padding: 10px 12px;
    border: 1px solid color-mix(in srgb, var(--border) 88%, transparent);
    border-radius: 14px;
    background: color-mix(in srgb, var(--panel-strong) 88%, transparent);
    animation: lp-rise 640ms cubic-bezier(0.22, 1, 0.36, 1) both;
    animation-delay: var(--delay);
  }

  .lp-mock-card img {
    width: 36px;
    height: 36px;
    object-fit: contain;
    border-radius: 10px;
    background: #fff;
  }

  .lp-mock-card strong,
  .lp-mock-card span {
    display: block;
  }

  .lp-mock-card strong {
    font-size: 0.88rem;
    letter-spacing: -0.01em;
  }

  .lp-mock-card span {
    color: var(--muted);
    font-size: 0.72rem;
  }

  .lp-mock-card em {
    font-style: normal;
    font-size: 0.68rem;
    font-weight: 750;
    color: var(--active);
  }

  .lp-mock-card em.warn {
    color: #d97706;
  }

  .lp-logo-ribbon {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
    margin-top: 16px;
  }

  .lp-logo-ribbon img {
    width: 40px;
    height: 40px;
    object-fit: contain;
    padding: 6px;
    border-radius: 12px;
    border: 1px solid color-mix(in srgb, #fff 18%, var(--border));
    background: #fff;
  }

  .lp-section {
    width: min(var(--lp-max), calc(100% - 32px));
    margin: 0 auto;
    padding: 72px 0;
  }

  .lp-section-alt {
    width: 100%;
    padding-left: max(16px, calc((100% - var(--lp-max)) / 2));
    padding-right: max(16px, calc((100% - var(--lp-max)) / 2));
    background: color-mix(in srgb, var(--page-soft) 70%, transparent);
    border-block: 1px solid color-mix(in srgb, var(--border) 70%, transparent);
  }

  .lp-section-alt .lp-section-head,
  .lp-section-alt .lp-steps {
    width: min(var(--lp-max), 100%);
    margin-left: auto;
    margin-right: auto;
  }

  .lp-section-head {
    max-width: 640px;
    margin-bottom: 36px;
  }

  .lp-section-head h2,
  .lp-cta-band h2 {
    margin: 0;
    font-family: var(--lp-display);
    font-size: clamp(1.75rem, 3.6vw, 2.4rem);
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.15;
  }

  .lp-section-head p:last-child {
    margin: 12px 0 0;
    color: var(--muted);
    font-size: 1.02rem;
    line-height: 1.5;
  }

  .lp-feature-grid {
    display: grid;
    gap: 14px;
  }

  .lp-feature {
    padding: 22px 20px;
    border: 1px solid color-mix(in srgb, var(--border) 88%, transparent);
    border-radius: 18px;
    background: color-mix(in srgb, var(--panel-strong) 72%, transparent);
  }

  .lp-feature-icon {
    display: inline-grid;
    place-items: center;
    width: 42px;
    height: 42px;
    margin-bottom: 14px;
    border-radius: 12px;
    color: var(--accent);
    background: color-mix(in srgb, var(--accent) 12%, transparent);
  }

  .lp-feature h3 {
    margin: 0 0 8px;
    font-size: 1.05rem;
    letter-spacing: -0.02em;
  }

  .lp-feature p {
    margin: 0;
    color: var(--muted);
    line-height: 1.5;
    font-size: 0.94rem;
  }

  .lp-steps {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 14px;
  }

  .lp-steps li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 16px;
    align-items: start;
    padding: 20px;
    border-radius: 18px;
    border: 1px solid color-mix(in srgb, var(--border) 80%, transparent);
    background: color-mix(in srgb, var(--panel-strong) 80%, transparent);
  }

  .lp-steps span {
    font-family: var(--lp-display);
    font-size: 1.35rem;
    font-weight: 700;
    color: var(--accent);
    letter-spacing: -0.02em;
  }

  .lp-steps h3 {
    margin: 0 0 6px;
    font-size: 1.05rem;
  }

  .lp-steps p {
    margin: 0;
    color: var(--muted);
    line-height: 1.5;
  }

  .lp-pricing {
    display: grid;
    gap: 14px;
  }

  .lp-plan {
    position: relative;
    display: grid;
    gap: 12px;
    padding: 24px 22px;
    border: 1px solid var(--border);
    border-radius: 22px;
    background: color-mix(in srgb, var(--panel-strong) 86%, transparent);
  }

  .lp-plan.featured {
    border-color: color-mix(in srgb, var(--accent) 45%, var(--border));
    background:
      linear-gradient(
        180deg,
        color-mix(in srgb, var(--accent) 10%, var(--panel-strong)),
        var(--panel-strong)
      );
    box-shadow: 0 18px 50px color-mix(in srgb, var(--accent) 14%, transparent);
  }

  .lp-plan-badge {
    position: absolute;
    top: 14px;
    right: 14px;
    margin: 0;
    padding: 5px 10px;
    border-radius: 999px;
    background: var(--accent);
    color: #fff;
    font-size: 0.7rem;
    font-weight: 800;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .lp-plan h3 {
    margin: 0;
    font-family: var(--lp-display);
    font-size: 1.3rem;
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  .lp-plan-price {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin: 0;
  }

  .lp-plan-price strong {
    font-family: var(--lp-display);
    font-size: 2.1rem;
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  .lp-plan-price small,
  .lp-plan-note,
  .lp-plan-blurb {
    color: var(--muted);
  }

  .lp-plan-note,
  .lp-plan-blurb {
    margin: 0;
    line-height: 1.45;
  }

  .lp-plan ul {
    list-style: none;
    margin: 4px 0 8px;
    padding: 0;
    display: grid;
    gap: 10px;
  }

  .lp-plan li {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    color: var(--text);
    font-size: 0.92rem;
  }

  .lp-plan li :global(svg) {
    flex: none;
    margin-top: 2px;
    color: var(--active);
  }

  .lp-cta-band {
    width: min(var(--lp-max), calc(100% - 32px));
    margin: 0 auto 72px;
  }

  .lp-cta-band-inner {
    display: grid;
    gap: 18px;
    padding: 28px 24px;
    border-radius: 24px;
    border: 1px solid color-mix(in srgb, var(--accent) 28%, var(--border));
    background:
      radial-gradient(circle at 0% 0%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 42%),
      var(--panel-strong);
  }

  .lp-cta-band p {
    margin: 8px 0 0;
    color: var(--muted);
    line-height: 1.5;
  }

  .lp-footer {
    border-top: 1px solid var(--border);
    background: color-mix(in srgb, var(--page-soft) 85%, transparent);
  }

  .lp-footer-inner {
    width: min(var(--lp-max), calc(100% - 32px));
    margin: 0 auto;
    padding: 40px 0 24px;
    display: grid;
    gap: 28px;
  }

  .lp-footer-brand {
    display: flex;
    gap: 12px;
    align-items: flex-start;
  }

  .lp-footer-brand img {
    border-radius: 10px;
  }

  .lp-footer-brand strong {
    font-family: var(--lp-display);
    font-size: 1.05rem;
  }

  .lp-footer-brand p {
    margin: 4px 0 0;
    color: var(--muted);
    font-size: 0.88rem;
    line-height: 1.45;
  }

  .lp-footer-cols {
    display: grid;
    gap: 22px;
  }

  .lp-footer-cols h4 {
    margin: 0 0 10px;
    font-size: 0.78rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--muted);
  }

  .lp-footer-cols a,
  .lp-footer-cols button,
  .lp-footer-cols p {
    display: block;
    margin: 0 0 8px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text);
    text-align: left;
    text-decoration: none;
    font: inherit;
    font-size: 0.92rem;
    font-weight: 600;
  }

  .lp-footer-cols p {
    color: var(--muted);
    font-weight: 500;
    line-height: 1.45;
  }

  .lp-footer-bottom {
    width: min(var(--lp-max), calc(100% - 32px));
    margin: 0 auto;
    padding: 16px 0 28px;
    display: flex;
    flex-wrap: wrap;
    gap: 10px 18px;
    justify-content: space-between;
    border-top: 1px solid color-mix(in srgb, var(--border) 80%, transparent);
    color: var(--muted);
    font-size: 0.82rem;
  }

  @keyframes lp-rise {
    from {
      opacity: 0;
      transform: translateY(14px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes lp-drift {
    0%,
    100% {
      transform: translate3d(0, 0, 0);
    }
    50% {
      transform: translate3d(18px, 24px, 0);
    }
  }

  @media (min-width: 720px) {
    .lp-menu-btn,
    .lp-mobile-menu {
      display: none;
    }

    .lp-nav-links {
      display: flex;
    }

    .lp-nav-actions .lp-btn-ghost,
    .lp-nav-actions .lp-btn-primary {
      display: inline-flex;
    }

    .lp-feature-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .lp-steps {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .lp-steps li {
      grid-template-columns: 1fr;
    }

    .lp-pricing {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      align-items: stretch;
    }

    .lp-footer-cols {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .lp-cta-band-inner {
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
    }

    .lp-cta-band-inner .lp-hero-cta {
      grid-column: 1 / -1;
    }
  }

  @media (min-width: 980px) {
    .lp-hero {
      grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
      gap: 48px;
      min-height: calc(100dvh - 72px);
      padding-top: 28px;
      padding-bottom: 48px;
    }

    .lp-mock-body {
      min-height: 380px;
    }

    .lp-cta-band-inner {
      grid-template-columns: auto minmax(0, 1fr) auto;
    }

    .lp-cta-band-inner .lp-hero-cta {
      grid-column: auto;
      margin-top: 0;
    }

    .lp-footer-inner {
      grid-template-columns: 1.2fr 1.5fr;
    }
  }

  @media (max-width: 560px) {
    .lp-mock-body {
      grid-template-columns: 1fr;
    }

    .lp-mock-side {
      grid-auto-flow: column;
      grid-template-columns: repeat(4, auto);
      border-right: 0;
      border-bottom: 1px solid var(--border);
      overflow-x: auto;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .lp-glow,
    .lp-hero-copy,
    .lp-hero-visual,
    .lp-mock-card,
    .lp-btn {
      animation: none !important;
      transition: none !important;
    }
  }
</style>
