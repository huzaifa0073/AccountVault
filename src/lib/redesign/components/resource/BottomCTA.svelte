<script>
  import Button from '../Button.svelte';

  export let title = 'Keep the identity with the login.';
  export let body =
    'Create a free vault, then upgrade for a private temp mailbox and burner numbers when the library grows.';
  export let primaryCta = 'Create free vault';
  export let primaryHref = '/signup';
  export let secondaryCta = 'See pricing';
  export let secondaryHref = '/pricing';
</script>

<section class="border-t border-[var(--color-line)] py-16 md:py-20">
  <div class="mx-auto max-w-6xl px-5">
    <div
      class="flex flex-col items-start gap-6 rounded-[22px] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-6 py-8 md:px-10 md:pr-16"
    >
      <div class="max-w-xl">
        <h2 class="text-[clamp(1.45rem,3vw,1.8rem)] font-semibold tracking-[-0.04em] text-ink">{title}</h2>
        {#if body}
          <p class="mt-2 text-[15px] leading-relaxed text-mute">{body}</p>
        {/if}
      </div>
      <div class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
        {#if primaryCta}
          <Button href={primaryHref} class="w-full sm:w-auto">{primaryCta}</Button>
        {/if}
        {#if secondaryCta && secondaryHref}
          <Button variant="secondary" href={secondaryHref} class="w-full sm:w-auto">{secondaryCta}</Button>
        {/if}
      </div>
    </div>
  </div>
</section>
