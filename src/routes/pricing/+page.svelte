<script>
  import { onMount } from 'svelte';
  import { tweened } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import Button from '$redesign/components/Button.svelte';
  import Breadcrumbs from '$redesign/components/Breadcrumbs.svelte';
  import LandingFooter from '$redesign/components/LandingFooter.svelte';
  import LandingHeader from '$redesign/components/LandingHeader.svelte';
  import Seo from '$redesign/components/Seo.svelte';
  import ValueComparison from '$redesign/components/ValueComparison.svelte';
  import {
    IconArrowRight,
    IconCheck,
    IconCreditCard,
    IconLock,
    IconMinus,
    IconShieldLock,
    IconSparkles
  } from '$redesign/icons.js';
  import {
    DEFAULT_BILLING_INTERVAL,
    PREMIUM_YEARLY_TRIAL_DAYS,
    clearCheckoutIntent,
    comparisonRows,
    premiumPricing,
    pricingPlans,
    saveCheckoutIntent,
    signupHrefFor
  } from '$redesign/pricing.js';
  import { canonicalUrl, faqJsonLd, organizationJsonLd } from '$lib/seo.js';
  import { reveal } from '$redesign/reveal.js';

  const faqs = [
    {
      question: 'Do I need a card to start?',
      answer:
        'No. The free vault is five accounts, local encryption, notes, authenticator codes, recovery email stored on each card, and encrypted backups. Upgrade when you need a LoginScout-issued mailbox, burner SMS, or more room.'
    },
    {
      question: 'What does Premium cost?',
      answer: `Premium is $4.99/month or $49/year (about $4.08/month) — vault, private temp mail, and burner SMS in one plan. Annual billing includes a ${PREMIUM_YEARLY_TRIAL_DAYS}-day free trial. You’ll always see the current rate before you pay.`
    },
    {
      question: 'Does Free include temp mail?',
      answer:
        'Free stores the recovery email you save on each library card, plus notes and authenticator codes. A LoginScout-issued disposable inbox and burner SMS are Premium.'
    },
    {
      question: 'What are burner numbers billed as?',
      answer:
        'Premium includes a monthly SMS quota on high-delivery routes. If a number doesn’t deliver a code, use another from your quota and keep going. Details are in Terms and the burner numbers page.'
    },
    {
      question: 'When am I actually charged?',
      answer:
        'This page never charges you. Monthly vs Annual only changes the price you see. You only pay after you create a vault and confirm the plan at Stripe checkout.'
    }
  ];

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/pricing', name: 'Pricing' }
  ];

  const trust = [
    { icon: IconLock, label: 'No card for Free' },
    { icon: IconCreditCard, label: 'Payments by Stripe' },
    { icon: IconShieldLock, label: 'Cancel anytime' }
  ];

  /** @type {'monthly' | 'yearly'} */
  let interval = DEFAULT_BILLING_INTERVAL;
  let reducedMotion = false;

  $: pricing = premiumPricing(interval);
  $: isYearly = interval === 'yearly';
  $: premiumHref = signupHrefFor('premium', interval);

  // The displayed per-month number glides between $4.99 and $4.08 instead of snapping.
  const price = tweened(premiumPricing(DEFAULT_BILLING_INTERVAL).perMonth, {
    duration: 360,
    easing: cubicOut
  });
  $: price.set(pricing.perMonth, { duration: reducedMotion ? 0 : 360 });
  $: priceText = $price.toFixed(2);
  $: priceDollars = priceText.slice(0, priceText.indexOf('.'));
  $: priceCents = priceText.slice(priceText.indexOf('.') + 1);

  /** @param {'monthly' | 'yearly'} next */
  function selectInterval(next) {
    if (next !== interval) interval = next;
  }

  /** Arrow keys move between the two radio options; Home/End jump. */
  function onToggleKeydown(event) {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const next =
      event.key === 'Home' ? 'monthly' : event.key === 'End' ? 'yearly' : isYearly ? 'monthly' : 'yearly';
    selectInterval(next);
    const target = event.currentTarget.querySelector(`[data-interval="${next}"]`);
    target?.focus();
  }

  function rememberPremiumIntent() {
    saveCheckoutIntent({ plan: 'premium', interval });
  }

  function forgetIntent() {
    clearCheckoutIntent();
  }

  /** Soft spotlight that follows the pointer over the featured card (CSS vars only; no layout work). */
  function spotlight(node) {
    let frame = 0;
    const move = (event) => {
      if (reducedMotion) return;
      const rect = node.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        node.style.setProperty('--mx', `${x}%`);
        node.style.setProperty('--my', `${y}%`);
      });
    };
    node.addEventListener('pointermove', move, { passive: true });
    return {
      destroy() {
        cancelAnimationFrame(frame);
        node.removeEventListener('pointermove', move);
      }
    };
  }

  onMount(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => (reducedMotion = media.matches);
    sync();
    media.addEventListener?.('change', sync);
    return () => media.removeEventListener?.('change', sync);
  });
</script>

<Seo
  title="Pricing — Free and Premium vaults | LoginScout"
  description="LoginScout Free is $0 for up to 5 accounts. Premium is $4.99/month or $49/year with a larger library, encrypted sync, temp mail, and burner SMS. Start without a card."
  path="/pricing"
  jsonLd={[organizationJsonLd(), faqJsonLd(faqs, canonicalUrl('/pricing'))]}
  breadcrumbs={crumbs}
/>

<div class="pricing-page min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

  <!-- Hero + plans share one stage so the glow sits behind both. -->
  <section class="pricing-stage relative">
    <div class="pricing-glow" aria-hidden="true"></div>
    <div class="pricing-grid" aria-hidden="true"></div>

    <div class="relative mx-auto max-w-6xl px-5 pt-7 md:pt-9">
      <div class="hero-layout">
        <div class="hero-enter">
          <p class="eyebrow">
            <span class="eyebrow-dot" aria-hidden="true"></span>
            Pricing
          </p>
          <h1 class="mt-3 max-w-3xl text-[clamp(2.1rem,4.4vw,3.35rem)] font-semibold leading-[1.02] tracking-[-0.05em] text-ink">
            Free to start. Premium when the library grows.
          </h1>
          <p class="mt-4 max-w-xl text-[16px] leading-relaxed text-mute md:text-[17px]">
            One vault for the logins that matter — free to start, no card. Premium unlocks the full stack: bigger library, private temp mail, and burner SMS when you need them.
          </p>
        </div>

        <!-- Billing toggle -->
        <div class="hero-enter hero-controls" style="--enter-delay: 90ms">
        <div
          class="billing-toggle"
          class:is-yearly={isYearly}
          role="radiogroup"
          aria-label="Billing interval"
          tabindex="-1"
          on:keydown={onToggleKeydown}
        >
          <span class="billing-thumb" aria-hidden="true"></span>
          <button
            type="button"
            role="radio"
            data-interval="monthly"
            class="billing-option"
            class:is-active={!isYearly}
            aria-checked={!isYearly}
            tabindex={isYearly ? -1 : 0}
            on:click={() => selectInterval('monthly')}
          >
            Monthly
          </button>
          <button
            type="button"
            role="radio"
            data-interval="yearly"
            class="billing-option"
            class:is-active={isYearly}
            aria-checked={isYearly}
            tabindex={isYearly ? 0 : -1}
            on:click={() => selectInterval('yearly')}
          >
            Annual
            <span class="save-pill">{pricing.savingsLabel}</span>
          </button>
        </div>

        <ul class="trust-row" aria-label="Billing reassurance">
          {#each trust as item}
            <li>
              <svelte:component this={item.icon} size={14} stroke={1.9} aria-hidden="true" />
              {item.label}
            </li>
          {/each}
        </ul>
        </div>
      </div>

      <!-- Plan cards -->
      <div class="mt-7 grid gap-4 pb-8 md:mt-9 md:grid-cols-2 md:gap-5 lg:gap-6">
        {#each pricingPlans as plan, index}
          {#if plan.featured}
            <article
              class="plan-card plan-featured reveal"
              style="--reveal-delay: {index * 80}ms"
              use:reveal
              use:spotlight
              aria-labelledby="plan-{plan.id}-name"
            >
              <span class="plan-badge">
                <IconSparkles size={13} stroke={2} aria-hidden="true" />
                {plan.badge}
              </span>
              <div class="plan-spot" aria-hidden="true"></div>

              <header class="plan-head">
                <h2 id="plan-{plan.id}-name" class="plan-name">{plan.name}</h2>
                <p class="plan-tagline">{plan.tagline}</p>
              </header>

              <div class="price-block">
                <div class="price-row">
                  <span class="price-amount" aria-live="polite" aria-atomic="true">
                    <span class="price-currency">$</span>{priceDollars}<span class="price-cents">.{priceCents}</span>
                  </span>
                  <span class="price-period">/ month</span>
                </div>
                <div class="price-meta">
                  <p class="price-meta-line" class:is-active={!isYearly} aria-hidden={isYearly}>
                    Billed monthly
                  </p>
                  <p class="price-meta-line" class:is-active={isYearly} aria-hidden={!isYearly}>
                    <span>{premiumPricing('yearly').billedLabel}</span>
                    <span class="savings-chip">{pricing.yearlySavingsLabel}</span>
                  </p>
                </div>
              </div>

              <ul class="feature-list" aria-label="{plan.name} includes">
                {#each plan.features as feature, i}
                  <li class="feature" class:feature-highlight={feature.highlight} style="--i: {i}">
                    <span class="feature-check" aria-hidden="true"><IconCheck size={13} stroke={2.6} /></span>
                    <span>
                      {feature.label}{#if feature.detail}<span class="feature-detail">· {feature.detail}</span>{/if}
                    </span>
                  </li>
                {/each}
              </ul>

              <div class="plan-cta">
                <Button href={premiumHref} block size="lg" class="cta-premium" onclick={rememberPremiumIntent}>
                  {pricing.ctaLabel}
                  <IconArrowRight size={17} stroke={2.1} class="cta-arrow" aria-hidden="true" />
                </Button>
                <div class="cta-hint-stack">
                  <p class="cta-hint" class:is-active={!isYearly} aria-hidden={isYearly}>
                    {premiumPricing('monthly').ctaHint}
                  </p>
                  <p class="cta-hint" class:is-active={isYearly} aria-hidden={!isYearly}>
                    {premiumPricing('yearly').ctaHint}
                  </p>
                </div>
              </div>
            </article>
          {:else}
            <article
              class="plan-card reveal"
              style="--reveal-delay: {index * 80}ms"
              use:reveal
              aria-labelledby="plan-{plan.id}-name"
            >
              <header class="plan-head">
                <h2 id="plan-{plan.id}-name" class="plan-name">{plan.name}</h2>
                <p class="plan-tagline">{plan.tagline}</p>
              </header>

              <div class="price-block">
                <div class="price-row">
                  <span class="price-amount"><span class="price-currency">$</span>0</span>
                  <span class="price-period">forever</span>
                </div>
                <div class="price-meta">
                  <p class="price-meta-line is-active">No card, no trial clock</p>
                </div>
              </div>

              <ul class="feature-list" aria-label="{plan.name} includes">
                {#each plan.features as feature, i}
                  <li class="feature" style="--i: {i}">
                    <span class="feature-check" aria-hidden="true"><IconCheck size={13} stroke={2.6} /></span>
                    <span>{feature.label}</span>
                  </li>
                {/each}
              </ul>

              <div class="plan-cta">
                <Button href={signupHrefFor('free')} variant="secondary" block size="lg" class="cta-free" onclick={forgetIntent}>
                  {plan.ctaLabel}
                </Button>
                <div class="cta-hint-stack">
                  <p class="cta-hint is-active">{plan.ctaHint}</p>
                </div>
              </div>
            </article>
          {/if}
        {/each}
      </div>
    </div>
  </section>

  <!-- Comparison -->
  <section class="mx-auto max-w-6xl px-5 pb-6 pt-14 md:pt-20">
    <div class="reveal max-w-2xl" use:reveal>
      <p class="eyebrow">Compare</p>
      <h2 class="mt-3 text-[clamp(1.6rem,3vw,2.2rem)] font-semibold leading-[1.08] tracking-[-0.045em] text-ink">
        Everything side by side.
      </h2>
      <p class="mt-3 text-[15px] leading-relaxed text-mute">
        Free is the same vault with a smaller library. Premium adds room and the connected tools.
      </p>
    </div>

    <div class="compare reveal mt-8" use:reveal style="--reveal-delay: 60ms">
      <table class="compare-table">
        <thead>
          <tr>
            <th scope="col" class="compare-feature">Feature</th>
            <th scope="col">Free</th>
            <th scope="col" class="compare-premium">
              <span class="compare-premium-label">Premium</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {#each comparisonRows as row}
            <tr>
              <th scope="row" class="compare-feature">{row.label}</th>
              <td>
                {#if row.free === true}
                  <span class="cell-yes"><IconCheck size={14} stroke={2.6} aria-hidden="true" /><span class="sr-only">Included</span></span>
                {:else if row.free === false}
                  <span class="cell-no"><IconMinus size={14} stroke={2.2} aria-hidden="true" /><span class="sr-only">Not included</span></span>
                {:else}
                  <span class="cell-text">{row.free}</span>
                {/if}
              </td>
              <td class="compare-premium">
                {#if row.premium === true}
                  <span class="cell-yes"><IconCheck size={14} stroke={2.6} aria-hidden="true" /><span class="sr-only">Included</span></span>
                {:else if row.premium === false}
                  <span class="cell-no"><IconMinus size={14} stroke={2.2} aria-hidden="true" /><span class="sr-only">Not included</span></span>
                {:else}
                  <span class="cell-text cell-text-strong">{row.premium}</span>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <p class="reveal mt-6 max-w-2xl text-[13.5px] leading-relaxed text-mute" use:reveal>
      Secure checkout via Stripe. We store your logins — we never sell game accounts. Plan details can update over time; see <a class="inline-link" href="/terms">Terms</a> for the fine print.
    </p>
    <nav class="reveal mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[14px]" aria-label="Related" use:reveal>
      <a class="inline-link" href="/features">Features</a>
      <a class="inline-link" href="/terms">Terms</a>
      <a class="inline-link" href="/faq">FAQ</a>
    </nav>
  </section>

  <div class="mx-auto max-w-6xl px-5 pb-6 pt-8 md:pt-12">
    <ValueComparison onPricingPage />
  </div>

  <!-- FAQ -->
  <section class="mt-14 border-t border-[var(--color-line)] px-5 py-14 md:mt-20 md:py-20">
    <div class="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[minmax(220px,0.55fr)_minmax(0,1fr)] lg:gap-14">
      <div class="reveal" use:reveal>
        <p class="eyebrow">Questions</p>
        <h2 class="mt-3 text-[clamp(1.6rem,3vw,2.2rem)] font-semibold leading-[1.08] tracking-[-0.045em] text-ink">
          Pricing questions.
        </h2>
        <p class="mt-3 max-w-sm text-[15px] leading-relaxed text-mute">
          Still unsure? Ask Lilly in the corner, or read the full <a class="inline-link" href="/faq">FAQ</a>.
        </p>
      </div>
      <dl class="faq-list reveal" use:reveal style="--reveal-delay: 60ms">
        {#each faqs as item}
          <div class="faq-item">
            <dt class="faq-q">{item.question}</dt>
            <dd class="faq-a">{item.answer}</dd>
          </div>
        {/each}
      </dl>
    </div>
  </section>

  <LandingFooter />
</div>

<style>
  /* ---------- page tokens ---------- */
  .pricing-page {
    --pp-accent: var(--color-accent);
    --pp-accent-soft: color-mix(in oklab, var(--color-accent) 14%, transparent);
    --pp-accent-line: color-mix(in oklab, var(--color-accent) 55%, var(--color-line));
    --pp-card: color-mix(in oklab, var(--color-paper-2) 92%, var(--color-paper));
    --pp-card-raised: color-mix(in oklab, var(--color-paper-2) 70%, var(--color-paper-3));
    --pp-shadow-sm: 0 1px 0 color-mix(in oklab, #fff 5%, transparent) inset, 0 10px 30px -14px rgba(0, 0, 0, 0.55);
    --pp-shadow-md: 0 1px 0 color-mix(in oklab, #fff 6%, transparent) inset, 0 24px 60px -24px rgba(0, 0, 0, 0.7);
    --pp-glow: color-mix(in oklab, var(--color-accent) 34%, transparent);
    --pp-ease: cubic-bezier(0.16, 1, 0.3, 1);
    --pp-fast: 180ms;
    --pp-medium: 320ms;
  }

  :global(.rd-root:not(.dark)) .pricing-page {
    --pp-card: #ffffff;
    --pp-card-raised: #f7fbf3;
    --pp-shadow-sm: 0 1px 2px rgba(20, 40, 24, 0.05), 0 10px 26px -12px rgba(20, 40, 24, 0.14);
    --pp-shadow-md: 0 2px 6px rgba(20, 40, 24, 0.06), 0 26px 60px -26px rgba(20, 40, 24, 0.24);
    --pp-glow: color-mix(in oklab, var(--color-accent) 22%, transparent);
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--color-mute);
  }

  .eyebrow-dot {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: var(--pp-accent);
    box-shadow: 0 0 0 4px var(--pp-accent-soft);
  }

  .inline-link {
    color: var(--color-ink);
    text-decoration: underline;
    text-decoration-color: color-mix(in oklab, var(--color-ink) 30%, transparent);
    text-underline-offset: 4px;
    transition: text-decoration-color var(--pp-fast) ease;
  }

  .inline-link:hover {
    text-decoration-color: var(--pp-accent);
  }

  .inline-link:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 3px;
    border-radius: 3px;
  }

  /* ---------- hero entrance ---------- */
  .hero-enter {
    animation: pp-fade-up 520ms var(--pp-ease) both;
    animation-delay: var(--enter-delay, 0ms);
  }

  @keyframes pp-fade-up {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  /* ---------- hero layout ---------- */
  .hero-layout {
    display: grid;
    gap: 28px;
    align-items: end;
  }

  .hero-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px 20px;
  }

  @media (min-width: 1024px) {
    .hero-layout {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 32px;
    }

    .hero-controls {
      flex-direction: column;
      align-items: flex-end;
      justify-content: flex-end;
      gap: 14px;
      padding-bottom: 4px;
    }
  }

  /* ---------- stage background ---------- */
  .pricing-stage {
    isolation: isolate;
  }

  .pricing-glow,
  .pricing-grid {
    position: absolute;
    inset: 0;
    z-index: -1;
    pointer-events: none;
  }

  .pricing-glow {
    background:
      radial-gradient(44% 40% at 72% 58%, var(--pp-glow), transparent 72%),
      radial-gradient(30% 28% at 14% 22%, color-mix(in oklab, var(--color-accent) 10%, transparent), transparent 70%);
    opacity: 0.5;
  }

  .pricing-grid {
    opacity: 0.35;
    background-image:
      linear-gradient(to right, color-mix(in oklab, var(--color-ink) 7%, transparent) 1px, transparent 1px),
      linear-gradient(to bottom, color-mix(in oklab, var(--color-ink) 7%, transparent) 1px, transparent 1px);
    background-size: 40px 40px;
    mask-image: radial-gradient(70% 70% at 60% 45%, #000 20%, transparent 80%);
    -webkit-mask-image: radial-gradient(70% 70% at 60% 45%, #000 20%, transparent 80%);
  }

  :global(.rd-root:not(.dark)) .pricing-glow {
    opacity: 0.8;
  }

  :global(.rd-root:not(.dark)) .pricing-grid {
    opacity: 0.55;
  }

  /* ---------- billing toggle ---------- */
  .billing-toggle {
    --toggle-pad: 4px;
    position: relative;
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: stretch;
    padding: var(--toggle-pad);
    border-radius: 999px;
    border: 1px solid var(--color-line);
    background: color-mix(in oklab, var(--color-paper-2) 85%, var(--color-paper));
    box-shadow: inset 0 1px 0 color-mix(in oklab, #fff 4%, transparent), 0 6px 20px -12px rgba(0, 0, 0, 0.5);
    isolation: isolate;
  }

  :global(.rd-root:not(.dark)) .billing-toggle {
    background: #f1f6ec;
    box-shadow: inset 0 1px 2px rgba(20, 40, 24, 0.06);
  }

  .billing-thumb {
    position: absolute;
    top: var(--toggle-pad);
    bottom: var(--toggle-pad);
    left: var(--toggle-pad);
    width: calc(50% - var(--toggle-pad));
    border-radius: 999px;
    background: var(--color-paper);
    border: 1px solid var(--pp-accent-line);
    box-shadow:
      0 1px 0 color-mix(in oklab, #fff 6%, transparent) inset,
      0 6px 16px -8px color-mix(in oklab, var(--color-accent) 45%, transparent),
      0 2px 6px rgba(0, 0, 0, 0.25);
    transform: translateX(0);
    transition: transform 260ms var(--pp-ease);
    z-index: 0;
  }

  .billing-toggle.is-yearly .billing-thumb {
    transform: translateX(100%);
  }

  :global(.rd-root:not(.dark)) .billing-thumb {
    background: #ffffff;
    box-shadow: 0 1px 2px rgba(20, 40, 24, 0.08), 0 6px 14px -8px rgba(20, 40, 24, 0.22);
  }

  .billing-option {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 40px;
    padding: 0 18px;
    border-radius: 999px;
    border: 0;
    background: transparent;
    color: var(--color-mute);
    font-size: 14px;
    font-weight: 600;
    letter-spacing: -0.01em;
    white-space: nowrap;
    cursor: pointer;
    transition: color var(--pp-fast) ease;
  }

  .billing-option:hover {
    color: var(--color-ink);
  }

  .billing-option.is-active {
    color: var(--color-ink);
  }

  .billing-option:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .save-pill {
    display: inline-flex;
    align-items: center;
    height: 20px;
    padding: 0 7px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: color-mix(in oklab, var(--color-accent) 80%, var(--color-ink));
    background: var(--pp-accent-soft);
    border: 1px solid color-mix(in oklab, var(--color-accent) 30%, transparent);
    transition: background-color var(--pp-fast) ease, color var(--pp-fast) ease;
  }

  .billing-option.is-active .save-pill {
    color: #06140a;
    background: var(--pp-accent);
    border-color: transparent;
  }

  :global(.rd-root:not(.dark)) .save-pill {
    color: #1f7a2e;
  }

  :global(.rd-root:not(.dark)) .billing-option.is-active .save-pill {
    color: #ffffff;
    background: #238638;
  }

  .trust-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 18px;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 13px;
    color: var(--color-mute);
  }

  .trust-row li {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .trust-row :global(svg) {
    color: color-mix(in oklab, var(--color-accent) 75%, var(--color-mute));
  }

  /* ---------- plan cards ---------- */
  .plan-card {
    position: relative;
    display: flex;
    flex-direction: column;
    padding: 28px 26px 26px;
    border-radius: 22px;
    border: 1px solid var(--color-line);
    background: var(--pp-card);
    box-shadow: var(--pp-shadow-sm);
    transition:
      transform var(--pp-medium) var(--pp-ease),
      box-shadow var(--pp-medium) var(--pp-ease),
      border-color var(--pp-medium) ease;
    will-change: transform;
  }

  @media (min-width: 768px) {
    .plan-card {
      padding: 32px 30px 30px;
    }
  }

  @media (hover: hover) {
    .plan-card:hover {
      transform: translateY(-4px);
      box-shadow: var(--pp-shadow-md);
      border-color: color-mix(in oklab, var(--color-line) 60%, var(--color-mute-2));
    }
  }

  /* Featured card: gradient border that slowly rotates, soft ambient light, pointer spotlight. */
  @property --pp-angle {
    syntax: '<angle>';
    inherits: false;
    initial-value: 0deg;
  }

  .plan-featured {
    --pp-angle: 0deg;
    border-color: transparent;
    background:
      linear-gradient(var(--pp-card-raised), var(--pp-card-raised)) padding-box,
      conic-gradient(
          from var(--pp-angle),
          color-mix(in oklab, var(--color-accent) 24%, var(--color-line)) 0%,
          color-mix(in oklab, var(--color-accent) 95%, #fff) 18%,
          color-mix(in oklab, var(--color-accent) 24%, var(--color-line)) 42%,
          color-mix(in oklab, var(--color-accent) 24%, var(--color-line)) 58%,
          color-mix(in oklab, var(--color-accent) 80%, #fff) 76%,
          color-mix(in oklab, var(--color-accent) 24%, var(--color-line)) 100%
        )
        border-box;
    box-shadow:
      0 1px 0 color-mix(in oklab, #fff 7%, transparent) inset,
      0 0 0 1px color-mix(in oklab, var(--color-accent) 12%, transparent),
      0 26px 70px -28px color-mix(in oklab, var(--color-accent) 55%, transparent),
      0 18px 40px -20px rgba(0, 0, 0, 0.6);
    animation: pp-spin 9s linear infinite;
  }

  @keyframes pp-spin {
    to {
      --pp-angle: 360deg;
    }
  }

  @media (hover: hover) {
    .plan-featured:hover {
      border-color: transparent;
      box-shadow:
        0 1px 0 color-mix(in oklab, #fff 8%, transparent) inset,
        0 0 0 1px color-mix(in oklab, var(--color-accent) 22%, transparent),
        0 34px 90px -30px color-mix(in oklab, var(--color-accent) 70%, transparent),
        0 22px 48px -22px rgba(0, 0, 0, 0.65);
    }
  }

  :global(.rd-root:not(.dark)) .plan-featured {
    box-shadow:
      0 0 0 1px color-mix(in oklab, var(--color-accent) 16%, transparent),
      0 26px 60px -28px color-mix(in oklab, var(--color-accent) 45%, transparent),
      0 10px 30px -18px rgba(20, 40, 24, 0.22);
  }

  /* Ambient illumination: a fixed green bloom in the top-right corner. */
  .plan-featured::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 0;
    border-radius: inherit;
    background: radial-gradient(60% 45% at 85% 0%, color-mix(in oklab, var(--color-accent) 22%, transparent), transparent 70%);
    pointer-events: none;
  }

  /* Pointer spotlight (CSS variables set from the spotlight action). */
  .plan-spot {
    position: absolute;
    inset: 0;
    z-index: 0;
    border-radius: inherit;
    background: radial-gradient(
      260px circle at var(--mx, 70%) var(--my, 20%),
      color-mix(in oklab, var(--color-accent) 16%, transparent),
      transparent 65%
    );
    opacity: 0;
    transition: opacity 280ms ease;
    pointer-events: none;
  }

  @media (hover: hover) {
    .plan-featured:hover .plan-spot {
      opacity: 1;
    }
  }

  .plan-card > :not(.plan-spot):not(.plan-badge) {
    position: relative;
    z-index: 1;
  }

  .plan-badge {
    position: absolute;
    z-index: 2;
    top: -13px;
    left: 26px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 26px;
    padding: 0 11px 0 9px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #06140a;
    background: var(--pp-accent);
    box-shadow:
      0 0 0 4px var(--pp-card-raised),
      0 8px 20px -8px color-mix(in oklab, var(--color-accent) 70%, transparent);
    overflow: hidden;
    isolation: isolate;
  }

  @media (min-width: 768px) {
    .plan-badge {
      left: 30px;
    }
  }

  /* Gentle shimmer sweep across the badge, every few seconds. */
  .plan-badge::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 1;
    background: linear-gradient(105deg, transparent 30%, rgba(255, 255, 255, 0.45) 50%, transparent 70%);
    transform: translateX(-120%);
    animation: pp-shimmer 5.5s ease-in-out infinite;
    animation-delay: 1.2s;
    pointer-events: none;
  }

  @keyframes pp-shimmer {
    0%,
    100% {
      transform: translateX(-120%);
    }
    18%,
    100% {
      transform: translateX(120%);
    }
  }

  :global(.rd-root:not(.dark)) .plan-badge {
    color: #ffffff;
    background: #238638;
  }

  .plan-head {
    display: grid;
    gap: 6px;
  }

  .plan-name {
    font-size: 15px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--color-ink);
  }

  .plan-featured .plan-name {
    color: color-mix(in oklab, var(--color-accent) 70%, var(--color-ink));
  }

  :global(.rd-root:not(.dark)) .plan-featured .plan-name {
    color: #1f7a2e;
  }

  .plan-tagline {
    font-size: 14px;
    line-height: 1.5;
    color: var(--color-mute);
    max-width: 34ch;
  }

  /* ---------- price block ---------- */
  .price-block {
    margin-top: 20px;
    display: grid;
    gap: 8px;
  }

  .price-row {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-height: 56px;
  }

  .price-amount {
    display: inline-flex;
    align-items: baseline;
    font-size: 52px;
    font-weight: 600;
    line-height: 1;
    letter-spacing: -0.05em;
    color: var(--color-ink);
    font-variant-numeric: tabular-nums;
    font-feature-settings: 'tnum' 1;
  }

  .price-currency {
    font-size: 28px;
    font-weight: 600;
    letter-spacing: -0.03em;
    margin-right: 2px;
    align-self: flex-start;
    margin-top: 6px;
    color: color-mix(in oklab, var(--color-ink) 78%, var(--color-mute));
  }

  .price-cents {
    font-size: 30px;
    letter-spacing: -0.03em;
    color: color-mix(in oklab, var(--color-ink) 85%, var(--color-mute));
  }

  .price-period {
    font-size: 15px;
    font-weight: 500;
    letter-spacing: -0.01em;
    color: var(--color-mute);
  }

  /* Both interval descriptions share one grid cell so switching never shifts layout. */
  .price-meta {
    display: grid;
    min-height: 26px;
  }

  .price-meta-line {
    grid-area: 1 / 1;
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
    font-size: 13.5px;
    color: var(--color-mute);
    opacity: 0;
    transform: translateY(6px);
    transition:
      opacity 240ms var(--pp-ease),
      transform 240ms var(--pp-ease);
    pointer-events: none;
  }

  .price-meta-line.is-active {
    opacity: 1;
    transform: translateY(0);
    pointer-events: auto;
    transition-delay: 60ms;
  }

  .savings-chip {
    display: inline-flex;
    align-items: center;
    height: 22px;
    padding: 0 8px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0;
    color: color-mix(in oklab, var(--color-accent) 85%, var(--color-ink));
    background: var(--pp-accent-soft);
    border: 1px solid color-mix(in oklab, var(--color-accent) 28%, transparent);
    transform: scale(0.92);
    transition: transform 260ms var(--pp-ease) 90ms;
  }

  .price-meta-line.is-active .savings-chip {
    transform: scale(1);
  }

  :global(.rd-root:not(.dark)) .savings-chip {
    color: #1f7a2e;
    background: #e9f6ea;
    border-color: #bfe3c4;
  }

  /* ---------- feature list ---------- */
  .feature-list {
    display: grid;
    gap: 10px;
    margin: 22px 0 0;
    padding: 20px 0 0;
    list-style: none;
    border-top: 1px solid color-mix(in oklab, var(--color-line) 80%, transparent);
  }

  .feature {
    display: flex;
    align-items: flex-start;
    gap: 11px;
    font-size: 14.5px;
    line-height: 1.45;
    color: var(--color-ink-2);
    opacity: 1;
    transform: none;
    animation: pp-feature-in 380ms var(--pp-ease) both;
    animation-delay: calc(160ms + var(--i, 0) * 45ms);
  }

  :global(html.rd-js) .reveal:global(.reveal-ready):not(:global(.is-visible)) .feature {
    animation: none;
    opacity: 0;
    transform: translateY(6px);
  }

  @keyframes pp-feature-in {
    from {
      opacity: 0;
      transform: translateY(6px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .feature-check {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    margin-top: 1px;
    flex: none;
    border-radius: 999px;
    color: var(--pp-accent);
    background: var(--pp-accent-soft);
    border: 1px solid color-mix(in oklab, var(--color-accent) 22%, transparent);
    transition: background-color var(--pp-fast) ease, color var(--pp-fast) ease;
  }

  .plan-featured .feature-check {
    color: #06140a;
    background: var(--pp-accent);
    border-color: transparent;
    box-shadow: 0 4px 10px -4px color-mix(in oklab, var(--color-accent) 60%, transparent);
  }

  :global(.rd-root:not(.dark)) .feature-check {
    color: #1f7a2e;
    background: #e9f6ea;
    border-color: #cfe9d3;
  }

  :global(.rd-root:not(.dark)) .plan-featured .feature-check {
    color: #ffffff;
    background: #238638;
  }

  .feature-highlight {
    color: var(--color-ink);
    font-weight: 600;
  }

  .feature-detail {
    margin-left: 5px;
    color: var(--color-mute);
    font-weight: 400;
  }

  /* ---------- CTA ---------- */
  .plan-cta {
    margin-top: auto;
    padding-top: 24px;
  }

  .pricing-page :global(.cta-premium) {
    height: 52px;
    font-size: 15px;
    font-weight: 600;
    box-shadow:
      0 1px 0 rgba(255, 255, 255, 0.18) inset,
      0 10px 28px -10px color-mix(in oklab, var(--color-accent) 70%, transparent);
    transition:
      transform 160ms var(--pp-ease),
      box-shadow 200ms ease,
      background-color 160ms ease,
      filter 160ms ease;
  }

  .pricing-page :global(.cta-premium:hover) {
    box-shadow:
      0 1px 0 rgba(255, 255, 255, 0.22) inset,
      0 14px 34px -10px color-mix(in oklab, var(--color-accent) 85%, transparent);
    transform: translateY(-1px);
  }

  .pricing-page :global(.cta-premium:active) {
    transform: translateY(0) scale(0.985);
  }

  .pricing-page :global(.cta-premium .cta-arrow) {
    transition: transform 200ms var(--pp-ease);
  }

  .pricing-page :global(.cta-premium:hover .cta-arrow) {
    transform: translateX(3px);
  }

  .pricing-page :global(.cta-free) {
    height: 52px;
    font-size: 15px;
    font-weight: 600;
    transition:
      transform 160ms var(--pp-ease),
      background-color 160ms ease,
      border-color 160ms ease;
  }

  .pricing-page :global(.cta-free:hover) {
    transform: translateY(-1px);
    border-color: color-mix(in oklab, var(--color-line) 40%, var(--color-mute-2));
  }

  .cta-hint-stack {
    display: grid;
    margin-top: 10px;
    min-height: 18px;
  }

  .cta-hint {
    grid-area: 1 / 1;
    text-align: center;
    font-size: 12.5px;
    color: var(--color-mute);
    opacity: 0;
    transform: translateY(4px);
    transition:
      opacity 220ms var(--pp-ease),
      transform 220ms var(--pp-ease);
  }

  .cta-hint.is-active {
    opacity: 1;
    transform: translateY(0);
    transition-delay: 60ms;
  }

  /* ---------- comparison table ---------- */
  .compare {
    overflow-x: auto;
    border-radius: 18px;
    border: 1px solid var(--color-line);
    background: var(--pp-card);
    box-shadow: var(--pp-shadow-sm);
    -webkit-overflow-scrolling: touch;
  }

  .compare-table {
    width: 100%;
    min-width: 520px;
    border-collapse: separate;
    border-spacing: 0;
    font-size: 14px;
  }

  .compare-table th,
  .compare-table td {
    padding: 14px 18px;
    text-align: center;
    border-bottom: 1px solid color-mix(in oklab, var(--color-line) 80%, transparent);
    vertical-align: middle;
  }

  .compare-table tbody tr:last-child th,
  .compare-table tbody tr:last-child td {
    border-bottom: 0;
  }

  .compare-table thead th {
    padding-top: 16px;
    padding-bottom: 16px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--color-mute);
    background: color-mix(in oklab, var(--color-paper-2) 60%, transparent);
  }

  .compare-feature {
    text-align: left !important;
    font-weight: 500;
    color: var(--color-ink-2);
    width: 46%;
  }

  .compare-table tbody tr {
    transition: background-color var(--pp-fast) ease;
  }

  @media (hover: hover) {
    .compare-table tbody tr:hover {
      background: color-mix(in oklab, var(--color-paper-3) 55%, transparent);
    }
  }

  .compare-premium {
    background: color-mix(in oklab, var(--color-accent) 5%, transparent);
    box-shadow: inset 1px 0 0 color-mix(in oklab, var(--color-accent) 18%, transparent);
  }

  .compare-premium-label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: color-mix(in oklab, var(--color-accent) 75%, var(--color-ink));
  }

  :global(.rd-root:not(.dark)) .compare-premium-label {
    color: #1f7a2e;
  }

  .cell-yes,
  .cell-no {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border-radius: 999px;
  }

  .cell-yes {
    color: #06140a;
    background: var(--pp-accent);
  }

  td:not(.compare-premium) .cell-yes {
    color: var(--pp-accent);
    background: var(--pp-accent-soft);
  }

  :global(.rd-root:not(.dark)) .cell-yes {
    color: #ffffff;
    background: #238638;
  }

  :global(.rd-root:not(.dark)) td:not(.compare-premium) .cell-yes {
    color: #1f7a2e;
    background: #e9f6ea;
  }

  .cell-no {
    color: var(--color-mute-2);
  }

  .cell-text {
    color: var(--color-ink-2);
    font-weight: 500;
  }

  .cell-text-strong {
    color: var(--color-ink);
    font-weight: 600;
  }

  /* ---------- FAQ ---------- */
  .faq-list {
    display: grid;
    margin: 0;
  }

  .faq-item {
    padding: 20px 0;
    border-top: 1px solid var(--color-line);
  }

  .faq-item:last-child {
    border-bottom: 1px solid var(--color-line);
  }

  .faq-q {
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.015em;
    color: var(--color-ink);
  }

  .faq-a {
    margin: 8px 0 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--color-mute);
    max-width: 62ch;
  }

  /* ---------- reveal on scroll ----------
     Visible by default so a missed hydration or no-JS visit still shows the plans.
     `html.rd-js` + `.reveal-ready` is the only hidden state, and the action adds
     that only for nodes that are still outside the viewport. */
  .reveal {
    opacity: 1;
    animation: pp-reveal-in 520ms var(--pp-ease) backwards;
    animation-delay: var(--reveal-delay, 0ms);
  }

  .plan-featured.reveal {
    animation:
      pp-spin 9s linear infinite,
      pp-reveal-in 520ms var(--pp-ease) backwards;
    animation-delay: 0s, var(--reveal-delay, 0ms);
  }

  @keyframes pp-reveal-in {
    from {
      opacity: 0;
      transform: translateY(14px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  :global(html.rd-js) .reveal:global(.reveal-ready):not(:global(.is-visible)) {
    animation: none;
    opacity: 0;
    transform: translateY(14px);
    transition: none;
  }

  .reveal:global(.is-visible) {
    opacity: 1;
    transition:
      opacity 520ms var(--pp-ease) var(--reveal-delay, 0ms),
      transform 520ms var(--pp-ease) var(--reveal-delay, 0ms);
  }

  /* Card hover transform must not fight the reveal transition once visible. */
  .plan-card.reveal:global(.is-visible) {
    transition:
      transform var(--pp-medium) var(--pp-ease),
      box-shadow var(--pp-medium) var(--pp-ease),
      border-color var(--pp-medium) ease,
      opacity 520ms var(--pp-ease);
  }

  /* ---------- responsive ---------- */
  @media (max-width: 639px) {
    .compare-table {
      min-width: 0;
      font-size: 13px;
      table-layout: fixed;
    }

    .compare-table th,
    .compare-table td {
      padding: 12px 10px;
    }

    .compare-table thead th {
      font-size: 11px;
      letter-spacing: 0.08em;
    }

    .compare-feature {
      width: 42%;
      padding-left: 14px !important;
      line-height: 1.35;
    }

    .compare-table thead th:nth-child(n + 2) {
      width: 29%;
    }

    .cell-text {
      display: inline-block;
      line-height: 1.3;
    }
  }

  @media (max-width: 767px) {
    .plan-card {
      padding: 26px 20px 22px;
      border-radius: 20px;
    }

    .plan-badge {
      left: 20px;
    }

    .price-amount {
      font-size: 46px;
    }

    .price-currency {
      font-size: 24px;
      margin-top: 5px;
    }

    .price-cents {
      font-size: 26px;
    }

    .trust-row {
      width: 100%;
      gap: 6px 14px;
      font-size: 12.5px;
    }
  }

  @media (max-width: 479px) {
    .billing-toggle {
      width: 100%;
    }

    .billing-option {
      padding: 0 10px;
      font-size: 13.5px;
    }

    .save-pill {
      padding: 0 6px;
      font-size: 10.5px;
    }

    .trust-row li:last-child {
      display: none;
    }
  }

  @media (max-width: 359px) {
    .billing-option {
      gap: 5px;
      padding: 0 6px;
      font-size: 13px;
    }

    .save-pill {
      padding: 0 5px;
      font-size: 10px;
    }

    .price-amount {
      font-size: 42px;
    }
  }

  /* ---------- reduced motion ---------- */
  @media (prefers-reduced-motion: reduce) {
    .hero-enter,
    .plan-featured,
    .plan-featured.reveal,
    .plan-badge::after,
    .reveal,
    .feature,
    :global(html.rd-js) .reveal:global(.reveal-ready):not(:global(.is-visible)),
    :global(html.rd-js) .reveal:global(.reveal-ready):not(:global(.is-visible)) .feature {
      animation: none;
    }

    .reveal,
    .feature,
    .price-meta-line,
    .cta-hint,
    .savings-chip,
    .billing-thumb,
    .plan-card,
    .plan-card.reveal:global(.is-visible),
    .plan-spot,
    :global(html.rd-js) .reveal:global(.reveal-ready):not(:global(.is-visible)) {
      transition: none;
    }

    .reveal,
    .feature,
    :global(html.rd-js) .reveal:global(.reveal-ready):not(:global(.is-visible)),
    :global(html.rd-js) .reveal:global(.reveal-ready):not(:global(.is-visible)) .feature {
      opacity: 1;
      transform: none;
    }

    .plan-card:hover {
      transform: none;
    }

    .plan-spot {
      display: none;
    }
  }
</style>
