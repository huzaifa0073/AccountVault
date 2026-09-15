<script>
  import Breadcrumbs from '$redesign/components/Breadcrumbs.svelte';
  import LandingFooter from '$redesign/components/LandingFooter.svelte';
  import LandingHeader from '$redesign/components/LandingHeader.svelte';
  import Seo from '$redesign/components/Seo.svelte';
  import { blogPosts } from '$redesign/landing-content.js';
  import { guideLinks } from '$lib/seo-catalog.js';
  import { organizationJsonLd } from '$lib/seo.js';

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/guides', name: 'Guides' }
  ];
</script>

<Seo
  title="Guides — game signups, temp email, and vault storage | LoginScout"
  description="How to make game accounts on official sites, plus LoginScout guides for temp email, burner numbers, MFA, and vault storage."
  path="/guides"
  jsonLd={organizationJsonLd()}
  breadcrumbs={crumbs}
/>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

  <main class="mx-auto max-w-3xl px-5 py-12 md:py-16">
    <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">Guides</p>
    <h1 class="mt-3 text-[clamp(2rem,4vw,3.2rem)] font-semibold tracking-[-0.05em]">
      Official signups, then store the login
    </h1>
    <p class="mt-4 text-[17px] leading-relaxed text-mute">
      Game how-tos describe the platform’s own account creation. LoginScout stores the result. We do not sell accounts.
    </p>

    <h2 class="mt-12 text-[20px] font-semibold">Product and signup guides</h2>
    <ul class="mt-4 grid gap-2 text-[15px]">
      {#each guideLinks as link}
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
