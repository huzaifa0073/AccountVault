<script>
  import { createEventDispatcher, onDestroy, tick } from 'svelte';
  import { MAIL_POLL_MS, startVisiblePoll } from '$lib/visible-poll.js';
  import { getVaultContext } from '$lib/vault-context.js';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import Combobox from '../components/Combobox.svelte';
  import CopyButton from '../components/CopyButton.svelte';
  import Field from '../components/Field.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Input from '../components/Input.svelte';
  import Label from '../components/Label.svelte';
  import PasswordField from '../components/PasswordField.svelte';
  import SectionToggle from '../components/SectionToggle.svelte';
  import Select from '../components/Select.svelte';
  import SlideOver from '../components/SlideOver.svelte';
  import TagInput from '../components/TagInput.svelte';
  import Textarea from '../components/Textarea.svelte';
  import Toggle from '../components/Toggle.svelte';
  import {
    buildCustomGameCatalog,
    displayPlatformLogo,
    isFortniteName,
    platformLogoTileClass,
    platformOptions as catalogPlatforms
  } from '../../../app/catalog.js';
  import { canonicalPlatformUrl, resolvePlatform } from '../../../app/platform-registry.js';
  import { categoryOptions, linkedAccountTypes, quickLinkTypes, statusOptions } from '../demo-data.js';
  import { resolveLinkedAccount } from '../linked-account.js';
  import { uid } from '../utils.js';
  import {
    builtinAccountLogo,
    requestWebsiteLogo,
    websiteOriginFromUrl,
    websiteUrlOnPlatformChange,
    websiteUrlFromAccount
  } from '../../../app/website-logo-client.js';
  import {
    IconAlertTriangle,
    IconCheck,
    IconExternalLink,
    IconLink,
    IconMail,
    IconNotes,
    IconPlus,
    IconRefresh,
    IconShieldLock,
    IconTrash,
    IconWorld,
    IconX
  } from '../icons.js';
  import { assistantPlanAccess } from '../account-assistant/billing-gate.js';

  const popularPlatformNames = new Set(
    catalogPlatforms.filter((p) => p.name !== 'Other / Custom').map((p) => p.name)
  );

  /** @type {'add' | 'edit'} */
  export let mode = 'add';
  export let open = false;
  export let backdrop = false;
  export let backdropClass = '';
  /** @type {'overlay' | 'docked'} */
  export let slideMode = 'overlay';
  /** Phones: a compact bottom sheet instead of a full-screen form. */
  $: compact = slideMode === 'overlay';
  /** @type {Record<string, any>} */
  export let account = null;
  /** Starting values for a new card, e.g. a password made in a free tool before signup. */
  /** @type {Record<string, string> | null} */
  export let prefill = null;

  const dispatch = createEventDispatcher();
  const vault = getVaultContext();
  const { state } = vault;

  const emptyForm = {
    title: '',
    platform: '',
    logo: '',
    username: '',
    email: '',
    password: '',
    category: 'Gaming',
    status: 'Active',
    expiresAt: '',
    tags: [],
    linkedAccounts: [],
    links: [],
    websiteUrl: '',
    logoManual: false,
    recovery: '',
    notes: ''
  };

  let form = { ...emptyForm };
  let detail = 'simple';
  /** @type {'clean' | 'unsaved' | 'saving' | 'saved'} */
  let saveState = 'clean';
  let error = '';
  let useTempMail = false;
  let tempMailBusy = false;
  let tempMailError = '';
  /** @type {Record<string, any> | null} */
  let mailbox = null;
  let pollTimer = null;
  let wasOpen = false;

  let newLinkedType = 'Discord';
  let newLinkedLabel = '';
  let newLinkedValue = '';
  let newSavedAccountId = '';
  let newLinkType = 'Website link';
  let newLinkLabel = '';
  let newLinkUrl = '';

  let linkedOpen = false;
  let linksOpen = false;
  let recoveryOpen = false;
  let logoBusy = false;
  let logoError = '';
  let logoSource = '';
  let logoRequest = 0;
  let websiteTimer = null;
  let lastWebsiteOrigin = '';
  /** Website URL was typed by the user in this form session (keep it). */
  let websiteManual = false;
  /** Show the website box under a recognised platform's card. */
  let websiteEditing = false;

  $: credentials = ($state ?? {}).mailCredentials || { username: '', authHash: '' };
  $: mailAccess = assistantPlanAccess($state ?? {});
  $: paidPlan = mailAccess.canMint;
  $: vaultAccounts = ($state?.accounts || []).filter((entry) => entry.id !== account?.id);
  $: savedAccountOptions = vaultAccounts.map((entry) => ({
    value: entry.id,
    label: entry.gameName || 'Account',
    detail: entry.username || entry.loginEmail || entry.email || ''
  }));
  $: latestCode =
    mailbox?.latestCode ||
    mailbox?.messages?.find((message) => message.code)?.code ||
    '';

  $: platformCatalog = (() => {
    const vaultAccounts = (($state ?? {}).accounts || []).map((entry) => ({
      gameName: entry.gameName || entry.platform || entry.title || '',
      iconUrl: entry.iconUrl || entry.logo || ''
    }));

    return buildCustomGameCatalog(vaultAccounts)
      .map((platform) => ({
        name: platform.name,
        logo: platform.logoUrl || '',
        aliases: platform.aliases || [],
        caption: popularPlatformNames.has(platform.name) ? 'Popular platform' : 'Game or platform'
      }))
      .sort((left, right) => {
        const leftPopular = popularPlatformNames.has(left.name) ? 0 : 1;
        const rightPopular = popularPlatformNames.has(right.name) ? 0 : 1;
        if (leftPopular !== rightPopular) return leftPopular - rightPopular;
        return left.name.localeCompare(right.name);
      });
  })();

  // Reload the draft each time the panel opens.
  $: if (open && !wasOpen) {
    wasOpen = true;
    if (websiteTimer) window.clearTimeout(websiteTimer);
    websiteTimer = null;
    logoRequest += 1;
    form = account
      ? {
          ...emptyForm,
          ...account,
          tags: [...(account.tags || [])],
          websiteUrl: account.websiteUrl || websiteUrlFromAccount(account),
          logoManual: Boolean(account.logoManual)
        }
      : { ...emptyForm, ...(prefill || {}) };
    detail = 'simple';
    linkedOpen = Boolean(form.linkedAccounts.length);
    saveState = 'clean';
    error = '';
    logoBusy = false;
    logoError = '';
    logoSource = account?.logo ? (account.logoManual ? 'manual' : 'saved') : '';
    lastWebsiteOrigin = websiteOriginFromUrl(form.websiteUrl).ok
      ? websiteOriginFromUrl(form.websiteUrl).origin
      : '';
    websiteManual = false;
    websiteEditing = hasCustomWebsite(form.platform, form.websiteUrl);
    resetTempMailSession();
    newSavedAccountId = '';
    newLinkedLabel = '';
    newLinkedValue = '';
    const builtin = builtinAccountLogo(form.platform) || platformCatalog.find((p) => p.name === form.platform)?.logo;
    if (isFortniteName(form.platform)) {
      form.logo = builtin;
      form.logoManual = false;
      logoSource = 'platform';
    }
    if (builtin && !form.logo && !form.logoManual) {
      form.logo = builtin;
      logoSource = 'platform';
    } else if (form.websiteUrl && !form.logoManual && !form.logo) {
      void maybeDiscoverWebsiteLogo(form.websiteUrl, { immediate: true });
    }
  } else if (!open && wasOpen) {
    wasOpen = false;
    saveState = 'clean';
    error = '';
    resetTempMailSession();
  }

  // One-tap picks for the platforms most people save, shown as logos above the search.
  $: quickPicks = catalogPlatforms.filter((p) => p.name !== 'Other / Custom' && p.logoUrl).slice(0, 10);

  $: platformMatch = platformCatalog.find((p) => p.name === form.platform);
  $: detectedPlatform = form.platform ? resolvePlatform(form.platform) : null;
  $: showUnknownPlatformHint =
    Boolean(form.platform) &&
    !detectedPlatform &&
    !form.logo &&
    !builtinAccountLogo(form.platform) &&
    !websiteOriginFromUrl(form.websiteUrl).ok;
  $: heading = mode === 'edit' ? form.title || 'Edit account' : 'Add account';
  $: saveLabel =
    saveState === 'saving'
      ? 'Saving…'
      : saveState === 'saved'
        ? 'Saved'
        : mode === 'edit'
          ? 'Save changes'
          : 'Add to vault';

  onDestroy(() => {
    stopTempMailPolling();
    if (websiteTimer) window.clearTimeout(websiteTimer);
  });

  function touch() {
    if (saveState !== 'saving') saveState = 'unsaved';
  }

  function stopTempMailPolling() {
    if (typeof pollTimer === 'function') {
      pollTimer();
      pollTimer = null;
    } else if (pollTimer) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function resetTempMailSession() {
    stopTempMailPolling();
    useTempMail = false;
    tempMailBusy = false;
    tempMailError = '';
    mailbox = null;
  }

  async function tempMailApi(action, payload = {}) {
    if (!paidPlan) {
      const nextError = new Error('Temporary mail is unavailable.');
      nextError.status = 403;
      nextError.code = 'premium_required';
      throw nextError;
    }
    const response = await fetch('/api/mail/temp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ action, ...credentials, ...payload })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const nextError = new Error(data.error || 'Temporary mail is unavailable.');
      nextError.status = response.status;
      nextError.code = data.code || '';
      throw nextError;
    }
    return data;
  }

  function startTempMailPolling() {
    stopTempMailPolling();
    pollTimer = startVisiblePoll(() => refreshTempMail({ silent: true }), { intervalMs: MAIL_POLL_MS });
  }

  async function refreshTempMail({ silent = false } = {}) {
    if (!paidPlan) return;
    if (!mailbox?.address && !form.email) return;
    if (!silent) {
      tempMailBusy = true;
      tempMailError = '';
    }
    try {
      const data = await tempMailApi('inbox', {
        address: mailbox?.address || form.email || undefined
      });
      mailbox = data.mailbox || mailbox;
    } catch (err) {
      if (!silent) tempMailError = err.message || 'Could not refresh inbox.';
    } finally {
      if (!silent) tempMailBusy = false;
    }
  }

  async function provisionTempMail() {
    if (!paidPlan) {
      useTempMail = false;
      if (mailAccess.showPaywall) vault.openUpgrade?.();
      return;
    }
    if (tempMailBusy) return;
    tempMailBusy = true;
    tempMailError = '';
    try {
      const created = await tempMailApi('create', {
        displayName: ($state ?? {}).currentProfileName || ''
      });
      mailbox = created.mailbox || null;
      if (!mailbox?.address) {
        throw new Error('Temporary mail did not return an address.');
      }
      form.email = mailbox.address;
      touch();
      try {
        const kept = await tempMailApi('keep', {
          address: mailbox.address,
          label: form.platform || form.title || 'Saved account'
        });
        if (kept.mailbox) mailbox = kept.mailbox;
      } catch {
        // Keep is best-effort; create already succeeded and save will retry keep.
      }
      startTempMailPolling();
    } catch (err) {
      if (err.code === 'premium_required') {
        useTempMail = false;
        mailbox = null;
        tempMailError = '';
        stopTempMailPolling();
        vault.openUpgrade?.();
        return;
      }
      tempMailError = err.message || 'Could not create temp mail.';
      useTempMail = false;
      mailbox = null;
      stopTempMailPolling();
    } finally {
      tempMailBusy = false;
    }
  }

  function onTempMailChange(enabled) {
    if (enabled && !paidPlan) {
      useTempMail = false;
      if (mailAccess.showPaywall) vault.openUpgrade?.();
      return;
    }
    useTempMail = enabled;
    if (enabled) {
      void provisionTempMail();
      return;
    }
    stopTempMailPolling();
    mailbox = null;
    tempMailError = '';
  }

  function openTempMailInbox() {
    const address = mailbox?.address || form.email;
    vault.openTempMail?.(address);
  }

  function onPlatform(name) {
    if (form.platform !== name) {
      if (websiteTimer) window.clearTimeout(websiteTimer);
      websiteTimer = null;
      logoRequest += 1;
      logoBusy = false;
      logoError = '';
      lastWebsiteOrigin = '';
      if (logoSource === 'website') {
        form.logo = '';
        logoSource = '';
      }
    }
    form.websiteUrl = websiteUrlOnPlatformChange(form.platform, name, form.websiteUrl, { manual: websiteManual });
    if (!websiteManual) websiteEditing = false;
    form.platform = name;
    if (!form.title) form.title = name;
    // A recognised platform supplies its official website, unless the user typed their own.
    const canonicalUrl = canonicalPlatformUrl(name);
    if (canonicalUrl && !form.websiteUrl) {
      form.websiteUrl = canonicalUrl;
    }
    const builtin = platformCatalog.find((p) => p.name === name)?.logo || builtinAccountLogo(name) || '';
    if (isFortniteName(name)) {
      form.logo = builtin;
      form.logoManual = false;
      logoSource = 'platform';
      touch();
      return;
    }
    if (builtin && !form.logoManual) {
      form.logo = builtin;
      logoSource = 'platform';
    } else if (!form.logoManual) {
      form.logo = '';
      logoSource = '';
      if (form.websiteUrl) void maybeDiscoverWebsiteLogo(form.websiteUrl, { immediate: true });
    }
    touch();
  }

  /** A saved URL that isn't the platform's own site stays visible so it can be checked. */
  function hasCustomWebsite(platform, url) {
    const known = platform ? resolvePlatform(platform) : null;
    const origin = websiteOriginFromUrl(url);
    if (!known?.domain || !origin.ok) return false;
    const host = origin.host.replace(/^www\./, '');
    const domain = String(known.domain).replace(/^www\./, '');
    return host !== domain && !host.endsWith(`.${domain}`) && !domain.endsWith(`.${host}`);
  }

  async function changeWebsite() {
    websiteEditing = true;
    await tick();
    document.getElementById('rd-form-website')?.focus();
  }

  function onWebsiteUrlInput() {
    touch();
    websiteManual = Boolean(form.websiteUrl.trim());
    form.logoManual = false;
    void maybeDiscoverWebsiteLogo(form.websiteUrl);
  }

  function clearDetectedLogo() {
    form.logo = '';
    form.logoManual = true;
    logoSource = 'manual';
    logoError = '';
    touch();
  }

  async function maybeDiscoverWebsiteLogo(rawUrl, { immediate = false } = {}) {
    if (websiteTimer) {
      window.clearTimeout(websiteTimer);
      websiteTimer = null;
    }
    const parsed = websiteOriginFromUrl(rawUrl);
    if (!parsed.ok) {
      logoError = rawUrl.trim() ? parsed.error : '';
      if (!rawUrl.trim() && logoSource === 'website') {
        form.logo = '';
        logoSource = '';
      }
      return;
    }

    const builtin =
      platformCatalog.find((p) => p.name === form.platform)?.logo || builtinAccountLogo(form.platform) || '';
    if (builtin) {
      if (!form.logoManual && !form.logo) {
        form.logo = builtin;
        logoSource = 'platform';
      }
      return;
    }

    const run = async () => {
      if (form.logo && !form.logoManual && parsed.origin === lastWebsiteOrigin) return;
      const requestId = ++logoRequest;
      logoBusy = true;
      logoError = '';
      try {
        const result = await requestWebsiteLogo(parsed.href, credentials);
        if (requestId !== logoRequest) return;
        lastWebsiteOrigin = parsed.origin;
        if (!result.ok) {
          logoError = result.error || '';
          return;
        }
        if (result.logoUrl) {
          form.logo = result.logoUrl;
          logoSource = 'website';
          form.logoManual = false;
          touch();
        } else if (logoSource !== 'platform') {
          form.logo = '';
          logoSource = '';
        }
      } catch (err) {
        if (requestId !== logoRequest) return;
        logoError = err.message || 'Could not find a website logo.';
      } finally {
        if (requestId === logoRequest) logoBusy = false;
      }
    };

    if (immediate) {
      await run();
      return;
    }
    websiteTimer = window.setTimeout(() => {
      websiteTimer = null;
      void run();
    }, 450);
  }

  function addLinked() {
    if (!newLinkedValue.trim()) return;
    form.linkedAccounts = [
      ...form.linkedAccounts,
      { id: uid('linked'), type: newLinkedType, label: newLinkedLabel.trim(), value: newLinkedValue.trim() }
    ];
    newLinkedLabel = '';
    newLinkedValue = '';
    touch();
  }

  function addSavedLinked() {
    const target = vaultAccounts.find((entry) => entry.id === newSavedAccountId);
    if (!target || form.linkedAccounts.some((linked) => linked.accountId === target.id)) return;
    form.linkedAccounts = [
      ...form.linkedAccounts,
      {
        id: uid('linked'),
        accountId: target.id,
        type: target.gameName || 'Account',
        label: 'Saved in LoginScout',
        value: target.username || target.loginEmail || target.email || target.gameName || 'Account'
      }
    ];
    newSavedAccountId = '';
    touch();
  }

  function openLinked(target) {
    if (!target) return;
    if (saveState === 'unsaved' && !window.confirm('Discard unsaved changes and open the linked account?')) return;
    dispatch('openLinked', target.id);
  }

  function removeLinked(id) {
    form.linkedAccounts = form.linkedAccounts.filter((l) => l.id !== id);
    touch();
  }

  function addLink() {
    if (!newLinkUrl.trim()) return;
    form.links = [
      ...form.links,
      { id: uid('link'), label: newLinkLabel.trim() || newLinkType, url: newLinkUrl.trim() }
    ];
    newLinkLabel = '';
    newLinkUrl = '';
    touch();
  }

  function removeLink(id) {
    form.links = form.links.filter((l) => l.id !== id);
    touch();
  }

  function save() {
    error = '';
    if (!form.platform.trim() && !form.title.trim()) {
      error = 'Choose a game or platform first.';
      return;
    }
    if (!form.email.trim()) {
      error = useTempMail ? 'Create a temp mail address first.' : 'Email is required.';
      return;
    }
    if (!form.password) {
      error = 'Password is required.';
      return;
    }
    if (useTempMail && tempMailBusy) {
      error = 'Temp mail is still being created.';
      return;
    }
    saveState = 'saving';
    dispatch('save', {
      ...form,
      title: form.title || form.platform,
      onComplete(ok) {
        saveState = ok ? 'saved' : saveState === 'saving' ? 'unsaved' : saveState;
      }
    });
  }
</script>

<SlideOver
  bind:open
  {backdrop}
  {backdropClass}
  mode={slideMode}
  width="max-w-[460px]"
  sheet={compact}
  title={heading}
  subtitle={mode === 'edit' ? 'Update the details saved in your vault.' : 'Save a login with everything you need to get back in.'}
  on:close={() => dispatch('close')}
>
  <svelte:fragment slot="actions">
    {#if saveState === 'unsaved'}
      <Badge tone="warn">Unsaved</Badge>
    {:else if saveState === 'saving'}
      <Badge>Saving…</Badge>
    {:else if saveState === 'saved'}
      <Badge tone="ok">Saved</Badge>
    {/if}
  </svelte:fragment>

  <!-- minmax(0, 1fr): the sideways logo row must not widen the form. -->
  <div class="grid grid-cols-[minmax(0,1fr)] {compact ? 'gap-3' : 'gap-4'}">
    <div class="min-w-0">
      <Label forId="rd-form-platform" hint={detectedPlatform ? 'Recognised' : ''} class={compact ? 'sr-only' : ''}>Game or platform</Label>
      {#if compact && mode === 'add'}
        <div class="rd-quickpick" role="list" aria-label="Popular platforms">
          {#each quickPicks as pick (pick.name)}
            <button
              type="button"
              role="listitem"
              class="rd-quickpick-item"
              class:rd-quickpick-on={form.platform === pick.name}
              aria-pressed={form.platform === pick.name}
              on:click={() => onPlatform(pick.name)}
            >
              <span class="rd-quickpick-logo {platformLogoTileClass(pick.logoUrl, pick.name)}">
                <img src={displayPlatformLogo(pick.logoUrl, pick.name)} alt="" loading="lazy" />
              </span>
              <span class="rd-quickpick-name">{pick.name}</span>
            </button>
          {/each}
        </div>
      {/if}
      <Combobox
        options={platformCatalog}
        value={form.platform}
        on:select={(e) => onPlatform(e.detail)}
        placeholder="Search games and platforms"
      />
      {#if detectedPlatform && !(compact && mode === 'add' && !websiteEditing)}
        <div
          class="mt-2 flex min-w-0 items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] py-2 pl-2 pr-3"
          aria-live="polite"
        >
          <span
            class="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--color-line)] {form.logo
              ? platformLogoTileClass(form.logo, form.platform)
              : 'bg-[var(--color-paper)]'}"
            aria-hidden="true"
          >
            {#if form.logo}
              <img src={displayPlatformLogo(form.logo, form.platform)} alt="" class="size-full object-contain" />
            {:else}
              <span class="text-[12px] font-semibold text-ink">{detectedPlatform.name.slice(0, 1)}</span>
            {/if}
          </span>
          <span class="min-w-0 flex-1 leading-tight">
            <span class="block truncate text-[13px] font-medium text-ink">{detectedPlatform.name}</span>
            <span class="block truncate text-[12px] text-mute">
              {websiteOriginFromUrl(form.websiteUrl).host || detectedPlatform.domain}
            </span>
          </span>
          {#if !websiteEditing}
            <button
              type="button"
              class="shrink-0 rounded-[var(--radius-sm)] px-1.5 py-1 text-[12.5px] font-semibold text-ok hover:underline focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
              on:click={changeWebsite}
            >
              Change site
            </button>
          {/if}
        </div>
        {#if !websiteEditing && !compact}
          <p class="mt-1.5 text-[12px] text-mute">Shown as the logo and an Open link on this account.</p>
        {/if}
      {:else if showUnknownPlatformHint}
        <p class="mt-1.5 text-[12px] text-mute">Can't identify this platform. Add where you sign in below to find its logo.</p>
      {/if}
    </div>

    {#if (!detectedPlatform && (!compact || form.platform)) || websiteEditing}
      <div>
        <Label forId="rd-form-website" hint="Optional">Where do you sign in?</Label>
        <div class="flex items-center gap-2.5">
          <div class="relative min-w-0 flex-1">
            <span
              class="pointer-events-none absolute left-3 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center overflow-hidden rounded-[5px] text-mute {form.logo &&
              logoSource === 'website'
                ? platformLogoTileClass(form.logo, form.platform)
                : ''}"
              aria-hidden="true"
            >
              {#if form.logo && logoSource === 'website'}
                <img src={displayPlatformLogo(form.logo, form.platform)} alt="" class="size-full object-contain" />
              {:else}
                <IconWorld size={17} stroke={1.7} />
              {/if}
            </span>
            <Input
              id="rd-form-website"
              class="pl-10!"
              type="url"
              placeholder="example.com"
              bind:value={form.websiteUrl}
              on:input={onWebsiteUrlInput}
            />
          </div>
          {#if form.logo && logoSource === 'website'}
            <IconButton label="Remove detected logo" size="lg" class="border border-[var(--color-line)]" on:click={clearDetectedLogo}>
              <IconX size={16} stroke={1.7} />
            </IconButton>
          {/if}
        </div>
        {#if logoBusy}
          <p class="mt-1.5 text-[12px] text-mute">Looking up the site's logo…</p>
        {:else if logoError}
          <p class="mt-1.5 text-[12px] text-danger" role="alert">{logoError}</p>
        {:else if form.logo && logoSource === 'website'}
          <p class="mt-1.5 text-[12px] text-mute">
            Adds the site's logo and a one-click Open link. <span class="text-ok">Logo found for {websiteOriginFromUrl(form.websiteUrl).host || 'this site'}.</span>
          </p>
        {:else}
          <p class="mt-1.5 text-[12px] text-mute">Adds the site's logo and a one-click Open link.</p>
        {/if}
      </div>
    {/if}

    <div>
      <Label forId="rd-form-email" class={compact ? 'sr-only' : ''}>Email</Label>
      <div class="flex gap-2">
        <Input
          id="rd-form-email"
          class="flex-1"
          placeholder={compact ? 'Email' : 'account@gmail.com'}
          bind:value={form.email}
          disabled={useTempMail}
          on:input={touch}
        />
        {#if useTempMail}
          <IconButton
            label="Create a new temp address"
            size="lg"
            class="border border-[var(--color-line)]"
            disabled={tempMailBusy}
            on:click={() => {
              if (!paidPlan) {
                vault.openUpgrade?.();
                return;
              }
              void provisionTempMail();
            }}
          >
            <IconRefresh size={16} stroke={1.7} />
          </IconButton>
        {/if}
      </div>
      <Toggle
        class="mt-2.5"
        bind:checked={useTempMail}
        disabled={tempMailBusy}
        label={compact && !paidPlan ? 'Use a temp mail address (Premium)' : 'Use a temp mail address'}
        detail={compact
          ? ''
          : paidPlan
            ? 'Create a disposable inbox and save it with this account.'
            : 'Premium is required to issue a LoginScout disposable inbox.'}
        on:change={(e) => onTempMailChange(Boolean(e.detail))}
      />
      {#if useTempMail || tempMailError}
        <div
          class="mt-2.5 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 py-3"
        >
          {#if tempMailBusy && !mailbox?.address}
            <p class="flex items-center gap-2 text-[13px] text-mute">
              <IconMail size={15} stroke={1.7} />
              Creating disposable inbox…
            </p>
          {:else if tempMailError}
            <p class="flex items-start gap-2 text-[13px] text-danger" role="alert">
              <IconAlertTriangle size={15} stroke={1.8} class="mt-0.5 shrink-0" />
              {tempMailError}
            </p>
          {:else}
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="text-[12px] font-medium text-mute">Temp inbox</p>
                <p class="truncate text-[13px] text-ink">{mailbox?.address || form.email}</p>
              </div>
              <CopyButton value={mailbox?.address || form.email} label="Copy temp address" />
            </div>
            <div class="mt-2.5 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <p class="text-[12px] font-medium text-mute">Verification code</p>
                {#if latestCode}
                  <p class="font-mono text-[18px] tracking-wide text-ink">{latestCode}</p>
                {:else}
                  <p class="text-[13px] text-mute">{tempMailBusy ? 'Checking…' : 'Waiting for email…'}</p>
                {/if}
              </div>
              {#if latestCode}
                <CopyButton value={latestCode} label="Copy verification code" />
              {/if}
            </div>
            <div class="mt-3 flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" disabled={tempMailBusy} on:click={openTempMailInbox}>
                <IconExternalLink size={14} stroke={1.7} />
                Open temp mail
              </Button>
              <Button variant="ghost" size="sm" disabled={tempMailBusy} on:click={() => refreshTempMail()}>
                <IconRefresh size={14} stroke={1.7} />
                Refresh
              </Button>
            </div>
          {/if}
        </div>
      {/if}
    </div>

    <div>
      <Label forId="rd-form-password" hint="Stored encrypted" class={compact ? 'sr-only' : ''}>Password</Label>
      <!-- new-password: Chrome ignores "off" on password boxes and would treat this as a sign-in form,
           opening its "Use saved password?" sheet over the keyboard when Email is tapped. -->
      <PasswordField id="rd-form-password" autocomplete="new-password" bind:value={form.password} on:input={touch} />
    </div>

    {#if compact}
      <div>
        <Label forId="rd-form-username" class="sr-only">Username or ID (optional)</Label>
        <Input id="rd-form-username" placeholder="Username or ID (optional)" bind:value={form.username} on:input={touch} />
      </div>
    {:else}
      <Field
        id="rd-form-username"
        label="Username or ID"
        hint="Optional"
        placeholder="e.g. PlayerOne"
        bind:value={form.username}
        on:input={touch}
      />
    {/if}

    <!-- Phones: Gaming / Active are good defaults, so these wait under "More details". -->
    {#if !compact || detail === 'advanced'}
    <div class="grid {compact ? 'grid-cols-2 gap-3' : 'gap-4 sm:grid-cols-2'}">
      <div>
        <Label>Category</Label>
        <Select options={categoryOptions} bind:value={form.category} ariaLabel="Account category" />
      </div>
      <div>
        <Label>Status</Label>
        <Select options={statusOptions} bind:value={form.status} ariaLabel="Account status" />
      </div>
    </div>
    {/if}

    {#if detail === 'advanced'}
      <div>
        <Label>Tags</Label>
        <TagInput bind:tags={form.tags} />
      </div>

      <SectionToggle
        bind:open={linkedOpen}
        title="Linked accounts"
        caption="Keep related logins together"
        count={form.linkedAccounts.length}
      >
        <svelte:fragment slot="icon"><IconLink size={15} stroke={1.7} /></svelte:fragment>

        {#if form.linkedAccounts.length}
          <ul class="mb-3 grid gap-1.5">
            {#each form.linkedAccounts as linked (linked.id)}
              {@const target = resolveLinkedAccount(linked, vaultAccounts, account?.id)}
              <li
                class="flex items-center gap-3 rounded-[var(--radius-sm)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2"
              >
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-[13px] text-ink">{target?.username || target?.loginEmail || linked.value}</span>
                  <span class="block truncate text-[12px] text-mute">{target?.gameName || linked.type}{target ? ' · Saved in vault' : linked.label ? ` · ${linked.label}` : ''}</span>
                </span>
                {#if target}
                  <button type="button" class="shrink-0 rounded-[var(--radius-sm)] px-2 py-1.5 text-[12px] font-medium text-ink hover:bg-[var(--color-paper-3)] focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]" on:click={() => openLinked(target)} aria-label="Open saved {target.gameName || 'account'} account">Open</button>
                {/if}
                <IconButton label="Remove linked account" size="sm" on:click={() => removeLinked(linked.id)}>
                  <IconTrash size={15} stroke={1.7} />
                </IconButton>
              </li>
            {/each}
          </ul>
        {/if}

        {#if savedAccountOptions.length}
          <div class="mb-3 grid gap-2 border-b border-[var(--color-line)] pb-3">
            <p class="text-[12px] font-medium text-mute">Link an account already in your vault</p>
            <Select options={savedAccountOptions} bind:value={newSavedAccountId} placeholder="Choose saved account" ariaLabel="Choose saved account to link" searchable />
            <Button variant="secondary" size="sm" disabled={!newSavedAccountId} on:click={addSavedLinked}>Link saved account</Button>
          </div>
        {/if}

        <div class="grid gap-2.5">
          <p class="text-[12px] font-medium text-mute">Or add an external account</p>
          <Select options={linkedAccountTypes} bind:value={newLinkedType} ariaLabel="Linked account type" searchable />
          <Input placeholder="Personal Gmail" bind:value={newLinkedLabel} />
          <Input placeholder="Email, username, gamertag, or ID" bind:value={newLinkedValue} />
          <Button variant="secondary" size="sm" on:click={addLinked}>
            <IconPlus size={15} stroke={1.8} />
            Add linked account
          </Button>
        </div>
      </SectionToggle>

      <SectionToggle bind:open={linksOpen} title="Quick links" caption="Trackers & URLs" count={form.links.length}>
        <svelte:fragment slot="icon"><IconExternalLink size={15} stroke={1.7} /></svelte:fragment>

        {#if form.links.length}
          <ul class="mb-3 grid gap-1.5">
            {#each form.links as link (link.id)}
              <li
                class="flex items-center gap-3 rounded-[var(--radius-sm)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2"
              >
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-[13px] text-ink">{link.label}</span>
                  <span class="block truncate text-[12px] text-mute">{link.url}</span>
                </span>
                <IconButton label="Remove quick link" size="sm" on:click={() => removeLink(link.id)}>
                  <IconTrash size={15} stroke={1.7} />
                </IconButton>
              </li>
            {/each}
          </ul>
        {/if}

        <div class="grid gap-2.5">
          <Select options={quickLinkTypes} bind:value={newLinkType} ariaLabel="Quick link type" />
          <Input placeholder="Tracker or profile page" bind:value={newLinkLabel} />
          <Input placeholder="https://example.com/account" bind:value={newLinkUrl} />
          <Button variant="secondary" size="sm" on:click={addLink}>
            <IconPlus size={15} stroke={1.8} />
            Add quick link
          </Button>
        </div>
      </SectionToggle>

      <SectionToggle bind:open={recoveryOpen} title="Recovery" caption="2FA & backup reminders">
        <svelte:fragment slot="icon"><IconShieldLock size={15} stroke={1.7} /></svelte:fragment>
        <Input
          placeholder="2FA app, backup codes, recovery email…"
          bind:value={form.recovery}
          on:input={touch}
        />
      </SectionToggle>

      <div>
        <Label forId="rd-form-notes">
          <span class="inline-flex items-center gap-1.5"><IconNotes size={14} stroke={1.7} /> Notes</span>
        </Label>
        <Textarea
          id="rd-form-notes"
          rows={3}
          placeholder="Anything else to remember"
          bind:value={form.notes}
          on:input={touch}
        />
      </div>

      <div>
        <Label forId="rd-form-expiry" hint="Optional">Expiry or renewal date</Label>
        <Input id="rd-form-expiry" type="date" bind:value={form.expiresAt} on:change={touch} />
      </div>
    {:else}
      <button
        type="button"
        class="flex items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-dashed border-[var(--color-line)] px-3 py-2.5 text-[13px] text-mute transition-colors duration-150 hover:border-[var(--color-mute-2)] hover:text-ink"
        on:click={() => (detail = 'advanced')}
      >
        <IconPlus size={15} stroke={1.8} />
        {compact ? 'More details (tags, notes, recovery…)' : 'Add tags, linked accounts, quick links, recovery, and notes'}
      </button>
    {/if}

    {#if error}
      <p
        class="flex items-start gap-2 rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--color-danger)_35%,var(--color-line))] bg-[color-mix(in_oklab,var(--color-danger)_8%,transparent)] px-3.5 py-3 text-[13px] text-danger"
        role="alert"
      >
        <IconAlertTriangle size={16} stroke={1.8} class="mt-0.5 shrink-0" />
        {error}
      </p>
    {/if}

  </div>

  <svelte:fragment slot="footer">
    <div class="flex items-center gap-2">
      <Button class="flex-1" disabled={saveState === 'saving'} on:click={save}>
        {#if saveState === 'saved'}
          <IconCheck size={16} stroke={2} />
        {/if}
        {saveLabel}
      </Button>
      {#if !compact}
        <Button variant="secondary" on:click={() => dispatch('close')}>Cancel</Button>
      {/if}
    </div>
  </svelte:fragment>
</SlideOver>

<style>
  /* Phones: a row of popular platform logos, one tap to pick. */
  .rd-quickpick {
    display: flex;
    gap: 8px;
    margin: 0 -20px 2px;
    padding: 2px 20px 4px;
    overflow-x: auto;
    scrollbar-width: none;
    scroll-snap-type: x proximity;
    scroll-padding-inline: 20px;
  }
  .rd-quickpick::-webkit-scrollbar {
    display: none;
  }
  .rd-quickpick-item {
    display: flex;
    flex-shrink: 0;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    width: 62px;
    scroll-snap-align: start;
    -webkit-tap-highlight-color: transparent;
    transition: transform 120ms ease;
  }
  .rd-quickpick-item:active {
    transform: scale(0.95);
  }
  .rd-quickpick-logo {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 50px;
    height: 50px;
    overflow: hidden;
    border-radius: 15px;
    border: 1px solid var(--color-line);
    transition: box-shadow 150ms ease, border-color 150ms ease;
  }
  .rd-quickpick-logo img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .rd-quickpick-name {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 11px;
    color: var(--color-mute);
  }
  .rd-quickpick-on .rd-quickpick-logo {
    border-color: var(--color-accent);
    box-shadow: 0 0 0 2px var(--color-accent);
  }
  .rd-quickpick-on .rd-quickpick-name {
    color: var(--color-ink);
    font-weight: 600;
  }
</style>
