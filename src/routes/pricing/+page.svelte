<script>
  import Breadcrumbs from '$redesign/components/Breadcrumbs.svelte';
  import LandingFooter from '$redesign/components/LandingFooter.svelte';
  import LandingHeader from '$redesign/components/LandingHeader.svelte';
  import PlanCards from '$redesign/components/pricing/PlanCards.svelte';
  import PricingControls from '$redesign/components/pricing/PricingControls.svelte';
  import Seo from '$redesign/components/Seo.svelte';
  import ValueComparison from '$redesign/components/ValueComparison.svelte';
  import { IconCheck, IconMinus } from '$redesign/icons.js';
  import { DEFAULT_BILLING_INTERVAL, PREMIUM_YEARLY_TRIAL_DAYS, comparisonRows } from '$redesign/pricing.js';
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

  /** @type {'monthly' | 'yearly'} */
  let interval = DEFAULT_BILLING_INTERVAL;
</script>

<Seo
  title="LoginScout Pricing — Free for 5, Premium $4.99/mo"
  description="LoginScout Free is $0 for 5 accounts. Premium is $4.99/month or $49/year (3-day trial on annual). Private temp mail and burner SMS are Premium. Start without a card."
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
          <h1 class="mt-3 max-w-3xl text-[clamp(1.85rem,3.4vw,2.6rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-ink">
            Free to start. Premium when the library grows.
          </h1>
          <p class="mt-4 max-w-xl text-[16px] leading-relaxed text-mute md:text-[17px]">
            One vault for the logins that matter — free to start, no card. Premium unlocks the full stack: bigger library, private temp mail, and burner SMS when you need them.
          </p>
        </div>

        <div class="hero-enter" style="--enter-delay: 90ms">
          <PricingControls bind:interval />
        </div>
      </div>

      <!-- Plan cards -->
      <div class="mt-7 pb-8 md:mt-9">
        <PlanCards bind:interval />
      </div>
    </div>
  </section>

  <!-- Comparison -->
  <section class="mx-auto max-w-6xl px-5 pb-6 pt-14 md:pt-20">
    <div class="reveal max-w-2xl" use:reveal>
      <p class="eyebrow">Compare</p>
      <h2 class="mt-3 text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-ink">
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
      <a class="inline-link" href="/compare">Compare</a>
      <a class="inline-link" href="/compare/loginscout-vs-receive-sms">vs receive-SMS</a>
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
        <h2 class="mt-3 text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-ink">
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
  /* ---------- page tokens (plan cards and the billing toggle carry their own) ---------- */
  .pricing-page {
    --pp-accent: var(--color-accent);
    --pp-accent-soft: color-mix(in oklab, var(--color-accent) 14%, transparent);
    --pp-card: color-mix(in oklab, var(--color-paper-2) 92%, var(--color-paper));
    --pp-shadow-sm: 0 1px 0 color-mix(in oklab, #fff 5%, transparent) inset, 0 10px 30px -14px rgba(0, 0, 0, 0.55);
    --pp-glow: color-mix(in oklab, var(--color-accent) 34%, transparent);
    --pp-ease: cubic-bezier(0.16, 1, 0.3, 1);
    --pp-fast: 180ms;
  }

  :global(.rd-root:not(.dark)) .pricing-page {
    --pp-card: #ffffff;
    --pp-shadow-sm: 0 1px 2px rgba(20, 40, 24, 0.05), 0 10px 26px -12px rgba(20, 40, 24, 0.14);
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

  @media (min-width: 1024px) {
    .hero-layout {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 32px;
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

  /* ---------- reduced motion ---------- */
  @media (prefers-reduced-motion: reduce) {
    .hero-enter,
    .reveal,
    :global(html.rd-js) .reveal:global(.reveal-ready):not(:global(.is-visible)) {
      animation: none;
    }

    .reveal,
    :global(html.rd-js) .reveal:global(.reveal-ready):not(:global(.is-visible)) {
      opacity: 1;
      transform: none;
      transition: none;
    }
  }
</style>
