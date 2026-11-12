<script>
  import { tick } from 'svelte';
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { getVaultContext } from '$lib/vault-context.js';
  import { supportUnread } from '$lib/support-client.js';
  import { formatUnreadBadge } from '$lib/temp-mail-unread.js';
  import SupportPanel from '../components/support/SupportPanel.svelte';
  import RewardsPanel from '../components/RewardsPanel.svelte';
  import AppShell from '../components/AppShell.svelte';
  import Avatar from '../components/Avatar.svelte';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import Field from '../components/Field.svelte';
  import FileDrop from '../components/FileDrop.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Input from '../components/Input.svelte';
  import Label from '../components/Label.svelte';
  import AppearancePicker from '../components/AppearancePicker.svelte';
  import ConnectedAppsPanel from '../components/ConnectedAppsPanel.svelte';
  import PasswordField from '../components/PasswordField.svelte';
  import ProgressBar from '../components/ProgressBar.svelte';
  import Toast from '../components/Toast.svelte';
  import DeleteAccountDialog from '../panels/DeleteAccountDialog.svelte';
  import ImportVaultDialog from '../panels/ImportVaultDialog.svelte';
  import PaywallDialog from '../panels/PaywallDialog.svelte';
  import { compressAvatarDataUrl } from '../../../app/ui/profile-image.js';
  import { DEFAULT_APPEARANCE } from '../appearance.js';
  import { appNav, categoryGroups, platformGroups } from '../nav.js';
  import { androidApp } from '../../../app/android-app-mode.js';
  import {
    IconCreditCard,
    IconDownload,
    IconGift,
    IconHeadset,
    IconLock,
    IconLockOpen,
    IconLogout,
    IconPhoto,
    IconPlugConnected,
    IconSettings,
    IconShieldLock,
    IconSparkles,
    IconSun,
    IconTrash,
    IconUpload,
    IconUser,
    IconWorld
  } from '../icons.js';

  const vault = getVaultContext();
  const {
    state,
    profileStore,
    currentPinCode,
    newPinCode,
    confirmNewPinCode,
    pinChangeBusy,
    pinChangeMessage,
    appearance
  } = vault;

  /** @type {'general' | 'profile' | 'plan' | 'rewards' | 'security' | 'ai' | 'appearance' | 'data' | 'support' | 'session'} */
  let activeTab = 'general';
  let sidebarOpen = false;
  let deleteOpen = false;
  let paywallOpen = false;
  let importOpen = false;
  let toast = '';
  let avatarPreview = '';
  /** Remote https image link only — never put data: URLs in this field. */
  let avatarUrl = '';
  let displayName = '';
  let currentPin = '';
  let newPin = '';
  let confirmPin = '';
  let profileHydrated = false;

  const tabs = [
    { id: 'general', label: 'General', icon: IconSettings },
    { id: 'profile', label: 'Profile', icon: IconUser },
    { id: 'plan', label: 'Plan & usage', icon: IconCreditCard },
    { id: 'rewards', label: 'Free Premium', icon: IconGift },
    { id: 'security', label: 'Security', icon: IconShieldLock },
    { id: 'ai', label: 'Connected AI apps', icon: IconPlugConnected },
    { id: 'appearance', label: 'Appearance', icon: IconSun },
    { id: 'data', label: 'Vault data', icon: IconDownload },
    { id: 'support', label: 'Support', icon: IconHeadset },
    { id: 'session', label: 'Session', icon: IconLock }
  ];

  // `?tab=support` deep links (Ask Lilly, notifications) open the Support tab.
  let lastUrlTab = '';
  $: urlTab = $page.url.searchParams.get('tab') || '';
  $: if (urlTab !== lastUrlTab) {
    lastUrlTab = urlTab;
    if (tabs.some((tab) => tab.id === urlTab)) activeTab = urlTab;
  }
  $: supportBadge = formatUnreadBadge($supportUnread.count);

  function isDataAvatar(value) {
    return String(value || '').trim().startsWith('data:image/');
  }

  function isRemoteAvatar(value) {
    const src = String(value || '').trim();
    return /^https?:\/\//i.test(src);
  }

  $: snap = $state ?? {};
  $: vaultAccounts = snap.accounts ?? [];
  $: nav = appNav(vaultAccounts);
  $: accountCount = vaultAccounts.length;
  $: accountLimit = Number.isFinite(snap.accountLimit) ? snap.accountLimit : 100;
  $: planName = snap.currentPlan?.name || 'Free';
  $: paidPlan = String(planName || 'Free').trim().toLowerCase() !== 'free';
  $: userName = snap.currentProfileName || 'Vault';
  $: userAvatar = avatarPreview || avatarUrl || snap.currentProfileAvatar || '';
  $: hasUploadedAvatar = Boolean(avatarPreview) || isDataAvatar(snap.currentProfileAvatar);
  $: appearancePrefs = $appearance || DEFAULT_APPEARANCE;
  $: identity = snap.currentProfileIdentity || vault.normalizedCloudUsername?.() || '—';
  $: signInMethod = snap.accessEmail ? 'Google' : 'Username + PIN';
  $: backupLabel = snap.cloudBackupSummary?.label || snap.syncStatus || 'Local';
  $: activeMeta = tabs.find((tab) => tab.id === activeTab) || tabs[0];
  $: if ($profileStore && !profileHydrated) {
    displayName = $profileStore.displayName || displayName;
    const stored = String($profileStore.avatarUrl || '').trim();
    if (isDataAvatar(stored)) {
      avatarPreview = stored;
      avatarUrl = '';
    } else if (isRemoteAvatar(stored)) {
      avatarUrl = stored;
      avatarPreview = '';
    } else {
      avatarUrl = '';
    }
    profileHydrated = true;
  }
  // Keep the link field clean if a pasted value is accidentally a data URL.
  $: if (isDataAvatar(avatarUrl)) {
    avatarPreview = avatarUrl;
    avatarUrl = '';
  }
  // Choosing a remote link replaces an uploaded image.
  $: if (profileHydrated && isRemoteAvatar(avatarUrl) && avatarPreview) {
    avatarPreview = '';
  }
  $: if (snap.upgradeOpen) paywallOpen = true;

  $: currentPin = digitsOnly(currentPin);
  $: newPin = digitsOnly(newPin);
  $: confirmPin = digitsOnly(confirmPin);

  function digitsOnly(value) {
    return String(value || '')
      .replace(/\D/g, '')
      .slice(0, 4);
  }

  function flash(message) {
    toast = message;
    setTimeout(() => (toast = ''), 2000);
  }

  let tabStrip;
  // Keep the picked tab in view on phones (the strip scrolls sideways).
  $: if (tabStrip && activeTab) void tick().then(() => {
    tabStrip?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  });

  function selectTab(id) {
    activeTab = id;
    const target = `${$page.url.pathname}${id === 'support' ? '?tab=support' : ''}`;
    if (`${$page.url.pathname}${$page.url.search}` !== target) {
      // Let the URL change drive `lastUrlTab`. Touching it here made the deep-link
      // block above re-run against the old ?tab= and snap back (e.g. from ?tab=plan).
      goto(target, { replaceState: id !== 'support', noScroll: true, keepFocus: true });
    }
  }

  async function saveProfile() {
    const link = isRemoteAvatar(avatarUrl) ? avatarUrl.trim() : '';
    const rawAvatar = avatarPreview || link || '';
    // Re-compress oversized data URLs from older uploads so cloud sync succeeds.
    const compactAvatar = await compressAvatarDataUrl(rawAvatar);
    if (compactAvatar && isDataAvatar(compactAvatar)) {
      avatarPreview = compactAvatar;
      avatarUrl = '';
    } else if (isRemoteAvatar(compactAvatar)) {
      avatarUrl = compactAvatar;
      avatarPreview = '';
    }
    const next = {
      ...($profileStore || {}),
      displayName: displayName.trim(),
      avatarUrl: compactAvatar
    };
    await vault.saveProfile(next, 'Profile saved.');
    flash($state?.profileMessage || 'Profile saved');
  }

  function clearAvatar() {
    avatarPreview = '';
    avatarUrl = '';
    vault.clearProfilePicture();
    flash('Profile picture cleared');
  }

  async function changePin() {
    currentPinCode.set(currentPin);
    newPinCode.set(newPin);
    confirmNewPinCode.set(confirmPin);
    await vault.changePin();
    flash($pinChangeMessage || 'PIN updated');
    currentPin = '';
    newPin = '';
    confirmPin = '';
  }
</script>

<AppShell
  {nav}
  categories={categoryGroups(vaultAccounts)}
  platforms={platformGroups(vaultAccounts)}
  bind:sidebarOpen
  {userName}
  {userAvatar}
  {planName}
  {accountCount}
  {accountLimit}
  on:upgrade={() => {
    vault.openUpgrade();
    paywallOpen = true;
  }}
  on:lock={() => vault.lockVault()}
  on:export={() => vault.exportEncryptedBackup()}
  on:import={() => (importOpen = true)}
  on:signout={() => vault.signOutAccount()}
>
  <header
    class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-4"
  >
    <div class="flex min-w-0 items-center gap-2">
      <div class="min-w-0">
        <h1 class="truncate text-[20px] font-semibold tracking-[-0.03em] text-ink">Settings</h1>
        <p class="truncate text-[13px] text-mute">Account, security, and vault preferences.</p>
      </div>
    </div>

    <Badge tone="ok">
      <span class="inline-flex items-center gap-1.5"
        ><IconLockOpen size={12} stroke={2} /> Vault unlocked</span
      >
    </Badge>
  </header>

  <div class="flex min-h-0 flex-1">
    <!-- Settings section nav -->
    <aside
      class="hidden w-[220px] shrink-0 flex-col border-r border-[var(--color-line)] bg-[var(--color-paper)] md:flex"
    >
      <div class="border-b border-[var(--color-line)] px-3 py-3">
        <div class="flex items-center gap-2.5 rounded-[var(--radius-md)] px-2 py-1.5">
          <Avatar
            name={displayName || userName}
            src={avatarPreview || avatarUrl || snap.currentProfileAvatar || ''}
            size={32}
          />
          <div class="min-w-0">
            <p class="truncate text-[13px] font-medium text-ink">{displayName || userName}</p>
            <p class="truncate text-[11px] text-mute">{planName} plan</p>
          </div>
        </div>
      </div>

      <nav class="flex-1 space-y-0.5 overflow-y-auto px-2 py-2" aria-label="Settings sections">
        {#each tabs as tab (tab.id)}
          <button
            type="button"
            class="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-2.5 py-2 text-left text-[13px] transition-colors duration-150 {activeTab ===
            tab.id
              ? 'bg-[color-mix(in_oklab,var(--color-accent)_22%,var(--color-paper))] font-medium text-ink'
              : 'text-ink-2 hover:bg-[var(--color-paper-2)]'}"
            aria-current={activeTab === tab.id ? 'page' : undefined}
            on:click={() => selectTab(tab.id)}
          >
            <svelte:component this={tab.icon} size={16} stroke={1.7} class="shrink-0" />
            <span class="min-w-0 flex-1 truncate">{tab.label}</span>
            {#if tab.id === 'support' && supportBadge}
              <span class="inline-flex min-w-[1.15rem] shrink-0 items-center justify-center rounded-full bg-[#e11d48] px-1 text-[10px] font-bold leading-[1.15rem] text-white" aria-label="{supportBadge} new support {supportBadge === '1' ? 'reply' : 'replies'}">{supportBadge}</span>
            {/if}
          </button>
        {/each}
      </nav>

      <div class="border-t border-[var(--color-line)] p-2">
        <button
          type="button"
          class="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-2.5 py-2 text-left text-[13px] text-ink-2 transition-colors duration-150 hover:bg-[var(--color-paper-2)]"
          on:click={() => vault.signOutAccount()}
        >
          <IconLogout size={16} stroke={1.7} />
          Log out
        </button>
      </div>
    </aside>

    <!-- Mobile tab strip -->
    <div class="flex min-w-0 flex-1 flex-col">
      <div
        bind:this={tabStrip}
        class="rd-settings-tabs md:hidden"
        role="tablist"
        aria-label="Settings sections"
      >
        {#each tabs as tab (tab.id)}
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            class="rd-settings-tab"
            on:click={() => selectTab(tab.id)}
          >
            <span class="rd-settings-tab-icon">
              <svelte:component this={tab.icon} size={19} stroke={1.8} />
            </span>
            <span class="rd-settings-tab-label">{tab.label}</span>
            {#if tab.id === 'support' && supportBadge}
              <span class="rd-settings-tab-badge inline-flex min-w-[1.05rem] items-center justify-center rounded-full bg-[#e11d48] px-1 text-[10px] font-bold leading-[1.05rem] text-white" aria-label="{supportBadge} new">{supportBadge}</span>
            {/if}
          </button>
        {/each}
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        <div class="mx-auto max-w-[680px]">
          {#key activeTab}
            <div in:fly={{ y: 8, duration: 200, easing: cubicOut }}>
              <h2 class="text-[22px] font-semibold tracking-[-0.03em] text-ink max-md:sr-only">{activeMeta.label}</h2>

              {#if activeTab === 'general'}
                <p class="mt-1 text-[13px] text-mute">A quick look at this vault and how you sign in.</p>

                <div class="mt-5 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)]">
                  <div class="flex items-center justify-between gap-4 border-b border-[var(--color-line)] px-4 py-3.5">
                    <div class="min-w-0">
                      <p class="text-[14px] font-medium text-ink">Signed in as</p>
                      <p class="mt-0.5 truncate text-[13px] text-mute">{identity}</p>
                    </div>
                    <IconUser size={16} stroke={1.7} class="shrink-0 text-mute" />
                  </div>
                  <div class="flex items-center justify-between gap-4 border-b border-[var(--color-line)] px-4 py-3.5">
                    <div class="min-w-0">
                      <p class="text-[14px] font-medium text-ink">Sign-in method</p>
                      <p class="mt-0.5 text-[13px] text-mute">{signInMethod}</p>
                    </div>
                    <IconShieldLock size={16} stroke={1.7} class="shrink-0 text-mute" />
                  </div>
                  <div class="flex items-center justify-between gap-4 border-b border-[var(--color-line)] px-4 py-3.5">
                    <div class="min-w-0">
                      <p class="text-[14px] font-medium text-ink">Plan</p>
                      <p class="mt-0.5 text-[13px] text-mute">
                        {planName} · {snap.accountAllowanceLabel || `${accountCount} of ${accountLimit}`}
                      </p>
                    </div>
                    <Button size="sm" variant="secondary" on:click={() => selectTab('plan')}>Manage</Button>
                  </div>
                  <div class="flex items-center justify-between gap-4 px-4 py-3.5">
                    <div class="min-w-0">
                      <p class="text-[14px] font-medium text-ink">Cloud backup</p>
                      <p class="mt-0.5 text-[13px] text-mute">{backupLabel}</p>
                    </div>
                    <IconWorld size={16} stroke={1.7} class="shrink-0 text-mute" />
                  </div>
                </div>

                <p class="mt-4 text-[12px] font-medium uppercase tracking-[0.06em] text-mute">Shortcuts</p>
                <div class="mt-2 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)]">
                  <button
                    type="button"
                    class="flex w-full items-center justify-between gap-4 border-b border-[var(--color-line)] px-4 py-3.5 text-left transition-colors duration-150 hover:bg-[var(--color-paper-2)]"
                    on:click={() => selectTab('profile')}
                  >
                    <span>
                      <span class="block text-[14px] font-medium text-ink">Edit profile</span>
                      <span class="block text-[13px] text-mute">Display name and picture</span>
                    </span>
                    <Button size="sm" variant="secondary" tabindex="-1">Open</Button>
                  </button>
                  <button
                    type="button"
                    class="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors duration-150 hover:bg-[var(--color-paper-2)]"
                    on:click={() => selectTab('security')}
                  >
                    <span>
                      <span class="block text-[14px] font-medium text-ink">Change PIN</span>
                      <span class="block text-[13px] text-mute">Update the key that encrypts this vault</span>
                    </span>
                    <Button size="sm" variant="secondary" tabindex="-1">Open</Button>
                  </button>
                </div>
              {:else if activeTab === 'profile'}
                <p class="mt-1 text-[13px] text-mute">How your vault greets you across devices.</p>

                <div class="mt-5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
                  <div class="grid gap-4">
                    <div class="flex items-center gap-3">
                      <Avatar
                        name={displayName || userName}
                        src={avatarPreview || avatarUrl || snap.currentProfileAvatar || ''}
                        size={52}
                      />
                      <div class="min-w-0 flex-1">
                        <Field
                          id="rd-settings-name"
                          label="Display name"
                          bind:value={displayName}
                          placeholder="Your name"
                        />
                      </div>
                    </div>

                    <FileDrop bind:preview={avatarPreview} label="Upload profile picture" />
                    {#if hasUploadedAvatar}
                      <p
                        class="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2 text-[12px] text-mute"
                      >
                        Using an uploaded image. It stays private in your encrypted vault, not shown as a
                        raw link below.
                      </p>
                    {/if}

                    <div>
                      <Label forId="rd-settings-avatar-url" hint="Optional https link">
                        <span class="inline-flex items-center gap-1.5"
                          ><IconPhoto size={14} stroke={1.7} /> Image link</span
                        >
                      </Label>
                      <div class="flex gap-2">
                        <Input
                          id="rd-settings-avatar-url"
                          class="flex-1"
                          placeholder="https://example.com/avatar.png"
                          bind:value={avatarUrl}
                        />
                        <Button variant="secondary" on:click={clearAvatar}>Clear</Button>
                      </div>
                    </div>

                    <div class="flex justify-end border-t border-[var(--color-line)] pt-4">
                      <Button on:click={saveProfile} disabled={snap.profileSaving}>Save profile</Button>
                    </div>
                  </div>
                </div>
              {:else if activeTab === 'rewards'}
                <p class="mt-1 text-[13px] text-mute">
                  Earn Premium without paying: invite friends, or share feedback as a founding member.
                </p>
                <RewardsPanel credentials={snap.mailCredentials || {}} onEarned={() => vault.loadBillingStatus?.()} />
              {:else if activeTab === 'plan'}
                {#if snap.billingStatusError}
                  <div
                    class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[color-mix(in_oklab,var(--color-danger)_35%,var(--color-line))] bg-[color-mix(in_oklab,var(--color-danger)_8%,var(--color-paper))] px-4 py-3"
                    role="alert"
                    data-billing-status-error
                  >
                    <p class="min-w-0 text-[13px] text-ink">{snap.billingStatusError}</p>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={Boolean(snap.billingLoading)}
                      on:click={() => vault.loadBillingStatus()}
                    >
                      Retry
                    </Button>
                  </div>
                {/if}
                <p class="mt-1 text-[13px] text-mute">
                  {#if $androidApp}
                    <!-- Android app (Google Play): the plan you have, with no upgrade, price, or billing link. -->
                    {#if snap.billing?.rewardOnly}
                      You have free Premium until {new Date(snap.billing.rewardUntil).toLocaleDateString()}, earned through rewards.
                    {:else if paidPlan}
                      You are on the {planName} plan, with room for {accountLimit} accounts.
                    {:else}
                      You are on the {planName} plan, with room for {accountLimit} accounts. Room for 100 accounts and a private temp mailbox are part of LoginScout Premium.
                    {/if}
                  {:else if snap.billing?.rewardOnly}
                    You have free Premium until {new Date(snap.billing.rewardUntil).toLocaleDateString()}, earned through
                    rewards. Upgrade any time to keep it, and to add burner numbers and email sending.
                  {:else if paidPlan}
                    You are on the {planName} plan, with room for {accountLimit} accounts.
                  {:else}
                    You are on the {planName} plan. Upgrade for 100 accounts, a private temp mailbox, and burner numbers.
                  {/if}
                </p>

                <div class="mt-5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
                  <ProgressBar
                    value={accountCount}
                    max={accountLimit}
                    label="Accounts used"
                    caption="{accountCount} of {accountLimit}"
                  />

                  <div class="mt-5 grid gap-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)]">
                    <div class="flex items-center justify-between gap-4 border-b border-[var(--color-line)] px-4 py-3.5">
                      <div>
                        <p class="text-[14px] font-medium text-ink">Current plan</p>
                        <p class="mt-0.5 text-[13px] text-mute">{planName}</p>
                      </div>
                      <Badge>{planName}</Badge>
                    </div>
                    <div class="flex items-center justify-between gap-4 px-4 py-3.5">
                      <div>
                        <p class="text-[14px] font-medium text-ink">Cloud backup</p>
                        <p class="mt-0.5 text-[13px] text-mute">{backupLabel}</p>
                      </div>
                      <IconWorld size={16} stroke={1.7} class="text-mute" />
                    </div>
                  </div>

                  {#if !$androidApp}
                  <div class="mt-4 flex flex-wrap gap-2">
                    {#if !paidPlan || snap.billing?.rewardOnly}
                      <Button
                        on:click={() => {
                          vault.openUpgrade();
                          paywallOpen = true;
                        }}
                      >
                        <IconSparkles size={16} stroke={1.8} />
                        Upgrade plan
                      </Button>
                    {/if}
                    <Button variant="secondary" on:click={() => vault.openBillingPortal()}>
                      Manage billing
                    </Button>
                  </div>
                  {/if}
                </div>
              {:else if activeTab === 'security'}
                <p class="mt-1 text-[13px] text-mute">
                  Your PIN derives the key that encrypts this vault. Changing it re-encrypts everything locally.
                </p>

                <div class="mt-5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
                  <div class="grid gap-3.5">
                    <div>
                      <Label forId="rd-settings-current">Current PIN</Label>
                      <PasswordField
                        id="rd-settings-current"
                        bind:value={currentPin}
                        maxlength={4}
                        inputmode="numeric"
                        showGenerate={false}
                        showCopy={false}
                      />
                    </div>
                    <div>
                      <Label forId="rd-settings-new" hint="4 digits">New PIN</Label>
                      <PasswordField
                        id="rd-settings-new"
                        bind:value={newPin}
                        maxlength={4}
                        inputmode="numeric"
                        showGenerate={false}
                        showCopy={false}
                      />
                    </div>
                    <div>
                      <Label forId="rd-settings-confirm">Confirm new PIN</Label>
                      <PasswordField
                        id="rd-settings-confirm"
                        bind:value={confirmPin}
                        maxlength={4}
                        inputmode="numeric"
                        showGenerate={false}
                        showCopy={false}
                      />
                    </div>
                    {#if $pinChangeMessage}
                      <p class="text-[13px] text-mute">{$pinChangeMessage}</p>
                    {/if}
                    <div class="flex justify-end border-t border-[var(--color-line)] pt-4">
                      <Button on:click={changePin} disabled={$pinChangeBusy}>Change PIN</Button>
                    </div>
                  </div>
                </div>
              {:else if activeTab === 'appearance'}
                <p class="mt-1 text-[13px] text-mute">
                  Choose light or dark, pick a color, or try a theme.
                </p>

                <div class="mt-5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
                  <AppearancePicker
                    value={appearancePrefs}
                    on:change={(e) => vault.setAppearance(e.detail)}
                  />
                </div>
              {:else if activeTab === 'ai'}
                <p class="mt-1 text-[13px] text-mute">
                  Let Claude, ChatGPT and other AI apps find, read and save your logins.
                </p>
                <ConnectedAppsPanel signedIn={Boolean(snap.accessEmail)} />
              {:else if activeTab === 'data'}
                <p class="mt-1 text-[13px] text-mute">
                  Export an encrypted copy, or import from Google, Apple, 1Password, Dashlane, CSV, and more.
                </p>

                <div class="mt-5 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)]">
                  <div class="flex items-center justify-between gap-4 border-b border-[var(--color-line)] px-4 py-3.5">
                    <div>
                      <p class="text-[14px] font-medium text-ink">Export vault</p>
                      <p class="mt-0.5 text-[13px] text-mute">Download an encrypted backup file</p>
                    </div>
                    <Button variant="secondary" size="sm" on:click={() => vault.exportEncryptedBackup()}>
                      <IconDownload size={15} stroke={1.7} />
                      Export
                    </Button>
                  </div>
                  <div class="flex items-center justify-between gap-4 px-4 py-3.5">
                    <div>
                      <p class="text-[14px] font-medium text-ink">Import vault</p>
                      <p class="mt-0.5 text-[13px] text-mute">
                        Password managers, CSV, or encrypted LoginScout backup
                      </p>
                    </div>
                    <Button variant="secondary" size="sm" on:click={() => (importOpen = true)}>
                      <IconUpload size={15} stroke={1.7} />
                      Import
                    </Button>
                  </div>
                </div>

                <div
                  class="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-[color-mix(in_oklab,var(--color-danger)_35%,transparent)] bg-[var(--color-paper)] px-4 py-3.5"
                >
                  <div>
                    <p class="text-[14px] font-medium text-danger">Delete account</p>
                    <p class="mt-0.5 text-[13px] text-mute">
                      Permanently erase your vault, inboxes, numbers and tickets{paidPlan ? ', and cancel your subscription' : ''}.
                    </p>
                  </div>
                  <Button variant="danger" size="sm" on:click={() => (deleteOpen = true)}>
                    <IconTrash size={15} stroke={1.7} />
                    Delete account
                  </Button>
                </div>
                <p class="mt-2 text-[12px] text-mute">
                  <a class="underline underline-offset-4 hover:text-ink" href="/delete-account">Can't sign in? Request deletion</a>
                  · 2FA codes and quick notes are saved only on this device and are not in the export.
                </p>
              {:else if activeTab === 'support'}
                <SupportPanel credentials={snap.mailCredentials || {}} />
              {:else if activeTab === 'session'}
                <p class="mt-1 text-[13px] text-mute">
                  Locking keeps your data on this device and asks for your PIN next time.
                </p>

                <div class="mt-5 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)]">
                  <div class="flex items-center justify-between gap-4 border-b border-[var(--color-line)] px-4 py-3.5">
                    <div>
                      <p class="text-[14px] font-medium text-ink">Lock vault</p>
                      <p class="mt-0.5 text-[13px] text-mute">Stay signed in, require PIN to open</p>
                    </div>
                    <Button variant="secondary" size="sm" on:click={() => vault.lockVault()}>Lock</Button>
                  </div>
                  <div class="flex items-center justify-between gap-4 px-4 py-3.5">
                    <div>
                      <p class="text-[14px] font-medium text-ink">Log out</p>
                      <p class="mt-0.5 text-[13px] text-mute">End this session on this device</p>
                    </div>
                    <Button variant="danger" size="sm" class="shrink-0 whitespace-nowrap" on:click={() => vault.signOutAccount()}>
                      <IconLogout size={15} stroke={1.7} />
                      Log out
                    </Button>
                  </div>
                </div>
              {/if}
            </div>
          {/key}
        </div>
      </div>
    </div>
  </div>
</AppShell>

<PaywallDialog
  bind:open={paywallOpen}
  reason="Unlock 100 accounts, a private temp mailbox, and burner numbers."
  busy={snap.billingBusy}
  message={snap.billingMessage}
  on:close={() => {
    paywallOpen = false;
    vault.closeUpgrade();
  }}
  on:checkout={(e) => vault.beginCheckout('premium', e.detail)}
/>

<DeleteAccountDialog
  bind:open={deleteOpen}
  googleAccount={Boolean(snap.accessEmail)}
  identity={identity}
  {paidPlan}
/>

<ImportVaultDialog
  bind:open={importOpen}
  on:limit={() => {
    vault.openUpgrade('account_limit');
  }}
  on:imported={(e) => {
    if (e.detail?.kind === 'accounts' && e.detail.added) {
      flash(`Imported ${e.detail.added} account${e.detail.added === 1 ? '' : 's'}.`);
    }
  }}
/>

<Toast message={toast} />

<style>
  /* Phones: icon tabs that scroll sideways; the picked one lights up green. */
  .rd-settings-tabs {
    display: flex;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
    padding: 10px 14px 12px;
    border-bottom: 1px solid var(--color-line);
    background: var(--color-paper);
    scroll-padding-inline: 14px;
    -webkit-mask-image: linear-gradient(to right, transparent 0, #000 14px, #000 calc(100% - 22px), transparent);
    mask-image: linear-gradient(to right, transparent 0, #000 14px, #000 calc(100% - 22px), transparent);
  }
  .rd-settings-tabs::-webkit-scrollbar {
    display: none;
  }
  @media (min-width: 768px) {
    .rd-settings-tabs {
      display: none;
    }
  }
  .rd-settings-tab {
    position: relative;
    display: flex;
    flex-shrink: 0;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    min-width: 74px;
    padding: 8px 10px 7px;
    border-radius: 16px;
    border: 1px solid transparent;
    color: var(--color-mute);
    -webkit-tap-highlight-color: transparent;
    transition:
      background-color 160ms ease,
      border-color 160ms ease,
      color 160ms ease,
      transform 120ms ease;
  }
  .rd-settings-tab:active {
    transform: scale(0.96);
  }
  .rd-settings-tab-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 12px;
    background: var(--color-paper-2);
    border: 1px solid var(--color-line);
    transition:
      background-color 160ms ease,
      color 160ms ease;
  }
  .rd-settings-tab-label {
    font-size: 11.5px;
    font-weight: 500;
    white-space: nowrap;
  }
  .rd-settings-tab[aria-selected='true'] {
    color: var(--color-ink);
    background: color-mix(in oklab, var(--color-accent) 14%, transparent);
    border-color: color-mix(in oklab, var(--color-accent) 40%, transparent);
  }
  .rd-settings-tab[aria-selected='true'] .rd-settings-tab-icon {
    background: var(--color-accent);
    border-color: transparent;
    color: #04130a;
  }
  .rd-settings-tab[aria-selected='true'] .rd-settings-tab-label {
    font-weight: 650;
  }
  .rd-settings-tab-badge {
    position: absolute;
    top: 4px;
    right: 12px;
  }
</style>
