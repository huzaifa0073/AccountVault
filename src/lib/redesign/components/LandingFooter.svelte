<script>
  import LogoMark from './LogoMark.svelte';
  import { footerGroups } from '../nav.js';
  import { androidApp, androidAppLinks } from '../../../app/android-app-mode.js';

  // The Android app leaves out marketing pages like Pricing (Google Play rules).
  $: groups = footerGroups
    .map((group) => ({ ...group, links: androidAppLinks(group.links, $androidApp) }))
    .filter((group) => group.links.length);
</script>

<footer class="border-t border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-12">
  <div class="mx-auto grid max-w-6xl gap-10 sm:grid-cols-2 md:grid-cols-[1.45fr_repeat(4,minmax(0,1fr))]">
    <div>
      <a href="/" class="inline-flex items-center gap-2.5 text-ink" aria-label="LoginScout home">
        <LogoMark size={26} />
        <span class="text-[15px] font-semibold tracking-[-0.03em]">LoginScout</span>
      </a>
      <p class="mt-4 max-w-xs text-[14px] leading-relaxed text-mute">
        {#if $androidApp}
          <!-- Android app: burner numbers are not in the app. -->
          A private account library for gaming logins, recovery context, and temporary email.
        {:else}
          A private account library for gaming logins, recovery context, temporary email, and burner numbers.
        {/if}
      </p>
    </div>

    {#each groups as group}
      <div>
        <p class="text-[13px] font-semibold text-ink">{group.heading}</p>
        <nav class="mt-4 grid gap-2.5 text-[13px] text-mute" aria-label="{group.heading} links">
          {#each group.links as link}
            <a href={link.href} class="transition-colors hover:text-ink">{link.label}</a>
          {/each}
        </nav>
      </div>
    {/each}
  </div>

  <div
    class="mx-auto mt-12 flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-[var(--color-line)] pt-6 text-[12px] text-mute"
  >
    <span>© {new Date().getFullYear()} LoginScout</span>
    <span class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <a class="transition-colors hover:text-ink" href="https://fazier.com" target="_blank" rel="noopener"
        >Featured on Fazier</a
      >
      <a
        class="transition-colors hover:text-ink"
        href="https://www.instagram.com/login_scout"
        target="_blank"
        rel="noopener noreferrer">@login_scout</a
      >
    </span>
  </div>
</footer>
