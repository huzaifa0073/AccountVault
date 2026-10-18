<script>
  import { createEventDispatcher } from 'svelte';
  import Badge from './Badge.svelte';
  import StatusPill from './StatusPill.svelte';
  import FavoriteButton from './FavoriteButton.svelte';
  import { IconChevronRight } from '../icons.js';
  import { displayPlatformLogo, platformLogoTileClass } from '../../../app/catalog.js';

  export let account = {};
  export let selected = false;
  /** @type {'grid' | 'list' | 'compact'} compact = phone rows */
  export let layout = 'grid';

  const dispatch = createEventDispatcher();

  $: usernameOrId = account.username || account.displayName || '';
  $: status = account.status || 'Active';
  $: statusDot =
    status === 'Active' ? 'var(--color-ok)' : status === 'Expired' ? 'var(--color-warn)' : 'var(--color-mute-2)';
</script>

{#if layout === 'compact'}
  <div
    class="group relative flex cursor-pointer items-center gap-3 rounded-[18px] border bg-[var(--color-paper)] py-3 pl-3 pr-1.5 transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.985] active:bg-[var(--color-paper-2)] {selected
      ? 'border-[var(--color-ink)]'
      : 'border-[color-mix(in_oklab,var(--color-line)_85%,transparent)]'} {$$props.class || ''}"
    style="-webkit-tap-highlight-color: transparent"
    role="button"
    tabindex="0"
    on:click
    on:keydown
  >
    <div class="relative shrink-0">
      <div
        class="flex h-12 w-12 items-center justify-center overflow-hidden rounded-[14px] border border-[var(--color-line)] {account.logo
          ? platformLogoTileClass(account.logo, account.platform || account.title)
          : 'bg-[var(--color-paper-2)]'}"
      >
        {#if account.logo}
          <img src={displayPlatformLogo(account.logo, account.platform || account.title)} alt="" class="h-full w-full object-contain" />
        {:else}
          <span class="text-[16px] font-semibold">{(account.title || '?').slice(0, 1)}</span>
        {/if}
      </div>
      <span
        class="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[var(--color-paper)]"
        style="background:{statusDot}"
        title={status}
      ><span class="sr-only">{status}</span></span>
    </div>

    <div class="min-w-0 flex-1">
      <h3 class="truncate text-[16px] font-semibold tracking-[-0.02em] text-ink">{account.title}</h3>
      <p class="truncate text-[13px] text-mute">{account.email || usernameOrId}</p>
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
{:else if layout === 'list'}
  <div
    class="@container group relative flex cursor-pointer items-center gap-3 overflow-hidden rounded-full border bg-[var(--color-paper)] px-4 py-3.5 transition-[border-color,background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-px {selected
      ? 'border-[var(--color-ink)] shadow-[0_1px_0_color-mix(in_oklab,var(--color-ink)_8%,transparent),0_12px_28px_color-mix(in_oklab,var(--color-ink)_8%,transparent)]'
      : 'border-[var(--color-line)] shadow-[0_8px_22px_color-mix(in_oklab,var(--color-ink)_5%,transparent)] hover:border-[var(--color-mute-2)]'} {$$props.class || ''}"
    role="button"
    tabindex="0"
    on:click
    on:keydown
  >
    <!-- Narrow rows (detail panel open, small screens) drop the pills so the name and email fit. -->
    <div class="relative shrink-0">
      <div
        class="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[var(--color-line)] {account.logo
          ? platformLogoTileClass(account.logo, account.platform || account.title)
          : 'bg-[var(--color-paper-2)]'}"
      >
        {#if account.logo}
          <img
            src={displayPlatformLogo(account.logo, account.platform || account.title)}
            alt=""
            class="h-full w-full object-contain"
          />
        {:else}
          <span class="text-[13px] font-semibold">{(account.title || '?').slice(0, 1)}</span>
        {/if}
      </div>
      <span
        class="absolute -bottom-px -right-px hidden h-[11px] w-[11px] rounded-full border-2 border-[var(--color-paper)] max-sm:block @max-xl:block"
        style="background:{statusDot}"
        title={status}
      ><span class="sr-only">{status}</span></span>
    </div>

    <div class="min-w-0 flex-1">
      <h3 class="truncate text-[14px] font-semibold tracking-[-0.02em] text-ink">{account.title}</h3>
      <p class="truncate text-[12px] text-mute max-sm:hidden @max-xl:hidden">{usernameOrId || account.email}</p>
      <p class="hidden truncate text-[12px] text-mute max-sm:block @max-xl:block">{account.email || usernameOrId}</p>
    </div>

    <div class="flex h-5 shrink-0 items-center gap-1.5 max-sm:hidden @max-xl:hidden">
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
            ? platformLogoTileClass(account.logo, account.platform || account.title)
            : 'bg-[var(--color-paper-2)]'}"
        >
          {#if account.logo}
            <img
              src={displayPlatformLogo(account.logo, account.platform || account.title)}
              alt=""
              class="h-full w-full object-contain"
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
