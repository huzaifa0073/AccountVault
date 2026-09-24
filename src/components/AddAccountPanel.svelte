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
  import TagInput from './ui/TagInput.svelte';
  import TempMailHelper from './TempMailHelper.svelte';
  import {
    categoryOptions,
    defaultGameIcon,
    formatGameSuggestionName,
    isFortniteName,
    isFullBleedLogo,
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
  export let billingPlan = 'free';
  export let onUpgrade = () => {};

  let tempMailOpen = false;
  $: canCreateTempMail = billingPlan === 'premium' || billingPlan === 'pro';

  export let closeAddAccountPanel = () => {};
  export let onOpenTempMail = (_address = '') => {};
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
              {@const fullBleed = isFullBleedLogo(platformPreview.logoUrl, platformPreview.name)}
              <span class="platform-logo" class:full-bleed-logo={fullBleed} style={`--platform-color: ${platformBrandColor(platformPreview.name)}`}>
                <span class="platform-logo-fallback" hidden={Boolean(platformPreview.logoUrl)}>
                  {platformInitial(platformPreview.name)}
                </span>
                {#if platformPreview.logoUrl}
                  <img src={platformPreview.logoUrl} class:full-bleed-img={fullBleed} alt="" on:error={hideBrokenPlatformLogo} />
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
                {@const fullBleed = isFullBleedLogo(suggestion.logoUrl, suggestion.name)}
                <span class="platform-logo" class:full-bleed-logo={fullBleed} style={`--platform-color: ${platformBrandColor(suggestion.name)}`}>
                  <span class="platform-logo-fallback" aria-hidden="true" hidden={Boolean(suggestion.logoUrl)}>
                    {platformInitial(suggestion.name)}
                  </span>
                  {#if suggestion.logoUrl}
                    <img src={suggestion.logoUrl} class:full-bleed-img={fullBleed} alt="" on:error={hideBrokenPlatformLogo} />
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
    <input bind:value={form.username} placeholder="Username, gamer tag, handle, or account ID" />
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
            if (!canCreateTempMail) {
              onUpgrade();
              return;
            }
            tempMailOpen = true;
            accountCredentialError = '';
          }}
        >
          {canCreateTempMail ? 'Use temp mail' : 'Upgrade for temp mail'}
        </button>
      {/if}
      <TempMailHelper
        open={tempMailOpen}
        credentials={mailCredentials}
        canCreate={canCreateTempMail}
        onPremiumRequired={onUpgrade}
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
      <div class="temp-mail-page-launch">
        <div>
          <p class="eyebrow">Temp mail</p>
          <h3>Full inbox & saved addresses</h3>
          <p>Open the dedicated mailbox to browse all addresses and verification emails.</p>
        </div>
        <button
          class="ghost"
          type="button"
          on:click={() => onOpenTempMail(form.loginEmail)}
        >
          Open mailbox
        </button>
      </div>
    </section>

    <div class="description-field optional-field">
      <span class="field-label-row">
        <span>Labels / tags</span>
        <small>(optional)</small>
      </span>
      <TagInput
        value={form.service}
        placeholder="main, alt, ranked"
        onChange={(tags) => {
          form.service = tags;
        }}
      />
    </div>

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

<style>
  :global {
    .sidebar,
    .add-card {
      padding: 20px;
    }

    .platform-picker {
      position: relative;
      z-index: auto;
    }

    .platform-picker.open {
      z-index: var(--layer-popover);
    }

    .platform-field-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .platform-field-hint {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      border: 1px solid color-mix(in srgb, var(--accent) 18%, var(--border));
      border-radius: 999px;
      padding: 3px 7px;
      background: color-mix(in srgb, var(--accent-soft) 34%, transparent);
      color: var(--muted);
      font-size: 0.64rem;
      font-weight: 750;
      letter-spacing: 0.02em;
      white-space: nowrap;
    }

    .platform-field-error {
      color: #f87171;
      font-size: 0.72rem;
      font-weight: 700;
    }

    .platform-trigger,
    .platform-option {
      display: grid;
      width: 100%;
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: center;
      gap: 10px;
      border: 1px solid var(--border);
      color: var(--text);
      text-align: left;
    }

    .platform-trigger {
      min-height: 48px;
      border-radius: 15px;
      padding: 8px 11px;
      background:
        linear-gradient(135deg, color-mix(in srgb, var(--panel-strong) 96%, var(--accent) 4%), var(--panel-strong));
      box-shadow:
        inset 0 1px 0 color-mix(in srgb, white 5%, transparent),
        0 1px 0 color-mix(in srgb, var(--page) 35%, transparent);
      transition:
        border-color 180ms ease,
        box-shadow 220ms ease,
        background 180ms ease;
    }

    .platform-trigger.platform-search {
      cursor: text;
    }

    .platform-picker.has-error .platform-trigger {
      border-color: color-mix(in srgb, #f87171 55%, var(--border));
    }

    .platform-leading {
      display: grid;
      place-items: center;
    }

    .platform-search-icon {
      display: grid;
      width: 30px;
      height: 30px;
      place-items: center;
      border-radius: 10px;
      border: 1px solid color-mix(in srgb, var(--border) 88%, transparent);
      background:
        linear-gradient(145deg, color-mix(in srgb, var(--panel) 68%, white 3%), color-mix(in srgb, var(--panel) 90%, transparent));
      color: var(--muted);
      transition:
        color 180ms ease,
        border-color 180ms ease,
        background 180ms ease,
        transform 220ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    .library-add-panel .platform-search .platform-search-input {
      height: auto;
      min-height: 0;
      width: 100%;
      min-width: 0;
      border: 0;
      border-radius: 0;
      padding: 0;
      outline: 0;
      background: transparent;
      box-shadow: none;
      color: var(--text);
      font-size: 0.9rem;
      font-weight: 750;
      letter-spacing: -0.01em;
      line-height: 1.35;
      transform: none;
    }

    .library-add-panel .platform-search .platform-search-input:hover,
    .library-add-panel .platform-search .platform-search-input:focus,
    .library-add-panel .platform-search .platform-search-input:not(:placeholder-shown) {
      border: 0;
      outline: none;
      background: transparent;
      box-shadow: none;
      transform: none;
    }

    .platform-search-input::placeholder {
      color: color-mix(in srgb, var(--muted) 76%, transparent);
      font-weight: 580;
    }

    .platform-clear {
      display: grid;
      width: 26px;
      height: 26px;
      flex: 0 0 auto;
      place-items: center;
      border: 0;
      border-radius: 999px;
      background: color-mix(in srgb, var(--panel) 72%, transparent);
      color: var(--muted);
      cursor: pointer;
      transition:
        color 160ms ease,
        background 160ms ease,
        transform 180ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    .platform-clear:hover {
      color: var(--text);
      background: color-mix(in srgb, var(--accent-soft) 70%, transparent);
      transform: rotate(8deg) scale(1.04);
    }

    .platform-trigger:hover,
    .platform-picker.open .platform-trigger {
      border-color: color-mix(in srgb, var(--accent) 58%, var(--border));
      box-shadow:
        0 0 0 3px color-mix(in srgb, var(--accent) 11%, transparent),
        0 12px 28px color-mix(in srgb, var(--accent) 10%, transparent),
        inset 0 1px 0 color-mix(in srgb, white 7%, transparent);
    }

    .platform-picker.open .platform-search-icon {
      border-color: color-mix(in srgb, var(--accent) 36%, var(--border));
      background: color-mix(in srgb, var(--accent-soft) 60%, var(--panel));
      color: var(--accent);
      transform: scale(1.04);
    }

    .platform-logo {
      display: grid;
      width: 28px;
      height: 28px;
      place-items: center;
      overflow: hidden;
      border-radius: 9px;
      border: 1px solid var(--brand-icon-edge);
      background: var(--brand-icon-surface);
      color: var(--platform-color, var(--accent));
      font-size: 0.82rem;
      font-weight: 950;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.74),
        0 5px 12px var(--brand-icon-shadow);
      transition:
        transform 220ms cubic-bezier(0.16, 1, 0.3, 1),
        box-shadow 180ms ease;
    }

    .platform-picker.open .platform-leading .platform-logo {
      transform: scale(1.04);
      box-shadow: 0 8px 18px color-mix(in srgb, var(--platform-color, var(--accent)) 22%, transparent);
    }

    .platform-logo-fallback,
    .platform-logo img {
      grid-area: 1 / 1;
    }

    .platform-logo-fallback {
      display: grid;
      width: 100%;
      height: 100%;
      place-items: center;
    }

    .platform-logo-fallback[hidden] {
      display: none;
    }

    .platform-logo img {
      position: relative;
      z-index: 1;
      display: block;
      width: auto;
      height: auto;
      max-width: 76%;
      max-height: 76%;
      object-fit: contain;
      filter:
        drop-shadow(0 1px 1px rgba(255, 255, 255, 0.76))
        drop-shadow(0 0 1.2px rgba(9, 20, 38, 0.7));
    }

    .platform-logo.full-bleed-logo {
      background: #2b72e6 !important;
      padding: 0 !important;
    }

    .platform-logo img.full-bleed-img {
      max-width: 100% !important;
      max-height: 100% !important;
      width: 100% !important;
      height: 100% !important;
      object-fit: cover !important;
      filter: none !important;
    }

    .platform-chevron {
      justify-self: end;
      color: var(--muted);
      transform-origin: 50% 50%;
      transition:
        color 160ms ease,
        transform 220ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    .platform-picker.open .platform-chevron {
      color: var(--accent);
      transform: rotate(180deg);
    }

    .platform-menu {
      position: absolute;
      top: calc(100% + 8px);
      left: 0;
      right: 0;
      z-index: 1;
      display: grid;
      max-height: 300px;
      gap: 3px;
      overflow: auto;
      border: 1px solid color-mix(in srgb, var(--accent) 26%, var(--border));
      border-radius: 16px;
      padding: 7px;
      background:
        linear-gradient(155deg, color-mix(in srgb, var(--brand-icon-surface) 12%, var(--panel-strong)), var(--panel-strong));
      box-shadow:
        0 22px 50px color-mix(in srgb, var(--page) 58%, transparent),
        inset 0 1px 0 color-mix(in srgb, white 14%, transparent);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
      overscroll-behavior: contain;
      animation: platform-menu-in 190ms cubic-bezier(0.16, 1, 0.3, 1) both;
    }

    .platform-menu-caption {
      margin: 0;
      padding: 4px 8px 6px;
      color: var(--muted);
      font-size: 0.66rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .platform-option {
      grid-template-columns: auto minmax(0, 1fr) 22px;
      border-radius: 12px;
      padding: 8px 10px;
      background: transparent;
      font-weight: 850;
      transition:
        background 160ms ease,
        border-color 160ms ease,
        box-shadow 180ms ease;
    }

    .platform-option-copy {
      display: grid;
      min-width: 0;
      gap: 1px;
    }

    .platform-option-copy strong {
      overflow: hidden;
      font-size: 0.86rem;
      font-weight: 800;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .platform-option-copy small {
      color: var(--muted);
      font-size: 0.66rem;
      font-weight: 650;
    }

    .platform-option-custom {
      margin-top: 2px;
      border-style: dashed;
    }

    .platform-option-check {
      display: grid;
      width: 22px;
      height: 22px;
      place-items: center;
      border-radius: 999px;
      color: var(--accent);
    }

    .platform-option:hover,
    .platform-option.selected {
      border-color: rgba(47, 140, 255, 0.45);
      background: var(--accent-soft);
      box-shadow: inset 3px 0 0 color-mix(in srgb, var(--accent) 72%, transparent);
    }

    .platform-option:hover .platform-logo,
    .platform-option.selected .platform-logo,
    .platform-option:hover .platform-search-icon {
      transform: scale(1.06);
    }

    @keyframes platform-menu-in {
      from {
        opacity: 0;
        transform: translateY(-6px) scale(0.985);
      }

      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    .custom-game-field {
      display: grid;
      gap: 5px;
    }

    .custom-game-autocomplete {
      position: relative;
      z-index: auto;
    }

    .custom-game-autocomplete.open {
      z-index: var(--layer-popover);
    }

    .custom-game-menu {
      position: absolute;
      top: calc(100% + 8px);
      left: 0;
      right: 0;
      z-index: 1;
      display: grid;
      gap: 4px;
      max-height: 240px;
      overflow: auto;
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 8px;
      background: var(--panel-strong);
      box-shadow: 0 14px 32px color-mix(in srgb, var(--page) 34%, transparent);
      overscroll-behavior: contain;
      animation: platform-menu-in 160ms ease both;
    }

    .custom-game-option {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      gap: 10px;
      width: 100%;
      border: 1px solid transparent;
      border-radius: 12px;
      padding: 8px 10px;
      background: transparent;
      color: var(--text);
      font-size: 0.88rem;
      font-weight: 750;
      text-align: left;
      cursor: pointer;
      transition:
        transform 150ms ease,
        background 150ms ease,
        border-color 150ms ease;
    }

    .custom-game-option:hover,
    .custom-game-option.selected {
      transform: translateX(3px);
      border-color: rgba(47, 140, 255, 0.45);
      background: var(--accent-soft);
    }

    .custom-game-option-logo,
    .custom-game-option-fallback {
      width: 24px;
      height: 24px;
      border-radius: 7px;
      object-fit: contain;
    }

    .custom-game-option-fallback {
      display: grid;
      place-items: center;
      background: color-mix(in srgb, var(--accent-soft) 80%, transparent);
      color: var(--accent);
      font-size: 0.72rem;
      font-weight: 850;
    }

    .section-toggle {
      display: flex;
      width: 100%;
      align-items: flex-start;
      justify-content: space-between;
      gap: 14px;
      border: 0;
      padding: 0;
      background: transparent;
      color: inherit;
      text-align: left;
    }

    .section-toggle span {
      flex: 0 0 auto;
      border-radius: 999px;
      padding: 8px 12px;
      background: #eff6ff;
      color: #1d4ed8;
      font-size: 0.78rem;
      font-weight: 900;
    }

    .section-toggle h3 {
      margin: 0;
      color: #111827;
    }

    .linked-list {
      display: grid;
      gap: 10px;
    }

    .linked-list.compact {
      gap: 8px;
    }

    .linked-form {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
    }

    .linked-pill {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      border-radius: 14px;
      padding: 9px 10px;
      background: #eff6ff;
      color: #1e40af;
      font-size: 0.85rem;
      font-weight: 750;
    }

    .linked-pill button {
      display: grid;
      width: 24px;
      height: 24px;
      place-content: center;
      border: 0;
      border-radius: 999px;
      background: white;
      color: #1d4ed8;
      font-weight: 900;
    }

    .add-card {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .add-card {
      overflow: visible;
    }

    .add-card h1,
    .add-card h2,
    .add-card .service,
    .add-card .section-toggle h3,
    .add-card .section-heading h3 {
      color: var(--text);
    }

    .chips button,
    .ghost,
    .section-toggle span,
    .linked-pill {
      background: var(--accent-soft);
      color: var(--accent);
    }

    .linked-pill {
      min-width: 0;
      align-items: flex-start;
      overflow: hidden;
    }

    .linked-pill span {
      min-width: 0;
      overflow-wrap: anywhere;
      word-break: break-word;
    }

    .linked-pill button {
      flex: 0 0 24px;
    }

    :root[data-theme="dark"] .chips button,
    :root[data-theme="dark"] .ghost,
    :root[data-theme="dark"] .section-toggle span,
    :root[data-theme="dark"] .linked-pill {
      background: rgba(255, 255, 255, 0.055);
      color: #e8e5dd;
      border: 1px solid rgba(255, 255, 255, 0.06);
    }

    .library-add-panel {
      order: 3;
      min-height: 0;
    }

    .library-add-panel .account-credential-error {
      grid-column: 1 / -1;
    }

    .library-add-panel .account-id-field input {
      min-height: 36px;
      padding: 7px 10px;
    }

    .library-add-panel .account-id-field {
      width: min(58%, 176px);
    }

    .add-panel-credentials-row {
      display: grid;
      grid-template-columns: 1fr;
      gap: 12px;
    }

    .add-panel-credentials-row > label {
      min-width: 0;
      width: 100%;
    }

    .add-panel-body {
      min-height: 0;
      flex: 1;
      overflow-x: hidden;
      overflow-y: auto;
      overscroll-behavior: contain;
      scrollbar-color: color-mix(in srgb, var(--accent) 38%, transparent) transparent;
      scrollbar-width: thin;
    }

    .add-panel-form {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      align-content: start;
      gap: 10px 12px;
      padding: 12px 4px 18px;
    }

    .add-panel-form > .platform-field-group,
    .add-panel-form > .add-account-mode-toggle,
    .add-panel-form > .account-id-field,
    .add-panel-form > .add-panel-credentials-row,
    .add-panel-form > .description-field,
    .add-panel-form > .add-panel-section,
    .add-panel-form > .notes-card {
      grid-column: 1 / -1;
    }

    .add-account-mode-toggle {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 3px;
      width: 100%;
      padding: 3px;
      border: 1px solid color-mix(in srgb, var(--border) 90%, transparent);
      border-radius: 11px;
      background: color-mix(in srgb, var(--panel-soft) 80%, transparent);
    }

    .add-account-mode-toggle button {
      min-height: 30px;
      border: 0;
      border-radius: 8px;
      padding: 5px 10px;
      background: transparent;
      color: var(--muted);
      font-size: 0.72rem;
      font-weight: 800;
      line-height: 1;
      cursor: pointer;
      transition:
        background-color 150ms ease,
        color 150ms ease,
        box-shadow 150ms ease;
    }

    .add-account-mode-toggle button:hover {
      color: var(--text);
    }

    .add-account-mode-toggle button.active {
      background: var(--panel-strong);
      color: var(--text);
      box-shadow: 0 1px 4px color-mix(in srgb, var(--page) 24%, transparent);
    }

    .add-account-mode-toggle button:focus-visible {
      outline: 2px solid color-mix(in srgb, var(--accent) 55%, transparent);
      outline-offset: 1px;
    }

    .add-panel-field-half {
      min-width: 0;
    }

    .add-panel-form label {
      gap: 5px;
      font-size: 0.76rem;
      font-weight: 780;
    }

    .add-panel-form input,
    .add-panel-form textarea {
      min-height: 40px;
      padding: 8px 11px;
      font-size: 0.88rem;
    }

    .add-panel-form .platform-search-input {
      min-height: 0;
      padding: 0;
      font-size: 0.92rem;
    }

    .add-panel-form textarea {
      min-height: 72px;
      resize: vertical;
    }

    .add-panel-section {
      gap: 8px;
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 10px 12px;
      background: var(--panel-soft);
    }

    .add-panel-section .section-toggle h3 {
      font-size: 0.86rem;
    }

    .add-panel-section .eyebrow {
      margin: 0;
      font-size: 0.62rem;
    }

    .library-add-panel .compact-form-field {
      align-self: start;
      justify-self: start;
      width: 100%;
    }

    .library-add-panel .platform-field-group {
      display: grid;
      align-self: start;
      min-width: 0;
      gap: 8px;
    }

    .library-add-panel .password-field {
      max-width: none;
    }

    .library-add-panel .password-field .password-row,
    .library-add-panel .add-password-row {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
    }

    .library-add-panel .add-credential-row,
    .library-add-panel .add-email-wrap {
      position: relative;
      display: block;
      width: 100%;
    }

    .library-add-panel .add-email-wrap input {
      width: 100%;
      min-height: 44px;
      height: 44px;
      padding-right: 42px;
      border-radius: 12px;
      font-size: 0.9rem;
    }

    .library-add-panel .add-email-wrap .field-generate-button {
      position: absolute;
      top: 50%;
      right: 7px;
      width: 30px;
      height: 30px;
      border: 0;
      border-radius: 8px;
      background: transparent;
      transform: translateY(-50%);
    }

    .library-add-panel .add-email-wrap .field-generate-button:hover:not(:disabled) {
      background: color-mix(in srgb, var(--accent) 10%, var(--panel-soft));
      color: color-mix(in srgb, var(--accent) 82%, var(--text));
    }

    .library-add-panel .field-generate-button {
      display: grid;
      place-items: center;
      padding: 0;
      color: var(--muted);
      cursor: pointer;
      transition:
        border-color 150ms ease,
        background-color 150ms ease,
        color 150ms ease;
    }

    .library-add-panel .field-generate-button:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .library-add-panel .password-field .password-row .ghost {
      min-width: 48px;
      padding-inline: 7px;
      font-size: 0.72rem;
    }

    .add-panel-credentials-row > .email-field-block,
    .add-panel-credentials-row > .email-field,
    .add-panel-credentials-row > .password-field {
      min-width: 0;
      width: 100%;
    }

    .library-add-panel .status-field {
      max-width: none;
    }

    .library-add-panel .linked-form {
      gap: 8px;
    }

    .library-add-panel .linked-account-form,
    .library-add-panel .quick-link-form {
      display: grid;
      align-items: start;
      max-width: none;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .library-add-panel .linked-type-field,
    .library-add-panel .quick-link-type-field {
      grid-column: 1 / -1;
    }

    .library-add-panel .quick-link-form.single-link-form {
      grid-template-columns: 1fr;
    }

    .library-add-panel .add-panel-section .linked-list,
    .library-add-panel .add-panel-section .linked-form,
    .library-add-panel .add-panel-section > label {
      animation: add-section-reveal 220ms cubic-bezier(0.16, 1, 0.3, 1) both;
    }

    .add-panel-section .section-toggle span {
      min-height: 28px;
      border: 1px solid color-mix(in srgb, var(--border) 88%, transparent);
      padding: 4px 10px;
      background: var(--panel-strong);
      color: var(--text);
      font-size: 0.7rem;
      font-weight: 850;
      line-height: 1;
      transition:
        transform 160ms cubic-bezier(0.16, 1, 0.3, 1),
        border-color 160ms ease,
        background 160ms ease,
        color 160ms ease;
    }

    .add-panel-section .section-toggle:hover span {
      border-color: color-mix(in srgb, var(--accent) 42%, var(--border));
      background: color-mix(in srgb, var(--accent) 10%, var(--panel-strong));
      color: color-mix(in srgb, var(--accent) 78%, var(--text));
    }

    .add-panel-section .section-toggle:active span {
      transform: scale(0.96);
    }

    .linked-form-field {
      gap: 6px;
    }

    .linked-form-field > span {
      color: var(--text);
      font-size: 0.78rem;
      font-weight: 820;
    }

    .linked-form-field > small {
      color: var(--muted);
      font-size: 0.72rem;
      font-weight: 650;
      line-height: 1.35;
    }

    .add-panel-header,
    .library-add-panel .add-panel-footer {
      grid-column: unset;
      flex: 0 0 auto;
    }

    .add-panel-header {
      position: sticky;
      z-index: 4;
      top: -14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      border-bottom: 1px solid color-mix(in srgb, var(--border) 88%, transparent);
      padding: 2px 4px 12px;
      background: transparent;
    }

    .add-panel-header h2 {
      margin: 0;
      font-size: 1.15rem;
      letter-spacing: -0.02em;
    }

    .add-panel-header > div {
      display: grid;
      gap: 2px;
    }

    .add-panel-header .eyebrow {
      margin: 0;
      color: var(--muted);
      font-size: 0.62rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .drawer-close {
      display: grid;
      width: 34px;
      height: 34px;
      flex: 0 0 auto;
      place-items: center;
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 0;
      background: color-mix(in srgb, var(--panel-strong) 84%, transparent);
      color: var(--muted);
      font-size: 1.35rem;
      line-height: 1;
      transition:
        border-color 180ms ease,
        background-color 180ms ease,
        color 180ms ease,
        transform 180ms ease;
    }

    .drawer-close:hover {
      border-color: color-mix(in srgb, var(--accent) 42%, var(--border));
      background: var(--accent-soft);
      color: var(--accent);
    }

    .drawer-close:active {
      transform: scale(0.95);
    }

    .add-panel-footer {
      position: sticky;
      z-index: 4;
      bottom: -14px;
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 10px;
      margin: 0;
      border-top: 1px solid color-mix(in srgb, var(--border) 88%, transparent);
      padding: 12px 4px calc(12px + env(safe-area-inset-bottom, 0px));
      background: transparent;
    }

    .add-panel-footer .security-note {
      margin: 0;
      padding: 0;
      background: transparent;
      color: var(--muted);
      font-size: 0.65rem;
      line-height: 1.35;
    }

    .add-panel-footer .primary {
      min-width: 148px;
      min-height: 42px;
      padding-inline: 18px;
    }

    .library-add-panel .platform-menu {
      background:
        linear-gradient(155deg, color-mix(in srgb, var(--brand-icon-surface) 12%, var(--panel-strong)), var(--panel-strong));
      box-shadow:
        0 22px 50px color-mix(in srgb, var(--page) 58%, transparent),
        inset 0 1px 0 color-mix(in srgb, white 14%, transparent);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  

    .linked-section,
    .quick-links-section,
    .mini-linked {
      display: grid;
      gap: 12px;
    }

    .library-add-panel .linked-account-form .compact-submit-button,
    .library-add-panel .quick-link-form .compact-submit-button,
    .library-add-panel .quick-link-form .quick-link-helper {
      grid-column: 1 / -1;
    }

    .library-add-panel .compact-submit-button,
    .library-editor .compact-submit-button {
      display: inline-flex;
      width: fit-content;
      min-width: 0;
      min-height: 32px;
      align-items: center;
      justify-content: center;
      justify-self: start;
      gap: 6px;
      border: 1px solid color-mix(in srgb, var(--accent) 28%, var(--border));
      border-radius: 10px;
      padding: 6px 12px;
      background: color-mix(in srgb, var(--accent) 8%, var(--panel-strong));
      color: color-mix(in srgb, var(--accent) 72%, var(--text));
      font-size: 0.74rem;
      font-weight: 850;
      letter-spacing: -0.01em;
      line-height: 1;
      box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 12%, transparent);
      transition:
        transform 160ms cubic-bezier(0.16, 1, 0.3, 1),
        border-color 160ms ease,
        background 160ms ease,
        color 160ms ease,
        box-shadow 160ms ease;
    }

    .library-add-panel .compact-submit-button:hover,
    .library-editor .compact-submit-button:hover {
      border-color: color-mix(in srgb, var(--accent) 52%, var(--border));
      background: color-mix(in srgb, var(--accent) 14%, var(--panel-strong));
      color: var(--text);
      box-shadow:
        0 6px 16px color-mix(in srgb, var(--accent) 12%, transparent),
        inset 0 1px 0 color-mix(in srgb, #fff 16%, transparent);
      transform: translateY(-1px);
    }

    .library-add-panel .compact-submit-button:active,
    .library-editor .compact-submit-button:active {
      transform: translateY(0) scale(0.97);
      box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 8%, transparent);
    }

    @media (max-width: 900px) {
      .library-add-panel,
      .library-editor .editor-core-grid {
        grid-template-columns: minmax(0, 1fr);
      }

      .library-editor .editor-password-field .password-row:not(.credential-action-row) {
        grid-template-columns: minmax(0, 254px) 44px 62px;
      }

      .library-editor .editor-password-field .credential-action-row {
        grid-template-columns: minmax(0, 1fr) auto 44px auto;
      }

      .library-editor .editor-email-field .credential-action-row {
        grid-template-columns: minmax(0, 1fr) auto 44px;
      }

      .library-editor .editor-status-field {
        width: min(100%, 148px);
        max-width: 148px;
      }
    }

    :root[data-theme="dark"] .library-add-panel .quick-links-section,
    :root[data-theme="dark"] .library-add-panel .linked-section,
    :root[data-theme="dark"] .library-add-panel .collapsed-card,
    :root[data-theme="dark"] .library-add-panel .add-panel-section,
    :root[data-theme="dark"] .library-add-panel .notes-section,
    :root[data-theme="dark"] .library-editor .quick-links-section,
    :root[data-theme="dark"] .library-editor .linked-section,
    :root[data-theme="dark"] .library-editor .collapsed-card,
    :root[data-theme="dark"] .library-editor .notes-section {
      background: var(--panel-soft);
      background-image: none;
    }

    @media (prefers-reduced-motion: reduce) {
      html {
        scroll-behavior: auto;
      }

      .library-add-panel {
        animation: none;
      }

      .account-section-editor {
        animation: none;
      }

      .library-add-panel .add-panel-section .linked-list,
      .library-add-panel .add-panel-section .linked-form,
      .library-add-panel .add-panel-section > label {
        animation: none;
      }

      .read-copy-button,
      .read-text-button,
      .add-account-mode-toggle button,
      .section-manage-button,
      .account-section-empty,
      .library-add-panel .compact-submit-button,
      .library-editor .compact-submit-button,
      .add-panel-section .section-toggle span {
        transition-duration: 0.01ms;
      }

      label,
      input,
      textarea,
      select {
        transition-duration: 0.01ms;
      }

      input:focus,
      textarea:focus,
      select:focus {
        transform: none;
      }

      .typing-strike {
        display: none;
      }
    }
  
  }
</style>
