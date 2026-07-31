<script>
  import {
    IconAt,
    IconBrandOpenai,
    IconCategory,
    IconCheck,
    IconCircleCheck,
    IconCopy,
    IconDeviceGamepad2,
    IconExternalLink,
    IconKey,
    IconLink,
    IconMail,
    IconNotes,
    IconPencil,
    IconShieldLock,
    IconStar,
    IconTag,
    IconTrash,
    IconUpload,
    IconX
  } from '@tabler/icons-svelte';
  import ChoiceSelect from '../ChoiceSelect.svelte';
  import SimpleBrandIcon from '../SimpleBrandIcon.svelte';
  import FieldCopyButton from './ui/FieldCopyButton.svelte';
  import PasswordInput from './ui/PasswordInput.svelte';
  import TagInput from './ui/TagInput.svelte';
  import {
    accountIconFor,
    categoryOptions,
    displayLinkHost,
    effectiveStatus,
    formatDate,
    isFortniteName,
    linkedAccountTypeOptions,
    statusOptions
  } from '../app/catalog.js';
  import { generateVaultEmail } from '../app/credentials.js';
  import { formatTagLabel, parseAccountTags } from '../app/tags.js';

  export let selectedAccount;
  export let accountPanelMenuOpen = false;
  export let accountPanelMenu = undefined;
  export let accountPanelEditing = false;
  export let accountEditDirty = false;
  export let editorSaveStatus = '';
  export let showSelectedPassword = false;
  export let copiedEditorField = '';
  export let editorCredentialError = '';
  export let linkedSectionError = '';
  export let linksSectionError = '';
  export let detailSections = { linked: false, links: false, recovery: false };
  export let vaultUsername = '';
  export let onOpenTempMail = (_address = '') => {};

  $: accountUsesTempMail = /@privatesolution\.org$/i.test(String(selectedAccount?.loginEmail || ''));

  export let hideBrokenCardIcon = () => {};
  export let toggleFavorite = () => {};
  export let setAccountPanelEditing = () => {};
  export let closeAccountEditor = () => {};
  export let deleteAccount = () => {};
  export let cancelAccountPanelEdits = () => {};
  export let saveAccountPanelEdits = () => {};
  export let editorPlatformOptions = () => [];
  export let updateEditorPlatform = () => {};
  export let updateAccount = () => {};
  export let updateAccountStatus = () => {};
  export let handleCredentialKeydown = () => {};
  export let copyEditorValue = () => {};
  export let filledLinkedAccounts = () => [];
  export let manageLinkedAccounts = () => {};
  export let addLinkedAccount = () => {};
  export let linkedAccountIsComplete = () => false;
  export let updateLinkedAccount = () => {};
  export let removeLinkedAccount = () => {};
  export let filledQuickLinks = () => [];
  export let manageQuickLinks = () => {};
  export let addFortniteTrackerLink = () => {};
  export let addAccountLink = () => {};
  export let quickLinkIsComplete = () => false;
  export let updateAccountLink = () => {};
  export let openExternalLink = () => {};
  export let removeAccountLink = () => {};
  export let toggleDetailSection = () => {};

  let logoUploadInput;
  let logoUploadError = '';

  function openLogoUpload() {
    logoUploadError = '';
    logoUploadInput?.click();
  }

  function handleLogoUpload(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';

    if (!file) return;
    if (!file.type.startsWith('image/')) {
      logoUploadError = 'Choose a PNG, JPG, WEBP, or SVG image.';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      logoUploadError = 'Use an image smaller than 2 MB.';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string' || !selectedAccount?.id) return;
      updateAccount(selectedAccount.id, 'iconUrl', reader.result);
      logoUploadError = '';
    };
    reader.onerror = () => {
      logoUploadError = 'That image could not be loaded. Try another file.';
    };
    reader.readAsDataURL(file);
  }
</script>

{#if selectedAccount}
{@const selectedIcon = accountIconFor(selectedAccount)}
{@const selectedTitle = (selectedAccount.gameName || 'Account').trim()}
{@const selectedTags = parseAccountTags(selectedAccount.service)}
<section
  class="details library-editor library-side-panel"
  class:advanced-panel-editing={accountPanelEditing}
  aria-label="Account details"
>
    <div class="panel-header">
      <div class="panel-header-top">
        <div class="account-hero">
          <div class:editable-logo={accountPanelEditing} class="account-hero-icon">
            {#if selectedIcon.type === 'image'}
              <img class="brand-icon-image" src={selectedIcon.src} alt="" on:error={hideBrokenCardIcon} />
              <span class="library-card-icon-fallback" hidden>
                {(selectedAccount.gameName || selectedAccount.service || 'A').trim().slice(0, 1).toUpperCase()}
              </span>
            {:else if selectedIcon.type === 'brand'}
              <SimpleBrandIcon icon={selectedIcon.icon} color={selectedIcon.color} />
            {:else if selectedIcon.type === 'openai'}
              <IconBrandOpenai class="automatic-brand-icon" stroke={1.8} style={`color: ${selectedIcon.color}`} />
            {:else if selectedIcon.type === 'battlefield'}
              <span class="automatic-battlefield-icon"></span>
            {:else}
              {selectedIcon.text}
            {/if}
            {#if accountPanelEditing}
              <button
                type="button"
                class="account-logo-badge"
                aria-label="Upload a custom account image"
                title="Upload custom image"
                on:click={openLogoUpload}
              >
                <IconUpload size={13} stroke={2.2} aria-hidden="true" />
              </button>
              <input
                class="account-logo-file-input"
                bind:this={logoUploadInput}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                tabindex="-1"
                aria-hidden="true"
                on:change={handleLogoUpload}
              />
            {/if}
          </div>

          <div class="account-hero-copy">
            <h2 title={selectedTitle}>{selectedTitle}</h2>
            {#if selectedTags.length}
              <div class="account-hero-tags" title={selectedTags.map((tag) => formatTagLabel(tag)).join(' ')}>
                {#each selectedTags as tag (tag)}
                  <span class="account-hero-tag">{formatTagLabel(tag)}</span>
                {/each}
              </div>
            {/if}
          </div>
        </div>

        <div class="panel-header-controls" bind:this={accountPanelMenu}>
          <button
            class="panel-header-action favorite-action"
            class:favorite={selectedAccount.favorite}
            type="button"
            aria-pressed={selectedAccount.favorite}
            aria-label={selectedAccount.favorite ? 'Remove from favorites' : 'Add to favorites'}
            title={selectedAccount.favorite ? 'Favorited' : 'Favorite'}
            on:click={(event) => {
              accountPanelMenuOpen = false;
              toggleFavorite(selectedAccount.id, event);
            }}
          >
            <IconStar size={16} stroke={1.9} aria-hidden="true" />
            <span>{selectedAccount.favorite ? 'Favorited' : 'Favorite'}</span>
          </button>

          {#if !accountPanelEditing}
            <button
              class="panel-header-action edit-action"
              type="button"
              aria-label="Edit account"
              title="Edit account"
              on:click={() => {
                accountPanelMenuOpen = false;
                setAccountPanelEditing(true);
              }}
            >
              <IconPencil size={16} stroke={1.9} aria-hidden="true" />
              <span>Edit</span>
            </button>
          {/if}

          <button
            class="panel-header-action close-action"
            type="button"
            aria-label="Close account details"
            title="Close"
            on:click={() => {
              accountPanelMenuOpen = false;
              closeAccountEditor();
            }}
          >
            <IconX size={16} stroke={2} aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>
      </div>

      <div class="account-meta-row">
        <div class="account-meta-primary">
          {#if selectedAccount.category}
            <span class="account-category-chip" title={selectedAccount.category}>{selectedAccount.category}</span>
          {/if}
          <span
            class="account-status-text"
            class:active-status={effectiveStatus(selectedAccount) === 'Active'}
            class:expired={effectiveStatus(selectedAccount) === 'Expired'}
            class:obsolete={effectiveStatus(selectedAccount) === 'Obsolete'}
          >
            {effectiveStatus(selectedAccount)}
          </span>
        </div>
        <div class="account-meta-trailing">
          {#if selectedAccount.expiresAt && effectiveStatus(selectedAccount) === 'Expired'}
            <span class="account-updated">Expired {selectedAccount.expiresAt}</span>
          {:else}
            <span class="account-updated">Updated {formatDate(selectedAccount.updatedAt)}</span>
          {/if}
          {#if accountPanelEditing && accountEditDirty}
            <span class="editor-save-status unsaved" aria-live="polite">Unsaved</span>
          {:else if editorSaveStatus}
            <span class="editor-save-status" class:saving={editorSaveStatus === 'saving'} aria-live="polite">
              {editorSaveStatus === 'saving' ? 'Saving…' : 'Saved'}
            </span>
          {/if}
        </div>
      </div>

      {#if logoUploadError}
        <p class="account-logo-upload-error" role="alert">{logoUploadError}</p>
      {/if}

      {#if accountPanelEditing}
        <div class="panel-header-edit-actions">
          <button
            class="panel-edit-cancel"
            type="button"
            disabled={!accountEditDirty}
            on:click={cancelAccountPanelEdits}
          >
            Cancel
          </button>
          <button
            class="panel-edit-save"
            type="button"
            disabled={!accountEditDirty}
            on:click={saveAccountPanelEdits}
          >
            Save changes
          </button>
        </div>
      {/if}
    </div>

    <div class="panel-scroll">
    {#if accountPanelEditing}
    <div class="account-edit-view">
      <section class="account-read-section account-edit-section editor-icon-card editor-overview-card" aria-labelledby={`edit-overview-${selectedAccount.id}`}>
        <header class="editor-card-heading">
          <span class="editor-card-icon" aria-hidden="true"><IconDeviceGamepad2 size={16} stroke={1.9} /></span>
          <div>
            <p class="eyebrow">Overview</p>
            <h3 id={`edit-overview-${selectedAccount.id}`}>Platform & category</h3>
          </div>
        </header>

        <div class="account-edit-rows editor-overview-rows">
          <div class="account-edit-row editor-platform-field">
            <span class="account-edit-label">
              <span class="account-edit-label-with-icon">
                <IconDeviceGamepad2 size={14} stroke={1.9} aria-hidden="true" />
                Game / platform
              </span>
            </span>
            <div class="account-edit-control">
              <ChoiceSelect
                id={`account-platform-${selectedAccount.id}`}
                value={selectedAccount.gameName}
                options={editorPlatformOptions(selectedAccount)}
                ariaLabel="Choose a game or platform"
                compact={true}
                searchable={true}
                searchPlaceholder="Search games or platforms"
                onChange={(gameName) => updateEditorPlatform(selectedAccount.id, gameName)}
              />
            </div>
          </div>

          <div class="account-edit-row editor-category-field">
            <span class="account-edit-label">
              <span class="account-edit-label-with-icon">
                <IconCategory size={14} stroke={1.9} aria-hidden="true" />
                Category
              </span>
            </span>
            <div class="account-edit-control">
              <ChoiceSelect
                id={`account-category-${selectedAccount.id}`}
                value={selectedAccount.category}
                options={categoryOptions}
                ariaLabel="Choose an account category"
                compact={true}
                onChange={(category) => updateAccount(selectedAccount.id, 'category', category)}
              />
            </div>
          </div>
        </div>
      </section>

      <section class="account-read-section account-edit-section editor-icon-card" aria-labelledby={`edit-credentials-${selectedAccount.id}`}>
        <header class="editor-card-heading">
          <span class="editor-card-icon" aria-hidden="true"><IconKey size={16} stroke={1.9} /></span>
          <div>
            <p class="eyebrow">Credentials</p>
            <h3 id={`edit-credentials-${selectedAccount.id}`}>Login details</h3>
          </div>
        </header>

        <div class="account-edit-rows">
          <div class="account-edit-row credential-row editor-email-field">
            <div class="account-edit-field-heading">
              <label class="account-edit-label" for={`account-email-${selectedAccount.id}`}>
                Email
                <small>(required)</small>
              </label>
              <div class="account-edit-actions account-edit-inline-actions" aria-label="Email actions">
                <button
                  class="read-copy-button field-copy-button field-generate-button"
                  type="button"
                  disabled={!vaultUsername}
                  aria-label="Generate email from vault username"
                  title="Generate email from vault username"
                  on:click={() =>
                    updateAccount(selectedAccount.id, 'loginEmail', generateVaultEmail(vaultUsername))
                  }
                >
                  <IconAt size={16} stroke={1.9} aria-hidden="true" />
                </button>
                <FieldCopyButton
                  copied={copiedEditorField === 'email'}
                  disabled={!selectedAccount.loginEmail}
                  ariaLabel={copiedEditorField === 'email' ? 'Email copied' : 'Copy email'}
                  title={copiedEditorField === 'email' ? 'Copied' : 'Copy'}
                  on:click={(event) => copyEditorValue(event, 'email', selectedAccount.loginEmail)}
                />
              </div>
            </div>
            <div class="account-edit-control">
              <input
                id={`account-email-${selectedAccount.id}`}
                type="email"
                required
                autocomplete="username"
                title={selectedAccount.loginEmail || 'Email'}
                value={selectedAccount.loginEmail}
                placeholder="account@gmail.com"
                on:input={(event) => updateAccount(selectedAccount.id, 'loginEmail', event.currentTarget.value)}
                on:keydown={handleCredentialKeydown}
              />
            </div>
          </div>

          {#if accountUsesTempMail}
            <div class="account-edit-row temp-mail-account-row">
              <button
                class="temp-mail-open-button"
                type="button"
                on:click={() => onOpenTempMail(selectedAccount.loginEmail)}
              >
                <span class="temp-mail-open-icon" aria-hidden="true">
                  <IconMail size={16} stroke={1.9} />
                </span>
                <span class="temp-mail-open-copy">
                  <strong>Open mailbox</strong>
                  <small>Read codes from this temp inbox</small>
                </span>
                <span class="temp-mail-open-arrow" aria-hidden="true">
                  <IconExternalLink size={15} stroke={1.9} />
                </span>
              </button>
            </div>
          {/if}

          <div class="account-edit-row credential-row editor-password-field">
            <div class="account-edit-field-heading">
              <label class="account-edit-label" for={`account-password-${selectedAccount.id}`}>
                Password
                <small>(required)</small>
              </label>
              <div class="account-edit-actions account-edit-inline-actions" aria-label="Password actions">
                <FieldCopyButton
                  copied={copiedEditorField === 'password'}
                  disabled={!selectedAccount.password}
                  ariaLabel={copiedEditorField === 'password' ? 'Password copied' : 'Copy password'}
                  title={copiedEditorField === 'password' ? 'Copied' : 'Copy'}
                  on:click={(event) => copyEditorValue(event, 'password', selectedAccount.password)}
                />
              </div>
            </div>
            <div class="account-edit-control">
              <PasswordInput
                id={`account-password-${selectedAccount.id}`}
                value={selectedAccount.password}
                required
                autocomplete="current-password"
                placeholder="Saved password"
                enableGenerate={true}
                toggleDisabled={!selectedAccount.password}
                onGenerate={(password) => updateAccount(selectedAccount.id, 'password', password)}
                on:input={(event) => updateAccount(selectedAccount.id, 'password', event.currentTarget.value)}
                on:keydown={handleCredentialKeydown}
              />
            </div>
          </div>

          <div class="account-edit-row editor-account-id-field optional-field">
            <div class="account-edit-field-heading">
              <label class="account-edit-label" for={`account-username-${selectedAccount.id}`}>
                Username / ID
                <small>(optional)</small>
              </label>
              <div class="account-edit-actions account-edit-inline-actions" aria-label="Username actions">
                <FieldCopyButton
                  copied={copiedEditorField === 'account-id'}
                  disabled={!selectedAccount.username}
                  ariaLabel={copiedEditorField === 'account-id' ? 'Username / ID copied' : 'Copy username or ID'}
                  title={copiedEditorField === 'account-id' ? 'Copied' : 'Copy'}
                  on:click={(event) => copyEditorValue(event, 'account-id', selectedAccount.username)}
                />
              </div>
            </div>
            <div class="account-edit-control">
              <input
                id={`account-username-${selectedAccount.id}`}
                value={selectedAccount.username}
                placeholder="Username or ID"
                on:input={(event) => updateAccount(selectedAccount.id, 'username', event.currentTarget.value)}
              />
            </div>
          </div>
        </div>
        {#if editorCredentialError}
          <p class="editor-credential-error account-edit-error" role="alert">{editorCredentialError}</p>
        {/if}
      </section>

      <section
        class="account-read-section account-edit-section account-description-section account-status-section editor-icon-card editor-meta-card"
        aria-labelledby={`edit-meta-${selectedAccount.id}`}
      >
        <header class="editor-card-heading">
          <span class="editor-card-icon" aria-hidden="true"><IconTag size={16} stroke={1.9} /></span>
          <div>
            <p class="eyebrow">Details</p>
            <h3 id={`edit-meta-${selectedAccount.id}`}>Label & status</h3>
          </div>
        </header>
        <div class="account-edit-rows editor-meta-rows">
          <div class="account-edit-row editor-description-field optional-field">
            <span class="account-edit-label">
              Labels / tags
              <small>(optional)</small>
            </span>
            <div class="account-edit-control">
              <TagInput
                id={`account-tags-${selectedAccount.id}`}
                value={selectedAccount.service}
                placeholder="main, alt, ranked"
                onChange={(tags) => updateAccount(selectedAccount.id, 'service', tags)}
              />
            </div>
          </div>

          <div class="account-edit-row editor-status-field">
            <span class="account-edit-label">
              <span class="account-edit-label-with-icon">
                <IconCircleCheck size={14} stroke={1.9} aria-hidden="true" />
                Status
              </span>
            </span>
            <div class="account-edit-control">
              <ChoiceSelect
                id={`account-status-${selectedAccount.id}`}
                value={selectedAccount.status}
                options={statusOptions}
                ariaLabel="Choose account status"
                compact={true}
                onChange={(status) => updateAccountStatus(selectedAccount.id, status)}
              />
            </div>
          </div>

          {#if selectedAccount.status === 'Expired'}
            <label class="account-edit-row">
              <span class="account-edit-label">Expiry date</span>
              <div class="account-edit-control">
                <input
                  type="date"
                  value={selectedAccount.expiresAt}
                  on:input={(event) => updateAccount(selectedAccount.id, 'expiresAt', event.currentTarget.value)}
                />
              </div>
            </label>
          {/if}
        </div>
      </section>

      <div class="editor-utility-stack">
      <section class="linked-section account-info-section account-read-section account-edit-section editor-utility-row full">
        <div class="account-section-header editor-utility-header">
          <div class="editor-utility-copy">
            <span class="editor-card-icon" aria-hidden="true"><IconLink size={15} stroke={1.9} /></span>
            <div>
              <p class="eyebrow">Linked accounts</p>
              <div class="account-section-title-row">
                <h3>Connected accounts</h3>
                {#if filledLinkedAccounts(selectedAccount).length}
                  <span class="account-section-count">{filledLinkedAccounts(selectedAccount).length}</span>
                {/if}
              </div>
            </div>
          </div>
          <button
            class="section-manage-button"
            type="button"
            aria-expanded={detailSections.linked}
            on:click={() =>
              manageLinkedAccounts(selectedAccount.id, filledLinkedAccounts(selectedAccount).length > 0)}
          >
            {detailSections.linked
              ? 'Done'
              : filledLinkedAccounts(selectedAccount).length
                ? 'Manage'
                : 'Add'}
          </button>
        </div>

        {#if detailSections.linked}
          <div class="account-section-editor">
            <div class="account-section-editor-heading">
              <div>
                <strong>Edit linked accounts</strong>
                <span>Give each account a clear name so it is easy to recognize later.</span>
              </div>
              <button class="ghost small" type="button" on:click={() => addLinkedAccount(selectedAccount.id)}>
                Add another
              </button>
            </div>

            <div class="linked-list account-editor-list">
              {#each selectedAccount.linkedAccounts as linked}
                <div class="linked-editor-row" class:incomplete-entry={!linkedAccountIsComplete(linked)}>
                  <label>
                    Account type
                    <ChoiceSelect
                      id={`linked-account-type-${selectedAccount.id}-${linked.id}`}
                      value={linked.type}
                      options={linkedAccountTypeOptions}
                      ariaLabel="Choose linked account type"
                      compact={true}
                      narrow={true}
                      onChange={(type) => updateLinkedAccount(selectedAccount.id, linked.id, 'type', type)}
                    />
                  </label>
                  <label>
                    Account label
                    <span class="field-hint-optional">(optional)</span>
                    <input
                      value={linked.label}
                      placeholder="Personal Gmail or Main Discord"
                      on:input={(event) =>
                        updateLinkedAccount(selectedAccount.id, linked.id, 'label', event.currentTarget.value)}
                    />
                  </label>
                  <label class="required-field">
                    <span class="field-label-row">
                      <span>Email, username, or ID</span>
                      <small>(required)</small>
                    </span>
                    <input
                      required
                      value={linked.value}
                      placeholder="name@example.com or username"
                      on:input={(event) =>
                        updateLinkedAccount(selectedAccount.id, linked.id, 'value', event.currentTarget.value)}
                    />
                  </label>
                  <button class="danger small linked-remove-button" type="button" on:click={() => removeLinkedAccount(selectedAccount.id, linked.id)}>
                    Remove
                  </button>
                </div>
              {:else}
                <button class="account-section-empty" type="button" on:click={() => addLinkedAccount(selectedAccount.id)}>
                  <strong>No linked accounts yet</strong>
                  <span>Add the first account connected to this login.</span>
                </button>
              {/each}
            </div>
            {#if linkedSectionError}
              <p class="editor-credential-error" role="alert">{linkedSectionError}</p>
            {/if}
          </div>
        {/if}
      </section>

      <section class="quick-links-section account-info-section account-read-section account-edit-section editor-utility-row full">
        <div class="account-section-header editor-utility-header">
          <div class="editor-utility-copy">
            <span class="editor-card-icon" aria-hidden="true"><IconExternalLink size={15} stroke={1.9} /></span>
            <div>
              <p class="eyebrow">Quick links</p>
              <div class="account-section-title-row">
                <h3>Trackers and pages</h3>
                {#if filledQuickLinks(selectedAccount).length}
                  <span class="account-section-count">{filledQuickLinks(selectedAccount).length}</span>
                {/if}
              </div>
            </div>
          </div>
          <button
            class="section-manage-button"
            type="button"
            aria-expanded={detailSections.links}
            on:click={() => manageQuickLinks(selectedAccount.id, filledQuickLinks(selectedAccount).length > 0)}
          >
            {detailSections.links
              ? 'Done'
              : filledQuickLinks(selectedAccount).length
                ? 'Manage'
                : 'Add'}
          </button>
        </div>

        {#if detailSections.links}
          <div class="account-section-editor">
            <div class="account-section-editor-heading">
              <div>
                <strong>Edit quick links</strong>
                <span>Use a short name and paste the full website address.</span>
              </div>
              <div class="button-row compact-actions">
                {#if isFortniteName(selectedAccount.gameName)}
                  <button class="ghost small" type="button" on:click={() => addFortniteTrackerLink(selectedAccount.id)}>
                    Add tracker
                  </button>
                {/if}
                <button class="ghost small" type="button" on:click={() => addAccountLink(selectedAccount.id)}>
                  Add another
                </button>
              </div>
            </div>

            <div class="linked-list account-editor-list">
              {#each selectedAccount.links as link}
                <div class="link-editor-row" class:incomplete-entry={!quickLinkIsComplete(link)}>
                  <label>
                    Link name
                    <span class="field-hint-optional">(optional)</span>
                    <input
                      value={link.label}
                      placeholder="Tracker or profile page"
                      on:input={(event) =>
                        updateAccountLink(selectedAccount.id, link.id, 'label', event.currentTarget.value)}
                    />
                  </label>
                  <label class="required-field">
                    <span class="field-label-row">
                      <span>Website address</span>
                      <small>(required)</small>
                    </span>
                    <input
                      required
                      value={link.url}
                      placeholder="https://example.com/account"
                      on:input={(event) =>
                        updateAccountLink(selectedAccount.id, link.id, 'url', event.currentTarget.value)}
                    />
                  </label>
                  <div class="link-editor-actions">
                    <button class="ghost small" type="button" disabled={!link.url} on:click={() => openExternalLink(link.url)}>
                      Visit
                    </button>
                    <button class="danger small" type="button" on:click={() => removeAccountLink(selectedAccount.id, link.id)}>
                      Remove
                    </button>
                  </div>
                </div>
              {:else}
                <button class="account-section-empty" type="button" on:click={() => addAccountLink(selectedAccount.id)}>
                  <strong>No quick links yet</strong>
                  <span>Add a tracker, profile, or account page.</span>
                </button>
              {/each}
            </div>
            {#if linksSectionError}
              <p class="editor-credential-error" role="alert">{linksSectionError}</p>
            {/if}
          </div>
        {/if}
      </section>

      <section class="quick-links-section account-info-section account-read-section account-edit-section recovery-info-section editor-utility-row full">
        <div class="account-section-header editor-utility-header">
          <div class="editor-utility-copy">
            <span class="editor-card-icon" aria-hidden="true"><IconShieldLock size={15} stroke={1.9} /></span>
            <div>
              <p class="eyebrow">Recovery</p>
              <h3>Recovery details</h3>
            </div>
          </div>
          <button
            class="section-manage-button"
            type="button"
            aria-expanded={detailSections.recovery}
            on:click={() => toggleDetailSection('recovery')}
          >
            {detailSections.recovery ? 'Done' : selectedAccount.recovery ? 'Edit' : 'Add'}
          </button>
        </div>

        {#if detailSections.recovery}
          <div class="account-section-editor recovery-editor">
            <label>
              Recovery email, backup-code location, or reminder
              <input
                value={selectedAccount.recovery}
                placeholder="Example: Backup codes are in my secure drive"
                on:input={(event) => updateAccount(selectedAccount.id, 'recovery', event.currentTarget.value)}
              />
            </label>
          </div>
        {/if}
      </section>
      </div>

      <section class="notes-section account-read-section account-edit-section editor-icon-card full">
        <header class="editor-card-heading">
          <span class="editor-card-icon" aria-hidden="true"><IconNotes size={16} stroke={1.9} /></span>
          <div>
            <p class="eyebrow">Notes</p>
            <h3>Account notes</h3>
          </div>
        </header>
        <label class="account-edit-notes-field">
          <span class="sr-only">Account notes</span>
          <textarea
            class="notebook-notes"
            rows="5"
            value={selectedAccount.notes}
            placeholder="Anything useful to remember about this account"
            on:input={(event) => updateAccount(selectedAccount.id, 'notes', event.currentTarget.value)}
          ></textarea>
        </label>
      </section>
    </div>
    {:else}
    <div class="account-read-view">
      <section class="account-read-section" aria-labelledby={`overview-${selectedAccount.id}`}>
        <header class="account-read-section-heading">
          <div>
            <p class="eyebrow">Overview</p>
            <h3 id={`overview-${selectedAccount.id}`}>Account details</h3>
          </div>
        </header>

        <div class="account-read-rows">
          <div class="account-read-row">
            <span class="account-read-label">Game / platform</span>
            <strong class="account-read-value">{selectedAccount.gameName || 'Not added'}</strong>
            <span class="account-read-actions-spacer" aria-hidden="true"></span>
          </div>
          <div class="account-read-row">
            <span class="account-read-label">Category</span>
            <strong class="account-read-value">{selectedAccount.category}</strong>
            <span class="account-read-actions-spacer" aria-hidden="true"></span>
          </div>
          <div class="account-read-row">
            <span class="account-read-label">Status</span>
            <span
              class="account-read-status"
              class:active-status={effectiveStatus(selectedAccount) === 'Active'}
              class:expired={effectiveStatus(selectedAccount) === 'Expired'}
              class:obsolete={effectiveStatus(selectedAccount) === 'Obsolete'}
            >
              {effectiveStatus(selectedAccount)}
            </span>
            <span class="account-read-actions-spacer" aria-hidden="true"></span>
          </div>
          {#if selectedAccount.expiresAt}
            <div class="account-read-row">
              <span class="account-read-label">Expiry date</span>
              <strong class="account-read-value">{formatDate(`${selectedAccount.expiresAt}T12:00:00`)}</strong>
              <span class="account-read-actions-spacer" aria-hidden="true"></span>
            </div>
          {/if}
          {#if selectedTags.length}
            <div class="account-read-row">
              <span class="account-read-label">Tags</span>
              <strong class="account-read-value account-read-tags">
                {selectedTags.map((tag) => formatTagLabel(tag)).join(' ')}
              </strong>
              <span class="account-read-actions-spacer" aria-hidden="true"></span>
            </div>
          {/if}
        </div>
      </section>

      <section class="account-read-section" aria-labelledby={`credentials-${selectedAccount.id}`}>
        <header class="account-read-section-heading">
          <div>
            <p class="eyebrow">Credentials</p>
            <h3 id={`credentials-${selectedAccount.id}`}>Login details</h3>
          </div>
        </header>

        <div class="account-read-rows">
          <div class="account-read-row copy-friendly-row">
            <span class="account-read-label">Username / ID</span>
            <strong class="account-read-value">{selectedAccount.username || 'Not added'}</strong>
            <div class="account-read-actions">
              <button
                class="read-copy-button"
                class:copied={copiedEditorField === 'account-id'}
                type="button"
                disabled={!selectedAccount.username}
                aria-label={copiedEditorField === 'account-id' ? 'Username / ID copied' : 'Copy username or ID'}
                title={copiedEditorField === 'account-id' ? 'Copied' : 'Copy'}
                on:click={(event) => copyEditorValue(event, 'account-id', selectedAccount.username)}
              >
                {#if copiedEditorField === 'account-id'}<IconCheck size={16} stroke={2.2} />{:else}<IconCopy size={16} stroke={1.9} />{/if}
              </button>
            </div>
          </div>

          <div class="account-read-row copy-friendly-row">
            <span class="account-read-label">Email</span>
            <strong class="account-read-value">{selectedAccount.loginEmail || 'Not added'}</strong>
            <div class="account-read-actions">
              <button
                class="read-copy-button"
                class:copied={copiedEditorField === 'email'}
                type="button"
                disabled={!selectedAccount.loginEmail}
                aria-label={copiedEditorField === 'email' ? 'Email copied' : 'Copy email'}
                title={copiedEditorField === 'email' ? 'Copied' : 'Copy'}
                on:click={(event) => copyEditorValue(event, 'email', selectedAccount.loginEmail)}
              >
                {#if copiedEditorField === 'email'}<IconCheck size={16} stroke={2.2} />{:else}<IconCopy size={16} stroke={1.9} />{/if}
              </button>
            </div>
          </div>

          <div class="account-read-row copy-friendly-row password-read-row">
            <span class="account-read-label">Password</span>
            <strong class="account-read-value password-read-value">
              {showSelectedPassword ? selectedAccount.password : '••••••••••••'}
            </strong>
            <div class="account-read-actions">
              <button
                class="read-text-button"
                type="button"
                disabled={!selectedAccount.password}
                aria-label={showSelectedPassword ? 'Hide password' : 'Show password'}
                on:click={() => (showSelectedPassword = !showSelectedPassword)}
              >
                {showSelectedPassword ? 'Hide' : 'Show'}
              </button>
              <button
                class="read-copy-button"
                class:copied={copiedEditorField === 'password'}
                type="button"
                disabled={!selectedAccount.password}
                aria-label={copiedEditorField === 'password' ? 'Password copied' : 'Copy password'}
                title={copiedEditorField === 'password' ? 'Copied' : 'Copy'}
                on:click={(event) => copyEditorValue(event, 'password', selectedAccount.password)}
              >
                {#if copiedEditorField === 'password'}<IconCheck size={16} stroke={2.2} />{:else}<IconCopy size={16} stroke={1.9} />{/if}
              </button>
            </div>
          </div>
        </div>
      </section>

      {#if filledLinkedAccounts(selectedAccount).length}
        <section class="account-read-section" aria-labelledby={`linked-${selectedAccount.id}`}>
          <header class="account-read-section-heading">
            <div>
              <p class="eyebrow">Linked accounts</p>
              <h3 id={`linked-${selectedAccount.id}`}>Connected identities</h3>
            </div>
            <span class="account-read-count">{filledLinkedAccounts(selectedAccount).length}</span>
          </header>
          <div class="account-read-rows">
            {#each filledLinkedAccounts(selectedAccount) as linked}
              <div class="account-read-row copy-friendly-row">
                <span class="account-read-label">{linked.label || linked.type}</span>
                <span class="account-read-value-with-meta">
                  <strong class="account-read-value">{linked.value}</strong>
                  {#if linked.label}<small>{linked.type}</small>{/if}
                </span>
                <div class="account-read-actions">
                  <button
                    class="read-copy-button"
                    class:copied={copiedEditorField === `linked-${linked.id}`}
                    type="button"
                    aria-label={copiedEditorField === `linked-${linked.id}` ? 'Linked account copied' : 'Copy linked account'}
                    title={copiedEditorField === `linked-${linked.id}` ? 'Copied' : 'Copy'}
                    on:click={(event) => copyEditorValue(event, `linked-${linked.id}`, linked.value)}
                  >
                    {#if copiedEditorField === `linked-${linked.id}`}<IconCheck size={16} stroke={2.2} />{:else}<IconCopy size={16} stroke={1.9} />{/if}
                  </button>
                </div>
              </div>
            {/each}
          </div>
        </section>
      {/if}

      {#if filledQuickLinks(selectedAccount).length}
        <section class="account-read-section" aria-labelledby={`links-${selectedAccount.id}`}>
          <header class="account-read-section-heading">
            <div>
              <p class="eyebrow">Quick links</p>
              <h3 id={`links-${selectedAccount.id}`}>Trackers and pages</h3>
            </div>
            <span class="account-read-count">{filledQuickLinks(selectedAccount).length}</span>
          </header>
          <div class="account-read-rows">
            {#each filledQuickLinks(selectedAccount) as link}
              <div class="account-read-row copy-friendly-row">
                <span class="account-read-label">{link.label || 'Website'}</span>
                <strong class="account-read-value account-read-link">{displayLinkHost(link.url) || link.url}</strong>
                <div class="account-read-actions">
                  <button
                    class="read-copy-button"
                    class:copied={copiedEditorField === `link-${link.id}`}
                    type="button"
                    aria-label={copiedEditorField === `link-${link.id}` ? 'Link copied' : 'Copy link'}
                    title={copiedEditorField === `link-${link.id}` ? 'Copied' : 'Copy'}
                    on:click={(event) => copyEditorValue(event, `link-${link.id}`, link.url)}
                  >
                    {#if copiedEditorField === `link-${link.id}`}<IconCheck size={16} stroke={2.2} />{:else}<IconCopy size={16} stroke={1.9} />{/if}
                  </button>
                  <button
                    class="read-copy-button"
                    type="button"
                    aria-label={`Open ${link.label || 'link'}`}
                    title="Open link"
                    on:click={() => openExternalLink(link.url)}
                  >
                    <IconExternalLink size={16} stroke={1.9} />
                  </button>
                </div>
              </div>
            {/each}
          </div>
        </section>
      {/if}

      {#if selectedAccount.recovery}
        <section class="account-read-section" aria-labelledby={`recovery-${selectedAccount.id}`}>
          <header class="account-read-section-heading">
            <div>
              <p class="eyebrow">Recovery</p>
              <h3 id={`recovery-${selectedAccount.id}`}>Recovery details</h3>
            </div>
            <button
              class="read-copy-button"
              class:copied={copiedEditorField === 'recovery'}
              type="button"
              aria-label={copiedEditorField === 'recovery' ? 'Recovery details copied' : 'Copy recovery details'}
              title={copiedEditorField === 'recovery' ? 'Copied' : 'Copy'}
              on:click={(event) => copyEditorValue(event, 'recovery', selectedAccount.recovery)}
            >
              {#if copiedEditorField === 'recovery'}<IconCheck size={16} stroke={2.2} />{:else}<IconCopy size={16} stroke={1.9} />{/if}
            </button>
          </header>
          <p class="account-read-prose">{selectedAccount.recovery}</p>
        </section>
      {/if}

      {#if selectedAccount.notes}
        <section class="account-read-section" aria-labelledby={`notes-${selectedAccount.id}`}>
          <header class="account-read-section-heading">
            <div>
              <p class="eyebrow">Notes</p>
              <h3 id={`notes-${selectedAccount.id}`}>Account notes</h3>
            </div>
            <button
              class="read-copy-button"
              class:copied={copiedEditorField === 'notes'}
              type="button"
              aria-label={copiedEditorField === 'notes' ? 'Notes copied' : 'Copy notes'}
              title={copiedEditorField === 'notes' ? 'Copied' : 'Copy'}
              on:click={(event) => copyEditorValue(event, 'notes', selectedAccount.notes)}
            >
              {#if copiedEditorField === 'notes'}<IconCheck size={16} stroke={2.2} />{:else}<IconCopy size={16} stroke={1.9} />{/if}
            </button>
          </header>
          <p class="account-read-prose">{selectedAccount.notes}</p>
        </section>
      {/if}
    </div>
    {/if}

      <section class="account-danger-zone">
        <div class="account-danger-zone-copy">
          <h3>Delete account</h3>
          <p>This permanently removes the account and its saved credentials.</p>
        </div>
        <button
          class="account-delete-button"
          type="button"
          on:click={() => {
            accountPanelMenuOpen = false;
            deleteAccount(selectedAccount.id);
          }}
        >
          <IconTrash size={16} stroke={1.9} aria-hidden="true" />
          <span>Delete account</span>
        </button>
      </section>
    </div>
</section>
{/if}
