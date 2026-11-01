<script>
  import Breadcrumbs from '$redesign/components/Breadcrumbs.svelte';
  import LandingFooter from '$redesign/components/LandingFooter.svelte';
  import LandingHeader from '$redesign/components/LandingHeader.svelte';
  import Seo from '$redesign/components/Seo.svelte';
  import { blogPosts } from '$redesign/landing-content.js';
  import { editorialGuideLinks } from '$redesign/guide-pages.js';
  import { gameGuideKindLabels, gameGuideLinksByKind } from '$redesign/game-guide-pages.js';
  import { guideLinks } from '$lib/seo-catalog.js';
  import { itemListJsonLd, organizationJsonLd } from '$lib/seo.js';

  /** @type {{ securityGuides: { href: string, title: string, body: string }[], gameHubs: { href: string, title: string, body: string }[] }} */
  export let data;

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/guides', name: 'Guides' }
  ];

  const editorialHrefs = new Set(editorialGuideLinks.map((link) => link.href));
  const otherGuides = guideLinks.filter((link) => !editorialHrefs.has(link.href));
  const gameGuideSections = Object.entries(gameGuideLinksByKind).map(([kind, links]) => ({
    heading: gameGuideKindLabels[kind],
    links
  }));
  const gameGuideLinks = gameGuideSections.flatMap((section) => section.links);
</script>

<Seo
  title="Guides — game signups, temp email, and vault storage | LoginScout"
  description="How to make game accounts on official sites, plus LoginScout guides for organizing alts, temp email, burner SMS, MFA, and vault storage."
  path="/guides"
  jsonLd={[
    organizationJsonLd(),
    itemListJsonLd({
      name: 'LoginScout guides',
      description: 'Official game signups, then store the login — plus editorial guides for alts, temp email, and burner SMS.',
      path: '/guides',
      items: [
        ...editorialGuideLinks.map((link) => ({ href: link.href, title: link.label || link.title })),
        ...data.securityGuides.map((card) => ({ href: card.href, title: card.title })),
        ...gameGuideLinks.map((link) => ({ href: link.href, title: link.label || link.title })),
        ...otherGuides.map((link) => ({ href: link.href, title: link.label || link.title }))
      ]
    })
  ]}
  pageType="CollectionPage"
  breadcrumbs={crumbs}
/>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

  <main class="mx-auto max-w-3xl px-5 py-12 md:py-16">
    <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">Guides</p>
    <h1 class="mt-3 text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-[-0.035em]">
      Official signups, then store the login
    </h1>
    <p class="mt-4 text-[17px] leading-relaxed text-mute">
      Game how-tos describe the platform’s own account creation. LoginScout stores the result. We do not sell accounts.
    </p>
    <p class="mt-4 text-[16px] leading-relaxed text-ink-2">
      Start with the editorial guides if you are organizing alts or using disposable mail/SMS for a signup you own. The alt-accounts guide includes a practical checklist you can run on a free vault. Use a how-to only for the official launcher flow, then save the login in the vault.
      The product page for a vault-tied reusable inbox is
      <a class="underline underline-offset-4 hover:text-ink" href="/temporary-email">permanent temp mail</a>.
      That page is not a second copy of the game-signup guide.
    </p>

    <h2 class="mt-12 text-[20px] font-semibold">Editorial guides</h2>
    <ul class="mt-4 grid gap-4">
      {#each editorialGuideLinks as link}
        <li class="rounded-[16px] border border-[var(--color-line)] p-4">
          <a class="text-[16px] font-semibold underline-offset-4 hover:underline" href={link.href}>{link.label}</a>
        </li>
      {/each}
    </ul>

    {#if data.securityGuides.length}
      <h2 class="mt-12 text-[20px] font-semibold">Turn on 2FA and keep your backup codes</h2>
      <ul class="mt-4 grid gap-3">
        {#each data.securityGuides as card}
          <li class="rounded-[16px] border border-[var(--color-line)] p-4">
            <a class="text-[16px] font-semibold underline-offset-4 hover:underline" href={card.href}>{card.title}</a>
            <p class="mt-1 text-[14px] leading-relaxed text-mute">{card.body}</p>
          </li>
        {/each}
      </ul>
    {/if}

    {#if data.gameHubs.length}
      <h2 class="mt-12 text-[20px] font-semibold">Account security by game</h2>
      <ul class="mt-4 grid gap-2 text-[15px] sm:grid-cols-2">
        {#each data.gameHubs as card}
          <li>
            <a class="underline underline-offset-4 hover:text-ink" href={card.href}>{card.title}</a>
          </li>
        {/each}
      </ul>
      <p class="mt-3 text-[15px]">
        <a class="underline underline-offset-4 hover:text-ink" href="/games">All game security hubs</a>
      </p>
    {/if}

    {#each gameGuideSections as section}
      <h2 class="mt-12 text-[20px] font-semibold">{section.heading}</h2>
      <ul class="mt-4 grid gap-2 text-[15px]">
        {#each section.links as link}
          <li>
            <a class="underline underline-offset-4 hover:text-ink" href={link.href}>{link.label}</a>
          </li>
        {/each}
      </ul>
    {/each}

    <h2 class="mt-12 text-[20px] font-semibold">Official game signups, then storage</h2>
    <ul class="mt-4 grid gap-2 text-[15px]">
      {#each otherGuides as link}
        <li>
          <a class="underline underline-offset-4 hover:text-ink" href={link.href}>{link.label}</a>
        </li>
      {/each}
    </ul>

    <h2 class="mt-12 text-[20px] font-semibold">From the blog</h2>
    <ul class="mt-4 grid gap-2 text-[15px]">
      {#each blogPosts as post}
        <li>
          <a class="underline underline-offset-4 hover:text-ink" href="/blog/{post.slug}">{post.title}</a>
        </li>
      {/each}
    </ul>
  </main>

  <LandingFooter />
</div>
