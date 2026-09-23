<script>
  import { createEventDispatcher } from 'svelte';
  import { IMPORT_SOURCES, getImportSource } from '../../../app/import/index.js';
  import Button from '../components/Button.svelte';

  const dispatch = createEventDispatcher();

  const featuredIds = ['google', 'onepassword', 'bitwarden'];

  const featured = featuredIds
    .map((id) => {
      const source = getImportSource(id);
      if (!source) return null;
      if (id === 'google') {
        return {
          ...source,
          label: 'Chrome / Google Password Manager',
          blurb: 'CSV from Chrome or passwords.google.com'
        };
      }
      return source;
    })
    .filter(Boolean);

  const others = IMPORT_SOURCES.filter((source) => !featuredIds.includes(source.id) && source.id !== 'vault');

  /** @param {string} id */
  function pick(id) {
    dispatch('pick', id);
  }
</script>

<section
  class="flex min-h-0 flex-1 flex-col overflow-y-auto"
  aria-labelledby="import-onboarding-title"
  data-import-onboarding
>
  <div class="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 py-8 sm:px-8 sm:py-12">
    <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">First step</p>
    <h1 id="import-onboarding-title" class="mt-2 text-[28px] font-semibold tracking-[-0.04em] text-ink sm:text-[32px]">
      Import your logins
    </h1>
    <p class="mt-2 max-w-[54ch] text-[14px] leading-relaxed text-mute">
      Bring in a CSV from Chrome, Google Password Manager, 1Password, or Bitwarden. Steam, Epic, Riot, Ubisoft, and Roblox pick up their platform logos as the file lands.
    </p>

    <div class="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3">
      {#each featured as option (option.id)}
        <button
          type="button"
          class="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] px-3 py-3 text-left transition-colors duration-150 hover:border-[var(--color-mute-2)] hover:bg-[var(--color-paper-2)]"
          on:click={() => pick(option.id)}
        >
          <span
            class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-line)]"
            style="background: {option.logoBg || '#fff'};"
          >
            <img src={option.logo} alt="" width="22" height="22" class="h-[22px] w-[22px] object-contain" />
          </span>
          <span class="min-w-0">
            <span class="block text-[13px] font-medium text-ink">{option.label}</span>
            <span class="mt-0.5 block text-[12px] leading-snug text-mute">{option.blurb}</span>
          </span>
        </button>
      {/each}
    </div>

    <div class="mt-5">
      <p class="text-[12px] font-medium text-mute">Also import from</p>
      <div class="mt-2 flex flex-wrap gap-2">
        {#each others as option (option.id)}
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-full border border-[var(--color-line)] bg-[var(--color-paper)] px-3 py-1.5 text-[12px] font-medium text-ink transition-colors duration-150 hover:bg-[var(--color-paper-2)]"
            on:click={() => pick(option.id)}
          >
            <img src={option.logo} alt="" width="14" height="14" class="h-3.5 w-3.5 object-contain" />
            {option.label}
          </button>
        {/each}
      </div>
    </div>

    <p class="mt-6 max-w-[54ch] text-[12px] leading-relaxed text-mute">
      Free includes 5 accounts. If a file has more logins than your plan has room for, you’ll choose which ones to keep before anything is saved.
    </p>

    <div class="mt-6 flex flex-wrap items-center gap-2">
      <Button on:click={() => pick('')}>Browse all sources</Button>
      <Button variant="ghost" on:click={() => dispatch('skip')}>Skip for now</Button>
    </div>
  </div>
</section>
