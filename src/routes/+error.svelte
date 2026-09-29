<script>
  import { page } from '$app/stores';
  import Button from '$redesign/components/Button.svelte';
  import LandingFooter from '$redesign/components/LandingFooter.svelte';
  import LandingHeader from '$redesign/components/LandingHeader.svelte';
  import Seo from '$redesign/components/Seo.svelte';

  $: status = $page.status || 404;
  $: message = $page.error?.message || 'That page is missing.';
</script>

<Seo
  title="Page not found | LoginScout"
  description="This LoginScout URL does not exist. Try Features, Guides, or the homepage."
  path="/404"
  noindex={true}
/>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <main class="mx-auto max-w-2xl px-5 py-20">
    <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">{status}</p>
    <h1 class="mt-3 text-[clamp(1.7rem,3vw,2.4rem)] font-semibold tracking-[-0.035em]">Page not found</h1>
    <p class="mt-4 text-[16px] text-mute">{message}</p>
    <div class="mt-8 flex flex-wrap gap-3">
      <Button href="/">Home</Button>
      <Button variant="secondary" href="/guides">Guides</Button>
      <Button variant="secondary" href="/resources">Resources</Button>
    </div>
  </main>
  <LandingFooter />
</div>
