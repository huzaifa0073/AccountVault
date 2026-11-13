<script>
  import { createEventDispatcher } from 'svelte';
  import Button from '../components/Button.svelte';
  import Modal from '../components/Modal.svelte';
  import { billingOptions, paywallFeatures } from '../demo-data.js';
  import { IconCheck, IconLock } from '../icons.js';
  import { PREMIUM_MONTHLY_PRICE, PREMIUM_YEARLY_PRICE, PREMIUM_YEARLY_TRIAL_DAYS, formatMoney } from '../pricing.js';
  import { ANDROID_APP_PREMIUM_NOTE, androidApp } from '../../../app/android-app-mode.js';
  import { billingNoticeTone } from '../premium-preview.js';

  export let open = false;
  export let selected = 'yearly';
  export let busy = false;
  /** Checkout error from the billing API, shown above the button. */
  export let message = '';
  export let title = 'Upgrade to Premium';
  export let reason = 'You have reached the 5 account limit on the Free plan.';
  /** Optional context-specific benefit list; defaults to the general Premium list. */
  export let features = paywallFeatures;
  /** Optional reassurance shown under the benefits (e.g. that saved accounts are safe). */
  export let note = '';

  const dispatch = createEventDispatcher();

  $: checkoutLabel = selected === 'yearly' ? `Try Premium free for ${PREMIUM_YEARLY_TRIAL_DAYS} days` : 'Continue to checkout';
  $: checkoutHint =
    selected === 'yearly'
      ? `Then ${formatMoney(PREMIUM_YEARLY_PRICE, { trimZeros: true })}/year. Cancel before the trial ends and you won't be charged.`
      : `No trial. ${formatMoney(PREMIUM_MONTHLY_PRICE)}/month. Cancel anytime.`;

  // The detail is the billing interval; the plan is always Premium.
  function checkout() {
    dispatch('checkout', selected);
  }
</script>

{#if $androidApp}
  <!-- Android app (Google Play): no plans, prices, or checkout. Just say what it is. -->
  <Modal bind:open width="max-w-[480px]" title="LoginScout Premium" on:close>
    <p class="text-[14px] leading-[1.5] text-ink">{ANDROID_APP_PREMIUM_NOTE}</p>
    {#if note}
      <p class="mt-3 text-[12.5px] text-mute">{note}</p>
    {/if}
    <svelte:fragment slot="footer">
      <Button block size="lg" variant="secondary" on:click={() => dispatch('close')}>OK</Button>
    </svelte:fragment>
  </Modal>
{:else}
<Modal bind:open width="max-w-[480px]" {title} subtitle={reason} on:close>
  <div class="grid gap-2">
    {#each billingOptions as option (option.id)}
      <button
        type="button"
        class="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border px-4 py-3.5 text-left transition-colors duration-150 {selected ===
        option.id
          ? 'border-[var(--color-ink)] bg-[var(--color-paper-2)]'
          : 'border-[var(--color-line)] hover:border-[var(--color-mute-2)]'}"
        aria-pressed={selected === option.id}
        on:click={() => (selected = option.id)}
      >
        <span class="min-w-0">
          <span class="flex flex-wrap items-center gap-2">
            <span class="text-[13px] font-medium text-ink">{option.name}</span>
            {#if option.badge}
              <span class="rounded-full bg-[var(--color-paper-3)] px-2 py-0.5 text-[11px] text-ink">{option.badge}</span>
            {/if}
            {#if option.save}
              <span
                class="rounded-full bg-[color-mix(in_oklab,var(--color-ok)_12%,transparent)] px-2 py-0.5 text-[11px] font-medium text-ok"
                >{option.save}</span
              >
            {/if}
          </span>
          <span class="mt-0.5 block text-[12px] text-mute">{option.detail}</span>
        </span>
        <span class="shrink-0 text-[14px] font-semibold text-ink">{option.price}</span>
      </button>
    {/each}
  </div>

  <ul class="mt-4 grid gap-1.5">
    {#each features as feature}
      <li class="flex items-center gap-2 text-[13px] text-ink">
        <IconCheck size={15} stroke={2} class="shrink-0 text-ok" />
        {feature}
      </li>
    {/each}
  </ul>
  {#if note}
    <p class="mt-3 text-[12.5px] text-mute">{note}</p>
  {/if}

  <svelte:fragment slot="footer">
    {#if message}
      <!-- A closed checkout is news, not an error: only real problems are shown in red. -->
      {#if billingNoticeTone(message) === 'error'}
        <p class="mb-2.5 text-center text-[12.5px] text-danger" role="alert">{message}</p>
      {:else}
        <p class="mb-2.5 text-center text-[12.5px] text-mute" role="status">{message}</p>
      {/if}
    {/if}
    <Button block size="lg" disabled={busy} on:click={checkout}>
      {#if busy}
        Opening secure checkout…
      {:else}
        {checkoutLabel}
      {/if}
    </Button>
    <p class="mt-2.5 text-center text-[12px] text-mute">{checkoutHint}</p>
    <p class="mt-1 flex items-center justify-center gap-1.5 text-[12px] text-mute">
      <IconLock size={13} stroke={1.8} />
      Secure checkout by Stripe
    </p>
  </svelte:fragment>
</Modal>
{/if}
