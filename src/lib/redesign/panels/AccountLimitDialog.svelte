<script>
  import { createEventDispatcher, tick } from 'svelte';
  import Button from '../components/Button.svelte';
  import Modal from '../components/Modal.svelte';
  import { accountLimitPromptCopy } from '../../../app/session/account-limit.js';

  export let open = false;
  export let busy = false;
  /** Checkout error from the billing API, shown above the buttons. */
  export let message = '';

  const dispatch = createEventDispatcher();
  const copy = accountLimitPromptCopy();
  let ctaWrap;

  $: if (open) void focusCta();

  async function focusCta() {
    await tick();
    ctaWrap?.querySelector?.('button')?.focus();
  }

  function checkout() {
    dispatch('checkout', 'yearly');
  }

  function dismiss() {
    dispatch('close');
  }
</script>

<Modal bind:open width="max-w-[440px]" title={copy.headline} on:close>
  <p class="text-[14px] leading-[1.5] text-ink">{copy.body}</p>

  <svelte:fragment slot="footer">
    {#if message}
      <p class="mb-2.5 text-center text-[12.5px] text-danger" role="alert">{message}</p>
    {/if}
    <div bind:this={ctaWrap}>
    <Button block size="lg" disabled={busy} on:click={checkout}>
      {#if busy}
        Opening secure checkout…
      {:else}
        {copy.cta}
      {/if}
    </Button>
    </div>
    <Button class="mt-2" block variant="secondary" disabled={busy} on:click={dismiss}>
      {copy.dismiss}
    </Button>
    <p class="mt-2.5 text-center text-[12px] leading-relaxed text-mute">{copy.finePrint}</p>
  </svelte:fragment>
</Modal>
