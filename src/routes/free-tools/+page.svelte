<script>
  import Breadcrumbs from '$redesign/components/Breadcrumbs.svelte';
  import Button from '$redesign/components/Button.svelte';
  import LandingFooter from '$redesign/components/LandingFooter.svelte';
  import LandingHeader from '$redesign/components/LandingHeader.svelte';
  import Seo from '$redesign/components/Seo.svelte';
  import { IconArrowRight } from '$redesign/icons.js';
  import { FREE_TOOLS_HUB, allFreeTools, freeTempMailTool, ogImageFor, toolPages } from '$lib/free-tools/tool-pages.js';
  import { itemListJsonLd, organizationJsonLd } from '$lib/seo.js';

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: FREE_TOOLS_HUB.path, name: FREE_TOOLS_HUB.name }
  ];

  const byPath = (path) => allFreeTools.find((tool) => tool.path === path);
  const groups = [
    {
      title: 'Passwords and 2FA',
      tools: toolPages.filter((tool) => tool.family === 'security')
    },
    {
      title: 'Usernames and gamertags',
      tools: toolPages.filter((tool) => tool.family === 'username')
    },
    {
      title: 'Email',
      tools: [byPath(freeTempMailTool.path)]
    }
  ];
</script>

<Seo
  title={FREE_TOOLS_HUB.metaTitle}
  description={FREE_TOOLS_HUB.description}
  path={FREE_TOOLS_HUB.path}
  image={ogImageFor(FREE_TOOLS_HUB.path)}
  pageType="CollectionPage"
  breadcrumbs={crumbs}
  jsonLd={[
    organizationJsonLd(),
    itemListJsonLd({
      name: 'LoginScout free tools',
      description: FREE_TOOLS_HUB.description,
      path: FREE_TOOLS_HUB.path,
      items: allFreeTools.map((tool) => ({ href: tool.path, title: tool.name }))
    })
  ]}
/>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

  <main>
    <section class="border-b border-[var(--color-line)]">
      <div class="mx-auto max-w-4xl px-5 pb-12 pt-12 md:pb-16 md:pt-16">
        <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">Free tools</p>
        <h1 class="mt-3 text-[clamp(2.1rem,5vw,3.4rem)] font-semibold leading-[1.05] tracking-[-0.05em] text-ink">
          Free tools for your game accounts
        </h1>
        <p class="mt-5 max-w-2xl text-[18px] leading-relaxed text-mute">
          Make a strong password, test the one you have, get a 2FA code, find a username that fits, or catch a verification
          email. No signup. The password and 2FA tools run entirely in your browser, and the username generator adds AI ideas
          when you ask for them.
        </p>
      </div>
    </section>

    {#each groups as group, index}
      <section class="border-b border-[var(--color-line)] py-12 md:py-16 {index % 2 ? 'bg-[var(--color-paper-2)]' : ''}">
        <div class="mx-auto max-w-4xl px-5">
          <h2 class="text-[clamp(1.4rem,2.6vw,1.9rem)] font-semibold tracking-[-0.04em] text-ink">{group.title}</h2>
          <ul class="mt-6 grid gap-3 sm:grid-cols-2">
            {#each group.tools as tool}
              <li>
                <a
                  href={tool.path}
                  class="group flex h-full items-start justify-between gap-3 rounded-[16px] border border-[var(--color-line)] bg-[var(--color-paper)] p-5 transition-colors hover:border-[var(--color-mute-2)]"
                >
                  <span>
                    <span class="block text-[16px] font-semibold tracking-[-0.02em] text-ink">{tool.name}</span>
                    <span class="mt-1 block text-[14px] leading-relaxed text-mute">{tool.short}</span>
                  </span>
                  <IconArrowRight size={17} stroke={1.9} class="mt-1 shrink-0 text-mute transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </a>
              </li>
            {/each}
          </ul>
        </div>
      </section>
    {/each}

    <section class="py-16 md:py-20">
      <div class="mx-auto max-w-4xl px-5">
        <h2 class="text-[clamp(1.6rem,3vw,2.2rem)] font-semibold tracking-[-0.04em] text-ink">Why these tools are free</h2>
        <p class="mt-4 max-w-2xl text-[16px] leading-[1.75] text-ink-2">
          They are the jobs that come right before you save a login. When you are ready to keep the account, the password, the
          2FA key, and the recovery notes together, LoginScout is a private vault for gaming logins. It is free for 5 accounts.
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <Button href="/signup">Create free vault</Button>
          <Button variant="secondary" href="/features">See what the vault does</Button>
        </div>
      </div>
    </section>
  </main>

  <LandingFooter />
</div>
