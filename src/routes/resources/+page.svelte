<script>
  import Breadcrumbs from '$redesign/components/Breadcrumbs.svelte';
  import LandingFooter from '$redesign/components/LandingFooter.svelte';
  import LandingHeader from '$redesign/components/LandingHeader.svelte';
  import Seo from '$redesign/components/Seo.svelte';
  import { blogPosts } from '$redesign/blog-content.js';
  import { itemListJsonLd, organizationJsonLd } from '$lib/seo.js';
  import { FREE_TOOLS_HUB, allFreeTools } from '$lib/free-tools/tool-pages.js';

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/resources', name: 'Resources' }
  ];

  const groups = [
    {
      title: 'Start here',
      links: [
        { href: '/what-is-loginscout', label: 'What is LoginScout' },
        { href: '/features', label: 'Features' },
        { href: '/how-it-works', label: 'How it works' },
        { href: '/pricing', label: 'Pricing' },
        { href: '/faq', label: 'FAQ' },
        { href: '/help', label: 'Help Center' }
      ]
    },
    {
      title: 'Product guides',
      links: [
        { href: '/guides', label: 'All guides' },
        { href: '/games', label: 'Account security by game' },
        { href: '/games/upcoming/gta-6', label: 'GTA 6 release date and account prep' },
        { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' },
        { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
        { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
        { href: '/guides/connect-ai-apps', label: 'Connect LoginScout to AI apps' },
        { href: '/temporary-email', label: 'Permanent temp mail' },
        { href: '/how-to-make-a-gta-6-account', label: 'How to make a GTA 6 account' },
        { href: '/burner-numbers', label: 'Burner numbers' },
        { href: '/account-generator', label: 'Account generator' },
        { href: '/authenticator', label: 'Authenticator' },
        { href: '/gaming-password-manager', label: 'Gaming password manager' },
        { href: '/account-storage', label: 'Account storage' },
        { href: '/use-cases', label: 'Use cases' },
        { href: '/integrations', label: 'Integrations' }
      ]
    },
    {
      title: 'Free tools',
      links: [
        { href: FREE_TOOLS_HUB.path, label: 'All free tools' },
        ...allFreeTools.map((tool) => ({ href: tool.path, label: tool.name }))
      ]
    },
    {
      title: 'Compare',
      links: [
        { href: '/compare', label: 'Compare hub' },
        { href: '/compare/loginscout-vs-bitwarden', label: 'LoginScout vs Bitwarden' },
        { href: '/compare/loginscout-vs-1password', label: 'LoginScout vs 1Password' },
        { href: '/compare/loginscout-vs-proton-pass', label: 'LoginScout vs Proton Pass' },
        { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' },
        { href: '/compare/loginscout-vs-receive-sms', label: 'LoginScout vs public receive-SMS' },
        { href: '/compare/loginscout-vs-spreadsheet', label: 'LoginScout vs a spreadsheet' }
      ]
    },
    {
      title: 'Trust',
      links: [
        { href: '/security', label: 'Security' },
        { href: '/privacy', label: 'Privacy' },
        { href: '/terms', label: 'Terms' },
        { href: '/delete-account', label: 'Delete your account' },
        { href: '/editorial-policy', label: 'Editorial policy' },
        { href: '/about', label: 'About' },
        { href: '/contact', label: 'Contact' }
      ]
    }
  ];
</script>

<Seo
  title="Resources — guides, FAQ, blog, and glossary | LoginScout"
  description="Guides, FAQ, blog, glossary, and product docs for LoginScout — vaults, temp email, burner numbers, and encryption."
  path="/resources"
  jsonLd={[
    organizationJsonLd(),
    itemListJsonLd({
      name: 'LoginScout resources',
      description: 'Guides, FAQ, blog, glossary, and product docs for LoginScout.',
      path: '/resources',
      items: groups.flatMap((group) => group.links).map((link) => ({ href: link.href, title: link.label }))
    })
  ]}
  pageType="CollectionPage"
  breadcrumbs={crumbs}
/>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

  <main class="mx-auto max-w-6xl px-5 py-12 md:py-16">
    <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">Resources</p>
    <h1 class="mt-3 text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-[-0.035em]">Library for humans and crawlers</h1>
    <p class="mt-4 max-w-2xl text-[17px] text-mute">
      Everything public that is worth bookmarking. Private app screens are not listed.
    </p>

    <div class="mt-12 grid gap-10 md:grid-cols-2 lg:grid-cols-4">
      {#each groups as group}
        <section>
          <h2 class="text-[16px] font-semibold">{group.title}</h2>
          <ul class="mt-4 grid gap-2 text-[14px]">
            {#each group.links as link}
              <li>
                <a class="underline decoration-[var(--color-line)] underline-offset-4 hover:text-ink" href={link.href}
                  >{link.label}</a
                >
              </li>
            {/each}
          </ul>
        </section>
      {/each}
    </div>

    <section class="mt-14">
      <h2 class="text-[16px] font-semibold">Latest blog posts</h2>
      <ul class="mt-4 grid gap-2 text-[14px]">
        {#each blogPosts as post}
          <li>
            <a class="underline underline-offset-4" href="/blog/{post.slug}">{post.title}</a>
          </li>
        {/each}
      </ul>
      <p class="mt-4 text-[14px]">
        <a class="underline underline-offset-4" href="/blog">All posts</a>
        ·
        <a class="underline underline-offset-4" href="/guides">Guides</a>
        ·
        <a class="underline underline-offset-4" href="/glossary">Glossary</a>
        ·
        <a class="underline underline-offset-4" href="/compare">Compare</a>
      </p>
    </section>
  </main>

  <LandingFooter />
</div>
