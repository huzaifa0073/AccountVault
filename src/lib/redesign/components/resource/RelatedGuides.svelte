<script>
  import {
    IconArrowRight,
    IconBookmark,
    IconDeviceGamepad2,
    IconLock,
    IconMail,
    IconNotes,
    IconPhone,
    IconShieldLock
  } from '../../icons.js';
  import { describeGuide } from './guide-blurbs.js';

  export let heading = 'Related guides';
  /** @type {{ href: string, label?: string, title?: string, body?: string }[]} */
  export let links = [];

  $: cards = (links || [])
    .filter((link) => link?.href)
    .map((link) => ({
      href: link.href,
      title: link.title || link.label || link.href,
      body: describeGuide(link)
    }));

  /** @param {string} href */
  function iconFor(href) {
    if (/temp|mail/.test(href)) return IconMail;
    if (/burner|sms|phone/.test(href)) return IconPhone;
    if (/authenticator|mfa|security/.test(href)) return IconShieldLock;
    if (/how-to-make|gaming/.test(href)) return IconDeviceGamepad2;
    if (/storage|vault|account-generator/.test(href)) return IconLock;
    if (href.startsWith('/blog')) return IconNotes;
    return IconBookmark;
  }
</script>

{#if cards.length}
  <section class="border-t border-[var(--color-line)] py-16 md:py-20" aria-label={heading}>
    <div class="mx-auto max-w-6xl px-5">
      <h2 class="text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">{heading}</h2>
      <div class="mt-8 grid gap-3 sm:grid-cols-2">
        {#each cards as card}
          <a
            class="resource-guide group flex min-h-12 items-start gap-3 rounded-[16px] border border-[var(--color-line)] bg-[var(--color-paper)] p-4 transition-[border-color,background-color] duration-150 hover:border-[var(--color-mute-2)] hover:bg-[var(--color-paper-2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
            href={card.href}
          >
            <span
              class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-[var(--color-line)] bg-[var(--color-paper-2)] text-ink"
            >
              <svelte:component this={iconFor(card.href)} size={16} stroke={1.7} />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block text-[15px] font-semibold tracking-[-0.02em] text-ink">{card.title}</span>
              <span class="mt-1 block text-[13px] leading-relaxed text-mute">{card.body}</span>
            </span>
            <span class="mt-1 shrink-0 text-mute transition-transform duration-150 group-hover:translate-x-0.5">
              <IconArrowRight size={16} stroke={1.7} />
            </span>
          </a>
        {/each}
      </div>
    </div>
  </section>
{/if}
