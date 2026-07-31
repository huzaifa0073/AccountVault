<script>
  import { createEventDispatcher } from 'svelte';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import Combobox from '../components/Combobox.svelte';
  import Field from '../components/Field.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Input from '../components/Input.svelte';
  import Label from '../components/Label.svelte';
  import PasswordField from '../components/PasswordField.svelte';
  import SectionToggle from '../components/SectionToggle.svelte';
  import Segmented from '../components/Segmented.svelte';
  import Select from '../components/Select.svelte';
  import SlideOver from '../components/SlideOver.svelte';
  import TagInput from '../components/TagInput.svelte';
  import Textarea from '../components/Textarea.svelte';
  import Toggle from '../components/Toggle.svelte';
  import { platformOptions as catalogPlatforms } from '../../../app/catalog.js';
  import { categoryOptions, linkedAccountTypes, quickLinkTypes, statusOptions } from '../demo-data.js';
  import { generateEmail, uid } from '../utils.js';

  const platformCatalog = catalogPlatforms.map((p) => ({
    name: p.name,
    logo: p.logoUrl || '',
    caption: 'Popular platform'
  }));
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
    IconTrash
  } from '../icons.js';

  /** @type {'add' | 'edit'} */
  export let mode = 'add';
  export let open = false;
  export let backdrop = false;
  export let backdropClass = '';
  /** @type {Record<string, any>} */
  export let account = null;

  const dispatch = createEventDispatcher();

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
    recovery: '',
    notes: ''
  };

  let form = { ...emptyForm };
  let detail = 'simple';
  /** @type {'clean' | 'unsaved' | 'saving' | 'saved'} */
  let saveState = 'clean';
  let error = '';
  let useTempMail = false;
  let loaded = null;

  let newLinkedType = 'Discord';
  let newLinkedLabel = '';
  let newLinkedValue = '';
  let newLinkType = 'Website link';
  let newLinkLabel = '';
  let newLinkUrl = '';

  let linkedOpen = false;
  let linksOpen = false;
  let recoveryOpen = false;

  // Reload the draft whenever a different account is opened.
  $: if (open && account !== loaded) {
    loaded = account;
    form = account ? { ...emptyForm, ...account, tags: [...(account.tags || [])] } : { ...emptyForm };
    saveState = 'clean';
    error = '';
  }
  $: if (!open) loaded = null;

  $: platformMatch = platformCatalog.find((p) => p.name === form.platform);
  $: heading = mode === 'edit' ? form.title || 'Edit account' : 'Add account';
  $: saveLabel =
    saveState === 'saving'
      ? 'Saving…'
      : saveState === 'saved'
        ? 'Saved'
        : mode === 'edit'
          ? 'Save changes'
          : 'Add to vault';

  function touch() {
    if (saveState !== 'saving') saveState = 'unsaved';
  }

  function onPlatform(name) {
    form.platform = name;
    if (!form.title) form.title = name;
    form.logo = platformCatalog.find((p) => p.name === name)?.logo || '';
    touch();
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
      error = 'Email is required.';
      return;
    }
    if (!form.password) {
      error = 'Password is required.';
      return;
    }
    saveState = 'saving';
    dispatch('save', { ...form, title: form.title || form.platform });
    saveState = 'saved';
  }
</script>

<SlideOver
  bind:open
  {backdrop}
  {backdropClass}
  width="max-w-[460px]"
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

  <Segmented
    size="sm"
    bind:value={detail}
    options={[
      { id: 'simple', label: 'Simple' },
      { id: 'advanced', label: 'Advanced' }
    ]}
    class="mb-4"
  />

  <div class="grid gap-4">
    <div>
      <Label forId="rd-form-platform" hint={platformMatch ? 'Logo added automatically' : ''}>Game or platform</Label>
      <Combobox
        options={platformCatalog}
        value={form.platform}
        on:select={(e) => onPlatform(e.detail)}
        placeholder="Search games and platforms"
      />
    </div>

    <Field
      id="rd-form-title"
      label="Display name"
      placeholder="Shown on the card"
      bind:value={form.title}
      on:input={touch}
    />

    <Field
      id="rd-form-username"
      label="Username"
      placeholder="Username or ID"
      bind:value={form.username}
      on:input={touch}
    />

    <div>
      <Label forId="rd-form-email">Email</Label>
      <div class="flex gap-2">
        <Input
          id="rd-form-email"
          class="flex-1"
          placeholder="account@gmail.com"
          bind:value={form.email}
          on:input={touch}
        />
        <IconButton
          label="Generate a private email"
          size="lg"
          class="border border-[var(--color-line)]"
          on:click={() => {
            form.email = generateEmail(form.username || form.platform);
            touch();
          }}
        >
          <IconRefresh size={16} stroke={1.7} />
        </IconButton>
      </div>
      <Toggle
        class="mt-2.5"
        bind:checked={useTempMail}
        label="Use a temp mail address"
        detail="Create a disposable inbox and save it with this account."
      />
    </div>

    <div>
      <Label forId="rd-form-password" hint="Stored encrypted">Password</Label>
      <PasswordField id="rd-form-password" bind:value={form.password} on:input={touch} />
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <div>
        <Label>Category</Label>
        <Select options={categoryOptions} bind:value={form.category} ariaLabel="Account category" />
      </div>
      <div>
        <Label>Status</Label>
        <Select options={statusOptions} bind:value={form.status} ariaLabel="Account status" />
      </div>
    </div>

    {#if detail === 'advanced'}
      <div>
        <Label forId="rd-form-expiry" hint="Optional">Expiry or renewal date</Label>
        <Input id="rd-form-expiry" type="date" bind:value={form.expiresAt} on:change={touch} />
      </div>

      <div>
        <Label>Tags</Label>
        <TagInput bind:tags={form.tags} />
      </div>

      <SectionToggle
        bind:open={linkedOpen}
        title="Linked accounts"
        caption="Discord, Xbox, Gmail…"
        count={form.linkedAccounts.length}
      >
        <svelte:fragment slot="icon"><IconLink size={15} stroke={1.7} /></svelte:fragment>

        {#if form.linkedAccounts.length}
          <ul class="mb-3 grid gap-1.5">
            {#each form.linkedAccounts as linked (linked.id)}
              <li
                class="flex items-center gap-3 rounded-[var(--radius-sm)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2"
              >
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-[13px] text-ink">{linked.value}</span>
                  <span class="block truncate text-[12px] text-mute"
                    >{linked.type}{linked.label ? ` · ${linked.label}` : ''}</span
                  >
                </span>
                <IconButton label="Remove linked account" size="sm" on:click={() => removeLinked(linked.id)}>
                  <IconTrash size={15} stroke={1.7} />
                </IconButton>
              </li>
            {/each}
          </ul>
        {/if}

        <div class="grid gap-2.5">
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
    {:else}
      <button
        type="button"
        class="flex items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-dashed border-[var(--color-line)] px-3 py-2.5 text-[13px] text-mute transition-colors duration-150 hover:border-[var(--color-mute-2)] hover:text-ink"
        on:click={() => (detail = 'advanced')}
      >
        <IconPlus size={15} stroke={1.8} />
        Add tags, linked accounts, quick links, recovery, and notes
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

    {#if useTempMail}
      <p class="flex items-center gap-2 text-[12px] text-mute">
        <IconMail size={14} stroke={1.7} />
        A disposable inbox will be created when you save this account.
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
      <Button variant="secondary" on:click={() => dispatch('close')}>Cancel</Button>
    </div>
  </svelte:fragment>
</SlideOver>
