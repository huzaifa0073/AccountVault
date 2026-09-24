<script>
  import { createEventDispatcher } from 'svelte';
  import { getVaultContext } from '$lib/vault-context.js';
  import { resolveLinkedAccount } from '../linked-account.js';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import CopyButton from '../components/CopyButton.svelte';
  import FavoriteButton from '../components/FavoriteButton.svelte';
  import FieldRow from '../components/FieldRow.svelte';
  import SlideOver from '../components/SlideOver.svelte';
  import StatusPill from '../components/StatusPill.svelte';
  import {
    IconAt,
    IconCalendar,
    IconExternalLink,
    IconKey,
    IconLink,
    IconMail,
    IconNotes,
    IconPencil,
    IconShieldLock,
    IconTag,
    IconTrash,
    IconUser
  } from '../icons.js';
  import { isFullBleedLogo } from '../../../app/catalog.js';

  export let open = false;
  export let account = {};
  export let accounts = [];
  export let backdrop = false;
  export let backdropClass = '';
  /** @type {'overlay' | 'docked'} */
  export let mode = 'overlay';

  const dispatch = createEventDispatcher();
  const vault = getVaultContext();

  $: usesTempMail = /@(loginscout\.com|privatesolution\.org)$/i.test(String(account?.email || ''));
  $: usernameOrId = account?.username || account?.displayName || '';
  $: isFullBleed = Boolean(account?.isFullBleed) || isFullBleedLogo(account?.logo, account?.title || account?.platform);
</script>

<SlideOver
  bind:open
  {backdrop}
  {backdropClass}
  {mode}
  ariaLabel={account.title || 'Account'}
  on:close={() => dispatch('close')}
>
  <svelte:fragment slot="header">
    <div class="flex items-center gap-3 pr-1">
      <div
        class="flex size-[76px] shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)] {account.logo
          ? (isFullBleed ? 'bg-[#2b72e6]' : 'bg-[var(--color-logo-tile)]')
          : 'bg-[var(--color-paper-2)]'}"
      >
        {#if account.logo}
          <img
            src={account.logo}
            alt=""
            class="{isFullBleed ? 'size-full object-cover' : 'size-10 object-contain'}"
          />
        {:else}
          <span class="text-[18px] font-semibold">{(account.title || '?').slice(0, 1)}</span>
        {/if}
      </div>
      <div class="min-w-0 flex-1">
        <h2 class="truncate text-[17px] font-semibold tracking-[-0.03em] text-ink">
          {account.title || 'Account'}
        </h2>
        <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
          <StatusPill status={account.status || 'Active'} />
          {#if account.category}
            <Badge>{account.category}</Badge>
          {/if}
        </div>
        <p class="mt-1.5 text-[12px] text-mute">Updated {account.updatedAt || 'just now'}</p>
      </div>
    </div>
  </svelte:fragment>

  <svelte:fragment slot="actions">
    <FavoriteButton active={Boolean(account.favorite)} on:click={() => dispatch('favorite', account)} />
  </svelte:fragment>

  <div>
    <FieldRow label="Username / ID" value={usernameOrId}>
      <svelte:fragment slot="icon"><IconUser size={13} stroke={1.8} /></svelte:fragment>
    </FieldRow>
    <FieldRow label="Email" value={account.email}>
      <svelte:fragment slot="icon"><IconAt size={13} stroke={1.8} /></svelte:fragment>
    </FieldRow>
    <FieldRow label="Password" value={account.password} mono masked revealable>
      <svelte:fragment slot="icon"><IconKey size={13} stroke={1.8} /></svelte:fragment>
    </FieldRow>
    {#if account.expiresAt}
      <FieldRow label="Expires" value={account.expiresAt} copyable={false}>
        <svelte:fragment slot="icon"><IconCalendar size={13} stroke={1.8} /></svelte:fragment>
      </FieldRow>
    {/if}
  </div>

  {#if usesTempMail}
    <button
      type="button"
      class="mt-3 flex w-full items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 py-3 text-left transition-colors duration-150 hover:bg-[var(--color-paper-3)]"
      on:click={() => vault.openTempMail?.(account.email)}
    >
      <span
        class="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-paper)] text-ink"
      >
        <IconMail size={16} stroke={1.7} />
      </span>
      <span class="min-w-0 flex-1">
        <span class="block text-[13px] font-medium text-ink">Open temp mail</span>
        <span class="block truncate text-[12px] text-mute">Check verification codes for this inbox</span>
      </span>
      <IconExternalLink size={15} stroke={1.7} class="shrink-0 text-mute" />
    </button>
  {/if}

  {#if account.tags?.length}
    <section class="mt-5">
      <p class="flex items-center gap-1.5 text-[12px] font-medium text-mute">
        <IconTag size={13} stroke={1.8} />
        Tags
      </p>
      <div class="mt-2 flex flex-wrap gap-1.5">
        {#each account.tags as tag}
          <span class="rounded-full bg-[var(--color-paper-3)] px-2.5 py-0.5 text-[12px] text-ink">{tag}</span>
        {/each}
      </div>
    </section>
  {/if}

  {#if account.linkedAccounts?.length}
    <section class="mt-5">
      <p class="flex items-center gap-1.5 text-[12px] font-medium text-mute">
        <IconLink size={13} stroke={1.8} />
        Linked accounts
      </p>
      <ul class="mt-2 grid gap-1.5">
        {#each account.linkedAccounts as linked (linked.id)}
          {@const target = resolveLinkedAccount(linked, accounts, account.id)}
          <li
            class="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2.5"
          >
            {#if target}
              <button type="button" class="min-w-0 flex-1 rounded-[var(--radius-sm)] text-left focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]" on:click={() => dispatch('openLinked', target.id)} aria-label="Open saved {target.title || target.platform || 'account'} account">
                <span class="block truncate text-[13px] font-medium text-ink">{target.username || target.email || linked.value}</span>
                <span class="block truncate text-[12px] text-mute">{target.platform || linked.type} · Open saved account</span>
              </button>
            {:else}
              <span class="min-w-0 flex-1">
                <span class="block truncate text-[13px] text-ink">{linked.value}</span>
                <span class="block truncate text-[12px] text-mute">{linked.type}{linked.label ? ` · ${linked.label}` : ''}</span>
              </span>
            {/if}
            <CopyButton value={target?.username || target?.email || linked.value} label="Copy linked account" />
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if account.links?.length}
    <section class="mt-5">
      <p class="flex items-center gap-1.5 text-[12px] font-medium text-mute">
        <IconExternalLink size={13} stroke={1.8} />
        Quick links
      </p>
      <ul class="mt-2 grid gap-1.5">
        {#each account.links as link (link.id)}
          <li
            class="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2.5"
          >
            <span class="min-w-0 flex-1">
              <span class="block truncate text-[13px] text-ink">{link.label}</span>
              <span class="block truncate text-[12px] text-mute">{link.url}</span>
            </span>
            <a
              href={link.url}
              target="_blank"
              rel="noreferrer noopener"
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-ink transition-colors duration-150 hover:bg-[var(--color-paper-3)]"
              aria-label="Open {link.label}"
            >
              <IconExternalLink size={15} stroke={1.7} />
            </a>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if account.recovery}
    <section class="mt-5">
      <p class="flex items-center gap-1.5 text-[12px] font-medium text-mute">
        <IconShieldLock size={13} stroke={1.8} />
        Recovery
      </p>
      <p
        class="mt-2 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2.5 text-[13px] leading-relaxed text-ink"
      >
        {account.recovery}
      </p>
    </section>
  {/if}

  {#if account.notes}
    <section class="mt-5">
      <p class="flex items-center gap-1.5 text-[12px] font-medium text-mute">
        <IconNotes size={13} stroke={1.8} />
        Notes
      </p>
      <p
        class="mt-2 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2.5 text-[13px] leading-relaxed text-ink"
      >
        {account.notes}
      </p>
    </section>
  {/if}

  <svelte:fragment slot="footer">
    <div class="flex gap-2">
      <Button variant="secondary" class="flex-1" on:click={() => dispatch('edit', account)}>
        <IconPencil size={16} stroke={1.7} />
        Edit account
      </Button>
      <Button variant="secondary" on:click={() => dispatch('delete', account)}>
        <IconTrash size={16} stroke={1.7} />
        Delete
      </Button>
    </div>
  </svelte:fragment>
</SlideOver>
