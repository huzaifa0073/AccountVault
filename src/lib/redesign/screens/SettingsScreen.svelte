<script>
  import AppShell from '../components/AppShell.svelte';
  import Avatar from '../components/Avatar.svelte';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import Field from '../components/Field.svelte';
  import FileDrop from '../components/FileDrop.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Input from '../components/Input.svelte';
  import Label from '../components/Label.svelte';
  import PasswordField from '../components/PasswordField.svelte';
  import ProgressBar from '../components/ProgressBar.svelte';
  import Segmented from '../components/Segmented.svelte';
  import Toast from '../components/Toast.svelte';
  import PaywallDialog from '../panels/PaywallDialog.svelte';
  import { demoAccounts, demoProfile } from '../demo-data.js';
  import { appNav, categoryGroups, platformGroups } from '../nav.js';
  import { getRedesignTheme } from '../theme.js';
  import {
    IconCreditCard,
    IconDownload,
    IconLockOpen,
    IconLogout,
    IconMenu2,
    IconPhoto,
    IconShieldLock,
    IconSparkles,
    IconUpload,
    IconUser,
    IconWorld
  } from '../icons.js';

  const nav = appNav();
  const { theme, toggleTheme } = getRedesignTheme();

  let sidebarOpen = false;
  let paywallOpen = false;
  let toast = '';

  let displayName = demoProfile.name;
  let avatarPreview = '';
  let avatarUrl = '';
  let currentPassword = '';
  let newPassword = '';
  let confirmPassword = '';

  let appearance = 'light';

  $: accountCount = demoAccounts.length;
  $: appearance = $theme;
  $: if (appearance !== $theme) toggleTheme();

  const summary = [
    { label: 'Signed in as', value: demoProfile.identity, icon: IconUser },
    { label: 'Sign-in method', value: demoProfile.signInMethod, icon: IconShieldLock },
    { label: 'Plan', value: `${demoProfile.planName} · ${demoAccounts.length} of ${demoProfile.accountLimit}`, icon: IconCreditCard },
    { label: 'Cloud backup', value: demoProfile.cloudBackup.label, icon: IconWorld }
  ];

  function flash(message) {
    toast = message;
    setTimeout(() => (toast = ''), 1800);
  }

</script>

<AppShell
  {nav}
  categories={categoryGroups()}
  platforms={platformGroups()}
  bind:sidebarOpen
  userName={demoProfile.name}
  planName={demoProfile.planName}
  {accountCount}
  accountLimit={demoProfile.accountLimit}
  on:upgrade={() => (paywallOpen = true)}
  on:lock={() => flash('Vault locked')}
  on:export={() => flash('Vault exported')}
  on:import={() => flash('Import ready')}
>
  <header
    class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-4"
  >
    <div class="flex min-w-0 items-center gap-2">
      <IconButton label="Open menu" class="lg:hidden" on:click={() => (sidebarOpen = true)}>
        <IconMenu2 size={18} stroke={1.7} />
      </IconButton>
      <div class="min-w-0">
        <h1 class="truncate text-[20px] font-semibold tracking-[-0.03em] text-ink">Settings</h1>
        <p class="truncate text-[13px] text-mute">Profile, plan, security, and vault data.</p>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <Badge tone="ok">
        <span class="inline-flex items-center gap-1.5"><IconLockOpen size={12} stroke={2} /> Vault unlocked</span>
      </Badge>
      <Button variant="secondary" href="/redesign/login">
        <IconLogout size={16} stroke={1.7} />
        Log out
      </Button>
    </div>
  </header>

  <div class="min-h-0 flex-1 overflow-y-auto px-5 py-5">
    <div class="mx-auto grid max-w-[720px] gap-4">
      <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
        <ul class="grid gap-3 sm:grid-cols-2">
          {#each summary as item}
            <li class="flex items-center gap-3">
              <span
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-paper-3)] text-ink"
                aria-hidden="true"
              >
                <svelte:component this={item.icon} size={16} stroke={1.7} />
              </span>
              <span class="min-w-0">
                <span class="block text-[12px] text-mute">{item.label}</span>
                <span class="block truncate text-[13px] font-medium text-ink">{item.value}</span>
              </span>
            </li>
          {/each}
        </ul>
      </section>

      <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
        <h2 class="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-ink">
          <IconUser size={17} stroke={1.7} />
          Profile
        </h2>
        <p class="mt-1 text-[13px] text-mute">How your vault greets you across devices.</p>

        <div class="mt-4 grid gap-4">
          <div class="flex items-center gap-3">
            <Avatar name={displayName} src={avatarPreview || avatarUrl} size={48} />
            <div class="min-w-0 flex-1">
              <Field id="rd-settings-name" label="Display name" bind:value={displayName} placeholder="Your name" />
            </div>
          </div>

          <FileDrop bind:preview={avatarPreview} label="Upload profile picture" />

          <div>
            <Label forId="rd-settings-avatar-url" hint="Optional">
              <span class="inline-flex items-center gap-1.5"><IconPhoto size={14} stroke={1.7} /> Image link</span>
            </Label>
            <div class="flex gap-2">
              <Input id="rd-settings-avatar-url" class="flex-1" placeholder="https://example.com/avatar.png" bind:value={avatarUrl} />
              <Button
                variant="secondary"
                on:click={() => {
                  avatarPreview = '';
                  avatarUrl = '';
                  flash('Profile picture cleared');
                }}
              >
                Clear
              </Button>
            </div>
          </div>

          <div class="flex justify-end">
            <Button on:click={() => flash('Profile saved')}>Save profile</Button>
          </div>
        </div>
      </section>

      <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
        <h2 class="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-ink">
          <IconCreditCard size={17} stroke={1.7} />
          Plan and billing
        </h2>
        <p class="mt-1 text-[13px] text-mute">
          You are on the {demoProfile.planName} plan. Upgrade for 100 accounts and encrypted cloud sync.
        </p>

        <ProgressBar
          class="mt-4"
          value={accountCount}
          max={demoProfile.accountLimit}
          label="Accounts used"
          caption="{accountCount} of {demoProfile.accountLimit}"
        />

        <div class="mt-4 flex flex-wrap gap-2">
          <Button on:click={() => (paywallOpen = true)}>
            <IconSparkles size={16} stroke={1.8} />
            Upgrade plan
          </Button>
          <Button variant="secondary" on:click={() => flash('Opening billing portal')}>Manage billing</Button>
        </div>
      </section>

      <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
        <h2 class="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-ink">
          <IconShieldLock size={17} stroke={1.7} />
          Security
        </h2>
        <p class="mt-1 text-[13px] text-mute">
          Your password derives the key that encrypts this vault. Changing it re-encrypts everything locally.
        </p>

        <div class="mt-4 grid gap-3.5">
          <div>
            <Label forId="rd-settings-current">Current password</Label>
            <PasswordField id="rd-settings-current" bind:value={currentPassword} showGenerate={false} showCopy={false} />
          </div>
          <div>
            <Label forId="rd-settings-new" hint="At least 8 characters">New password</Label>
            <PasswordField id="rd-settings-new" bind:value={newPassword} showCopy />
          </div>
          <div>
            <Label forId="rd-settings-confirm">Confirm new password</Label>
            <PasswordField
              id="rd-settings-confirm"
              bind:value={confirmPassword}
              showGenerate={false}
              showCopy={false}
            />
          </div>
          <div class="flex justify-end">
            <Button on:click={() => flash('Password updated')}>Change password</Button>
          </div>
        </div>
      </section>

      <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
        <h2 class="text-[15px] font-semibold tracking-[-0.02em] text-ink">Appearance</h2>
        <p class="mt-1 text-[13px] text-mute">Choose how Account Vault looks on this device.</p>
        <Segmented
          class="mt-4"
          bind:value={appearance}
          options={[
            { id: 'light', label: 'Light' },
            { id: 'dark', label: 'Dark' }
          ]}
        />
      </section>

      <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
        <h2 class="text-[15px] font-semibold tracking-[-0.02em] text-ink">Vault data</h2>
        <p class="mt-1 text-[13px] text-mute">
          Export an encrypted copy before switching devices, or import a backup into this vault.
        </p>
        <div class="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" on:click={() => flash('Vault exported')}>
            <IconDownload size={16} stroke={1.7} />
            Export vault
          </Button>
          <Button variant="secondary" on:click={() => flash('Import ready')}>
            <IconUpload size={16} stroke={1.7} />
            Import vault
          </Button>
        </div>
      </section>

      <section class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
        <h2 class="text-[15px] font-semibold tracking-[-0.02em] text-ink">Session</h2>
        <p class="mt-1 text-[13px] text-mute">
          Locking keeps your data on this device and asks for your password next time.
        </p>
        <div class="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" on:click={() => flash('Vault locked')}>Lock vault</Button>
          <Button variant="danger" href="/redesign/login">Log out</Button>
        </div>
      </section>
    </div>
  </div>
</AppShell>

<PaywallDialog bind:open={paywallOpen} reason="Unlock 100 accounts and encrypted cloud sync." on:close={() => (paywallOpen = false)} />

<Toast message={toast} />
