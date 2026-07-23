<script>
  import {
    IconCheck,
    IconChevronRight,
    IconCrown,
    IconLock,
    IconSparkles,
    IconStar,
    IconX
  } from '@tabler/icons-svelte';

  export let billing = { plan: 'free' };
  export let busy = '';
  export let message = '';
  export let embedded = false;
  export let onClose = null;
  export let onCheckout = () => {};

  let interval = 'monthly';
  let selectedPlan = 'premium';

  const plans = {
    premium: {
      name: 'Premium',
      monthly: 4.99,
      yearly: 49,
      summary: 'For a complete personal account library',
      features: ['Up to 100 accounts', 'Expiry reminders and quick links', 'Every organization tool']
    },
    pro: {
      name: 'Pro',
      monthly: 9.99,
      yearly: 99,
      summary: 'For large libraries with no account limit',
      features: ['Unlimited accounts', 'Everything in Premium', 'Early access to Pro tools']
    }
  };

  $: selected = plans[selectedPlan];
  $: yearlyMonthly = selected.yearly / 12;
  $: yearlySavings = Math.round((1 - selected.yearly / (selected.monthly * 12)) * 100);
  $: displayedPrice = interval === 'yearly' ? `$${selected.yearly}` : `$${selected.monthly.toFixed(2)}`;
  $: priceSuffix = interval === 'yearly' ? '/year' : '/month';
</script>

<section class:embedded class="paywall" aria-labelledby="paywall-title">
  <header class="paywall-topbar">
    <a class="paywall-brand" href="/" aria-label="Account Vault home">
      <span><IconLock size={18} stroke={2.1} /></span>
      Account Vault
    </a>
    {#if onClose}
      <button class="paywall-close" type="button" aria-label="Close upgrade" on:click={onClose}>
        <IconX size={19} stroke={2} />
      </button>
    {/if}
  </header>

  <div class="paywall-copy">
    <span class="paywall-icon" aria-hidden="true"><IconCrown size={25} stroke={1.8} /></span>
    <p class="paywall-kicker"><IconSparkles size={15} stroke={2} /> Account Vault Plus</p>
    <h2 id="paywall-title">Keep every account in one safe place.</h2>
    <p>Choose the space you need. Upgrade, switch, or cancel anytime.</p>
  </div>

  <div class="paywall-proof" aria-label="Customer rating">
    <span class="proof-stars" aria-hidden="true">
      {#each Array(5) as _}<IconStar size={15} stroke={0} fill="currentColor" />{/each}
    </span>
    <strong>Built for private, everyday use</strong>
    <span>Encrypted before your vault leaves this device.</span>
  </div>

  <div class="plan-tabs" role="group" aria-label="Choose a plan">
    {#each Object.entries(plans) as [key, plan]}
      <button
        class:active={selectedPlan === key}
        type="button"
        aria-pressed={selectedPlan === key}
        on:click={() => (selectedPlan = key)}
      >
        <span>
          <strong>{plan.name}</strong>
          <small>{plan.summary}</small>
        </span>
        <b>${plan.monthly.toFixed(2)}<small>/mo</small></b>
      </button>
    {/each}
  </div>

  <div class="billing-choices" role="radiogroup" aria-label="Billing interval">
    <button
      class:selected={interval === 'yearly'}
      role="radio"
      aria-checked={interval === 'yearly'}
      type="button"
      on:click={() => (interval = 'yearly')}
    >
      <span class="choice-label">
        <strong>Yearly</strong>
        <small>${selected.yearly} billed once a year</small>
      </span>
      <span class="choice-value">
        <small>Save {yearlySavings}%</small>
        <strong>${yearlyMonthly.toFixed(2)}/mo</strong>
      </span>
    </button>
    <button
      class:selected={interval === 'monthly'}
      role="radio"
      aria-checked={interval === 'monthly'}
      type="button"
      on:click={() => (interval = 'monthly')}
    >
      <span class="choice-label">
        <strong>Monthly</strong>
        <small>Simple monthly billing</small>
      </span>
      <span class="choice-value"><strong>${selected.monthly.toFixed(2)}/mo</strong></span>
    </button>
  </div>

  <div class="paywall-features">
    {#each selected.features as feature}
      <span><IconCheck size={17} stroke={2.5} /> {feature}</span>
    {/each}
  </div>

  <button
    class="paywall-continue"
    type="button"
    disabled={Boolean(busy) || billing.plan === selectedPlan}
    on:click={() => onCheckout(selectedPlan, interval)}
  >
    <span>
      {busy === selectedPlan
        ? 'Opening secure checkout...'
        : billing.plan === selectedPlan
          ? `${selected.name} is active`
          : `Continue with ${selected.name}`}
    </span>
    {#if busy !== selectedPlan && billing.plan !== selectedPlan}<IconChevronRight size={19} stroke={2.4} />{/if}
  </button>

  <p class="paywall-total">{displayedPrice}{priceSuffix}. Cancel anytime.</p>
  <p class="paywall-security"><IconLock size={14} stroke={2} /> Secure checkout powered by Stripe</p>

  {#if message}
    <p class="paywall-message" role="alert">{message}</p>
  {/if}
</section>

<style>
  .paywall {
    width: min(520px, 100%);
    margin: 0 auto;
    color: var(--text);
  }

  .paywall:not(.embedded) {
    border: 1px solid color-mix(in srgb, var(--accent) 24%, var(--border));
    border-radius: 26px;
    padding: 22px;
    background: var(--panel-strong);
    box-shadow: 0 28px 90px color-mix(in srgb, var(--page) 62%, transparent);
  }

  .paywall-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 34px;
  }

  .paywall-brand {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    color: var(--text);
    font-size: 0.83rem;
    font-weight: 850;
    text-decoration: none;
  }

  .paywall-brand > span,
  .paywall-icon {
    display: grid;
    place-items: center;
    background: var(--accent);
    color: #f8fbff;
  }

  .paywall-brand > span {
    width: 30px;
    height: 30px;
    border-radius: 10px;
  }

  .paywall-close {
    display: grid;
    width: 36px;
    height: 36px;
    place-items: center;
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--panel-soft);
    color: var(--muted);
  }

  .paywall-copy {
    margin: 20px auto 16px;
    text-align: center;
  }

  .paywall-icon {
    width: 48px;
    height: 48px;
    margin: 0 auto 13px;
    border-radius: 16px;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24);
  }

  .paywall-kicker {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin: 0 0 8px;
    color: var(--accent);
    font-size: 0.72rem;
    font-weight: 900;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  h2 {
    max-width: 440px;
    margin: 0 auto;
    font-size: clamp(1.85rem, 6vw, 2.55rem);
    line-height: 1.02;
    letter-spacing: -0.05em;
  }

  .paywall-copy > p:last-child {
    max-width: 400px;
    margin: 10px auto 0;
    color: var(--muted);
    font-size: 0.92rem;
    line-height: 1.5;
  }

  .paywall-proof {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 2px 10px;
    margin: 0 0 14px;
    border-radius: 15px;
    padding: 12px 14px;
    background: color-mix(in srgb, var(--accent) 7%, var(--panel-soft));
  }

  .proof-stars {
    display: flex;
    grid-row: 1 / 3;
    align-items: center;
    color: #e6b91e;
  }

  .paywall-proof strong {
    font-size: 0.78rem;
  }

  .paywall-proof > span:last-child {
    color: var(--muted);
    font-size: 0.71rem;
  }

  .plan-tabs,
  .billing-choices {
    display: grid;
    gap: 9px;
  }

  .plan-tabs {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin-bottom: 12px;
  }

  .plan-tabs button,
  .billing-choices button {
    border: 1px solid var(--border);
    border-radius: 15px;
    background: var(--panel-soft);
    color: var(--text);
    text-align: left;
    transition: border-color 180ms ease, background 180ms ease, transform 180ms ease;
  }

  .plan-tabs button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-width: 0;
    padding: 13px;
  }

  .plan-tabs button.active,
  .billing-choices button.selected {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 8%, var(--panel-strong));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 35%, transparent);
  }

  .plan-tabs span,
  .choice-label,
  .choice-value {
    display: grid;
    gap: 3px;
  }

  .plan-tabs strong,
  .choice-label strong {
    font-size: 0.88rem;
  }

  .plan-tabs small,
  .choice-label small {
    color: var(--muted);
    font-size: 0.67rem;
    line-height: 1.25;
  }

  .plan-tabs b {
    white-space: nowrap;
    font-size: 0.9rem;
  }

  .plan-tabs b small {
    margin-left: 1px;
    font-weight: 700;
  }

  .billing-choices button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    min-height: 62px;
    padding: 12px 14px;
  }

  .choice-value {
    justify-items: end;
    white-space: nowrap;
  }

  .choice-value small {
    color: var(--active);
    font-size: 0.67rem;
    font-weight: 850;
  }

  .choice-value strong {
    font-size: 0.85rem;
  }

  .paywall-features {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 14px;
    margin: 15px 2px;
  }

  .paywall-features span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--muted);
    font-size: 0.73rem;
  }

  .paywall-features :global(svg) {
    color: var(--active);
  }

  .paywall-continue {
    display: flex;
    width: 100%;
    min-height: 54px;
    align-items: center;
    justify-content: center;
    gap: 7px;
    border: 1px solid var(--accent);
    border-radius: 15px;
    background: var(--accent);
    color: #f8fbff;
    font-weight: 900;
    box-shadow: 0 12px 28px color-mix(in srgb, var(--accent) 23%, transparent);
    transition: transform 180ms ease, filter 180ms ease;
  }

  .paywall-continue:not(:disabled):hover {
    filter: brightness(1.06);
  }

  .paywall-continue:not(:disabled):active,
  .plan-tabs button:active,
  .billing-choices button:active {
    transform: scale(0.985);
  }

  .paywall-continue:disabled {
    cursor: default;
    opacity: 0.68;
  }

  .paywall-total,
  .paywall-security {
    margin: 9px 0 0;
    color: var(--muted);
    text-align: center;
    font-size: 0.72rem;
  }

  .paywall-security {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
  }

  .paywall-message {
    margin: 12px 0 0;
    border: 1px solid color-mix(in srgb, #dc2626 30%, var(--border));
    border-radius: 12px;
    padding: 10px 12px;
    background: color-mix(in srgb, #dc2626 8%, var(--panel-strong));
    color: color-mix(in srgb, #dc2626 80%, var(--text));
    font-size: 0.78rem;
    font-weight: 750;
  }

  @media (max-width: 520px) {
    .paywall:not(.embedded) {
      border-radius: 22px 22px 0 0;
      padding: 18px 16px 22px;
    }

    .plan-tabs {
      grid-template-columns: 1fr;
    }

    .paywall-proof {
      grid-template-columns: 1fr;
      text-align: center;
    }

    .proof-stars {
      grid-row: auto;
      justify-content: center;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .plan-tabs button,
    .billing-choices button,
    .paywall-continue {
      transition-duration: 0.01ms;
    }
  }
</style>
