<script>
  import Button from '../components/Button.svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import ProductShowcase from '../components/ProductShowcase.svelte';
  import ThemeToggle from '../components/ThemeToggle.svelte';
  import { demoPlans } from '../demo-data.js';
  import {
    blogPosts,
    showcaseFeatures,
    testimonials,
    trustedPlatforms
  } from '../landing-content.js';
  import { getRedesignTheme } from '../theme.js';
  import { IconCheck } from '../icons.js';

  const { theme, toggleTheme } = getRedesignTheme();
  let showcaseId = 'library';

  /** @param {string} id */
  function focusShowcase(id) {
    showcaseId = id === 'themes' ? 'themes' : id;
    document.getElementById('product-demo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /** Play muted demos only while they are on screen. */
  function autoplayInView(node) {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          node.currentTime = 0;
          node.play()?.catch?.(() => {});
        } else {
          node.pause();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(node);
    return {
      destroy() {
        io.disconnect();
        node.pause();
      }
    };
  }
</script>

<div class="lp-root relative min-h-[100dvh] overflow-x-hidden bg-[var(--color-paper)] text-ink">
  <div class="lp-atmosphere" aria-hidden="true"></div>

  <header
    class="relative z-20 border-b border-[var(--color-line)]/80 bg-[var(--color-paper)]/80 backdrop-blur-md"
  >
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
      <a href="/" class="flex items-center gap-2.5">
        <LogoMark size={30} />
        <span class="text-[15px] font-semibold tracking-[-0.02em]">Login Scout</span>
      </a>
      <nav class="hidden items-center gap-6 text-[13px] text-mute md:flex">
        <a href="/#product" class="transition-colors hover:text-ink">Product</a>
        <a href="/#trusted" class="transition-colors hover:text-ink">Platforms</a>
        <a href="/#stories" class="transition-colors hover:text-ink">Stories</a>
        <a href="/blog" class="transition-colors hover:text-ink">Blog</a>
        <a href="/#pricing" class="transition-colors hover:text-ink">Pricing</a>
      </nav>
      <div class="flex items-center gap-2">
        <ThemeToggle theme={$theme} on:click={toggleTheme} />
        <Button variant="ghost" size="sm" href="/login">Sign in</Button>
        <Button size="sm" href="/signup">Get started</Button>
      </div>
    </div>
  </header>

  <!-- Hero: brand + one line + CTAs + full-bleed product plane -->
  <section class="relative z-10">
    <div class="mx-auto max-w-6xl px-5 pb-10 pt-14 md:pb-14 md:pt-20">
      <div class="lp-enter max-w-3xl">
        <h1
          class="max-w-none text-[clamp(2.75rem,8vw,5.5rem)] font-semibold leading-[0.95] tracking-[-0.06em] text-ink"
        >
          Login Scout
        </h1>
        <p class="mt-5 max-w-xl text-[18px] leading-relaxed text-mute md:text-[19px]">
          The private library for gaming and service logins — encrypted on this device, ready when you are.
        </p>
        <div class="mt-8 flex flex-wrap items-center gap-3">
          <Button size="lg" href="/signup">Create free vault</Button>
          <Button variant="secondary" size="lg" href="/login">Sign in</Button>
        </div>
      </div>
    </div>

    <div
      id="product-demo"
      class="lp-enter lp-enter-delay relative w-full border-y border-[var(--color-line)] bg-[var(--color-paper-2)]"
    >
      <div class="mx-auto max-w-6xl px-5 py-8 md:py-12">
        <ProductShowcase bind:activeId={showcaseId} />
      </div>
    </div>
  </section>

  <section id="trusted" class="relative z-10 overflow-hidden border-b border-[var(--color-line)] py-14">
    <div class="mx-auto max-w-6xl px-5">
      <p class="text-center text-[12px] font-medium uppercase tracking-[0.14em] text-mute">
        Built for the platforms you already play
      </p>
    </div>
    <div class="lp-marquee relative mt-8" aria-label="Supported platforms">
      <div class="lp-marquee-fade pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[var(--color-paper)] to-transparent md:w-28"></div>
      <div class="lp-marquee-fade pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[var(--color-paper)] to-transparent md:w-28"></div>
      <div class="lp-marquee-track flex w-max items-center gap-10 md:gap-14">
        {#each [...trustedPlatforms, ...trustedPlatforms] as platform, i (platform.name + '-' + i)}
          <div
            class="flex shrink-0 items-center gap-3 opacity-90 grayscale transition-[filter,opacity] duration-200 hover:opacity-100 hover:grayscale-0"
          >
            <span
              class="flex h-14 w-14 items-center justify-center rounded-[14px] border border-[var(--color-line)] bg-[var(--color-paper-2)] md:h-16 md:w-16"
            >
              <img
                src={platform.logo}
                alt=""
                width="40"
                height="40"
                class="h-9 w-9 object-contain md:h-10 md:w-10"
                loading="lazy"
              />
            </span>
            <span class="text-[15px] font-medium tracking-[-0.02em] text-ink-2 md:text-[16px]"
              >{platform.name}</span
            >
          </div>
        {/each}
      </div>
    </div>
  </section>

  <section id="product" class="relative z-10 py-20 md:py-24">
    <div class="mx-auto max-w-6xl px-5">
      <h2 class="text-[clamp(1.8rem,3.5vw,2.6rem)] font-semibold tracking-[-0.045em] text-ink">
        Every surface has one job
      </h2>
      <p class="mt-3 max-w-xl text-[15px] leading-relaxed text-mute">
        Library, temp mail, MFA, notes, burner numbers, and themes — desktop-ready tools around the same vault.
      </p>

      <div class="mt-12 grid gap-10 md:gap-14">
        {#each showcaseFeatures as feature, i (feature.id)}
          <div
            class="grid items-center gap-6 md:grid-cols-2 md:gap-10 {i % 2 === 1
              ? 'md:[&>*:first-child]:order-2'
              : ''}"
          >
            <div>
              <p class="text-[12px] font-medium uppercase tracking-[0.12em] text-mute">{feature.label}</p>
              <h3 class="mt-2 text-[24px] font-semibold tracking-[-0.04em] text-ink">{feature.title}</h3>
              <p class="mt-3 text-[15px] leading-relaxed text-mute">{feature.body}</p>
              <div class="mt-5 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  class="inline-flex text-[13px] font-medium text-ink underline decoration-[var(--color-line)] underline-offset-4 hover:decoration-ink"
                  on:click={() => focusShowcase(feature.id)}
                >
                  Watch in showcase
                </button>
                <a
                  href="/signup"
                  class="inline-flex text-[13px] font-medium text-mute underline decoration-[var(--color-line)] underline-offset-4 hover:text-ink hover:decoration-ink"
                >
                  Try it free
                </a>
              </div>
            </div>
            <button
              type="button"
              class="group overflow-hidden rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] text-left shadow-[0_20px_56px_rgba(0,0,0,0.12)] transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[0_28px_64px_rgba(0,0,0,0.16)]"
              aria-label="Play {feature.label} demo in showcase"
              on:click={() => focusShowcase(feature.id)}
            >
              <div class="flex items-center gap-1.5 border-b border-[var(--color-line)] bg-[var(--color-paper-2)] px-4 py-2.5">
                <span class="h-2 w-2 rounded-full bg-[#FF5F57]"></span>
                <span class="h-2 w-2 rounded-full bg-[#FEBC2E]"></span>
                <span class="h-2 w-2 rounded-full bg-[#28C840]"></span>
                <span class="ml-2 truncate text-[11px] text-mute"
                  >loginscout.com{feature.path || '/app'}</span
                >
              </div>
              <div class="relative aspect-[16/10] overflow-hidden bg-[var(--color-paper-2)]">
                {#if feature.video}
                  <video
                    use:autoplayInView
                    class="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
                    src={feature.video}
                    muted
                    loop
                    playsinline
                    preload="metadata"
                    aria-hidden="true"
                  ></video>
                {:else}
                  <div class="flex h-full items-center justify-center text-[13px] text-mute">
                    Demo coming soon
                  </div>
                {/if}
                <span
                  class="pointer-events-none absolute bottom-3 left-3 rounded-full bg-[color-mix(in_oklab,var(--color-ink)_78%,transparent)] px-2.5 py-1 text-[11px] font-medium text-paper opacity-90 backdrop-blur-sm"
                >
                  {feature.label} · live recording
                </span>
              </div>
            </button>
          </div>
        {/each}
      </div>
    </div>
  </section>

  <section id="stories" class="relative z-10 border-t border-[var(--color-line)] bg-[var(--color-paper-2)] py-20">
    <div class="mx-auto max-w-6xl px-5">
      <h2 class="text-[clamp(1.8rem,3.5vw,2.6rem)] font-semibold tracking-[-0.045em] text-ink">
        From people who keep a lot of logins
      </h2>
      <p class="mt-3 max-w-xl text-[15px] text-mute">
        Streamers, competitors, collectors, and ops folks who wanted a calmer vault.
      </p>
      <div class="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {#each testimonials as item (item.id)}
          <figure
            class="flex h-full flex-col rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] p-6"
          >
            <blockquote class="flex-1 text-[15px] leading-relaxed text-ink">
              “{item.quote}”
            </blockquote>
            <figcaption class="mt-6 flex items-center gap-3 border-t border-[var(--color-line)] pt-4">
              <img
                src={item.avatar}
                alt=""
                width="44"
                height="44"
                class="h-11 w-11 shrink-0 rounded-full border border-[var(--color-line)] bg-[var(--color-paper-2)] object-cover"
                loading="lazy"
              />
              <div class="min-w-0">
                <p class="text-[13px] font-medium text-ink">{item.name}</p>
                <p class="text-[12px] text-mute">{item.role}</p>
              </div>
            </figcaption>
          </figure>
        {/each}
      </div>
    </div>
  </section>

  <section id="blog" class="relative z-10 py-20">
    <div class="mx-auto max-w-6xl px-5">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 class="text-[clamp(1.8rem,3.5vw,2.6rem)] font-semibold tracking-[-0.045em] text-ink">From the blog</h2>
          <p class="mt-3 max-w-xl text-[15px] text-mute">Guides on organizing accounts, temp mail, MFA, and encryption.</p>
        </div>
        <Button variant="secondary" href="/blog">All posts</Button>
      </div>
      <div class="mt-10 grid gap-4 md:grid-cols-2">
        {#each blogPosts as post (post.slug)}
          <a
            href="/blog/{post.slug}"
            class="group overflow-hidden rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[var(--color-mute-2)]"
          >
            <div class="aspect-[16/9] overflow-hidden bg-[var(--color-paper-2)]">
              <img
                src={post.image}
                alt={post.imageAlt || ''}
                width="640"
                height="360"
                class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                loading="lazy"
              />
            </div>
            <div class="p-5">
              <div class="flex items-center gap-2 text-[12px] text-mute">
                <span class="font-medium text-ink-2">{post.tag}</span>
                <span>·</span>
                <span>{post.readTime}</span>
                <span
                  >{new Date(post.date).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}</span
                >
              </div>
              <h3 class="mt-3 text-[18px] font-semibold tracking-[-0.03em] text-ink">
                {post.title}
              </h3>
              <p class="mt-2 text-[14px] leading-relaxed text-mute">{post.excerpt}</p>
            </div>
          </a>
        {/each}
      </div>
    </div>
  </section>

  <section id="pricing" class="relative z-10 border-t border-[var(--color-line)] bg-[var(--color-paper-2)] py-20">
    <div class="mx-auto max-w-6xl px-5">
      <h2 class="text-[clamp(1.8rem,3.5vw,2.6rem)] font-semibold tracking-[-0.045em] text-ink">Simple pricing</h2>
      <p class="mt-3 max-w-xl text-[15px] text-mute">Start free. Upgrade when the library grows.</p>
      <div class="mt-10 grid gap-4 md:grid-cols-2">
        {#each demoPlans as plan}
          <div
            class="rounded-[18px] border bg-[var(--color-paper)] p-6 {plan.featured
              ? 'border-[var(--color-ink)]'
              : 'border-[var(--color-line)]'}"
          >
            <h3 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">{plan.name}</h3>
            <p class="mt-2 text-[28px] font-semibold tracking-[-0.04em] text-ink">
              {plan.price}<span class="text-[16px] font-medium text-mute">{plan.period}</span>
            </p>
            {#if plan.note}
              <p class="mt-1 text-[13px] text-mute">{plan.note}</p>
            {/if}
            <ul class="mt-5 grid gap-2">
              {#each plan.features as item}
                <li class="flex items-center gap-2 text-[13px] text-ink">
                  <IconCheck size={15} stroke={2.2} class="text-ok" />
                  {item}
                </li>
              {/each}
            </ul>
            <div class="mt-6">
              <Button href="/signup" block>
                {plan.name === 'Premium' ? 'Start Premium' : 'Create free vault'}
              </Button>
            </div>
          </div>
        {/each}
      </div>
    </div>
  </section>

  <footer class="relative z-10 border-t border-[var(--color-line)] px-5 py-10">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 text-[13px] text-mute">
      <div class="flex items-center gap-2.5 text-ink">
        <LogoMark size={22} />
        <span class="font-medium">Login Scout</span>
      </div>
      <div class="flex flex-wrap gap-5">
        <a href="/blog" class="hover:text-ink">Blog</a>
        <a href="/onboarding" class="hover:text-ink">Tour</a>
        <a href="/privacy" class="hover:text-ink">Privacy</a>
        <a href="/terms" class="hover:text-ink">Terms</a>
        <a href="/login" class="hover:text-ink">Sign in</a>
        <a href="/signup" class="hover:text-ink">Create vault</a>
      </div>
      <span>Encrypted on device. Optional cloud sync.</span>
    </div>
  </footer>
</div>

<style>
  .lp-root {
    --lp-glow: color-mix(in oklab, var(--color-accent) 28%, transparent);
  }

  .lp-atmosphere {
    pointer-events: none;
    position: fixed;
    inset: 0;
    z-index: 0;
    background:
      radial-gradient(900px 420px at 12% -10%, var(--lp-glow), transparent 60%),
      radial-gradient(700px 360px at 90% 0%, color-mix(in oklab, var(--color-accent) 14%, transparent), transparent 55%),
      linear-gradient(
        to right,
        color-mix(in oklab, var(--color-ink) 4%, transparent) 1px,
        transparent 1px
      ),
      linear-gradient(
        to bottom,
        color-mix(in oklab, var(--color-ink) 4%, transparent) 1px,
        transparent 1px
      );
    background-size: auto, auto, 48px 48px, 48px 48px;
    mask-image: linear-gradient(to bottom, #000 0%, #000 55%, transparent 92%);
  }

  .lp-enter {
    animation: lp-rise 700ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  .lp-enter-delay {
    animation-delay: 120ms;
  }

  .lp-marquee {
    mask-image: linear-gradient(to right, transparent, #000 8%, #000 92%, transparent);
  }

  .lp-marquee-track {
    animation: lp-marquee 70s linear infinite;
  }

  .lp-marquee:hover .lp-marquee-track {
    animation-play-state: paused;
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

  @keyframes lp-marquee {
    from {
      transform: translateX(0);
    }
    to {
      transform: translateX(-50%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .lp-enter,
    .lp-enter-delay {
      animation: none;
    }

    .lp-marquee-track {
      animation: none;
      flex-wrap: wrap;
      width: 100%;
      max-width: 72rem;
      margin-inline: auto;
      justify-content: center;
      padding-inline: 1.25rem;
      row-gap: 1.25rem;
    }
  }
</style>
