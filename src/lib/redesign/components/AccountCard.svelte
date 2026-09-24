<script>
  import { createEventDispatcher } from 'svelte';
  import Badge from './Badge.svelte';
  import StatusPill from './StatusPill.svelte';
  import FavoriteButton from './FavoriteButton.svelte';
  import { IconChevronRight } from '../icons.js';
  import { isFullBleedLogo } from '../../../app/catalog.js';

  export let account = {};
  export let selected = false;
  /** @type {'grid' | 'list'} */
  export let layout = 'grid';

  const dispatch = createEventDispatcher();

  $: usernameOrId = account.username || account.displayName || '';
  $: isFullBleed = Boolean(account?.isFullBleed) || isFullBleedLogo(account?.logo, account?.title || account?.platform || account?.gameName);

</script>

{#if layout === 'list'}
  <div
    class="group relative flex cursor-pointer items-center gap-3 overflow-hidden rounded-full border bg-[var(--color-paper)] px-4 py-3.5 transition-[border-color,background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-px {selected
      ? 'border-[var(--color-ink)] shadow-[0_1px_0_color-mix(in_oklab,var(--color-ink)_8%,transparent),0_12px_28px_color-mix(in_oklab,var(--color-ink)_8%,transparent)]'
      : 'border-[var(--color-line)] shadow-[0_8px_22px_color-mix(in_oklab,var(--color-ink)_5%,transparent)] hover:border-[var(--color-mute-2)]'} {$$props.class || ''}"
    role="button"
    tabindex="0"
    on:click
    on:keydown
  >
    <div
      class="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--color-line)] {account.logo
        ? (isFullBleed ? 'bg-[#2b72e6]' : 'bg-[var(--color-logo-tile)]')
        : 'bg-[var(--color-paper-2)]'}"
    >
      {#if account.logo}
        <img
          src={account.logo}
          alt=""
          class="{isFullBleed ? 'h-full w-full object-cover' : 'h-6 w-6 object-contain'}"
        />
      {:else}
        <span class="text-[13px] font-semibold">{(account.title || '?').slice(0, 1)}</span>
      {/if}
    </div>

    <div class="min-w-0 flex-1">
      <h3 class="truncate text-[14px] font-semibold tracking-[-0.02em] text-ink">{account.title}</h3>
      <p class="truncate text-[12px] text-mute">{usernameOrId || account.email}</p>
    </div>

    <div class="flex h-5 shrink-0 items-center gap-1.5 max-sm:hidden">
      <StatusPill status={account.status || 'Active'} />
      {#if account.category}
        <Badge>{account.category}</Badge>
      {/if}
    </div>

    <span class="block w-16 shrink-0 text-right text-[12px] text-mute-2 max-md:hidden">{account.updatedAt || ''}</span>

    <div
      class="shrink-0"
      role="presentation"
      on:click|stopPropagation
      on:mousedown|stopPropagation
      on:pointerdown|stopPropagation
      on:keydown|stopPropagation
    >
      <FavoriteButton active={Boolean(account.favorite)} on:click={() => dispatch('favorite', account)} />
    </div>

    <span class="shrink-0 text-mute-2 transition-transform duration-150 group-hover:translate-x-0.5">
      <IconChevronRight size={16} stroke={1.7} />
    </span>
  </div>
{:else}
  <div
    class="group relative flex cursor-pointer flex-col gap-4 overflow-hidden rounded-[var(--radius-lg)] border bg-[var(--color-paper)] p-4 transition-[border-color,background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 {selected
      ? 'border-[var(--color-ink)] shadow-[0_1px_0_color-mix(in_oklab,var(--color-ink)_8%,transparent),0_14px_32px_color-mix(in_oklab,var(--color-ink)_9%,transparent)]'
      : 'border-[var(--color-line)] shadow-[0_10px_26px_color-mix(in_oklab,var(--color-ink)_6%,transparent)] hover:border-[var(--color-mute-2)]'} {$$props.class || ''}"
    role="button"
    tabindex="0"
    on:click
    on:keydown
  >
    <div class="flex items-start justify-between gap-3">
      <div class="flex min-w-0 items-center gap-3">
        <div
          class="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)] {account.logo
            ? (isFullBleed ? 'bg-[#2b72e6]' : 'bg-[var(--color-logo-tile)]')
            : 'bg-[var(--color-paper-2)]'}"
        >
          {#if account.logo}
            <img
              src={account.logo}
              alt=""
              class="{isFullBleed ? 'h-full w-full object-cover' : 'h-7 w-7 object-contain'}"
            />
          {:else}
            <span class="text-sm font-semibold">{(account.title || '?').slice(0, 1)}</span>
          {/if}
        </div>
        <div class="min-w-0">
          <h3 class="truncate text-[15px] font-semibold tracking-[-0.02em] text-ink">{account.title}</h3>
          <p class="truncate text-[13px] text-mute">{usernameOrId || account.email}</p>
        </div>
      </div>
      <div
        class="shrink-0"
        role="presentation"
        on:click|stopPropagation
        on:mousedown|stopPropagation
        on:pointerdown|stopPropagation
        on:keydown|stopPropagation
      >
        <FavoriteButton active={Boolean(account.favorite)} on:click={() => dispatch('favorite', account)} />
      </div>
    </div>

    <div class="flex items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5">
        <StatusPill status={account.status || 'Active'} />
        {#if account.category}
          <Badge>{account.category}</Badge>
        {/if}
      </div>
      <span class="text-[12px] text-mute-2">{account.updatedAt || ''}</span>
    </div>
  </div>
{/if}
