<script>
  import Seo from '$redesign/components/Seo.svelte';
  import MarketingDocScreen from '$redesign/screens/MarketingDocScreen.svelte';

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/editorial-policy', name: 'Editorial policy' }
  ];
</script>

<Seo
  title="Editorial policy | LoginScout"
  description="How LoginScout publishes guides: accuracy, no fake reviews, no farmed accounts, dates only change when content changes."
  path="/editorial-policy"
  breadcrumbs={crumbs}
/>

<MarketingDocScreen
  kicker="Company"
  title="Editorial policy"
  lede="Public pages should be useful and true. This is the bar for guides, comparisons, and glossary entries."
  breadcrumbs={crumbs}
>
  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">What we publish</h2>
  <p>
    Product explanations, how-to signups on official platforms, encryption and MFA operations, and comparisons that do not invent competitor prices.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">What we do not publish</h2>
  <p>
    Stolen or generated game accounts, age-gate workarounds, fake statistics, fake authors, star ratings we did not collect, or trending news with no product connection.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Dates</h2>
  <p>
    Blog posts show a publish date from the article record. We do not bump timestamps daily for freshness. Update the date when the substance of the article changes.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Authors</h2>
  <p>
    There is no named individual author in the repository. Schema uses the LoginScout organization. A byline should be added only for a real person.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Corrections</h2>
  <p>
    Email
    <a class="font-medium text-ink underline underline-offset-4" href="mailto:hello@loginscout.com">hello@loginscout.com</a>
    if a guide is wrong (for example a game launch date). GTA 6 console launch is stated as November 19, 2026 based on Rockstar’s public materials at time of writing.
  </p>
</MarketingDocScreen>
