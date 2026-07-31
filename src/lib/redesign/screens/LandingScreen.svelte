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
</script>

<div class="lp-root relative min-h-[100dvh] overflow-x-hidden bg-[var(--color-paper)] text-ink">
  <div class="lp-atmosphere" aria-hidden="true"></div>

  <header
    class="relative z-20 border-b border-[var(--color-line)]/80 bg-[var(--color-paper)]/80 backdrop-blur-md"
  >
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
      <a href="/" class="flex items-center gap-2.5">
        <LogoMark size={30} />
        <span class="text-[15px] font-semibold tracking-[-0.02em]">Account Vault</span>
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
          Account Vault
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

  <section id="trusted" class="relative z-10 border-b border-[var(--color-line)] py-14">
    <div class="mx-auto max-w-6xl px-5">
      <p class="text-center text-[12px] font-medium uppercase tracking-[0.14em] text-mute">
        Built for the platforms you already play
      </p>
      <div
        class="mt-8 flex flex-wrap items-center justify-center gap-x-10 gap-y-6 opacity-90"
      >
        {#each trustedPlatforms as platform (platform.name)}
          <div class="flex items-center gap-2.5 grayscale transition-[filter] duration-200 hover:grayscale-0">
            <img
              src={platform.logo}
              alt=""
              width="28"
              height="28"
              class="h-7 w-7 rounded-md object-contain"
              loading="lazy"
            />
            <span class="text-[13px] font-medium text-ink-2">{platform.name}</span>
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

      <div class="mt-12 grid gap-8 md:gap-10">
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
              <a
                href="/signup"
                class="mt-5 inline-flex text-[13px] font-medium text-ink underline decoration-[var(--color-line)] underline-offset-4 hover:decoration-ink"
              >
                Try it free
              </a>
            </div>
            <button
              type="button"
              class="group overflow-hidden rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper-2)] text-left shadow-[0_16px_48px_rgba(0,0,0,0.08)] transition-transform duration-200 hover:-translate-y-0.5"
              on:click={() => focusShowcase(feature.id)}
            >
              <div class="border-b border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-2.5">
                <div class="flex items-center gap-1.5">
                  <span class="h-2 w-2 rounded-full bg-[#FF5F57]"></span>
                  <span class="h-2 w-2 rounded-full bg-[#FEBC2E]"></span>
                  <span class="h-2 w-2 rounded-full bg-[#28C840]"></span>
                  <span class="ml-2 text-[11px] text-mute"
                    >/app{feature.id === 'library' ? '' : `/${feature.id === 'themes' ? 'settings' : feature.id}`}</span
                  >
                </div>
              </div>
              <div
                class="relative h-44 overflow-hidden md:h-52"
                style="background:
                  radial-gradient(400px 180px at 20% 0%, color-mix(in oklab, var(--color-accent) 22%, transparent), transparent),
                  var(--color-paper-2);"
              >
                <div class="absolute inset-4 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-paper)] p-3 shadow-sm">
                  <div class="h-2 w-1/3 rounded-full bg-[var(--color-paper-3)]"></div>
                  <div class="mt-3 grid grid-cols-3 gap-2">
                    <div class="h-16 rounded-md bg-[var(--color-paper-2)]"></div>
                    <div class="h-16 rounded-md bg-[var(--color-paper-2)]"></div>
                    <div class="h-16 rounded-md bg-[var(--color-paper-2)]"></div>
                  </div>
                  <p class="mt-3 text-[12px] font-medium text-ink">{feature.label} preview</p>
                  <p class="text-[11px] text-mute">See the live demo above</p>
                </div>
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
      <p class="mt-3 max-w-xl text-[15px] text-mute">Collectors, traders, and ops folks who wanted a calmer vault.</p>
      <div class="mt-10 grid gap-4 md:grid-cols-3">
        {#each testimonials as item (item.id)}
          <figure
            class="flex h-full flex-col rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] p-6"
          >
            <blockquote class="flex-1 text-[15px] leading-relaxed text-ink">
              “{item.quote}”
            </blockquote>
            <figcaption class="mt-6 border-t border-[var(--color-line)] pt-4">
              <p class="text-[13px] font-medium text-ink">{item.name}</p>
              <p class="text-[12px] text-mute">{item.role}</p>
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
            class="group rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] p-5 transition-colors duration-150 hover:bg-[var(--color-paper-2)]"
          >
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
            <h3
              class="mt-3 text-[18px] font-semibold tracking-[-0.03em] text-ink transition-colors group-hover:text-ink"
            >
              {post.title}
            </h3>
            <p class="mt-2 text-[14px] leading-relaxed text-mute">{post.excerpt}</p>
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
        <span class="font-medium">Account Vault</span>
      </div>
      <div class="flex flex-wrap gap-5">
        <a href="/blog" class="hover:text-ink">Blog</a>
        <a href="/onboarding" class="hover:text-ink">Tour</a>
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

  @media (prefers-reduced-motion: reduce) {
    .lp-enter,
    .lp-enter-delay {
      animation: none;
    }
  }
</style>
