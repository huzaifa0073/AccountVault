<script>
  import CopyButton from '../CopyButton.svelte';
  import Label from '../Label.svelte';
  import PasswordField from '../PasswordField.svelte';
  import SavedAccountPreview from './SavedAccountPreview.svelte';
  import { IconPhone } from '../../icons.js';

  /** 0 create, 1 email, 2 verify, 3 saved */
  export let index = 0;

  const exampleEmail = 'hatchfn4821@loginscout.com';
  let password = 'N7kQ2pLm9sR4wX8cYd3h';
</script>

{#if index === 0}
  <div class="grid gap-3">
    <div>
      <Label>Platform</Label>
      <div class="flex h-11 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3">
        <img src="/brands/fortnite-f-lettermark.png" alt="" width="20" height="20" class="h-5 w-5 object-contain" />
        <span class="text-sm text-ink">Fortnite</span>
      </div>
    </div>
    <div>
      <Label>Username or ID</Label>
      <div class="flex h-11 items-center rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 text-sm text-ink">
        hatch.fn
      </div>
    </div>
    <div>
      <Label forId="walkthrough-password" hint="Stored encrypted">Password</Label>
      <PasswordField id="walkthrough-password" autocomplete="new-password" bind:value={password} />
    </div>
  </div>
{:else if index === 1}
  <div class="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 py-3">
    <div class="flex items-start justify-between gap-2">
      <div class="min-w-0">
        <p class="text-[12px] font-medium text-mute">Temp inbox</p>
        <p class="truncate text-[13px] text-ink">{exampleEmail}</p>
      </div>
      <CopyButton value={exampleEmail} label="Copy temp address" />
    </div>
    <p class="mt-3 text-[12px] leading-relaxed text-mute">
      Copy this into the email field on the real signup form. Issued LoginScout inboxes are Premium.
    </p>
  </div>
{:else if index === 2}
  <div class="grid gap-3">
    <div class="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 py-3">
      <div class="flex items-end justify-between gap-3">
        <div class="min-w-0">
          <p class="text-[12px] font-medium text-mute">Temp Mail · verification code</p>
          <p class="font-mono text-[22px] tracking-[0.14em] text-ink">482913</p>
        </div>
        <CopyButton value="482913" label="Copy verification code" />
      </div>
    </div>
    <div class="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 py-3">
      <p class="flex items-center gap-1.5 text-[12px] font-medium text-mute">
        <IconPhone size={14} stroke={1.7} />
        Burner number · only if the site asks for SMS
      </p>
      <p class="mt-1 font-mono text-[15px] text-ink">+1 202 555 0142</p>
      <div class="mt-2 flex items-end justify-between gap-3">
        <div>
          <p class="text-[12px] font-medium text-mute">SMS code</p>
          <p class="font-mono text-[18px] tracking-wide text-ink">014829</p>
        </div>
        <CopyButton value="014829" label="Copy SMS code" />
      </div>
      <p class="mt-2 text-[12px] leading-relaxed text-mute">
        Example line. Real numbers are a Premium quota, and some sites reject virtual numbers.
      </p>
    </div>
  </div>
{:else}
  <SavedAccountPreview secure showMfa tempMailHref="/temporary-email" password={password} />
{/if}
