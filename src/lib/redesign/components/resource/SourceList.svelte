<script>
  export let heading = 'Sources';
  /** @type {{ label: string, href: string }[]} */
  export let sources = [];
  /** Human-readable date the sources were last checked. */
  export let reviewed = '';

  /** @param {string} href */
  function host(href) {
    try {
      return new URL(href).hostname.replace(/^www\./, '');
    } catch {
      return '';
    }
  }
</script>

{#if sources.length}
  <section id="sources" class="scroll-mt-24 border-t border-[var(--color-line)] py-14 md:py-16">
    <div class="mx-auto max-w-3xl px-5">
      <h2 class="text-[clamp(1.3rem,2vw,1.6rem)] font-semibold tracking-[-0.03em] text-ink">{heading}</h2>
      <p class="mt-3 text-[15px] leading-relaxed text-mute">
        {#if reviewed}Checked against these official pages on {reviewed}.{/if}
        Platforms change their settings and menus often. If something here no longer matches what you see, email
        <a class="underline underline-offset-4 hover:text-ink" href="mailto:hello@loginscout.com">hello@loginscout.com</a>
        and we will fix the page. LoginScout is independent and not affiliated with the companies named here.
      </p>
      <ul class="mt-6 grid gap-2">
        {#each sources as source}
          <li class="text-[15px] leading-relaxed">
            <a
              class="text-ink-2 underline decoration-[var(--color-line)] underline-offset-4 hover:text-ink"
              href={source.href}
              rel="noopener">{source.label}</a
            >
            <span class="text-[13px] text-mute">({host(source.href)})</span>
          </li>
        {/each}
      </ul>
    </div>
  </section>
{/if}
