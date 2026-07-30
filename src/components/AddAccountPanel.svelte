<script>
  import {
    IconAt,
    IconCheck,
    IconChevronDown,
    IconSearch,
    IconSparkles,
    IconX
  } from '@tabler/icons-svelte';
  import ChoiceSelect from '../ChoiceSelect.svelte';
  import PasswordInput from './ui/PasswordInput.svelte';
  import TempMailHelper from './TempMailHelper.svelte';
  import {
    categoryOptions,
    defaultGameIcon,
    formatGameSuggestionName,
    isFortniteName,
    linkedAccountTypeOptions,
    platformBrandColor,
    quickLinkTypeOptions,
    statusOptions
  } from '../app/catalog.js';
  import { generateVaultEmail } from '../app/credentials.js';

  export let addPanelElement = undefined;
  export let addAccountMode = 'simple';
  export let form;
  export let platformQuery = '';
  export let gamePickerOpen = false;
  export let platformSuggestIndex = 0;
  export let platformFieldError = '';
  export let platformPreview = { name: '', logoUrl: '' };
  export let platformMatches = [];
  export let platformMenuCaption = '';
  export let showFormPassword = false;
  export let accountCredentialError = '';
  export let formSections = { linked: false, links: false, recovery: false };
  export let accountCreateBusy = false;
  export let vaultUsername = '';
  export let mailCredentials = { username: '', authHash: '' };

  let tempMailOpen = false;
  let tempInboxOpen = false;

  export let closeAddAccountPanel = () => {};
  export let setAddAccountMode = () => {};
  export let platformInitial = () => '';
  export let hideBrokenPlatformLogo = () => {};
  export let openPlatformPicker = () => {};
  export let onPlatformQueryInput = () => {};
  export let onPlatformQueryKeydown = () => {};
  export let onPlatformQueryBlur = () => {};
  export let clearPlatformSelection = () => {};
  export let choosePlatformSuggestion = () => {};
  export let platformSuggestionDescription = () => '';
  export let updateFormStatus = () => {};
  export let toggleFormSection = () => {};
  export let formSectionActionLabel = () => '';
  export let removeLinkedFromForm = () => {};
  export let addLinkedToForm = () => {};
  export let removeLinkFromForm = () => {};
  export let addLinkToForm = () => {};
  export let addAccount = () => {};
</script>

<div
  bind:this={addPanelElement}
  class="add-card library-add-panel library-side-panel"
  id="add-entry"
  role="region"
  aria-labelledby="add-account-title"
>
  <header class="add-panel-header">
    <div>
      <p class="eyebrow">Add account</p>
      <h2 id="add-account-title">New entry</h2>
    </div>
    <button class="drawer-close" type="button" aria-label="Close add account" on:click={closeAddAccountPanel}>
      <span aria-hidden="true">&times;</span>
    </button>
  </header>

  <div class="add-panel-body">
  <div class="add-panel-form">
  <div class="add-account-mode-toggle" role="group" aria-label="Account form detail level">
    <button
      type="button"
      class:active={addAccountMode === 'simple'}
      aria-pressed={addAccountMode === 'simple'}
      on:click={() => setAddAccountMode('simple')}
    >
      Simple
    </button>
    <button
      type="button"
      class:active={addAccountMode === 'advanced'}
      aria-pressed={addAccountMode === 'advanced'}
      on:click={() => setAddAccountMode('advanced')}
    >
      Advanced
    </button>
  </div>

  <div class="platform-field-group">
    <label class="platform-field">
      <span class="platform-field-heading">
        <span>Game or platform</span>
        <span class="platform-field-hint"><IconSparkles size={12} stroke={2} /> Smart autofill</span>
      </span>
      <div
        class="platform-picker"
        class:open={gamePickerOpen}
        class:has-value={Boolean(platformQuery.trim())}
        class:has-error={Boolean(platformFieldError)}
      >
        <div class="platform-trigger platform-search">
          <span class="platform-leading" aria-hidden="true">
            {#if platformPreview.name}
              <span class="platform-logo" style={`--platform-color: ${platformBrandColor(platformPreview.name)}`}>
                <span class="platform-logo-fallback" hidden={Boolean(platformPreview.logoUrl)}>
                  {platformInitial(platformPreview.name)}
                </span>
                {#if platformPreview.logoUrl}
                  <img src={platformPreview.logoUrl} alt="" on:error={hideBrokenPlatformLogo} />
                {/if}
              </span>
            {:else}
              <span class="platform-search-icon">
                <IconSearch size={16} stroke={2} />
              </span>
            {/if}
          </span>
          <input
            class="platform-search-input"
            bind:value={platformQuery}
            placeholder="Search games and platforms"
            autocomplete="off"
            spellcheck="false"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={gamePickerOpen}
            aria-controls="platform-suggestions"
            aria-activedescendant={gamePickerOpen && platformMatches[platformSuggestIndex]
              ? `platform-option-${platformSuggestIndex}`
              : undefined}
            on:focus={openPlatformPicker}
            on:input={onPlatformQueryInput}
            on:keydown={onPlatformQueryKeydown}
            on:blur={onPlatformQueryBlur}
          />
          {#if platformQuery.trim()}
            <button
              class="platform-clear"
              type="button"
              aria-label="Clear platform"
              title="Clear"
              on:mousedown|preventDefault={() => clearPlatformSelection()}
            >
              <IconX size={14} stroke={2.2} />
            </button>
          {:else}
            <IconChevronDown class="platform-chevron" size={16} stroke={2.1} aria-hidden="true" />
          {/if}
        </div>

        {#if gamePickerOpen}
          <div id="platform-suggestions" class="platform-menu" role="listbox">
            <p class="platform-menu-caption">{platformMenuCaption}</p>
            {#each platformMatches as suggestion, index}
              <button
                id={`platform-option-${index}`}
                class:selected={index === platformSuggestIndex}
                class="platform-option"
                type="button"
                role="option"
                aria-selected={index === platformSuggestIndex}
                on:mousedown|preventDefault={() => choosePlatformSuggestion(suggestion)}
              >
                <span class="platform-logo" style={`--platform-color: ${platformBrandColor(suggestion.name)}`}>
                  <span class="platform-logo-fallback" aria-hidden="true" hidden={Boolean(suggestion.logoUrl)}>
                    {platformInitial(suggestion.name)}
                  </span>
                  {#if suggestion.logoUrl}
                    <img src={suggestion.logoUrl} alt="" on:error={hideBrokenPlatformLogo} />
                  {/if}
                </span>
                <span class="platform-option-copy">
                  <strong>{suggestion.name}</strong>
                  <small>{platformSuggestionDescription(suggestion)}</small>
                </span>
                <span class="platform-option-check" aria-hidden="true">
                  {#if index === platformSuggestIndex}<IconCheck size={15} stroke={2.3} />{/if}
                </span>
              </button>
            {:else}
              <button
                class="platform-option platform-option-custom"
                type="button"
                role="option"
                aria-selected="false"
                on:mousedown|preventDefault={() =>
                  choosePlatformSuggestion({
                    name: formatGameSuggestionName(platformQuery),
                    logoUrl: defaultGameIcon(platformQuery)
                  })}
              >
                <span class="platform-search-icon" aria-hidden="true">
                  <IconSparkles size={15} stroke={2} />
                </span>
                <span class="platform-option-copy">
                  <strong>Use “{formatGameSuggestionName(platformQuery) || platformQuery}”</strong>
                  <small>Save as a custom platform</small>
                </span>
              </button>
            {/each}
            {#if platformQuery.trim() && platformMatches.length > 0 && !platformMatches.some((item) => item.name.toLowerCase() === platformQuery.trim().toLowerCase())}
              <button
                class="platform-option platform-option-custom"
                type="button"
                role="option"
                aria-selected="false"
                on:mousedown|preventDefault={() =>
                  choosePlatformSuggestion({
                    name: formatGameSuggestionName(platformQuery),
                    logoUrl: defaultGameIcon(platformQuery)
                  })}
              >
                <span class="platform-search-icon" aria-hidden="true">
                  <IconSparkles size={15} stroke={2} />
                </span>
                <span class="platform-option-copy">
                  <strong>Use “{formatGameSuggestionName(platformQuery)}”</strong>
                  <small>Keep your custom spelling</small>
                </span>
              </button>
            {/if}
          </div>
        {/if}
      </div>
      {#if platformFieldError}
        <span class="platform-field-error" role="alert">{platformFieldError}</span>
      {/if}
    </label>
  </div>

  <label class="category-field add-panel-field-half">
    Category
    <ChoiceSelect
      id="new-account-category"
      value={form.category}
      options={categoryOptions}
      ariaLabel="Choose an account category"
      variant="category"
      onChange={(category) => (form = { ...form, category })}
    />
  </label>

  <label class="compact-form-field status-field add-panel-field-half">
    Account status
    <ChoiceSelect
      id="new-account-status"
      value={form.status}
      options={statusOptions}
      ariaLabel="Choose account status"
      compact={true}
      onChange={updateFormStatus}
    />
  </label>

  <label class="account-id-field add-panel-field-half optional-field">
    <span class="field-label-row">
      <span>Username / ID</span>
      <small>(optional)</small>
    </span>
    <input bind:value={form.username} placeholder="Username or ID" />
  </label>

  <div class="add-panel-credentials-row">
    <div class="email-field-block required-field">
      <label class="email-field">
        <span class="field-label-row">
          <span>Email</span>
          <small>(required)</small>
        </span>
        <div class="add-email-wrap">
          <input
            bind:value={form.loginEmail}
            type="email"
            required
            autocomplete="username"
            placeholder="account@gmail.com"
            on:input={() => (accountCredentialError = '')}
          />
          <button
            class="field-generate-button"
            type="button"
            aria-label="Generate email from vault username"
            title="Generate email from vault username"
            disabled={!vaultUsername}
            on:click={() => {
              form = { ...form, loginEmail: generateVaultEmail(vaultUsername) };
              accountCredentialError = '';
            }}
          >
            <IconAt size={16} stroke={1.9} aria-hidden="true" />
          </button>
        </div>
      </label>
      {#if !tempMailOpen}
        <button
          class="temp-mail-toggle"
          type="button"
          on:click={() => {
            tempMailOpen = true;
            accountCredentialError = '';
          }}
        >
          Use temp mail
        </button>
      {/if}
      <TempMailHelper
        open={tempMailOpen}
        credentials={mailCredentials}
        onAddress={(address) => {
          form = { ...form, loginEmail: address };
          accountCredentialError = '';
        }}
        onClose={() => {
          tempMailOpen = false;
        }}
      />
    </div>

    <label class="compact-form-field password-field required-field">
      <span class="field-label-row">
        <span>Password</span>
        <small>(required)</small>
      </span>
      <div class="password-row add-password-row">
        <PasswordInput
          value={form.password}
          required
          autocomplete="new-password"
          placeholder="Password"
          enableGenerate={true}
          toggleDisabled={!form.password}
          onGenerate={(password) => {
            form = { ...form, password };
            showFormPassword = true;
            accountCredentialError = '';
          }}
          on:input={(event) => {
            form = { ...form, password: event.currentTarget.value };
            accountCredentialError = '';
          }}
        />
      </div>
    </label>
  </div>
  {#if accountCredentialError}
    <p class="account-credential-error" role="alert">{accountCredentialError}</p>
  {/if}

  {#if addAccountMode === 'advanced'}
    <section class="add-panel-section temp-mail-advanced-section">
      <button
        class="section-toggle compact-toggle"
        type="button"
        on:click={() => {
          tempInboxOpen = !tempInboxOpen;
          if (tempInboxOpen) tempMailOpen = false;
        }}
      >
        <div>
          <p class="eyebrow">Temp mail</p>
          <h3>Full inbox & saved addresses</h3>
        </div>
        <span>{tempInboxOpen ? 'Hide' : 'Open'}</span>
      </button>
      <TempMailHelper
        mode="inbox"
        open={tempInboxOpen}
        credentials={mailCredentials}
        preferredAddress={form.loginEmail}
        onAddress={(address) => {
          form = { ...form, loginEmail: address };
          accountCredentialError = '';
        }}
        onClose={() => {
          tempInboxOpen = false;
        }}
      />
    </section>

    <label class="description-field optional-field">
      <span class="field-label-row">
        <span>Label / description</span>
        <small>(optional)</small>
      </span>
      <input bind:value={form.service} placeholder="Main, alt, ranked..." />
    </label>

    {#if form.status === 'Expired'}
      <label class="add-panel-field-half">
        Expiry date
        <input bind:value={form.expiresAt} type="date" />
      </label>
    {/if}

    <section class="mini-linked add-panel-section">
      <button class="section-toggle compact-toggle" type="button" on:click={() => toggleFormSection('linked')}>
        <div>
          <p class="eyebrow">Linked</p>
          <h3>Discord, Xbox, Gmail…</h3>
        </div>
        <span>{formSectionActionLabel('linked')}</span>
      </button>

      {#if formSections.linked}
        <div class="linked-list compact">
          {#each form.linkedAccounts as linked}
            <div class="linked-pill">
              <span>{linked.type}: {linked.label || linked.value}</span>
              <button type="button" on:click={() => removeLinkedFromForm(linked.id)}>×</button>
            </div>
          {/each}
        </div>

        <div class="linked-form linked-account-form">
          <label class="linked-form-field linked-type-field">
            <span>Account type</span>
            <ChoiceSelect
              id="new-linked-account-type"
              value={form.newLinkedType}
              options={linkedAccountTypeOptions}
              ariaLabel="Choose linked account type"
              compact={true}
              narrow={true}
              onChange={(newLinkedType) => (form = { ...form, newLinkedType })}
            />
          </label>
          <label class="linked-form-field">
            <span>Label <small class="field-hint-optional">(optional)</small></span>
            <input bind:value={form.newLinkedLabel} placeholder="Personal Gmail" />
          </label>
          <label class="linked-form-field required-field">
            <span class="field-label-row">
              <span>Login or account ID</span>
              <small>(required)</small>
            </span>
            <input required bind:value={form.newLinkedValue} placeholder="Email, username, gamertag, or ID" />
          </label>
          <button class="ghost compact-submit-button" type="button" on:click={addLinkedToForm}>Add linked account</button>
        </div>
      {/if}
    </section>

    <section class="mini-linked add-panel-section">
      <button class="section-toggle compact-toggle" type="button" on:click={() => toggleFormSection('links')}>
        <div>
          <p class="eyebrow">Links</p>
          <h3>Trackers & URLs</h3>
        </div>
        <span>{formSectionActionLabel('links')}</span>
      </button>

      {#if formSections.links}
        <div class="linked-list compact">
          {#each form.links as link}
            <div class="linked-pill">
              <span>{link.label}: {link.url}</span>
              <button type="button" on:click={() => removeLinkFromForm(link.id)}>×</button>
            </div>
          {/each}
        </div>

        <div
          class="linked-form quick-link-form"
          class:single-link-form={!isFortniteName(form.gameChoice === 'Other / Custom' ? form.customGameName : form.gameChoice)}
        >
          {#if isFortniteName(form.gameChoice === 'Other / Custom' ? form.customGameName : form.gameChoice)}
            <label class="linked-form-field quick-link-type-field">
              <span>Link type</span>
              <ChoiceSelect
                id="new-quick-link-type"
                value={form.newLinkType}
                options={quickLinkTypeOptions}
                ariaLabel="Choose quick link type"
                compact={true}
                onChange={(newLinkType) => (form = { ...form, newLinkType })}
              />
            </label>
          {/if}

          {#if form.newLinkType === 'Fortnite Tracker' && isFortniteName(form.gameChoice === 'Other / Custom' ? form.customGameName : form.gameChoice)}
            <p class="quick-link-helper">This will open the Fortnite Tracker page for this username.</p>
          {:else}
            <label class="linked-form-field">
              <span>Link name <small class="field-hint-optional">(optional)</small></span>
              <input bind:value={form.newLinkLabel} placeholder="Tracker or profile page" />
            </label>
            <label class="linked-form-field required-field">
              <span class="field-label-row">
                <span>Website address</span>
                <small>(required)</small>
              </span>
              <input required bind:value={form.newLinkUrl} placeholder="https://example.com/account" />
            </label>
          {/if}

          <button class="ghost compact-submit-button" type="button" on:click={addLinkToForm}>Add link</button>
        </div>
      {/if}
    </section>

    <section class="mini-linked add-panel-section">
      <button class="section-toggle compact-toggle" type="button" on:click={() => toggleFormSection('recovery')}>
        <div>
          <p class="eyebrow">Recovery</p>
          <h3>2FA & backup reminders</h3>
        </div>
        <span>{formSectionActionLabel('recovery')}</span>
      </button>

      {#if formSections.recovery}
        <label>
          Recovery info
          <input bind:value={form.recovery} placeholder="2FA app, backup codes, recovery email..." />
        </label>
      {/if}
    </section>

    <section class="mini-linked add-panel-section notes-card">
      <label>
        Notes
        <textarea bind:value={form.notes} rows="3" placeholder="Anything else to remember"></textarea>
      </label>
    </section>
  {/if}
  </div>
  </div>

  <footer class="add-panel-footer">
    <p class="security-note">Encrypted and synced to your cloud vault.</p>
    <button class="primary" type="button" on:click={addAccount} disabled={accountCreateBusy}>
      {accountCreateBusy ? 'Saving securely...' : 'Save account'}
    </button>
  </footer>
</div>
