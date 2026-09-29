<script>
  import { IconKey, IconLock, IconMail, IconPhone, IconShieldLock } from '../../icons.js';

  export let heading = '';
  export let intro = '';
  export let id = '';
  /** @type {{ title: string, body: string, icon?: string }[]} */
  export let items = [];
  /** @type {'default' | 'muted'} */
  export let tone = 'default';

  const icons = {
    mail: IconMail,
    key: IconKey,
    phone: IconPhone,
    shield: IconShieldLock,
    lock: IconLock
  };
</script>

<section
  {id}
  class="border-b border-[var(--color-line)] py-16 md:py-20 {tone === 'muted' ? 'bg-[var(--color-paper-2)]' : ''}"
>
  <div class="mx-auto max-w-6xl px-5">
    {#if heading}
      <h2 class="max-w-3xl text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">
        {heading}
      </h2>
    {/if}
    {#if intro}
      <p class="mt-4 max-w-2xl text-[16px] leading-relaxed text-ink-2">{intro}</p>
    {/if}
    <div class="mt-10 grid gap-4 md:grid-cols-2">
      {#each items as item}
        <article class="resource-card rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] p-6">
          {#if item.icon && icons[item.icon]}
            <span
              class="mb-4 flex h-10 w-10 items-center justify-center rounded-[12px] border border-[var(--color-line)] bg-[var(--color-paper-2)] text-ink"
            >
              <svelte:component this={icons[item.icon]} size={18} stroke={1.7} />
            </span>
          {/if}
          <h3 class="text-[17px] font-semibold tracking-[-0.03em] text-ink">{item.title}</h3>
          <p class="mt-2 text-[15px] leading-relaxed text-mute">{item.body}</p>
        </article>
      {/each}
    </div>
  </div>
</section>
