<script>
  import Badge from '../Badge.svelte';
  import CopyButton from '../CopyButton.svelte';
  import FieldRow from '../FieldRow.svelte';
  import StatusPill from '../StatusPill.svelte';
  import { IconAt, IconExternalLink, IconKey, IconLock, IconMail, IconShieldLock, IconUser } from '../../icons.js';

  export let title = 'Fortnite';
  export let username = 'hatch.fn';
  export let email = 'hatchfn4821@loginscout.com';
  export let password = '';
  export let logo = '/brands/fortnite-f-lettermark.png';
  export let category = 'Gaming';
  export let status = 'Active';
  export let showMfa = true;
  export let secure = false;
  export let tempMailHref = '';

  $: usesTempMail = /@loginscout\.com$/i.test(String(email || ''));
</script>

<article class="min-w-0" aria-label="{title} account card">
  <div class="flex items-start justify-between gap-3">
    <div class="flex min-w-0 items-center gap-3">
      <div
        class="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)] {logo
          ? 'bg-[var(--color-logo-tile)]'
          : 'bg-[var(--color-paper-2)]'}"
      >
        {#if logo}
          <img src={logo} alt="" width="32" height="32" class="size-8 object-contain" />
        {:else}
          <span class="text-[16px] font-semibold text-ink">{(title || '?').slice(0, 1)}</span>
        {/if}
      </div>
      <div class="min-w-0">
        <p class="truncate text-[17px] font-semibold tracking-[-0.03em] text-ink">{title || 'Account'}</p>
        <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
          <StatusPill {status} />
          {#if category}
            <Badge>{category}</Badge>
          {/if}
        </div>
      </div>
    </div>
  </div>

  <div class="mt-4">
    <FieldRow label="Username / ID" value={username}>
      <svelte:fragment slot="icon"><IconUser size={13} stroke={1.8} /></svelte:fragment>
    </FieldRow>
    <FieldRow label="Email" value={email}>
      <svelte:fragment slot="icon"><IconAt size={13} stroke={1.8} /></svelte:fragment>
    </FieldRow>
    <FieldRow label="Password" value={password} mono masked revealable>
      <svelte:fragment slot="icon"><IconKey size={13} stroke={1.8} /></svelte:fragment>
    </FieldRow>
  </div>

  {#if showMfa}
    <div class="mt-3 flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 py-3">
      <span class="flex min-w-0 items-center gap-2 text-[13px] text-ink">
        <IconShieldLock size={15} stroke={1.7} />
        <span class="min-w-0">
          <span class="block font-medium">MFA</span>
          <span class="block truncate text-[12px] text-mute">Authenticator saved with this login</span>
        </span>
      </span>
      <CopyButton value="482913" label="Copy authenticator code" />
    </div>
  {/if}

  {#if usesTempMail && tempMailHref}
    <a
      href={tempMailHref}
      class="mt-3 flex w-full items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 py-3 text-left transition-colors duration-150 hover:bg-[var(--color-paper-3)]"
    >
      <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-paper)] text-ink">
        <IconMail size={16} stroke={1.7} />
      </span>
      <span class="min-w-0 flex-1">
        <span class="block text-[13px] font-medium text-ink">Open temp mail</span>
        <span class="block truncate text-[12px] text-mute">Check verification codes for this inbox</span>
      </span>
      <IconExternalLink size={15} stroke={1.7} class="shrink-0 text-mute" />
    </a>
  {/if}

  {#if secure}
    <p class="mt-3 flex items-center gap-1.5 text-[12px] font-medium text-ok">
      <IconLock size={13} stroke={1.8} />
      Saved securely
    </p>
  {/if}
</article>
