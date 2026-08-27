<script>
  import Button from '$redesign/components/Button.svelte';
  import Breadcrumbs from '$redesign/components/Breadcrumbs.svelte';
  import LandingFooter from '$redesign/components/LandingFooter.svelte';
  import LandingHeader from '$redesign/components/LandingHeader.svelte';
  import Seo from '$redesign/components/Seo.svelte';
  import { billingOptions, demoPlans } from '$redesign/demo-data.js';
  import { faqJsonLd, organizationJsonLd } from '$lib/seo.js';

  const faqs = [
    {
      question: 'Do I need a card to start?',
      answer: 'No. The free vault is five accounts, local encryption, and encrypted backups. Upgrade when you need more room or Premium tools.'
    },
    {
      question: 'What does Premium cost?',
      answer: 'The pricing on this page matches the homepage: $4.99 per month, or $49 per year. Yearly billing currently includes a 3-day free trial. Terms says prices can change.'
    },
    {
      question: 'What are burner numbers billed as?',
      answer: 'Premium includes a monthly quota purchased through 5sim. If 5sim is unavailable, numbers may fail. Details are in Terms and the burner numbers page.'
    }
  ];

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/pricing', name: 'Pricing' }
  ];
</script>

<Seo
  title="Pricing — Free and Premium vaults | LoginScout"
  description="LoginScout Free is $0 for up to 5 accounts. Premium is $4.99/month or $49/year with a larger library, encrypted sync, temp mail, and burner SMS. Start without a card."
  path="/pricing"
  jsonLd={[organizationJsonLd(), faqJsonLd(faqs)]}
/>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

  <section class="mx-auto max-w-6xl px-5 pb-8 pt-10">
    <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">Pricing</p>
    <h1 class="mt-3 text-[clamp(2.1rem,4vw,3.4rem)] font-semibold tracking-[-0.05em]">
      Free to start. Premium when the library grows.
    </h1>
    <p class="mt-4 max-w-2xl text-[17px] leading-relaxed text-mute">
      These are the plans shown on the LoginScout homepage. Features, limits, and prices can change — see Terms.
    </p>
  </section>

  <section class="mx-auto grid max-w-6xl gap-4 px-5 pb-6 md:grid-cols-2">
    {#each demoPlans as plan}
      <article
        class="rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-6 md:p-8"
        class:ring-1={plan.featured}
        class:ring-[var(--color-line)]={plan.featured}
      >
        <p class="text-[13px] font-semibold">{plan.name}</p>
        <p class="mt-3 text-[36px] font-semibold tracking-[-0.05em]">
          {plan.price}<span class="ml-1 text-[16px] font-medium text-mute">{plan.period}</span>
        </p>
        {#if plan.note}
          <p class="mt-1 text-[13px] text-mute">{plan.note}</p>
        {/if}
        <ul class="mt-6 grid gap-2 text-[15px] text-ink-2">
          {#each plan.features as feature}
            <li>{feature}</li>
          {/each}
        </ul>
        <div class="mt-8">
          <Button href="/signup" size="md">{plan.featured ? 'Create vault for Premium' : 'Start free'}</Button>
        </div>
      </article>
    {/each}
  </section>

  <section class="mx-auto max-w-6xl px-5 py-10">
    <h2 class="text-[20px] font-semibold tracking-[-0.04em]">Premium billing options</h2>
    <div class="mt-4 grid gap-3 md:grid-cols-2">
      {#each billingOptions as option}
        <div class="rounded-[14px] border border-[var(--color-line)] p-5">
          <p class="font-semibold">{option.name}</p>
          {#if option.badge}
            <p class="mt-1 text-[12px] uppercase tracking-[0.12em] text-mute">{option.badge}</p>
          {/if}
          <p class="mt-2 text-[22px] font-semibold">{option.price}</p>
          <p class="mt-1 text-[14px] text-mute">{option.detail}</p>
          {#if option.save}
            <p class="mt-2 text-[13px]">{option.save}</p>
          {/if}
        </div>
      {/each}
    </div>
    <p class="mt-6 max-w-2xl text-[14px] text-mute">
      Burner SMS and temp mail depend on providers. LoginScout does not sell game accounts. Payments go through Stripe.
    </p>
    <nav class="mt-6 flex flex-wrap gap-4 text-[14px]" aria-label="Related">
      <a class="underline underline-offset-4" href="/features">Features</a>
      <a class="underline underline-offset-4" href="/terms">Terms</a>
      <a class="underline underline-offset-4" href="/faq">FAQ</a>
    </nav>
  </section>

  <section class="border-t border-[var(--color-line)] px-5 py-14">
    <div class="mx-auto max-w-3xl">
      <h2 class="text-[22px] font-semibold">Pricing questions</h2>
      <dl class="mt-8 grid gap-6">
        {#each faqs as item}
          <div>
            <dt class="font-semibold">{item.question}</dt>
            <dd class="mt-2 text-mute">{item.answer}</dd>
          </div>
        {/each}
      </dl>
    </div>
  </section>

  <LandingFooter />
</div>
