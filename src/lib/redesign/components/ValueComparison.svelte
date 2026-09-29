<script>
  import { PREMIUM_MONTHLY_PRICE, PREMIUM_YEARLY_PRICE } from '../pricing.js';

  export let onPricingPage = false;

  const rows = [
    {
      need: 'Keep game logins organized',
      loginscout: 'Passwords, recovery details, notes, and authenticator codes in one gaming library.',
      separate: 'A general password manager can store logins and usually adds browser autofill.'
    },
    {
      need: 'Use a private signup address',
      loginscout: 'Premium can issue a private disposable inbox beside the account it belongs to.',
      separate: 'An alias service typically forwards mail to an existing inbox instead.'
    },
    {
      need: 'Receive a verification SMS',
      loginscout: 'Premium includes a limited monthly quota of disposable numbers through 5sim.',
      separate: 'A second-number app may offer an ongoing line, calls, and broader texting plans.'
    }
  ];

  const officialPrices = [
    { name: '1Password', href: 'https://1password.com/pricing/personal' },
    { name: 'SimpleLogin', href: 'https://simplelogin.io/pricing/' },
    { name: 'Burner', href: 'https://www.burnerapp.com/pricing' }
  ];
</script>

<section aria-labelledby="value-comparison-title" class="rounded-[20px] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-5 md:p-8">
  <div class="flex flex-wrap items-end justify-between gap-5">
    <div class="max-w-2xl">
      <h2 id="value-comparison-title" class="text-[clamp(1.4rem,2.4vw,1.8rem)] font-semibold leading-[1.12] tracking-[-0.03em] text-ink">
        One place for the gaming account workflow.
      </h2>
      <p class="mt-3 text-[15px] leading-relaxed text-mute">
        A vault, a private signup inbox, and occasional verification SMS in one workspace.
      </p>
    </div>
    <p class="shrink-0 text-[14px] text-mute">
      LoginScout Premium <strong class="ml-1 whitespace-nowrap text-[22px] font-semibold tracking-[-0.04em] text-ink">${PREMIUM_YEARLY_PRICE}/year</strong>
      <span class="block text-right text-[12px]">or ${PREMIUM_MONTHLY_PRICE}/month</span>
    </p>
  </div>

  <div class="mt-7 overflow-hidden rounded-[14px] border border-[var(--color-line)] bg-[var(--color-paper)]">
    <div class="hidden grid-cols-[minmax(0,0.82fr)_minmax(0,1fr)_minmax(0,1fr)] gap-5 bg-[var(--color-paper-2)] px-5 py-3 text-[12px] font-semibold text-mute md:grid">
      <span>What you need</span>
      <span>LoginScout Premium</span>
      <span>Separate services</span>
    </div>
    {#each rows as row}
      <div class="grid gap-3 border-t border-[var(--color-line)] px-5 py-5 first:border-t-0 md:grid-cols-[minmax(0,0.82fr)_minmax(0,1fr)_minmax(0,1fr)] md:gap-5">
        <h3 class="font-semibold leading-snug text-ink">{row.need}</h3>
        <p class="text-[14px] leading-relaxed text-ink-2"><span class="mb-1 block text-[11px] font-semibold text-mute md:hidden">LoginScout Premium</span>{row.loginscout}</p>
        <p class="text-[14px] leading-relaxed text-mute"><span class="mb-1 block text-[11px] font-semibold md:hidden">Separate services</span>{row.separate}</p>
      </div>
    {/each}
  </div>

  <p class="mt-5 max-w-4xl text-[13px] leading-relaxed text-mute">
    This compares workflows, not identical products. LoginScout does not offer browser autofill or unlimited calls and texts. Temp mail and SMS depend on providers, and number availability or acceptance can vary.
  </p>
  <p class="mt-3 text-[13px] leading-relaxed text-mute">
    Check current separate-service plans directly:
    {#each officialPrices as source, index}
      {#if index > 0}<span aria-hidden="true">, </span>{/if}
      <a class="underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2" href={source.href} target="_blank" rel="noopener noreferrer">{source.name}</a>
    {/each}.
    {#if !onPricingPage}<a class="ml-1 font-semibold text-ink underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2" href="/pricing">See LoginScout pricing</a>.{/if}
  </p>
</section>
