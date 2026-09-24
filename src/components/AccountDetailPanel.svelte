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
    isFullBleedLogo,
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

  $: accountUsesTempMail = /@(loginscout\.com|privatesolution\.org)$/i.test(
    String(selectedAccount?.loginEmail || '')
  );
  $: selectedUsernameOrId = selectedAccount?.username || selectedAccount?.displayName || '';
  $: isFullBleed = selectedIcon?.type === 'image' && isFullBleedLogo(selectedIcon?.src, selectedAccount?.gameName);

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
          <div class:editable-logo={accountPanelEditing} class="account-hero-icon" class:full-bleed-icon={isFullBleed}>
            {#if selectedIcon.type === 'image'}
              <img class="brand-icon-image" class:full-bleed-image={isFullBleed} src={selectedIcon.src} alt="" on:error={hideBrokenCardIcon} />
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
                  disabled={!selectedUsernameOrId}
                  ariaLabel={copiedEditorField === 'account-id' ? 'Username / ID copied' : 'Copy username or ID'}
                  title={copiedEditorField === 'account-id' ? 'Copied' : 'Copy'}
                  on:click={(event) => copyEditorValue(event, 'account-id', selectedUsernameOrId)}
                />
              </div>
            </div>
            <div class="account-edit-control">
              <input
                id={`account-username-${selectedAccount.id}`}
                value={selectedUsernameOrId}
                placeholder="Username, gamer tag, handle, or account ID"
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
            <strong class="account-read-value">{selectedUsernameOrId || 'Not added'}</strong>
            <div class="account-read-actions">
              <button
                class="read-copy-button"
                class:copied={copiedEditorField === 'account-id'}
                type="button"
                disabled={!selectedUsernameOrId}
                aria-label={copiedEditorField === 'account-id' ? 'Username / ID copied' : 'Copy username or ID'}
                title={copiedEditorField === 'account-id' ? 'Copied' : 'Copy'}
                on:click={(event) => copyEditorValue(event, 'account-id', selectedUsernameOrId)}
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
<style>
  :global {
    .details {
      min-height: 640px;
      padding: 28px;
    }

    .panel-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 28px;
      padding-bottom: 24px;
      border-bottom: 1px solid #e2e8f0;
    }

    .account-hero {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 16px;
      min-width: 0;
      align-items: center;
    }

    .account-hero-icon {
      position: relative;
      display: grid;
      grid-template: 1fr / 1fr;
      width: 72px;
      height: 72px;
      place-items: center;
      overflow: hidden;
      padding: 8px;
      border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--border));
      border-radius: 22px;
      background:
        radial-gradient(circle at 28% 16%, rgba(255, 255, 255, 0.9), transparent 24%),
        linear-gradient(135deg, var(--accent), var(--accent-2));
      color: white;
      font-size: 1.6rem;
      font-weight: 950;
      box-shadow: 0 18px 38px rgba(47, 140, 255, 0.2);
    }

    .account-hero-icon > * {
      grid-area: 1 / 1;
    }

    .account-hero-icon.editable-logo {
      cursor: pointer;
    }

    .account-hero-icon.editable-logo:hover .account-logo-upload-trigger,
    .account-hero-icon.editable-logo:focus-within .account-logo-upload-trigger,
    .account-logo-upload-trigger:focus-visible {
      opacity: 1;
    }

    .account-hero-icon:has(.brand-icon-image) {
      background: var(--panel-strong);
      color: var(--accent);
      box-shadow: none;
    }

    .account-hero-icon.full-bleed-icon {
      background: #2b72e6 !important;
      padding: 0 !important;
      overflow: hidden !important;
    }

    .account-hero-icon .brand-icon-image.full-bleed-image {
      padding: 0 !important;
      width: 100% !important;
      height: 100% !important;
      object-fit: cover !important;
      border-radius: inherit !important;
      background: transparent !important;
    }

    .account-hero-copy {
      min-width: 0;
    }

    .account-hero-copy h2 {
      margin-bottom: 4px;
    }

    .account-meta-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
      margin-top: 10px;
      color: var(--muted);
      font-size: 0.86rem;
      font-weight: 800;
    }

    .panel-header p:last-child,
    .account-meta-row {
      margin-bottom: 0;
      color: var(--muted);
    }

    .linked-section,
    .quick-links-section {
      border: 1px solid #dbeafe;
      border-radius: 22px;
      padding: 18px;
      background: #f8faff;
    }

    .account-section-header {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: start;
      gap: 18px;
    }

    .account-section-header h3,
    .account-section-editor-heading strong,
    .saved-account-copy strong,
    .saved-link-copy strong,
    .protected-summary strong,
    .account-section-empty strong {
      color: var(--text);
    }

    .account-section-header h3 {
      margin: 0;
      font-size: 1.02rem;
    }

    .account-section-title-row {
      display: flex;
      min-width: 0;
      align-items: center;
      gap: 8px;
    }

    .account-section-count {
      display: grid;
      min-width: 24px;
      height: 24px;
      place-items: center;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 0 6px;
      background: var(--panel-strong);
      color: var(--muted);
      font-size: 0.72rem;
      font-weight: 900;
    }

    .account-section-description {
      max-width: 560px;
      margin: 5px 0 0;
      color: var(--muted);
      font-size: 0.8rem;
      line-height: 1.45;
    }

    .section-manage-button {
      min-width: 78px;
      min-height: 36px;
      border: 1px solid var(--border);
      border-radius: 11px;
      padding: 7px 11px;
      background: var(--panel-strong);
      color: var(--text);
      font-size: 0.78rem;
      font-weight: 900;
      transition:
        border-color 160ms ease,
        background 160ms ease,
        transform 160ms ease;
    }

    .section-manage-button:hover {
      border-color: color-mix(in srgb, var(--accent) 44%, var(--border));
      background: var(--accent-soft);
    }

    .section-manage-button:active {
      transform: translateY(1px);
    }

    .account-section-editor {
      display: grid;
      gap: 12px;
      border-top: 1px solid var(--border);
      padding-top: 14px;
      animation: sectionEditorIn 180ms ease both;
    }

    .account-section-editor-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
    }

    .account-section-editor-heading > div:first-child {
      display: grid;
      gap: 3px;
    }

    .account-section-editor-heading strong {
      font-size: 0.88rem;
    }

    .account-section-editor-heading span {
      color: var(--muted);
      font-size: 0.76rem;
      line-height: 1.4;
    }

    .account-editor-list {
      gap: 10px;
    }

    .linked-editor-row,
    .link-editor-row {
      display: grid;
      gap: 10px;
      align-items: end;
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 12px;
      background: var(--panel-strong);
    }

    .link-editor-row {
      grid-template-columns: minmax(160px, 0.8fr) minmax(260px, 1.5fr) auto;
    }

    .linked-editor-row label,
    .link-editor-row label,
    .recovery-editor label {
      gap: 6px;
      color: var(--muted);
      font-size: 0.72rem;
    }

    .linked-editor-row input,
    .linked-editor-row select,
    .link-editor-row input,
    .recovery-editor input {
      min-height: 42px;
    }

    .linked-remove-button,
    .link-editor-actions {
      align-self: end;
    }

    .link-editor-actions {
      display: flex;
      gap: 7px;
    }

    .saved-account-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 360px));
      justify-content: start;
      gap: 9px;
    }

    .saved-account-summary,
    .saved-link-summary,
    .protected-summary {
      min-width: 0;
      border: 1px solid var(--border);
      border-radius: 14px;
      background: var(--panel-strong);
    }

    .saved-account-summary {
      display: grid;
      width: 100%;
      grid-template-columns: 38px minmax(0, 1fr) auto;
      align-items: center;
      gap: 10px;
      padding: 10px;
    }

    .saved-account-icon,
    .saved-link-icon {
      display: grid;
      place-items: center;
      overflow: hidden;
      border: 1px solid color-mix(in srgb, var(--accent) 30%, var(--border));
      border-radius: 11px;
      background: var(--accent-soft);
      color: var(--accent);
    }

    .saved-account-icon {
      width: 38px;
      height: 38px;
      padding: 6px;
      grid-template: 1fr / 1fr;
    }

    .saved-account-icon > * {
      grid-area: 1 / 1;
    }

    .saved-account-icon img,
    .saved-account-icon svg,
    .saved-account-icon .brand-icon-image {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }

    .saved-account-copy,
    .saved-link-copy {
      display: grid;
      min-width: 0;
      gap: 3px;
    }

    .saved-account-copy strong,
    .saved-link-copy strong {
      overflow: hidden;
      font-size: 0.84rem;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .saved-account-copy span,
    .saved-link-copy span {
      overflow: hidden;
      color: var(--muted);
      font-size: 0.74rem;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .saved-account-type {
      color: var(--muted);
      font-size: 0.68rem;
      font-weight: 850;
    }

    .saved-link-list {
      display: grid;
      justify-items: start;
      gap: 8px;
    }

    .saved-link-summary {
      display: grid;
      width: min(100%, 520px);
      grid-template-columns: 36px minmax(0, 1fr) auto;
      align-items: center;
      gap: 10px;
      padding: 9px 10px;
    }

    .saved-link-icon {
      width: 36px;
      height: 36px;
    }

    .saved-link-icon.tracker-network-icon {
      border-color: color-mix(in srgb, #e92743 62%, var(--border));
      background: #e92743;
      color: #fff;
      font-size: 0.64rem;
      font-weight: 1000;
      letter-spacing: -0.08em;
      line-height: 1;
      text-indent: -0.04em;
    }

    .account-section-empty {
      display: grid;
      width: 100%;
      gap: 3px;
      border: 1px dashed color-mix(in srgb, var(--muted) 34%, var(--border));
      border-radius: 14px;
      padding: 12px 14px;
      background: transparent;
      color: var(--muted);
      text-align: left;
      transition:
        border-color 160ms ease,
        background 160ms ease;
    }

    .account-section-empty:hover {
      border-color: color-mix(in srgb, var(--accent) 50%, var(--border));
      background: color-mix(in srgb, var(--accent-soft) 60%, transparent);
    }

    .account-section-empty strong {
      font-size: 0.82rem;
    }

    .account-section-empty span,
    .protected-summary span {
      color: var(--muted);
      font-size: 0.74rem;
      line-height: 1.4;
    }

    .shell.side-panel-open {
      width: 100%;
      max-width: none;
      min-height: 100dvh;
      margin: 0;
      padding: 0;
    }

    .hero-copy,
    .empty,
    .empty-state,
    .panel-header p:last-child,
    .vault-app label {
      color: var(--muted);
    }

    .account-row,
    .linked-section,
    .quick-links-section,
    .collapsed-card {
      min-width: 0;
      border-color: var(--border);
      background: var(--panel-soft);
    }

    :root[data-theme="dark"] .quick-links-section,
    :root[data-theme="dark"] .linked-section,
    :root[data-theme="dark"] .collapsed-card,
    :root[data-theme="dark"] .notes-section {
      background:
        linear-gradient(rgba(255, 255, 255, 0.014) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.012) 1px, transparent 1px),
        rgba(22, 22, 22, 0.76);
      background-size: 14px 14px, 14px 14px, auto;
      border-color: rgba(255, 255, 255, 0.08);
    }

    .notes-section,
    .notes-card {
      display: grid;
      gap: 12px;
    }

    .notes-section {
      border: 1px solid var(--border);
      border-radius: 22px;
      padding: 18px;
      background: var(--panel-soft);
    }

    .notes-section h3,
    .notes-card h3 {
      margin: 0;
      color: var(--text);
      font-size: 1.05rem;
    }

    .notes-section textarea,
    .notes-card textarea {
      min-height: 140px;
    }

    .panel-actions .favorite {
      background: color-mix(in srgb, var(--gold) 14%, var(--panel-strong));
      color: var(--gold);
    }

    .details.library-editor.library-side-panel .panel-actions .ghost.favorite {
      border-color: color-mix(in srgb, var(--gold) 58%, var(--border));
      background:
        linear-gradient(160deg, color-mix(in srgb, var(--gold) 28%, transparent), transparent 70%),
        color-mix(in srgb, var(--gold) 18%, var(--panel-strong));
      color: #f6d45a;
      box-shadow:
        inset 0 1px 0 color-mix(in srgb, #ffe9a3 28%, transparent),
        0 0 0 1px color-mix(in srgb, var(--gold) 18%, transparent);
    }

    :root[data-theme="dark"] .details.library-editor.library-side-panel .panel-actions .ghost.favorite {
      border-color: color-mix(in srgb, var(--gold) 64%, var(--border));
      background:
        linear-gradient(160deg, color-mix(in srgb, var(--gold) 34%, transparent), transparent 72%),
        color-mix(in srgb, var(--gold) 22%, var(--panel-strong));
      color: #ffd76a;
      box-shadow:
        inset 0 1px 0 color-mix(in srgb, #ffe9a3 22%, transparent),
        0 0 18px color-mix(in srgb, var(--gold) 16%, transparent);
    }

    .details.library-editor.library-side-panel .panel-actions .ghost.favorite:hover {
      border-color: color-mix(in srgb, var(--gold) 72%, var(--border));
      background:
        linear-gradient(160deg, color-mix(in srgb, var(--gold) 36%, transparent), transparent 70%),
        color-mix(in srgb, var(--gold) 26%, var(--panel-strong));
      color: #ffe08a;
      box-shadow: 0 6px 14px color-mix(in srgb, var(--gold) 22%, transparent);
    }

    .library-editor {
      order: 3;
      width: 100%;
      min-height: 0;
      border-radius: 20px;
      animation: pageIn 220ms ease both;
    }

    .library-editor {
      padding: 20px;
    }

    .library-editor .editor-core-grid {
      grid-template-columns: repeat(2, minmax(260px, 390px));
      justify-content: start;
      align-items: start;
      gap: 14px 16px;
    }

    .library-editor .editor-core-grid > label {
      min-width: 0;
      width: 100%;
    }

    .library-editor .editor-password-field .password-row:not(.credential-action-row) {
      max-width: 376px;
      grid-template-columns: minmax(0, 254px) 44px 62px;
    }

    .library-editor .editor-password-field .password-row .ghost {
      min-width: 62px;
      padding-inline: 10px;
    }

    .library-editor .copy-field-row {
      display: grid;
      max-width: 372px;
      grid-template-columns: minmax(0, 320px) 44px;
      gap: 8px;
    }

    .library-editor .editor-status-field {
      max-width: 160px;
    }

    .library-editor .editor-core-grid > .full {
      width: 100%;
    }

    .library-editor .notes-section {
      gap: 8px;
      border-radius: 18px;
      padding: 14px;
    }

    .library-editor .notes-section textarea {
      min-height: 108px;
    }

    .library-editor .notebook-notes {
      --notebook-line: 26px;
      line-height: var(--notebook-line);
      transition:
        border-color 160ms ease,
        background-color 180ms ease,
        outline-color 160ms ease,
        transform 180ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    .library-editor .notebook-notes:placeholder-shown {
      background-image: repeating-linear-gradient(
        to bottom,
        transparent 0,
        transparent calc(var(--notebook-line) - 1px),
        color-mix(in srgb, var(--accent) 16%, transparent) calc(var(--notebook-line) - 1px),
        color-mix(in srgb, var(--accent) 16%, transparent) var(--notebook-line)
      );
      background-position: 0 7px;
      background-size: 100% var(--notebook-line);
    }

    .library-editor .notebook-notes:not(:placeholder-shown) {
      background-image: none;
    }

    .panel-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 7px;
    }

    .panel-actions button {
      min-height: 36px;
      padding: 8px 11px;
    }

    .details.library-editor.library-side-panel {
      border-color: color-mix(in srgb, var(--border) 82%, #334155 18%);
      background:
        radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 36%),
        #101826;
      box-shadow: 0 16px 36px rgba(2, 8, 23, 0.42);
    }

    :root[data-theme="dark"] .details.library-editor.library-side-panel {
      border-color: color-mix(in srgb, var(--border) 78%, #1e293b 22%);
      background:
        radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--accent) 14%, transparent), transparent 36%),
        #0d1524;
      box-shadow: 0 16px 36px rgba(0, 0, 0, 0.45);
    }

    .details.library-editor.library-side-panel {
      display: flex;
      flex-direction: column;
      padding: 0;
      overflow: hidden;
      contain: layout style;
    }

    .details.library-editor.library-side-panel .panel-header {
      position: relative;
      top: auto;
      z-index: 2;
      display: grid;
      flex: 0 0 auto;
      grid-template-columns: minmax(0, 1fr);
      align-items: stretch;
      justify-content: stretch;
      justify-items: stretch;
      gap: 6px;
      width: 100%;
      margin: 0;
      padding: 10px 12px;
      border: 0;
      border-bottom: 1px solid color-mix(in srgb, #334155 55%, transparent);
      border-radius: 0;
      background: color-mix(in srgb, #0f172a 92%, #1e293b 8%);
      box-shadow: none;
    }

    .details.library-editor.library-side-panel .panel-header-top {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 10px;
      width: 100%;
      min-width: 0;
    }

    .details.library-editor.library-side-panel .panel-header-top .account-hero {
      width: 100%;
      min-width: 0;
    }

    .details.library-editor.library-side-panel .panel-header-controls {
      display: inline-flex;
      flex-wrap: nowrap;
      align-items: center;
      justify-content: flex-end;
      gap: 6px;
      flex: 0 0 auto;
      margin: 0;
      max-width: none;
    }

    .details.library-editor.library-side-panel .panel-header-action {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0;
      width: 34px;
      min-width: 34px;
      height: 34px;
      min-height: 34px;
      padding: 0;
      border: 1px solid color-mix(in srgb, #475569 55%, transparent);
      border-radius: 10px;
      background: color-mix(in srgb, #1e293b 78%, transparent);
      color: color-mix(in srgb, #e2e8f0 88%, white);
      font-size: 0.68rem;
      font-weight: 750;
      letter-spacing: 0.01em;
      cursor: pointer;
      transition:
        border-color 150ms ease,
        background-color 150ms ease,
        color 150ms ease,
        box-shadow 150ms ease;
    }

    .details.library-editor.library-side-panel .panel-header-action:hover {
      border-color: color-mix(in srgb, var(--accent) 48%, #64748b);
      background: color-mix(in srgb, var(--accent) 16%, #1e293b);
      color: #f8fafc;
    }

    .details.library-editor.library-side-panel .panel-header-action.favorite-action.favorite,
    .details.library-editor.library-side-panel .panel-header-action.favorite-action[aria-pressed='true'] {
      border-color: color-mix(in srgb, var(--gold) 58%, transparent);
      background: color-mix(in srgb, var(--gold) 18%, #1e293b);
      color: #f6d45a;
      box-shadow: 0 0 0 1px color-mix(in srgb, var(--gold) 16%, transparent);
    }

    .details.library-editor.library-side-panel .panel-header-action.danger-action {
      color: #fca5a5;
    }

    .details.library-editor.library-side-panel .panel-header-action.danger-action:hover {
      border-color: color-mix(in srgb, #ef4444 48%, #64748b);
      background: color-mix(in srgb, #7f1d1d 42%, #1e293b);
      color: #fecaca;
    }

    .details.library-editor.library-side-panel .panel-header-action span {
      display: none;
    }

    .details.library-editor.library-side-panel .account-logo-badge {
      position: absolute;
      right: -5px;
      bottom: -5px;
      z-index: 3;
      display: inline-grid;
      place-items: center;
      width: 24px;
      height: 24px;
      margin: 0;
      padding: 0;
      border: 1px solid color-mix(in srgb, var(--accent) 48%, #94a3b8);
      border-radius: 999px;
      background: color-mix(in srgb, #0f172a 82%, var(--accent) 18%);
      color: #e2e8f0;
      box-shadow: 0 6px 14px rgba(2, 8, 23, 0.45);
      cursor: pointer;
      transition:
        transform 150ms ease,
        border-color 150ms ease,
        background-color 150ms ease;
    }

    .details.library-editor.library-side-panel .account-logo-badge:hover,
    .details.library-editor.library-side-panel .account-logo-badge:focus-visible {
      transform: scale(1.06);
      border-color: color-mix(in srgb, var(--accent) 72%, #94a3b8);
      background: color-mix(in srgb, var(--accent) 28%, #0f172a);
      color: #fff;
      outline: none;
    }

    .details.library-editor.library-side-panel .panel-header-menu {
      position: relative;
    }

    .details.library-editor.library-side-panel .panel-header-menu.open {
      z-index: 31;
    }

    .details.library-editor.library-side-panel .panel-menu-trigger.open {
      border-color: color-mix(in srgb, var(--accent) 42%, var(--border));
      background: var(--accent-soft);
      color: var(--accent);
    }

    .details.library-editor.library-side-panel .panel-header-dropdown {
      position: absolute;
      top: calc(100% + 6px);
      right: 0;
      z-index: 30;
      display: grid;
      min-width: 172px;
      gap: 2px;
      border: 1px solid color-mix(in srgb, var(--accent) 22%, var(--border));
      border-radius: 12px;
      padding: 6px;
      background: color-mix(in srgb, var(--panel-strong) 96%, transparent);
      box-shadow: 0 18px 48px color-mix(in srgb, var(--page) 58%, transparent);
      transform-origin: top right;
      animation: sortMenuEnter 150ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    .details.library-editor.library-side-panel .panel-header-dropdown button {
      display: block;
      width: 100%;
      min-height: 36px;
      border: 1px solid transparent;
      border-radius: 8px;
      padding: 8px 10px;
      background: transparent;
      color: var(--text);
      font-size: 0.76rem;
      font-weight: 680;
      text-align: left;
      cursor: pointer;
      transition:
        background-color 150ms ease,
        border-color 150ms ease,
        color 150ms ease;
    }

    .details.library-editor.library-side-panel .panel-header-dropdown button:hover {
      border-color: var(--border);
      background: var(--panel-soft);
    }

    .details.library-editor.library-side-panel .panel-header-dropdown button.favorite {
      color: color-mix(in srgb, var(--accent) 82%, var(--text));
    }

    .details.library-editor.library-side-panel .panel-header-dropdown button.danger {
      color: #dc2626;
    }

    .details.library-editor.library-side-panel .panel-header-dropdown button.danger:hover {
      border-color: color-mix(in srgb, #ef4444 34%, var(--border));
      background: color-mix(in srgb, #fee2e2 82%, var(--panel-soft));
    }

    :root[data-theme="dark"] .details.library-editor.library-side-panel .panel-header-dropdown button.danger:hover {
      background: color-mix(in srgb, #7f1d1d 42%, var(--panel-soft));
      color: #fecaca;
    }

    .details.library-editor.library-side-panel .panel-header-edit-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      align-items: stretch;
      gap: 8px;
      margin: 0;
      padding: 0;
      border-top: 0;
      border-bottom: 0;
    }

    .details.library-editor.library-side-panel .panel-edit-cancel,
    .details.library-editor.library-side-panel .panel-edit-save {
      width: 100%;
      min-height: 36px;
      padding: 0 12px;
      border-radius: 10px;
      font-size: 0.76rem;
      font-weight: 750;
      transition:
        border-color 150ms ease,
        background-color 150ms ease,
        color 150ms ease,
        opacity 150ms ease;
    }

    .details.library-editor.library-side-panel .panel-edit-cancel {
      border: 1px solid color-mix(in srgb, var(--border) 88%, transparent);
      background: color-mix(in srgb, var(--panel-strong) 88%, transparent);
      color: var(--muted);
    }

    .details.library-editor.library-side-panel .panel-edit-cancel:hover:not(:disabled) {
      border-color: color-mix(in srgb, var(--accent) 32%, var(--border));
      background: var(--panel-soft);
      color: var(--text);
    }

    .details.library-editor.library-side-panel .panel-edit-save {
      border: 1px solid color-mix(in srgb, var(--accent) 48%, var(--border));
      background: color-mix(in srgb, var(--accent-soft) 88%, var(--panel-strong));
      color: color-mix(in srgb, var(--accent) 88%, var(--text));
    }

    .details.library-editor.library-side-panel .panel-edit-save:hover:not(:disabled) {
      border-color: color-mix(in srgb, var(--accent) 62%, var(--border));
      background: var(--accent-soft);
    }

    .details.library-editor.library-side-panel .panel-edit-cancel:disabled,
    .details.library-editor.library-side-panel .panel-edit-save:disabled {
      opacity: 0.42;
      cursor: not-allowed;
    }

    .editor-save-status.unsaved {
      color: color-mix(in srgb, var(--accent) 78%, var(--text));
      font-weight: 700;
    }

    :root[data-theme="dark"] .details.library-editor.library-side-panel .panel-header {
      background: color-mix(in srgb, #0b1220 94%, #1e293b 6%);
      box-shadow: none;
    }

    .details.library-editor.library-side-panel .panel-scroll {
      flex: 1 1 auto;
      min-height: 0;
      overflow-x: hidden;
      overflow-y: auto;
      overscroll-behavior: contain;
      scroll-behavior: smooth;
      scrollbar-color: color-mix(in srgb, var(--accent) 38%, transparent) transparent;
      scrollbar-width: thin;
    }

    .details.library-editor.library-side-panel .editor-core-grid {
      position: relative;
      z-index: 1;
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
      padding: 12px 12px 18px;
      isolation: isolate;
    }

    .account-read-view {
      display: grid;
      align-content: start;
      gap: 10px;
      padding: 12px 12px 18px;
    }

    .account-read-section {
      min-width: 0;
      overflow: hidden;
      border: 1px solid color-mix(in srgb, var(--border) 92%, transparent);
      border-radius: 14px;
      background: color-mix(in srgb, var(--panel-strong) 90%, transparent);
    }

    .details.library-editor.library-side-panel .account-edit-view .account-read-section.account-edit-section {
      overflow: visible;
    }

    .account-read-section-heading {
      display: flex;
      min-height: 50px;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px;
      border-bottom: 1px solid color-mix(in srgb, var(--border) 78%, transparent);
    }

    .account-read-section-heading > div {
      display: grid;
      min-width: 0;
      gap: 2px;
    }

    .account-read-section-heading .eyebrow {
      margin: 0;
      color: var(--muted);
      font-size: 0.58rem;
      font-weight: 800;
      letter-spacing: 0.08em;
    }

    .account-read-section-heading h3 {
      margin: 0;
      color: var(--text);
      font-size: 0.82rem;
      font-weight: 800;
      letter-spacing: -0.01em;
    }

    .account-read-count {
      display: grid;
      min-width: 24px;
      height: 24px;
      place-items: center;
      border: 1px solid var(--border);
      border-radius: 7px;
      padding: 0 6px;
      background: var(--panel-soft);
      color: var(--muted);
      font-size: 0.66rem;
      font-weight: 850;
    }

    .account-read-rows {
      display: grid;
    }

    .account-read-row {
      display: grid;
      min-width: 0;
      min-height: 48px;
      grid-template-columns: 108px minmax(0, 1fr) 80px;
      align-items: center;
      gap: 8px;
      padding: 8px 10px 8px 12px;
    }

    .account-read-row + .account-read-row {
      border-top: 1px solid color-mix(in srgb, var(--border) 72%, transparent);
    }

    .account-read-label {
      min-width: 0;
      color: var(--muted);
      font-size: 0.68rem;
      font-weight: 680;
      line-height: 1.3;
    }

    .account-read-value,
    .account-read-value-with-meta {
      min-width: 0;
    }

    .account-read-value {
      overflow: hidden;
      color: var(--text);
      font-size: 0.78rem;
      font-weight: 720;
      line-height: 1.35;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .account-read-value-with-meta {
      display: grid;
      gap: 1px;
    }

    .account-read-value-with-meta small {
      overflow: hidden;
      color: var(--muted);
      font-size: 0.62rem;
      font-weight: 650;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .account-read-status {
      justify-self: start;
      padding: 3px 7px;
      font-size: 0.64rem;
      box-shadow: none;
    }

    .account-read-link {
      color: color-mix(in srgb, var(--accent) 76%, var(--text));
    }

    .account-read-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 4px;
      width: 80px;
      min-width: 80px;
      max-width: 80px;
      flex-shrink: 0;
    }

    .account-read-actions-spacer {
      width: 80px;
      min-width: 80px;
      max-width: 80px;
      flex-shrink: 0;
    }

    .read-copy-button,
    .read-text-button {
      display: inline-grid;
      min-width: 30px;
      height: 30px;
      place-items: center;
      border: 1px solid transparent;
      border-radius: 8px;
      padding: 0;
      background: transparent;
      color: var(--muted);
      cursor: pointer;
      transition:
        border-color 150ms ease,
        background-color 150ms ease,
        color 150ms ease,
        transform 150ms ease;
    }

    .read-text-button {
      min-width: 42px;
      padding-inline: 7px;
      color: color-mix(in srgb, var(--accent) 78%, var(--text));
      font-size: 0.66rem;
      font-weight: 800;
    }

    .read-copy-button:hover,
    .read-text-button:hover {
      border-color: color-mix(in srgb, var(--accent) 30%, var(--border));
      background: color-mix(in srgb, var(--accent) 8%, var(--panel-soft));
      color: var(--text);
    }

    .read-copy-button:active,
    .read-text-button:active {
      transform: scale(0.96);
    }

    .read-copy-button:focus-visible,
    .read-text-button:focus-visible {
      outline: 2px solid color-mix(in srgb, var(--accent) 55%, transparent);
      outline-offset: 1px;
    }

    .read-copy-button.copied {
      border-color: color-mix(in srgb, var(--active) 42%, var(--border));
      background: color-mix(in srgb, var(--active) 10%, var(--panel-soft));
      color: color-mix(in srgb, var(--active) 72%, var(--text));
    }

    .account-edit-view {
      display: grid;
      align-content: start;
      gap: 10px;
      padding: 12px 12px 18px;
    }

    .account-edit-rows {
      display: grid;
    }

    .account-edit-row {
      display: grid;
      min-width: 0;
      grid-template-columns: minmax(0, 1fr);
      align-items: stretch;
      gap: 7px;
      padding: 12px 14px;
    }

    .account-edit-row + .account-edit-row {
      border-top: 1px solid color-mix(in srgb, var(--border) 72%, transparent);
    }

    .account-edit-label {
      min-width: 0;
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 5px;
      color: var(--muted);
      font-size: 0.7rem;
      font-weight: 700;
      line-height: 1.35;
    }

    .account-edit-label small {
      color: color-mix(in srgb, var(--accent) 72%, var(--muted));
      font-size: 0.62rem;
      font-weight: 650;
      letter-spacing: 0;
      text-transform: none;
    }

    .optional-field .account-edit-label small {
      color: var(--muted);
      font-weight: 600;
    }

    .account-edit-control-row {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .account-edit-control-row .account-edit-control {
      flex: 1 1 auto;
      min-width: 0;
    }

    .account-edit-control-row .account-edit-actions {
      flex: 0 0 auto;
      width: auto;
      min-width: 0;
      max-width: none;
    }

    .account-edit-control {
      min-width: 0;
      width: 100%;
    }

    .account-edit-control .choice-select {
      width: 100%;
    }

    .account-edit-control input {
      width: 100%;
      box-sizing: border-box;
    }

    .account-edit-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 5px;
      flex-shrink: 0;
    }

    .account-edit-error {
      margin: 0;
      padding: 8px 12px 10px;
      color: #b91c1c;
      font-size: 0.72rem;
      font-weight: 650;
    }

    .account-edit-notes-field {
      display: block;
      padding: 0 12px 12px;
    }

    .account-edit-view .account-info-section.account-read-section {
      gap: 0;
      padding: 0;
      border: 1px solid color-mix(in srgb, var(--border) 92%, transparent);
      border-radius: 14px;
      background: color-mix(in srgb, var(--panel-strong) 90%, transparent);
    }

    .account-edit-view .account-info-section .account-section-header {
      display: flex;
      min-height: 50px;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px;
      border-bottom: 1px solid color-mix(in srgb, var(--border) 78%, transparent);
    }

    .account-edit-view .account-info-section .account-section-header > div {
      display: grid;
      min-width: 0;
      gap: 2px;
    }

    .account-edit-view .account-info-section .account-section-header .eyebrow {
      margin: 0;
      color: var(--muted);
      font-size: 0.58rem;
      font-weight: 800;
      letter-spacing: 0.08em;
    }

    .account-edit-view .account-info-section .account-section-header h3 {
      margin: 0;
      color: var(--text);
      font-size: 0.82rem;
      font-weight: 800;
      letter-spacing: -0.01em;
    }

    .account-edit-view .account-info-section .account-section-editor {
      padding: 10px 12px 12px;
    }

    .account-edit-view .notes-section.account-read-section {
      gap: 0;
      padding: 0;
    }

    .account-edit-view .notes-section .account-edit-notes-field textarea {
      width: 100%;
      box-sizing: border-box;
      min-height: 96px;
      border: 0;
      border-radius: 0 0 14px 14px;
      background: transparent;
    }

    .account-read-prose {
      margin: 0;
      padding: 11px 12px 13px;
      color: color-mix(in srgb, var(--text) 88%, var(--muted));
      font-size: 0.76rem;
      font-weight: 580;
      line-height: 1.55;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }

    .details.library-editor.library-side-panel .account-hero {
      display: grid;
      grid-template-columns: 52px minmax(0, 1fr);
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .details.library-editor.library-side-panel .account-hero-icon {
      position: relative;
      width: 52px;
      height: 52px;
      min-width: 52px;
      max-width: 52px;
      min-height: 52px;
      max-height: 52px;
      overflow: hidden;
      border-radius: 14px;
      padding: 6px;
      font-size: 1.08rem;
      box-shadow:
        0 7px 18px color-mix(in srgb, var(--page) 34%, transparent),
        inset 0 0 0 1px color-mix(in srgb, white 8%, transparent);
    }

    .details.library-editor.library-side-panel .account-hero-icon.editable-logo {
      overflow: visible;
    }

    .details.library-editor.library-side-panel .account-hero-copy {
      display: grid;
      gap: 4px;
      align-content: center;
      min-width: 0;
    }

    .details.library-editor.library-side-panel .account-hero-copy .eyebrow {
      margin: 0;
      font-size: 0.6rem;
    }

    .details.library-editor.library-side-panel .account-hero-copy h2 {
      min-width: 0;
      margin: 0;
      overflow: hidden;
      font-size: 1rem;
      line-height: 1.15;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .details.library-editor.library-side-panel .account-meta-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 8px;
      width: 100%;
      min-width: 0;
      margin: 0;
      overflow: visible;
      line-height: 1.25;
      font-size: 0.72rem;
      white-space: normal;
    }

    .details.library-editor.library-side-panel .account-meta-row .active-status,
    .details.library-editor.library-side-panel .account-meta-row .expired,
    .details.library-editor.library-side-panel .account-meta-row .obsolete,
    .details.library-editor.library-side-panel .account-meta-row .account-status-text {
      flex: 0 0 auto;
      padding: 0;
      background: transparent;
      box-shadow: none;
      font-size: 0.72rem;
      line-height: 1.25;
    }

    .details.library-editor.library-side-panel .panel-header-dropdown button.edit-mode-action.active {
      border-color: color-mix(in srgb, var(--active) 48%, var(--border));
      background: color-mix(in srgb, var(--active) 11%, var(--panel-strong));
      color: color-mix(in srgb, var(--active) 70%, var(--text));
    }

    .details.library-editor.library-side-panel .editor-category-field {
      max-width: none;
    }

    .details.library-editor.library-side-panel .panel-actions button:first-child {
      justify-self: start;
    }

    .details.library-editor.library-side-panel .editor-platform-field {
      max-width: none;
    }

    .details.library-editor.library-side-panel .account-edit-view {
      display: grid;
      gap: 10px;
      padding: 12px 12px 18px;
    }

    .details.library-editor.library-side-panel .account-edit-control .choice-trigger {
      width: 100%;
      height: 42px;
      min-height: 42px;
      border-radius: 11px;
      padding: 0 12px;
      font-size: 0.82rem;
      font-weight: 720;
      box-shadow: none;
    }

    .details.library-editor.library-side-panel .account-edit-control .choice-brand-icon {
      width: 26px;
      height: 26px;
    }

    .details.library-editor.library-side-panel .account-edit-control .choice-trigger:focus-visible,
    .details.library-editor.library-side-panel .account-edit-control .choice-select.open .choice-trigger {
      transform: none;
      outline-width: 1px;
    }

    .details.library-editor.library-side-panel .account-edit-row input {
      height: 42px;
      min-height: 42px;
      border-radius: 11px;
      padding: 0 12px;
      font-size: 0.82rem;
      font-weight: 720;
    }

    .details.library-editor.library-side-panel .account-edit-actions .read-text-button {
      min-width: 38px;
      height: 34px;
      padding-inline: 8px;
      font-size: 0.66rem;
    }

    .details.library-editor.library-side-panel .account-edit-actions .read-text-button.primary-action {
      color: color-mix(in srgb, var(--accent) 88%, var(--text));
      font-weight: 800;
    }

    .details.library-editor.library-side-panel .credential-row.credential-editing {
      animation: credential-edit-enter 180ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    .details.library-editor.library-side-panel .credential-row.credential-editing input {
      border-color: color-mix(in srgb, var(--accent) 58%, var(--border));
      background: color-mix(in srgb, var(--accent-soft) 46%, var(--panel-strong));
    }

    .details.library-editor.library-side-panel .editor-email-field:not(.credential-editing) input[readonly],
    .details.library-editor.library-side-panel .editor-password-field:not(.credential-editing) input[readonly] {
      cursor: pointer;
      color: color-mix(in srgb, var(--text) 88%, var(--muted));
      background: color-mix(in srgb, var(--panel-soft) 72%, var(--panel-strong));
    }

    .details.library-editor.library-side-panel .editor-platform-field .choice-trigger,
    .details.library-editor.library-side-panel .editor-category-field .choice-trigger,
    .details.library-editor.library-side-panel .editor-status-field .choice-trigger {
      height: 42px;
      min-height: 42px;
      border-radius: 11px;
      padding: 0 12px;
      font-size: 0.82rem;
      box-shadow: none;
    }

    .details.library-editor.library-side-panel .editor-category-field .choice-trigger {
      gap: 8px;
      font-weight: 750;
    }

    .details.library-editor.library-side-panel .editor-category-field .choice-trigger:focus-visible,
    .details.library-editor.library-side-panel .editor-category-field .choice-select.open .choice-trigger {
      transform: none;
      outline-width: 1px;
    }

    .details.library-editor.library-side-panel .editor-category-field .choice-chevron {
      width: 16px;
      height: 16px;
    }

    .details.library-editor.library-side-panel .account-edit-row.editor-email-field,
    .details.library-editor.library-side-panel .account-edit-row.editor-password-field,
    .details.library-editor.library-side-panel .account-edit-row.editor-account-id-field {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      align-items: stretch;
      gap: 7px;
      min-width: 0;
    }

    .details.library-editor.library-side-panel .account-edit-view .account-section-editor input,
    .details.library-editor.library-side-panel .account-edit-view .account-section-editor textarea,
    .details.library-editor.library-side-panel .account-edit-view .account-section-editor .choice-trigger {
      box-sizing: border-box;
      height: 36px;
      min-height: 36px;
      border-radius: 10px;
      padding: 0 10px;
      font-size: 0.78rem;
    }

    .details.library-editor.library-side-panel .account-edit-view .account-section-editor textarea {
      min-height: 72px;
      padding: 8px 10px;
    }

    .details.library-editor.library-side-panel .account-edit-view .account-section-editor .choice-select {
      width: 100%;
    }

    .details.library-editor.library-side-panel .account-edit-view .account-section-editor .choice-trigger {
      width: 100%;
    }

    .details.library-editor.library-side-panel .editor-core-grid > label {
      gap: 4px;
      font-size: 0.72rem;
      font-weight: 750;
    }

    .details.library-editor.library-side-panel .editor-email-field,
    .details.library-editor.library-side-panel .editor-password-field {
      min-width: 0;
    }

    .details.library-editor.library-side-panel .editor-email-field .field-label-row,
    .details.library-editor.library-side-panel .editor-password-field .field-label-row {
      min-height: 16px;
      line-height: 1.25;
    }

    .details.library-editor.library-side-panel .editor-core-grid input,
    .details.library-editor.library-side-panel .editor-core-grid select {
      box-sizing: border-box;
      height: 40px;
      min-height: 40px;
      border-radius: 11px;
      padding: 0 10px;
      font-size: 0.86rem;
    }

    .details.library-editor.library-side-panel .editor-core-grid textarea {
      box-sizing: border-box;
      min-height: 96px;
      border-radius: 11px;
      padding: 10px;
      font-size: 0.86rem;
    }

    .details.library-editor.library-side-panel .editor-status-field {
      width: auto;
      max-width: 168px;
    }

    .details.library-editor.library-side-panel .editor-status-field .account-edit-control,
    .details.library-editor.library-side-panel .editor-status-field .choice-select {
      width: 100%;
      max-width: 168px;
    }

    .details.library-editor.library-side-panel .editor-account-id-field {
      max-width: none;
    }

    .details.library-editor.library-side-panel .account-info-section {
      gap: 0;
      min-width: 0;
      padding: 0;
      border-radius: 14px;
    }

    .details.library-editor.library-side-panel .account-section-header,
    .details.library-editor.library-side-panel .account-section-editor,
    .details.library-editor.library-side-panel .account-section-editor-heading,
    .details.library-editor.library-side-panel .linked-editor-row,
    .details.library-editor.library-side-panel .link-editor-row,
    .details.library-editor.library-side-panel .saved-account-summary,
    .details.library-editor.library-side-panel .saved-link-summary {
      min-width: 0;
    }

    .details.library-editor.library-side-panel .account-section-description,
    .details.library-editor.library-side-panel .account-section-editor-heading span {
      display: none;
    }

    .details.library-editor.library-side-panel .account-section-header {
      align-items: center;
      gap: 8px;
    }

    .details.library-editor.library-side-panel .account-section-header .eyebrow {
      margin: 0 0 2px;
      font-size: 0.62rem;
      letter-spacing: 0.08em;
    }

    .details.library-editor.library-side-panel .account-section-header h3 {
      font-size: 0.86rem;
      line-height: 1.2;
    }

    .details.library-editor.library-side-panel .account-section-count {
      min-width: 20px;
      height: 20px;
      border-radius: 6px;
      font-size: 0.66rem;
    }

    .details.library-editor.library-side-panel .section-manage-button {
      min-width: 0;
      min-height: 30px;
      padding: 5px 10px;
      border-radius: 9px;
      font-size: 0.72rem;
    }

    .details.library-editor.library-side-panel .account-section-editor {
      gap: 8px;
      padding-top: 10px;
    }

    .details.library-editor.library-side-panel .account-section-editor-heading {
      gap: 8px;
    }

    .details.library-editor.library-side-panel .account-section-editor-heading strong {
      font-size: 0.78rem;
    }

    .details.library-editor.library-side-panel .saved-account-summary,
    .details.library-editor.library-side-panel .saved-link-summary,
    .details.library-editor.library-side-panel .protected-summary {
      padding: 8px 10px;
      border-radius: 11px;
    }

    .details.library-editor.library-side-panel .saved-account-icon,
    .details.library-editor.library-side-panel .saved-link-icon {
      width: 28px;
      height: 28px;
      border-radius: 8px;
    }

    .details.library-editor.library-side-panel .protected-summary {
      gap: 1px;
      padding: 8px 0 0;
      border: 0;
      background: transparent;
    }

    .details.library-editor.library-side-panel .protected-summary strong {
      font-size: 0.76rem;
    }

    .details.library-editor.library-side-panel .protected-summary span {
      font-size: 0.68rem;
    }

    .details.library-editor.library-side-panel .notes-section {
      gap: 0;
      padding: 0;
    }

    .details.library-editor.library-side-panel .notes-section h3 {
      font-size: 0.82rem;
    }

    .library-editor .editor-email-field .credential-action-row {
      max-width: none;
      grid-template-columns: minmax(0, 1fr) auto 44px;
    }

    .library-editor .editor-password-field .credential-action-row {
      max-width: none;
      grid-template-columns: minmax(0, 1fr) auto 44px auto;
    }

    .editor-email-field:not(.credential-editing) input[readonly],
    .editor-password-field:not(.credential-editing) input[readonly] {
      cursor: pointer;
      color: color-mix(in srgb, var(--text) 88%, var(--muted));
      background: color-mix(in srgb, var(--panel-strong) 82%, transparent);
    }

    .editor-save-status {
      color: color-mix(in srgb, #22c55e 72%, var(--text));
      font-weight: 700;
    }

    .editor-save-status.saving {
      color: var(--muted);
      font-weight: 650;
    }

    .linked-editor-row.incomplete-entry input:required:placeholder-shown,
    .link-editor-row.incomplete-entry input:required:placeholder-shown {
      border-color: color-mix(in srgb, var(--accent) 42%, var(--border));
    }

    .details.library-editor.library-side-panel .editor-credential-error {
      margin-top: -2px;
    }

    @media (prefers-reduced-motion: reduce) {
      .details.library-editor.library-side-panel .panel-scroll {
        scroll-behavior: auto;
      }
    }

    .details.library-editor.library-side-panel .linked-editor-row,
    .details.library-editor.library-side-panel .link-editor-row {
      grid-template-columns: 1fr;
    }

    .details.library-editor.library-side-panel .saved-account-grid {
      grid-template-columns: 1fr;
    }

    .details.library-editor.library-side-panel .linked-remove-button,
    .details.library-editor.library-side-panel .link-editor-actions {
      width: 100%;
    }

    .details.library-editor.library-side-panel .link-editor-actions > * {
      flex: 1 1 auto;
    }

    .details.library-editor.library-side-panel {
      --editor-card: #152033;
      --editor-card-border: color-mix(in srgb, #334155 72%, var(--accent) 28%);
      --editor-muted: color-mix(in srgb, #94a3b8 86%, #e2e8f0 14%);
      color: #e2e8f0;
    }

    .details.library-editor.library-side-panel > .panel-header {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      justify-content: stretch;
      justify-items: stretch;
      gap: 6px;
      width: 100%;
      margin: 0;
      padding: 10px 12px;
      border: 0;
      border-bottom: 1px solid color-mix(in srgb, #334155 58%, transparent);
      border-radius: 0;
      background:
        linear-gradient(160deg, color-mix(in srgb, #152033 88%, #1d4ed8 12%), #101826 70%);
    }

    .details.library-editor.library-side-panel .panel-header-top,
    .details.library-editor.library-side-panel .account-meta-row {
      width: 100%;
      min-width: 0;
    }

    .details.library-editor.library-side-panel .panel-header-top {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 8px;
    }

    .details.library-editor.library-side-panel .account-hero {
      display: grid;
      grid-template-columns: 40px minmax(0, 1fr);
      align-items: center;
      gap: 8px;
      width: 100%;
      min-width: 0;
      overflow: visible;
    }

    .details.library-editor.library-side-panel .account-hero-icon {
      position: relative;
      width: 40px;
      height: 40px;
      min-width: 40px;
      max-width: 40px;
      min-height: 40px;
      max-height: 40px;
      flex-shrink: 0;
      overflow: hidden;
      padding: 4px;
      border: 1px solid color-mix(in srgb, #475569 55%, var(--accent) 45%);
      border-radius: 11px;
      background:
        linear-gradient(145deg, color-mix(in srgb, #1e293b 78%, white 8%), #0f172a);
      box-shadow:
        0 8px 16px rgba(2, 8, 23, 0.3),
        inset 0 1px 0 color-mix(in srgb, white 12%, transparent);
    }

    .details.library-editor.library-side-panel .account-hero-icon.editable-logo {
      overflow: visible;
    }

    .details.library-editor.library-side-panel .account-hero-icon img,
    .details.library-editor.library-side-panel .account-hero-icon .brand-icon-image {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }

    .details.library-editor.library-side-panel .account-hero-copy {
      display: grid;
      gap: 2px;
      min-width: 0;
      max-width: 100%;
      overflow: hidden;
      align-content: center;
    }

    .details.library-editor.library-side-panel .account-category-chip {
      display: inline-flex;
      align-items: center;
      flex: 0 0 auto;
      min-width: 0;
      max-width: none;
      min-height: 20px;
      padding: 2px 8px;
      border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--border));
      border-radius: 999px;
      background: color-mix(in srgb, var(--accent) 12%, transparent);
      color: color-mix(in srgb, var(--accent) 80%, var(--text));
      font-size: 0.62rem;
      font-weight: 800;
      line-height: 1;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      overflow: visible;
      text-overflow: clip;
      white-space: nowrap;
    }

    .details.library-editor.library-side-panel .account-hero-copy h2 {
      min-width: 0;
      max-width: 100%;
      margin: 0;
      overflow: hidden;
      color: #f8fafc;
      font-size: 0.98rem;
      font-weight: 820;
      line-height: 1.15;
      letter-spacing: -0.02em;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .details.library-editor.library-side-panel .account-hero-subtitle,
    .details.library-editor.library-side-panel .account-hero-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      min-width: 0;
      max-width: 100%;
      margin: 0;
      overflow: hidden;
    }

    .details.library-editor.library-side-panel .account-hero-tag {
      display: inline-flex;
      align-items: center;
      max-width: 100%;
      padding: 2px 7px;
      border: 1px solid color-mix(in srgb, var(--accent) 34%, #475569);
      border-radius: 999px;
      background: color-mix(in srgb, var(--accent) 14%, transparent);
      color: #bfdbfe;
      font-size: 0.64rem;
      font-weight: 750;
      letter-spacing: 0.01em;
      white-space: nowrap;
    }

    .details.library-editor.library-side-panel .account-meta-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 8px;
      width: 100%;
      min-width: 0;
      margin: 0;
      overflow: visible;
      color: #94a3b8;
      font-size: 0.72rem;
      font-weight: 650;
      line-height: 1.25;
      white-space: normal;
    }

    .details.library-editor.library-side-panel .account-meta-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 6px 10px;
      padding-top: 6px;
      border-top: 1px solid color-mix(in srgb, #475569 42%, transparent);
      border-top-color: var(--editor-line, color-mix(in srgb, #475569 42%, transparent));
      color: var(--editor-muted, #94a3b8);
    }

    .details.library-editor.library-side-panel .account-meta-primary,
    .details.library-editor.library-side-panel .account-meta-trailing {
      display: flex;
      min-width: 0;
      align-items: center;
      gap: 7px;
    }

    .details.library-editor.library-side-panel .account-meta-primary {
      flex-wrap: wrap;
    }

    .details.library-editor.library-side-panel .account-meta-trailing {
      justify-content: flex-end;
      color: var(--editor-muted, #94a3b8);
    }

    .details.library-editor.library-side-panel .credential-row > .account-edit-control,
    .details.library-editor.library-side-panel .editor-account-id-field > .account-edit-control {
      width: 100%;
    }

    .details.library-editor.library-side-panel .editor-email-field .account-edit-control input {
      min-height: 44px;
      height: 44px;
      padding-inline: 13px;
    }

    .details.library-editor.library-side-panel .account-edit-field-heading {
      display: flex;
      min-width: 0;
      min-height: 30px;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .details.library-editor.library-side-panel .account-edit-inline-actions {
      align-self: auto;
      display: inline-flex;
      gap: 4px;
    }

    .details.library-editor.library-side-panel .account-danger-zone {
      display: grid;
      gap: 8px;
      margin: 4px 0 0;
      padding: 10px 0 0;
      border-top: 1px solid var(--editor-line, color-mix(in srgb, var(--border) 88%, transparent));
    }

    .details.library-editor.library-side-panel .account-danger-zone-copy h3 {
      margin: 0;
      color: var(--editor-text, var(--text));
      font-size: 0.82rem;
      font-weight: 800;
      letter-spacing: -0.01em;
    }

    .details.library-editor.library-side-panel .account-danger-zone-copy p {
      margin: 4px 0 0;
      color: var(--editor-muted, #94a3b8);
      font-size: 0.69rem;
      line-height: 1.45;
    }

    .details.library-editor.library-side-panel .account-delete-button {
      display: inline-flex;
      width: 100%;
      min-height: 40px;
      align-items: center;
      justify-content: center;
      gap: 8px;
      border: 1px solid rgba(239, 68, 68, 0.34);
      border-radius: 10px;
      background: #7f1d1d1a;
      color: #f2a3a3;
      font: inherit;
      font-size: 0.72rem;
      font-weight: 800;
      cursor: pointer;
      transition:
        border-color 0.14s ease,
        background-color 0.14s ease,
        color 0.14s ease,
        transform 0.14s ease;
    }

    .details.library-editor.library-side-panel .account-delete-button:hover {
      border-color: #f871719e;
      background: #7f1d1d33;
      color: #fecaca;
    }

    .details.library-editor.library-side-panel .account-delete-button:focus-visible {
      outline: 3px solid rgba(248, 113, 113, 0.18);
      outline-offset: 2px;
    }

    .details.library-editor.library-side-panel .account-delete-button:active {
      transform: translateY(1px);
    }

    @media (prefers-reduced-motion: reduce) {
      .details.library-editor.library-side-panel .account-delete-button {
        transition: none;
      }
    }

    .details.library-editor.library-side-panel .account-meta-row .account-status-text,
    .details.library-editor.library-side-panel .account-meta-row .active-status,
    .details.library-editor.library-side-panel .account-meta-row .expired,
    .details.library-editor.library-side-panel .account-meta-row .obsolete {
      flex: 0 0 auto;
      padding: 0;
      border-radius: 0;
      background: transparent;
      box-shadow: none;
      font-size: 0.72rem;
      font-weight: 750;
    }

    .details.library-editor.library-side-panel .account-meta-row .account-updated,
    .details.library-editor.library-side-panel .account-meta-row .editor-save-status {
      flex: 0 1 auto;
      min-width: 0;
      overflow: visible;
      text-overflow: clip;
      white-space: nowrap;
    }

    .details.library-editor.library-side-panel .account-meta-sep {
      flex: 0 0 auto;
      color: #64748b;
    }

    .details.library-editor.library-side-panel .panel-header-controls {
      display: inline-flex;
      flex-wrap: nowrap;
      gap: 6px;
      max-width: none;
    }

    .details.library-editor.library-side-panel .panel-header-edit-actions {
      display: grid;
      grid-template-columns: 1fr 1.2fr;
      gap: 8px;
    }

    .details.library-editor.library-side-panel .panel-edit-cancel,
    .details.library-editor.library-side-panel .panel-edit-save {
      width: 100%;
      min-height: 36px;
    }

    .details.library-editor.library-side-panel .panel-scroll {
      padding: 8px 10px 12px;
      scrollbar-width: thin;
      scrollbar-color: color-mix(in srgb, var(--accent) 45%, var(--border)) transparent;
      background: transparent;
    }

    .details.library-editor.library-side-panel .account-edit-view,
    .details.library-editor.library-side-panel .account-read-view {
      display: grid;
      gap: 8px;
      padding: 0;
    }

    .details.library-editor.library-side-panel .account-edit-view > .account-edit-section,
    .details.library-editor.library-side-panel .editor-utility-stack > .account-edit-section,
    .details.library-editor.library-side-panel .account-read-view > .account-read-section {
      position: relative;
      z-index: 1;
      margin: 0;
      padding: 8px 10px;
      overflow: visible;
      border: 1px solid var(--editor-card-border);
      border-radius: 12px;
      background:
        linear-gradient(155deg, color-mix(in srgb, var(--editor-card) 92%, #2563eb 8%), var(--editor-card));
      box-shadow:
        0 8px 18px rgba(2, 8, 23, 0.22),
        inset 0 1px 0 color-mix(in srgb, white 6%, transparent);
    }

    .details.library-editor.library-side-panel .account-edit-view > .account-edit-section:focus-within,
    .details.library-editor.library-side-panel .account-edit-section:has(.choice-select.open) {
      z-index: 24;
    }

    .details.library-editor.library-side-panel .editor-card-heading {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0 0 8px;
      min-width: 0;
    }

    .details.library-editor.library-side-panel .editor-card-heading > div,
    .details.library-editor.library-side-panel .editor-utility-copy > div {
      display: grid;
      gap: 2px;
      min-width: 0;
    }

    .details.library-editor.library-side-panel .editor-card-icon {
      display: inline-grid;
      place-items: center;
      width: 32px;
      height: 32px;
      flex-shrink: 0;
      border: 1px solid color-mix(in srgb, var(--accent) 40%, #475569);
      border-radius: 10px;
      background: color-mix(in srgb, var(--accent) 16%, #0f172a);
      color: color-mix(in srgb, var(--accent) 82%, #e2e8f0);
    }

    .details.library-editor.library-side-panel .editor-card-heading .eyebrow,
    .details.library-editor.library-side-panel .account-read-section-heading .eyebrow,
    .details.library-editor.library-side-panel .account-section-header .eyebrow {
      margin: 0;
      color: color-mix(in srgb, var(--accent) 78%, #93c5fd);
      font-size: 0.62rem;
      font-weight: 850;
      letter-spacing: 0.14em;
      text-transform: uppercase;
    }

    .details.library-editor.library-side-panel .editor-card-heading h3,
    .details.library-editor.library-side-panel .account-read-section-heading h3,
    .details.library-editor.library-side-panel .account-section-header h3 {
      margin: 0;
      color: #f1f5f9;
      font-size: 0.84rem;
      font-weight: 800;
      line-height: 1.15;
    }

    .details.library-editor.library-side-panel .account-read-section-heading,
    .details.library-editor.library-side-panel .account-section-header {
      margin-bottom: 4px;
      border-bottom: 0;
      padding: 0;
      min-height: 0;
      background: transparent;
    }

    .details.library-editor.library-side-panel .account-read-rows {
      gap: 0;
    }

    .details.library-editor.library-side-panel .account-read-row {
      min-height: 34px;
      grid-template-columns: 96px minmax(0, 1fr) auto;
      gap: 6px;
      padding: 5px 0;
    }

    .details.library-editor.library-side-panel .account-read-row + .account-read-row {
      border-top-color: color-mix(in srgb, var(--border) 55%, transparent);
    }

    .details.library-editor.library-side-panel .account-read-label {
      font-size: 0.66rem;
    }

    .details.library-editor.library-side-panel .account-read-value {
      font-size: 0.76rem;
    }

    .details.library-editor.library-side-panel .account-read-actions,
    .details.library-editor.library-side-panel .account-read-actions-spacer {
      width: auto;
      min-width: 0;
      max-width: none;
    }

    .details.library-editor.library-side-panel .read-copy-button,
    .details.library-editor.library-side-panel .read-text-button {
      min-width: 28px;
      height: 28px;
    }

    .details.library-editor.library-side-panel .editor-utility-stack {
      display: grid;
      gap: 8px;
    }

    .details.library-editor.library-side-panel .editor-utility-row {
      padding: 8px 10px !important;
    }

    .details.library-editor.library-side-panel .editor-utility-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin: 0;
    }

    .details.library-editor.library-side-panel .editor-utility-copy {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .details.library-editor.library-side-panel .editor-utility-row .account-section-description {
      display: none;
    }

    .details.library-editor.library-side-panel .account-edit-rows {
      display: grid;
      grid-template-columns: 1fr;
      gap: 12px;
    }

    .details.library-editor.library-side-panel .account-edit-row {
      display: grid;
      min-width: 0;
      gap: 5px;
      border-top: 0;
      padding: 0;
      min-height: 0;
      grid-template-columns: minmax(0, 1fr);
    }

    .details.library-editor.library-side-panel .account-edit-rows {
      gap: 8px;
    }

    .details.library-editor.library-side-panel .account-edit-label {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--editor-muted);
      font-size: 0.72rem;
      font-weight: 750;
      letter-spacing: 0.01em;
    }

    .details.library-editor.library-side-panel .account-edit-label-with-icon {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .details.library-editor.library-side-panel .account-edit-label small {
      color: #64748b;
      font-size: 0.66rem;
      font-weight: 600;
    }

    .details.library-editor.library-side-panel .account-edit-control input,
    .details.library-editor.library-side-panel .account-edit-control textarea,
    .details.library-editor.library-side-panel .account-edit-control-row input,
    .details.library-editor.library-side-panel .account-edit-control .choice-trigger {
      width: 100%;
      min-width: 0;
      min-height: 42px;
      height: 42px;
      border-radius: 11px;
      border-color: color-mix(in srgb, #334155 80%, transparent);
      background: color-mix(in srgb, #0b1220 88%, #1e293b 12%);
      color: #e2e8f0;
    }

    .details.library-editor.library-side-panel .account-edit-control .choice-trigger {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 10px;
      padding: 0 12px;
      overflow: hidden;
    }

    .details.library-editor.library-side-panel .account-edit-control .choice-trigger.has-marker,
    .details.library-editor.library-side-panel .account-edit-control .choice-trigger:has(.choice-brand-icon) {
      grid-template-columns: auto minmax(0, 1fr) auto;
    }

    .details.library-editor.library-side-panel .account-edit-control .choice-trigger-copy {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .details.library-editor.library-side-panel .account-edit-control .choice-chevron {
      justify-self: end;
    }

    .details.library-editor.library-side-panel .account-edit-control .choice-select.compact .choice-menu,
    .details.library-editor.library-side-panel .account-edit-control .choice-select .choice-menu {
      left: 0;
      right: 0;
      width: 100%;
      min-width: 0;
      max-width: none;
      z-index: 40;
    }

    .details.library-editor.library-side-panel .account-edit-control textarea,
    .details.library-editor.library-side-panel .notes-section textarea {
      min-height: 110px;
      height: auto;
      padding: 10px 12px;
      resize: vertical;
      line-height: 1.45;
    }

    .details.library-editor.library-side-panel .account-edit-control-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: stretch;
      gap: 8px;
      min-width: 0;
    }

    .details.library-editor.library-side-panel .account-edit-actions {
      display: flex;
      align-items: center;
      align-self: center;
      gap: 6px;
      flex-shrink: 0;
    }

    .details.library-editor.library-side-panel .temp-mail-account-row {
      margin: 0;
    }

    .details.library-editor.library-side-panel .account-description-section,
    .details.library-editor.library-side-panel .account-status-section,
    .details.library-editor.library-side-panel .editor-overview-card,
    .details.library-editor.library-side-panel .editor-meta-card {
      position: relative;
      overflow: visible;
    }

    .details.library-editor.library-side-panel .account-status-section .editor-status-field .account-edit-control,
    .details.library-editor.library-side-panel .editor-status-field .account-edit-control,
    .details.library-editor.library-side-panel .editor-status-field .choice-select {
      width: min(100%, 168px);
      max-width: 168px;
    }

    .details.library-editor.library-side-panel .editor-status-field .choice-select.compact .choice-menu {
      width: max(100%, 168px);
      min-width: 168px;
    }

    .details.library-editor.library-side-panel .account-info-section {
      transition:
        border-color 160ms ease,
        background-color 160ms ease;
    }

    .details.library-editor.library-side-panel .account-info-section:hover {
      border-color: color-mix(in srgb, var(--accent) 42%, #475569);
    }

    .details.library-editor.library-side-panel .section-manage-button {
      min-height: 34px;
      padding-inline: 12px;
      border-radius: 999px;
      border: 1px solid color-mix(in srgb, var(--accent) 38%, #475569);
      background: color-mix(in srgb, var(--accent) 14%, #0f172a);
      color: #dbeafe;
      font-size: 0.7rem;
      font-weight: 750;
    }

    .details.library-editor.library-side-panel .panel-edit-cancel,
    .details.library-editor.library-side-panel .panel-edit-save {
      min-height: 34px;
      border-radius: 9px;
      font-size: 0.74rem;
    }

    .details.library-editor.library-side-panel .panel-edit-save {
      border-color: color-mix(in srgb, var(--accent) 55%, #334155);
      background: color-mix(in srgb, var(--accent) 28%, #0f172a);
      color: #eff6ff;
    }

    .details.library-editor.library-side-panel .account-label-hint {
      color: #64748b;
    }

    .details.library-editor.library-side-panel .account-meta-row .active-status,
    .details.library-editor.library-side-panel .account-meta-row .account-status-text.active-status {
      background: transparent;
      color: #4ade80;
      box-shadow: none;
      padding: 0;
    }

    @media (max-width: 390px) {
      .details.library-editor.library-side-panel .account-meta-row {
        grid-template-columns: minmax(0, 1fr);
        gap: 7px;
      }

      .details.library-editor.library-side-panel .account-meta-trailing {
        justify-content: flex-start;
      }
    }
  

    .sidebar,
    .details,
    .add-card {
      border: 1px solid rgba(226, 232, 240, 0.9);
      border-radius: 28px;
      background: rgba(255, 255, 255, 0.82);
      box-shadow: 0 18px 60px rgba(15, 23, 42, 0.08);
    }

    .auth-card,
    .hero,
    .sidebar,
    .details,
    .add-card {
      backdrop-filter: blur(18px);
      transition:
        background 240ms ease,
        border-color 240ms ease,
        box-shadow 240ms ease,
        transform 220ms ease;
    }

    .auth-card,
    .sidebar,
    .details,
    .add-card {
      border-color: var(--border);
      background: var(--panel);
      box-shadow: var(--shadow);
    }

    .details,
    .add-card,
    .sidebar {
      min-width: 0;
    }

    :root[data-theme="dark"] .auth-card,
    :root[data-theme="dark"] .sidebar,
    :root[data-theme="dark"] .details,
    :root[data-theme="dark"] .add-card {
      border-color: rgba(255, 255, 255, 0.08);
      background:
        linear-gradient(rgba(255, 255, 255, 0.018) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.014) 1px, transparent 1px),
        var(--panel);
      background-size: 16px 16px, 16px 16px, auto;
      box-shadow:
        0 24px 70px rgba(0, 0, 0, 0.46),
        inset 0 1px 0 rgba(255, 255, 255, 0.045);
    }

    .vault-panel-slot .library-side-panel {
      width: 100%;
      min-width: 0;
      flex: 1 1 auto;
      height: 100%;
      max-height: none;
      border-radius: 24px;
      opacity: 1;
      transform: none;
      transition: none;
      will-change: auto;
    }

    .vault-panel-slot.open .library-side-panel {
      opacity: 1;
      transform: none;
    }

    @media (max-width: 760px) {
      .vault-panel-slot,
      .vault-panel-slot.open {
        width: min(420px, calc(100vw - 20px));
      }

      .vault-panel-slot .library-side-panel {
        width: 100%;
        min-width: 0;
        flex-basis: auto;
      }
    }

    .account-label-hint,
    .tag-input-hint {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-top: 6px;
      color: color-mix(in srgb, var(--text) 58%, transparent);
      font-size: 0.72rem;
      line-height: 1.35;
    }

    .library-editor.library-side-panel,
    .library-add-panel.library-side-panel {
      animation: none;
    }

    .library-side-panel,
    .add-card.library-add-panel,
    .library-add-panel,
    .details.library-editor.library-side-panel {
      position: relative;
      top: auto;
      z-index: 5;
      display: flex;
      width: 100%;
      height: calc(100dvh - 24px);
      max-height: calc(100dvh - 24px);
      margin: 0;
      flex-direction: column;
      align-self: stretch;
      overflow: hidden;
      padding: 14px 12px;
      border: 1px solid color-mix(in srgb, var(--border) 88%, #d8cbb8 12%);
      border-radius: 24px;
      background: #f3ebe0;
      box-shadow: 0 12px 28px color-mix(in srgb, var(--page) 55%, transparent);
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
      contain: paint;
      overscroll-behavior: contain;
      scrollbar-color: color-mix(in srgb, var(--accent) 38%, transparent) transparent;
      scrollbar-width: thin;
    }

    /* Detail panel: no outer padding so the header can sit edge-to-edge. */
    .details.library-editor.library-side-panel {
      padding: 0;
    }

    :root[data-theme="dark"] .library-side-panel,
    :root[data-theme="dark"] .add-card.library-add-panel,
    :root[data-theme="dark"] .library-add-panel {
      border-color: color-mix(in srgb, var(--border) 90%, #3a342c 10%);
      background: #171512;
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.34);
    }

    .details.library-editor.library-side-panel .account-edit-actions .field-copy-button {
      width: 34px;
      height: 34px;
      min-width: 34px;
      min-height: 34px;
      border-radius: 9px;
    }

    .details.library-editor.library-side-panel .temp-mail-helper {
      margin-top: 6px;
    }

    .hero,
    .sidebar,
    .vault-sidebar,
    .details,
    .add-card,
    .library-toolbar,
    .account-settings-page {
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }

    .library-add-panel:not(.library-side-panel),
    .library-editor:not(.library-side-panel) {
      background: var(--panel);
      background-image: none;
      box-shadow: 0 12px 34px color-mix(in srgb, var(--page) 46%, transparent);
      text-rendering: auto;
    }

    :root[data-theme="dark"] .library-add-panel:not(.library-side-panel),
    :root[data-theme="dark"] .library-editor:not(.library-side-panel) {
      background: var(--panel);
      background-image: none;
    }

    .details.library-editor.library-side-panel .tag-input {
      border-color: color-mix(in srgb, #334155 80%, transparent);
      background: color-mix(in srgb, #0b1220 88%, #1e293b 12%);
    }

    .details.library-editor.library-side-panel .tag-input-hint,
    .details.library-editor.library-side-panel .account-label-hint {
      color: #64748b;
    }

    .details.library-editor.library-side-panel .account-meta-trailing,
    .details.library-editor.library-side-panel .account-edit-label,
    .details.library-editor.library-side-panel .temp-mail-open-copy small {
      color: var(--editor-muted, #94a3b8);
    }

    .details.library-editor.library-side-panel .account-edit-inline-actions button,
    .details.library-editor.library-side-panel .account-edit-inline-actions .field-copy-button {
      width: 30px;
      min-width: 30px;
      height: 30px;
      min-height: 30px;
      border-radius: 8px;
    }

    .details.library-editor.library-side-panel .account-edit-control,
    .details.library-editor.library-side-panel .account-edit-control .choice-select,
    .details.library-editor.library-side-panel .account-edit-control .account-edit-input-wrap {
      width: 100%;
      min-width: 0;
    }

    .details.library-editor.library-side-panel .account-edit-actions button,
    .details.library-editor.library-side-panel .field-copy-button {
      width: 38px;
      min-width: 38px;
      height: 38px;
      padding: 0;
      border-radius: 10px;
    }

    .details.library-editor.library-side-panel .editor-password-field .account-edit-input-wrap {
      position: relative;
      width: 100%;
    }

    .details.library-editor.library-side-panel .editor-password-field .account-edit-input-wrap input {
      width: 100%;
      padding-right: 76px;
    }

    .details.library-editor.library-side-panel .temp-mail-open-button {
      display: grid;
      width: 100%;
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: center;
      gap: 12px;
      min-height: 52px;
      border: 1px solid color-mix(in srgb, var(--accent) 42%, #334155);
      border-radius: 12px;
      padding: 10px 12px;
      background:
        linear-gradient(135deg, color-mix(in srgb, var(--accent) 22%, #0f172a), color-mix(in srgb, #0f172a 88%, #1d4ed8 12%));
      color: #eff6ff;
      text-align: left;
      cursor: pointer;
      box-shadow:
        0 8px 18px color-mix(in srgb, var(--accent) 14%, transparent),
        inset 0 1px 0 color-mix(in srgb, white 8%, transparent);
      transition:
        border-color 160ms ease,
        background-color 160ms ease,
        transform 160ms ease,
        box-shadow 160ms ease;
    }

    .details.library-editor.library-side-panel .temp-mail-open-button:hover,
    .details.library-editor.library-side-panel .temp-mail-open-button:focus-visible {
      border-color: color-mix(in srgb, var(--accent) 68%, #64748b);
      background:
        linear-gradient(135deg, color-mix(in srgb, var(--accent) 32%, #0f172a), color-mix(in srgb, #0f172a 78%, #2563eb 22%));
      box-shadow:
        0 10px 22px color-mix(in srgb, var(--accent) 20%, transparent),
        inset 0 1px 0 color-mix(in srgb, white 10%, transparent);
      outline: none;
      transform: translateY(-1px);
    }

    .details.library-editor.library-side-panel .temp-mail-open-icon {
      display: inline-grid;
      place-items: center;
      width: 32px;
      height: 32px;
      border-radius: 9px;
      background: color-mix(in srgb, var(--accent) 24%, #0b1220);
      color: #dbeafe;
    }

    .details.library-editor.library-side-panel .temp-mail-open-copy {
      display: grid;
      gap: 2px;
      min-width: 0;
    }

    .details.library-editor.library-side-panel .temp-mail-open-copy strong {
      font-size: 0.8rem;
      font-weight: 800;
      letter-spacing: -0.01em;
    }

    .details.library-editor.library-side-panel .temp-mail-open-copy small {
      color: color-mix(in srgb, #bfdbfe 78%, #94a3b8);
      font-size: 0.66rem;
      font-weight: 600;
    }

    .details.library-editor.library-side-panel .temp-mail-open-arrow {
      color: #bfdbfe;
      opacity: 0.9;
    }

    @media (max-width: 520px) {
      .library-toolbar {
        gap: 8px;
      }

      .library-search {
        min-height: 48px;
        border-radius: 14px;
        padding: 0 10px 0 12px;
      }

      .library-search input {
        min-height: 46px;
        font-size: 0.86rem;
      }

      .library-search-shortcut {
        display: none;
      }

      .library-toolbar .library-add-button {
        width: 48px;
        min-width: 48px;
        min-height: 48px;
        border-radius: 14px;
        padding: 0;
      }

      .library-toolbar .library-add-button span {
        display: none;
      }

      .details.library-editor.library-side-panel > .panel-header {
        padding: 10px 12px;
      }

      .details.library-editor.library-side-panel .account-hero {
        grid-template-columns: 48px minmax(0, 1fr);
        gap: 8px;
      }

      .details.library-editor.library-side-panel .account-hero-icon {
        width: 48px;
        height: 48px;
        min-width: 48px;
        max-width: 48px;
        min-height: 48px;
        max-height: 48px;
        border-radius: 13px;
      }

      .details.library-editor.library-side-panel .panel-scroll {
        padding: 10px 10px 22px;
      }

      .details.library-editor.library-side-panel .account-edit-view > .account-edit-section {
        padding: 12px;
        border-radius: 14px;
      }
    }
  
  }
</style>
