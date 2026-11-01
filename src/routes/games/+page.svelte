<script>
  import '$redesign/components/resource/resource.css';
  import Breadcrumbs from '$redesign/components/Breadcrumbs.svelte';
  import LandingFooter from '$redesign/components/LandingFooter.svelte';
  import LandingHeader from '$redesign/components/LandingHeader.svelte';
  import Seo from '$redesign/components/Seo.svelte';
  import BottomCTA from '$redesign/components/resource/BottomCTA.svelte';
  import { itemListJsonLd, organizationJsonLd } from '$lib/seo.js';

  /** @type {{ upcoming: Card[], games: (Card & { publisher: string })[], guides: Card[] }} */
  export let data;

  /** @typedef {{ href: string, title: string, body: string }} Card */

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/games', name: 'Games' }
  ];

  $: allCards = [...data.upcoming, ...data.games, ...data.guides];
</script>

<Seo
  title="Gaming Account Security by Game: 2FA, Recovery and Scams"
  description="Account security for Fortnite, Roblox, Minecraft, Valorant, CS2 and more: which 2FA each game uses, where backup codes live, recovery paths and scams."
  path="/games"
  pageType="CollectionPage"
  breadcrumbs={crumbs}
  jsonLd={[
    organizationJsonLd(),
    itemListJsonLd({
      name: 'Account security by game',
      description: 'Game security hubs, platform 2FA guides and launch prep, checked against official help pages.',
      path: '/games',
      items: allCards.map((card) => ({ href: card.href, title: card.title }))
    })
  ]}
/>

<div class="resource-page min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

  <main class="mx-auto max-w-6xl px-5 pb-6 pt-10 md:pt-14">
    <div class="max-w-3xl">
      <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">Games</p>
      <h1 class="mt-3 text-[clamp(1.85rem,3.6vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.035em]">
        Account security, game by game
      </h1>
      <p class="mt-4 text-[17px] leading-relaxed text-mute sm:text-[18px]">
        Every game hides its security settings somewhere different. Each hub below covers one game: the account it
        really runs on, the 2FA it supports, where its backup codes live, how recovery works, and the scams aimed at
        its players. Every fact links to the publisher’s own help pages.
      </p>
    </div>

    {#if data.upcoming.length}
      <section class="mt-12" aria-labelledby="upcoming-heading">
        <h2 id="upcoming-heading" class="text-[20px] font-semibold tracking-[-0.02em]">Upcoming launches</h2>
        <p class="mt-2 max-w-2xl text-[15px] leading-relaxed text-mute">
          Release dates, editions and account prep for big launches, updated when the publisher posts news.
        </p>
        <ul class="mt-5 grid gap-3 md:grid-cols-2">
          {#each data.upcoming as card}
            <li>
              <a
                class="resource-guide block h-full rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-5 transition-colors hover:border-[var(--color-mute-2)]"
                href={card.href}
              >
                <span class="block text-[17px] font-semibold tracking-[-0.02em] text-ink">{card.title}</span>
                <span class="mt-1 block text-[14px] leading-relaxed text-mute">{card.body}</span>
              </a>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    <section class="mt-12" aria-labelledby="hubs-heading">
      <h2 id="hubs-heading" class="text-[20px] font-semibold tracking-[-0.02em]">Game security hubs</h2>
      <ul class="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {#each data.games as card}
          <li>
            <a
              class="resource-guide flex h-full flex-col rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] p-5 transition-colors hover:border-[var(--color-mute-2)] hover:bg-[var(--color-paper-2)]"
              href={card.href}
            >
              <span class="text-[17px] font-semibold tracking-[-0.02em] text-ink">{card.title}</span>
              {#if card.publisher}
                <span class="mt-0.5 text-[12px] uppercase tracking-[0.1em] text-mute">{card.publisher}</span>
              {/if}
              <span class="mt-2 text-[14px] leading-relaxed text-mute">{card.body}</span>
            </a>
          </li>
        {/each}
      </ul>
    </section>

    {#if data.guides.length}
      <section class="mt-12" aria-labelledby="guides-heading">
        <h2 id="guides-heading" class="text-[20px] font-semibold tracking-[-0.02em]">Turn on 2FA, platform by platform</h2>
        <p class="mt-2 max-w-2xl text-[15px] leading-relaxed text-mute">
          Most games sign in through a bigger account (Epic, Steam, Riot, Microsoft, PlayStation, Battle.net). Lock
          that down once and every game on it is covered.
        </p>
        <ul class="mt-5 grid gap-2 sm:grid-cols-2">
          {#each data.guides as card}
            <li>
              <a
                class="resource-guide block rounded-[14px] border border-[var(--color-line)] px-4 py-3 transition-colors hover:border-[var(--color-mute-2)] hover:bg-[var(--color-paper-2)]"
                href={card.href}
              >
                <span class="block text-[15px] font-semibold tracking-[-0.01em] text-ink">{card.title}</span>
                <span class="mt-0.5 block text-[13px] leading-relaxed text-mute">{card.body}</span>
              </a>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    <section class="mt-14 max-w-3xl rounded-[18px] border border-[var(--color-line)] p-6" aria-labelledby="method-heading">
      <h2 id="method-heading" class="text-[18px] font-semibold tracking-[-0.02em]">How these pages are made</h2>
      <p class="mt-3 text-[15px] leading-relaxed text-ink-2">
        We only state what a publisher’s own help center, support site or official news says, and each page shows the
        date we last checked those sources. If a menu moves or a rule changes, email
        <a class="underline underline-offset-4" href="mailto:hello@loginscout.com">hello@loginscout.com</a> and we fix
        it. LoginScout is an independent vault and is not affiliated with any of the companies named here. We never
        sell, create or recover game accounts. Read our <a class="underline underline-offset-4" href="/editorial-policy">editorial policy</a>.
      </p>
    </section>
  </main>

  <BottomCTA
    title="Keep every game login, code and recovery detail together."
    body="A free vault holds up to 5 accounts with notes and authenticator codes. Premium holds up to 100."
    primaryCta="Create a free vault"
    primaryHref="/signup"
    secondaryCta="See pricing"
    secondaryHref="/pricing"
  />
  <LandingFooter />
</div>
