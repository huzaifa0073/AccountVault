<script>
  import { onMount } from 'svelte';
  import { ensureMarketingAuth, heroAuthButtons, marketingAuth } from '$lib/auth-session.js';
  import Button from '../components/Button.svelte';
  import DesktopFrame from '../components/DesktopFrame.svelte';
  import HeroMascot from '../components/HeroMascot.svelte';
  import LandingFooter from '../components/LandingFooter.svelte';
  import LandingHeader from '../components/LandingHeader.svelte';
  import PlatformMarquee from '../components/PlatformMarquee.svelte';
  import ProductMedia from '../components/ProductMedia.svelte';
  import ProductShowcase from '../components/ProductShowcase.svelte';
  import { demoPlans } from '../demo-data.js';
  import { showcaseFeatures, trustedPlatforms } from '../landing-content.js';
  import { reveal } from '../reveal.js';
  import { homeFaqs } from '../seo-pages.js';
  import {
    IconArrowRight,
    IconCheck,
    IconChevronDown,
    IconKey,
    IconLock,
    IconSearch,
    IconShieldLock,
    IconSparkles
  } from '../icons.js';

  let showcaseId = 'library';
  let activeStep = 0;
  let openFaq = 0;

  $: auth = $marketingAuth;
  $: heroButtons = heroAuthButtons(auth.authenticated);
  $: authPending = !auth.resolved && !auth.authenticated;

  onMount(() => {
    void ensureMarketingAuth();
  });

  const platformLogos = trustedPlatforms.slice(0, 16);
  const valueProps = [
    { icon: IconShieldLock, title: 'Private by design', body: 'Your vault unlocks on the device in front of you.' },
    { icon: IconSearch, title: 'Find it faster', body: 'Find any alt in seconds. Search by platform, email, tag, or note across Steam, Epic, Roblox, and the rest.' },
    { icon: IconKey, title: 'Keep the whole picture', body: 'Logins, recovery notes, links, and status stay connected.' },
    { icon: IconSparkles, title: 'Make it yours', body: 'Adjust the appearance so your vault feels familiar.' }
  ];

  /** Claims mirror /security. Keep them in sync; no certifications we cannot link. */
  const securityPoints = [
    {
      icon: IconLock,
      title: 'Encrypted before it is stored',
      body: 'Logins, notes, and authenticator secrets are encrypted in your browser first. We cannot read a PIN-protected vault.'
    },
    {
      icon: IconKey,
      title: 'Your PIN never leaves the browser',
      body: 'Username and PIN vaults unlock on your device. There is no PIN-reset email for someone else to intercept.'
    },
    {
      icon: IconShieldLock,
      title: 'Synced vaults stay encrypted',
      body: 'Premium cloud sync stores the encrypted vault, never a readable list of your accounts.'
    },
    {
      icon: IconCheck,
      title: 'Honest about the trade-offs',
      body: 'Google sign-in is a convenience mode, not zero-knowledge. Choose a PIN vault for the strictest setup. No fake badges.'
    }
  ];

  const steps = [
    {
      title: 'Create a private library',
      body: 'Start with a free vault and choose the accounts that matter most.',
      featureId: 'library'
    },
    {
      title: 'Save the details around each login',
      body: 'Keep recovery context, notes, and linked profiles beside the credentials.',
      featureId: 'notes'
    },
    {
      title: 'Return to the right account quickly',
      body: 'Use search, favorites, and authenticators when you need access again.',
      featureId: 'mfa'
    }
  ];

  /** Every link here is an internal link seo-check expects on the homepage. */
  const resourceGroups = [
    {
      title: 'Compare',
      links: [
        { href: '/compare/loginscout-vs-bitwarden', label: 'LoginScout vs Bitwarden' },
        { href: '/compare/loginscout-vs-1password', label: 'LoginScout vs 1Password' },
        { href: '/compare/loginscout-vs-proton-pass', label: 'LoginScout vs Proton Pass' },
        { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' }
      ]
    },
    {
      title: 'Temp mail and SMS',
      links: [
        { href: '/temporary-email', label: 'Permanent temp mail' },
        { href: '/free-temp-mail', label: 'Free temp mail (no signup)' },
        { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
        { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' }
      ]
    },
    {
      title: 'Game account guides',
      links: [
        { href: '/how-to-make-a-gta-6-account', label: 'How to make a GTA 6 account' },
        { href: '/can-you-get-gta-6-for-free', label: 'Can you get GTA 6 for free?' },
        { href: '/how-to-make-a-battlefield-6-account', label: 'How to make a Battlefield 6 account' },
        { href: '/how-to-make-a-valorant-account', label: 'How to make a Valorant account' }
      ]
    },
    {
      title: 'Account help',
      links: [
        { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' },
        { href: '/how-to-recover-a-hacked-epic-games-account', label: 'Recover a hacked Fortnite account' },
        { href: '/help', label: 'Help center' }
      ]
    }
  ];

  const faqs = homeFaqs;
  const landingReveal = { threshold: 0.14, rootMargin: '0px' };

  function focusShowcase(id) {
    showcaseId = id;
    document.getElementById('product-demo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function selectStep(index) {
    activeStep = index;
    showcaseId = steps[index].featureId;
  }

  function openFaqAt(index) {
    openFaq = openFaq === index ? -1 : index;
  }
</script>

<div class="lp-root min-h-[100dvh] overflow-x-clip bg-[var(--color-paper)] text-ink">
  <LandingHeader />

  <main>
    <section class="hero-section relative overflow-hidden">
      <div class="hero-wash pointer-events-none absolute inset-0" aria-hidden="true"></div>
      <div class="hero-layout relative mx-auto grid max-w-6xl items-center gap-8 px-5 pb-10 pt-14 md:px-8 lg:px-10 md:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)] md:pb-12 md:pt-16 lg:gap-12">
        <div class="lp-reveal is-visible max-w-xl">
          <h1 class="hero-heading">
            <span class="hero-brand">LoginScout</span>
            <span class="hero-tagline">Private vault for gaming logins</span>
          </h1>
          <p class="mt-6 max-w-lg text-[17px] leading-relaxed text-mute md:text-[19px]">
            The gaming password manager for every alt. Keep each Steam, Epic, Roblox, and Riot login with its 2FA codes and recovery notes, all in one library encrypted on your device.
          </p>
          <div class="mt-8 flex min-h-12 flex-wrap items-center gap-3" class:auth-ctas-pending={authPending} aria-hidden={authPending}>
            {#each heroButtons as cta (cta.label)}
              <Button size="lg" variant={cta.variant} href={cta.href}>{cta.label}</Button>
            {/each}
          </div>
          {#if auth.resolved && !auth.authenticated}
            <ul class="hero-assurances" aria-label="What you get">
              <li><IconCheck size={15} stroke={2.2} aria-hidden="true" />Free forever for 5 accounts</li>
              <li><IconCheck size={15} stroke={2.2} aria-hidden="true" />No card required</li>
              <li><IconLock size={15} stroke={2} aria-hidden="true" />Encrypted in your browser</li>
            </ul>
          {/if}
        </div>

        <div class="lp-reveal hero-mascot is-visible" style="--reveal-delay: 100ms">
          <HeroMascot />
        </div>
      </div>
    </section>

    <section id="trusted" class="border-y border-[var(--color-line)] bg-[var(--color-paper-2)] py-9 md:py-11">
      <div class="mx-auto max-w-6xl px-5">
        <p class="mb-6 text-center text-[12px] font-semibold uppercase tracking-[0.12em] text-mute">
          Built for the platforms already in your library
        </p>
        <PlatformMarquee platforms={platformLogos} />
      </div>
    </section>

    <section class="value-section py-16 md:py-24">
      <div class="mx-auto max-w-6xl px-5">
        <div class="lp-reveal max-w-2xl" use:reveal={landingReveal}>
          <h2 class="text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[1] tracking-[-0.055em] text-ink">
            Everything around a login, finally together.
          </h2>
        </div>
        <div class="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {#each valueProps as item}
            <article class="lp-reveal border-t border-[var(--color-line)] pt-5" use:reveal={landingReveal}>
              <span class="lp-icon-chip"><svelte:component this={item.icon} size={19} stroke={1.8} /></span>
              <h3 class="mt-4 text-[16px] font-semibold tracking-[-0.025em] text-ink">{item.title}</h3>
              <p class="mt-2 text-[14px] leading-relaxed text-mute">{item.body}</p>
            </article>
          {/each}
        </div>
      </div>
    </section>

    <section id="security" class="border-t border-[var(--color-line)] py-16 md:py-20">
      <div class="mx-auto grid max-w-6xl gap-10 px-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div class="lp-reveal" use:reveal={landingReveal}>
          <p class="eyebrow">Security</p>
          <h2 class="mt-3 text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.055em] text-ink">
            Locked on your device. Not readable by us.
          </h2>
          <p class="mt-4 max-w-md text-[15px] leading-relaxed text-mute">
            Gaming accounts get stolen through reused passwords and fake login pages. LoginScout keeps each login encrypted, so a
            leak somewhere else doesn’t hand over your library.
          </p>
          <div class="mt-6 flex flex-col gap-2">
            <a href="/security" class="lp-text-link">How LoginScout security works</a>
            <a href="/blog/local-encryption-basics" class="lp-text-link">What “encrypted on this device” means</a>
          </div>
        </div>
        <ul class="grid gap-4 sm:grid-cols-2">
          {#each securityPoints as point}
            <li class="lp-reveal security-card" use:reveal={landingReveal}>
              <span class="lp-icon-chip"><svelte:component this={point.icon} size={19} stroke={1.8} /></span>
              <h3 class="mt-4 text-[16px] font-semibold tracking-[-0.025em] text-ink">{point.title}</h3>
              <p class="mt-2 text-[14px] leading-relaxed text-mute">{point.body}</p>
            </li>
          {/each}
        </ul>
      </div>
    </section>

    <section id="product" class="border-y border-[var(--color-line)] bg-[var(--color-paper-2)] py-16 md:py-24">
      <div class="mx-auto max-w-6xl px-5">
        <div class="product-intro lp-reveal" use:reveal={landingReveal}>
          <p class="eyebrow">Inside LoginScout</p>
          <h2>A gaming password manager that keeps the rest of the login too.</h2>
          <p>Keep the account, its recovery path, and the small details that make it usable in one calm library.</p>
        </div>

        <article class="product-chapter mt-11 md:mt-14">
          <div class="lp-reveal" use:reveal={landingReveal}>
            <DesktopFrame title="LoginScout" url="loginscout.com/app" contentClass="aspect-video">
              <ProductMedia
                poster="/product-previews/library.webp?v=20260824"
                motion="/product-previews/library-animated.webp?v=20260824"
                alt="LoginScout library showing a saved gaming account"
                imageClass="absolute inset-0 h-full w-full bg-[var(--color-paper-2)] object-contain object-top md:object-cover"
                loading="lazy"
              />
            </DesktopFrame>
          </div>

          <div class="product-copy lp-reveal" use:reveal={landingReveal}>
            <IconSearch size={22} stroke={1.75} />
            <h3>Find the right login in seconds, not screenshots.</h3>
            <p>Search by platform, status, email, or note. Open one account and see the credentials, linked profiles, and recovery context together.</p>
            <button type="button" class="lp-text-link mt-5" on:click={() => focusShowcase('library')}>Explore the library</button>
          </div>
        </article>

        <article class="product-chapter product-chapter-reverse mt-12 border-t border-[var(--color-line)] pt-12 md:mt-16 md:pt-16">
          <div class="product-copy lp-reveal" use:reveal={landingReveal}>
            <IconShieldLock size={22} stroke={1.75} />
            <h3>Codes and recovery details stay close to the account they unlock.</h3>
            <p>Bring your authenticator secrets into the vault, keep recovery notes beside them, and use a private inbox when a sign-up needs one.</p>
            <button type="button" class="lp-text-link mt-5" on:click={() => focusShowcase('mfa')}>See the security tools</button>
          </div>

          <div class="lp-reveal" use:reveal={landingReveal}>
            <DesktopFrame title="LoginScout" url="loginscout.com/app/mfa" contentClass="aspect-video">
              <ProductMedia
                poster="/product-previews/mfa.webp?v=20260824"
                motion="/product-previews/mfa-animated.webp?v=20260824"
                alt="LoginScout authenticator setup screen"
                imageClass="absolute inset-0 h-full w-full bg-[var(--color-paper-2)] object-contain object-top md:object-cover"
                loading="lazy"
              />
            </DesktopFrame>
          </div>
        </article>
      </div>
    </section>

    <section id="how-it-works" class="py-16 md:py-24">
      <div class="mx-auto max-w-6xl px-5">
        <div class="lp-reveal max-w-2xl" use:reveal={landingReveal}>
          <p class="eyebrow">How it works</p>
          <h2 class="mt-4 text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[1] tracking-[-0.055em] text-ink">Set it up once. Stop searching for it later.</h2>
        </div>

        <div class="mt-10 grid gap-8 lg:grid-cols-[minmax(280px,0.72fr)_minmax(0,1.28fr)] lg:gap-12">
          <div class="grid gap-2 self-start">
            {#each steps as step, index}
              <button
                type="button"
                class:how-step-active={activeStep === index}
                class="how-step text-left"
                aria-pressed={activeStep === index}
                on:click={() => selectStep(index)}
              >
                <span class="how-step-number">0{index + 1}</span>
                <span>
                  <strong>{step.title}</strong>
                  <span>{step.body}</span>
                </span>
              </button>
            {/each}
          </div>

          <div id="product-demo" class="lp-reveal" use:reveal={landingReveal}>
            <ProductShowcase bind:activeId={showcaseId} />
          </div>
        </div>
      </div>
    </section>

    <section id="pricing" class="border-y border-[var(--color-line)] bg-[var(--color-paper-2)] py-16 md:py-24">
      <div class="mx-auto max-w-6xl px-5">
        <div class="lp-reveal max-w-2xl" use:reveal={landingReveal}>
          <p class="eyebrow">Plans</p>
          <h2 class="mt-4 text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[1] tracking-[-0.055em] text-ink">A free start. More room when your library grows.</h2>
          <p class="mt-4 text-[16px] leading-relaxed text-mute">Create the vault first. Upgrade only when you want the extra space and connected features.</p>
        </div>

        <div class="mt-10 grid gap-4 md:grid-cols-2">
          {#each demoPlans as plan}
            <article class:pricing-featured={plan.featured} class="lp-reveal pricing-card rounded-[16px] border border-[var(--color-line)] bg-[var(--color-paper)] p-6 md:p-8" use:reveal={landingReveal}>
              <div class="flex items-start justify-between gap-4">
                <div>
                  <h3 class="text-[21px] font-semibold tracking-[-0.035em] text-ink">{plan.name}</h3>
                  <p class="mt-3 text-[36px] font-semibold leading-none tracking-[-0.055em] text-ink">
                    {plan.price}<span class="ml-1 text-[15px] font-medium tracking-[-0.02em] text-mute">{plan.period}</span>
                  </p>
                </div>
                {#if plan.featured}
                  <span class="rounded-full border border-[color-mix(in_oklab,var(--color-accent)_42%,var(--color-line))] bg-[color-mix(in_oklab,var(--color-accent)_13%,var(--color-paper))] px-3 py-1 text-[11px] font-semibold text-ink">Best for larger libraries</span>
                {/if}
              </div>
              <p class="mt-4 text-[14px] leading-relaxed text-mute">
                {plan.featured ? 'More room and connected tools for a library that keeps growing.' : 'A secure place to start with the accounts you use most.'}
              </p>
              {#if plan.note}
                <p class="mt-3 text-[12px] font-medium text-mute">{plan.note}</p>
              {/if}
              <ul class="mt-7 grid gap-3" aria-label="{plan.name} plan includes">
                {#each plan.features as item}
                  <li class="flex items-start gap-2.5 text-[14px] text-ink">
                    <IconCheck size={17} stroke={2.1} class="mt-0.5 shrink-0 text-ok" />
                    <span>{item}</span>
                  </li>
                {/each}
              </ul>
              <div class="mt-8">
                <Button href="/signup" variant={plan.featured ? 'primary' : 'secondary'} block>
                  {plan.featured ? 'Create vault for Premium' : 'Start free'}
                </Button>
              </div>
            </article>
          {/each}
        </div>
      </div>
    </section>

    <section id="faq" class="py-16 md:py-24">
      <div class="mx-auto grid max-w-6xl gap-10 px-5 lg:grid-cols-[minmax(230px,0.6fr)_minmax(0,1fr)] lg:gap-16">
        <div class="lp-reveal" use:reveal={landingReveal}>
          <h2 class="text-[clamp(2rem,4vw,3.1rem)] font-semibold leading-[1] tracking-[-0.055em] text-ink">Questions before you begin.</h2>
          <p class="mt-4 max-w-sm text-[15px] leading-relaxed text-mute">If you need a deeper answer, the help center and product guides are ready when you are.</p>
          <div class="mt-6 flex flex-col gap-2">
            <a href="/help" class="lp-text-link">Visit the help center</a>
          </div>
        </div>

        <div class="lp-reveal border-t border-[var(--color-line)]" use:reveal={landingReveal}>
          {#each faqs as faq, index}
            <div class="border-b border-[var(--color-line)]">
              <button type="button" class="flex w-full items-center justify-between gap-5 py-5 text-left text-[16px] font-semibold tracking-[-0.025em] text-ink focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-focus)]" aria-expanded={openFaq === index} aria-controls="faq-panel-{index}" on:click={() => openFaqAt(index)}>
                <span>{faq.question}</span>
                <IconChevronDown size={19} stroke={1.8} class="shrink-0 text-mute transition-transform duration-200 {openFaq === index ? 'rotate-180' : ''}" />
              </button>
              <div
                id="faq-panel-{index}"
                class="faq-answer pb-5 text-[14px] leading-relaxed text-mute"
                class:faq-answer-open={openFaq === index}
                hidden={openFaq !== index}
              >
                {faq.answer}
                {#if faq.href}
                  <a href={faq.href} class="lp-text-link mt-2 inline-block">{faq.hrefLabel || 'Read more'}</a>
                {/if}
              </div>
            </div>
          {/each}
        </div>
      </div>
    </section>

    <section id="guides" class="border-t border-[var(--color-line)] py-14 md:py-16">
      <div class="mx-auto max-w-6xl px-5">
        <div class="lp-reveal flex flex-wrap items-end justify-between gap-x-8 gap-y-3" use:reveal={landingReveal}>
          <div>
            <p class="eyebrow">Guides and comparisons</p>
            <h2 class="mt-3 text-[clamp(1.6rem,2.6vw,2.1rem)] font-semibold leading-[1.05] tracking-[-0.05em] text-ink">Read up before you set up.</h2>
          </div>
          <a href="/guides" class="lp-text-link">All game guides</a>
        </div>
        <div class="mt-9 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
          {#each resourceGroups as group}
            <nav class="lp-reveal" aria-label={group.title} use:reveal={landingReveal}>
              <h3 class="resource-title">{group.title}</h3>
              <ul class="mt-3 grid gap-0.5">
                {#each group.links as link}
                  <li>
                    <a href={link.href} class="resource-link">
                      <span>{link.label}</span>
                      <IconArrowRight size={15} stroke={1.9} aria-hidden="true" />
                    </a>
                  </li>
                {/each}
              </ul>
            </nav>
          {/each}
        </div>
      </div>
    </section>

    <section class="closing-section pb-16 pt-2 md:pb-24">
      <div class="mx-auto max-w-6xl px-5">
        <div class="lp-reveal closing-panel overflow-hidden rounded-[18px] border border-[var(--color-line)]" use:reveal={landingReveal}>
          <div class="grid items-center lg:grid-cols-[minmax(0,0.92fr)_minmax(340px,1.08fr)]">
            <div class="p-8 md:p-12">
              <p class="eyebrow">Your vault, ready when you are</p>
              <h2 class="mt-4 max-w-xl text-[clamp(2.15rem,4.6vw,3.8rem)] font-semibold leading-[0.98] tracking-[-0.06em] text-ink">Give every account a place you will actually remember.</h2>
              <p class="mt-5 max-w-lg text-[16px] leading-relaxed text-mute">Create a free LoginScout vault, bring your own account details, and keep the context that makes them useful.</p>
              <div class="mt-8">
                <Button size="lg" href="/signup">Create free vault</Button>
              </div>
            </div>
            <div class="closing-visual min-h-[280px] overflow-hidden border-t border-[var(--color-line)] lg:border-l lg:border-t-0">
              <img
                src="/product-previews/library.webp?v=20260824"
                alt="LoginScout account library"
                width="1440"
                height="910"
                class="h-full min-h-[280px] w-full object-cover object-left-top"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>

  <LandingFooter />
</div>

<style>
  .lp-root {
    --lp-surface-raised: var(--color-paper);
    --lp-surface-soft: var(--color-paper-2);
    --lp-surface-tint: var(--color-paper-3);
    --lp-shadow-sm: 0 8px 24px color-mix(in oklab, var(--color-ink) 8%, transparent);
    --lp-shadow-md: 0 18px 48px color-mix(in oklab, var(--color-ink) 13%, transparent);
    --lp-shadow-lg: 0 28px 80px color-mix(in oklab, var(--color-ink) 18%, transparent);
    --lp-frame-shadow: var(--lp-shadow-lg);
    background: var(--color-paper);
    transition: background-color 200ms ease, color 200ms ease;
  }

  .auth-ctas-pending {
    visibility: hidden;
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .lp-root {
    --color-ink: #122018;
    --color-ink-2: #26372d;
    --color-mute: #58675d;
    --color-mute-2: #79867e;
    --color-line: #cdd8d1;
    --color-line-2: #dfe7e2;
    --color-paper: #f6f8f6;
    --color-paper-2: #edf2ee;
    --color-paper-3: #e3ebe5;
    --color-accent: #2fa844;
    --color-focus: #197a2d;
    --color-ok: #258b39;
    --color-logo-tile: #fafcfb;
    --color-cta: #238638;
    --color-cta-fg: #f8fbf8;
    --color-cta-hover: #1b742f;
    --color-cta-ring: color-mix(in oklab, #238638 34%, transparent);
    --lp-surface-raised: #fbfdfb;
    --lp-surface-soft: #edf2ee;
    --lp-surface-tint: #e4ece6;
    --lp-shadow-sm: 0 8px 22px rgba(35, 58, 43, 0.07), 0 1px 2px rgba(35, 58, 43, 0.06);
    --lp-shadow-md: 0 18px 46px rgba(35, 58, 43, 0.10), 0 2px 6px rgba(35, 58, 43, 0.05);
    --lp-shadow-lg: 0 30px 74px rgba(31, 51, 38, 0.14), 0 4px 12px rgba(31, 51, 38, 0.06);
    --lp-frame-shadow: 0 26px 64px rgba(29, 48, 35, 0.16), 0 2px 8px rgba(29, 48, 35, 0.08);
    color-scheme: light;
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .lp-root :global(.rd-btn-primary) {
    box-shadow: 0 8px 20px rgba(35, 134, 56, 0.19), inset 0 1px rgba(255, 255, 255, 0.22);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .lp-root :global(.rd-btn-primary:hover) {
    box-shadow: 0 10px 24px rgba(35, 134, 56, 0.23), inset 0 1px rgba(255, 255, 255, 0.2);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .lp-root :global(.rd-btn-secondary) {
    background: var(--lp-surface-raised);
    box-shadow: 0 1px 2px rgba(35, 58, 43, 0.05);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .lp-root :global(.rd-btn-secondary:hover) {
    background: #edf2ee;
    border-color: #bfcfc4;
  }

  .hero-heading {
    margin: 0;
    color: var(--color-ink);
  }

  .hero-brand {
    display: block;
    font-size: clamp(3.6rem, 9.3vw, 7.25rem);
    font-weight: 600;
    line-height: 0.88;
    letter-spacing: -0.075em;
  }

  .hero-tagline {
    display: block;
    margin-top: 0.42em;
    max-width: 14.5em;
    font-size: clamp(1.35rem, 2.9vw, 2.05rem);
    font-weight: 600;
    line-height: 1.12;
    letter-spacing: -0.048em;
    color: var(--color-ink-2);
  }

  .hero-assurances {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    margin-top: 18px;
    color: var(--color-mute);
    font-size: 13.5px;
  }

  .hero-assurances li {
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }

  .hero-assurances :global(svg) {
    flex: none;
    color: var(--color-accent);
  }

  .faq-answer[hidden] {
    display: none !important;
  }

  .hero-section {
    background: var(--color-paper);
  }

  @media (min-width: 768px) {
    .hero-layout {
      min-height: min(760px, calc(100dvh - 68px));
    }
  }

  .hero-wash {
    opacity: 0.72;
    background:
      radial-gradient(52% 66% at 83% 46%, color-mix(in oklab, var(--color-accent) 15%, transparent), transparent 74%),
      linear-gradient(120deg, transparent 0%, color-mix(in oklab, var(--color-paper-2) 32%, transparent) 100%);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .hero-section {
    background:
      linear-gradient(112deg, #f8faf8 0%, #f6f8f6 52%, #eef5ef 100%);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .hero-wash {
    opacity: 1;
    background:
      radial-gradient(45% 58% at 82% 48%, rgba(47, 168, 68, 0.105), transparent 72%),
      linear-gradient(100deg, transparent 40%, rgba(219, 232, 222, 0.28) 100%);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) #trusted {
    background: #eaf0eb;
    box-shadow: inset 0 1px rgba(255, 255, 255, 0.72), inset 0 -1px rgba(40, 61, 47, 0.03);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .value-section,
  :global(:root[data-theme='light'] .rd-root:not(.dark)) #faq {
    background: #f8faf8;
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) #product {
    background: #edf2ee;
    box-shadow: inset 0 1px rgba(255, 255, 255, 0.68), inset 0 -1px rgba(35, 55, 42, 0.035);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) #how-it-works {
    background: linear-gradient(180deg, #f7f9f7 0%, #f3f6f3 100%);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) #pricing {
    background: #e9efea;
    box-shadow: inset 0 1px rgba(255, 255, 255, 0.72), inset 0 -1px rgba(35, 55, 42, 0.035);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .closing-section {
    background: #f8faf8;
  }

  .eyebrow {
    color: var(--color-mute);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.13em;
    text-transform: uppercase;
  }

  .lp-icon-chip {
    display: inline-grid;
    width: 38px;
    height: 38px;
    place-items: center;
    border: 1px solid color-mix(in oklab, var(--color-accent) 30%, var(--color-line));
    border-radius: 11px;
    background: color-mix(in oklab, var(--color-accent) 11%, var(--color-paper));
    color: color-mix(in oklab, var(--color-accent) 55%, var(--color-ink));
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .lp-icon-chip {
    border-color: #bfdcc5;
    background: #eaf5ec;
    color: #1f7a33;
  }

  .security-card {
    padding: 22px;
    border: 1px solid var(--color-line);
    border-radius: 16px;
    background: color-mix(in oklab, var(--color-paper-2) 70%, var(--color-paper));
    transition: border-color 200ms ease;
  }

  .security-card:hover {
    border-color: color-mix(in oklab, var(--color-accent) 35%, var(--color-line));
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .security-card {
    background: var(--lp-surface-raised);
    box-shadow: var(--lp-shadow-sm);
  }

  .product-intro {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
    column-gap: clamp(40px, 8vw, 96px);
  }

  .product-intro .eyebrow,
  .product-intro h2 {
    grid-column: 1;
  }

  .product-intro h2 {
    margin-top: 14px;
    color: var(--color-ink);
    font-size: clamp(2.15rem, 4vw, 3.35rem);
    font-weight: 650;
    letter-spacing: -0.06em;
    line-height: 0.98;
  }

  .product-intro > p:last-child {
    grid-row: 1 / span 2;
    grid-column: 2;
    align-self: end;
    max-width: 46ch;
    color: var(--color-mute);
    font-size: 16px;
    line-height: 1.65;
  }

  .product-chapter {
    display: grid;
    grid-template-columns: minmax(0, 1.32fr) minmax(260px, 0.68fr);
    gap: clamp(34px, 6vw, 72px);
    align-items: center;
  }

  .product-chapter-reverse {
    grid-template-columns: minmax(260px, 0.68fr) minmax(0, 1.32fr);
  }

  .product-copy {
    max-width: 33rem;
  }

  .product-copy h3 {
    margin-top: 22px;
    color: var(--color-ink);
    font-size: clamp(1.7rem, 3vw, 2.35rem);
    font-weight: 650;
    letter-spacing: -0.052em;
    line-height: 1.02;
  }

  .product-copy p {
    margin-top: 18px;
    color: var(--color-mute);
    font-size: 15px;
    line-height: 1.65;
  }

  /* The artwork is cropped flat at the sweater, so it stands on the hero's bottom
     edge: cancel the grid's bottom padding plus a 16px bleed the section clips. */
  .hero-mascot {
    align-self: end;
    margin-bottom: -56px;
  }

  @media (min-width: 768px) {
    .hero-mascot {
      margin-bottom: -64px;
    }
  }

  .lp-text-link {
    display: inline-flex;
    align-items: center;
    min-height: 42px;
    color: var(--color-ink);
    font-size: 14px;
    font-weight: 600;
    text-decoration: underline;
    text-decoration-color: var(--color-line);
    text-decoration-thickness: 1px;
    text-underline-offset: 5px;
    transition: color 150ms ease, text-decoration-color 150ms ease;
  }

  .lp-text-link:hover {
    text-decoration-color: var(--color-ink);
  }

  .lp-text-link:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 3px;
  }

  .resource-title {
    color: var(--color-ink);
    font-size: 13px;
    font-weight: 650;
    letter-spacing: -0.01em;
  }

  .resource-link {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 40px;
    border-bottom: 1px solid var(--color-line-2, var(--color-line));
    color: var(--color-mute);
    font-size: 14px;
    transition: color 150ms ease, border-color 150ms ease;
  }

  .resource-link :global(svg) {
    flex: none;
    opacity: 0;
    transform: translateX(-4px);
    transition: opacity 150ms ease, transform 150ms ease;
  }

  .resource-link:hover {
    border-color: var(--color-line);
    color: var(--color-ink);
  }

  .resource-link:hover :global(svg) {
    opacity: 1;
    transform: none;
  }

  .resource-link:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
    border-radius: 4px;
  }

  .lp-reveal {
    opacity: 1;
    transform: none;
    animation: lp-reveal-in 480ms cubic-bezier(0.16, 1, 0.3, 1) backwards;
    animation-delay: var(--reveal-delay, 0ms);
  }

  .hero-section .lp-reveal {
    animation: none;
  }

  @keyframes lp-reveal-in {
    from {
      opacity: 0;
      transform: translateY(16px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  :global(html.rd-js) .lp-reveal:global(.reveal-ready):not(:global(.is-visible)) {
    animation: none;
    opacity: 0;
    transform: translateY(16px);
    transition: none;
  }

  .lp-reveal.is-visible {
    opacity: 1;
    transition:
      opacity 480ms cubic-bezier(0.16, 1, 0.3, 1) var(--reveal-delay, 0ms),
      transform 480ms cubic-bezier(0.16, 1, 0.3, 1) var(--reveal-delay, 0ms);
  }

  .how-step {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 14px;
    width: 100%;
    padding: 17px 15px;
    border: 1px solid transparent;
    border-radius: 14px;
    color: var(--color-mute);
    transition: background-color 170ms ease, border-color 170ms ease, color 170ms ease;
  }

  .how-step:hover {
    background: var(--color-paper-2);
    color: var(--color-ink);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .how-step:hover {
    background: rgba(251, 253, 251, 0.72);
  }

  .how-step:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .how-step-active {
    border-color: color-mix(in oklab, var(--color-accent) 48%, var(--color-line));
    background: color-mix(in oklab, var(--color-accent) 11%, var(--color-paper));
    color: var(--color-ink);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .how-step-active {
    border-color: #abcdb2;
    background: #f9fcf9;
    box-shadow: var(--lp-shadow-sm);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .pricing-card {
    background: var(--lp-surface-raised);
    box-shadow: var(--lp-shadow-sm);
  }

  .how-step-number {
    padding-top: 2px;
    color: var(--color-mute);
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.05em;
  }

  .how-step strong,
  .how-step span > span {
    display: block;
  }

  .how-step strong {
    font-size: 15px;
    letter-spacing: -0.02em;
  }

  .how-step span > span {
    margin-top: 5px;
    max-width: 31rem;
    font-size: 13px;
    line-height: 1.5;
  }

  .pricing-featured {
    border-color: color-mix(in oklab, var(--color-accent) 54%, var(--color-line));
    box-shadow: 0 16px 42px color-mix(in oklab, var(--color-accent) 10%, transparent);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .pricing-featured {
    border-color: #86bc91;
    box-shadow: 0 18px 44px rgba(31, 91, 45, 0.13), 0 2px 7px rgba(35, 58, 43, 0.06);
  }

  .closing-panel {
    background: color-mix(in oklab, var(--color-paper-2) 72%, var(--color-paper));
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .closing-panel {
    background: var(--lp-surface-raised);
    box-shadow: var(--lp-shadow-md);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .closing-visual {
    background: #17221a;
  }

  .closing-visual {
    background: var(--color-paper-3);
  }

  .faq-answer {
    animation: faq-in 180ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  .faq-answer:not(.faq-answer-open) {
    animation: none;
  }

  @keyframes faq-in {
    from { opacity: 0; transform: translateY(-4px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @media (max-width: 767px) {
    .product-intro,
    .product-chapter,
    .product-chapter-reverse {
      grid-template-columns: 1fr;
    }

    .product-intro > p:last-child {
      grid-row: auto;
      grid-column: 1;
      margin-top: 18px;
    }

    .product-copy h3 {
      margin-top: 17px;
    }

    .hero-mascot {
      margin-top: -20px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .lp-reveal,
    :global(html.rd-js) .lp-reveal:global(.reveal-ready):not(:global(.is-visible)) {
      animation: none;
      opacity: 1;
      transform: none;
      transition: none;
    }
    .faq-answer { animation: none; }
  }
</style>
