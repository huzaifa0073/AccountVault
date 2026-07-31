<script>
  import { IconCreditCard, IconCrown, IconLogout, IconShieldLock } from '@tabler/icons-svelte';
  import { formatDate } from '../app/catalog.js';
  import { cleanPin } from '../app/accounts.js';

  export let profile;
  export let profileMessage = '';
  export let profileSaving = false;
  export let showProfileLink = false;
  export let currentProfileAvatar = '';
  export let currentProfileInitial = '';
  export let currentProfileName = '';
  export let accessEmail = '';
  export let accountCount = 0;
  export let currentPlan = { name: 'Free' };
  export let accountAllowanceLabel = '';
  export let cloudBackupSummary = { tone: 'idle', label: '', detail: '' };
  export let syncStatus = '';
  export let billing = { plan: 'free', hasBillingAccount: false, cancelAtPeriodEnd: false, currentPeriodEnd: null };
  export let billingLoading = false;
  export let billingBusy = '';
  export let billingMessage = '';
  export let accountLimit = Infinity;
  export let showCurrentPin = false;
  export let currentPinCode = '';
  export let newPinCode = '';
  export let confirmNewPinCode = '';
  export let pinChangeBusy = false;
  export let pinChangeMessage = '';
  export let theme = 'light';
  export let displayNamePlaceholder = '';
  export let sessionIdentity = '';

  export let signOutAccount = () => {};
  export let uploadProfilePicture = () => {};
  export let clearProfilePicture = () => {};
  export let saveProfile = () => {};
  export let openBillingPortal = () => {};
  export let openUpgrade = () => {};
  export let revealCurrentPin = () => {};
  export let hideCurrentPin = () => {};
  export let currentSessionPin = () => '';
  export let changePin = () => {};
  export let setTheme = () => {};
  export let exportEncryptedBackup = () => {};
  export let importEncryptedBackup = () => {};
  export let lockVault = () => {};
</script>

<section class="account-settings-page embedded-settings-page" aria-labelledby="settings-title">
  <header class="settings-page-header embedded-settings-header">
    <div>
      <h2 id="settings-title">Account settings</h2>
      <p>Manage your profile, PIN, appearance, backups, and active session.</p>
    </div>
    <div class="settings-header-actions">
      <span class="settings-security-badge">Vault unlocked</span>
      <button class="danger settings-logout-button" type="button" on:click={signOutAccount}>
        <IconLogout size={18} stroke={1.8} aria-hidden="true" />
        Log out
      </button>
    </div>
  </header>

  <div class="settings-layout">
    <aside class="settings-profile-summary">
      <div class="settings-profile-header">
        <div class="settings-avatar" aria-hidden="true">
          {#if currentProfileAvatar}
            <img src={currentProfileAvatar} alt="" referrerpolicy="no-referrer" />
          {:else}
            {currentProfileInitial}
          {/if}
        </div>
        <div class="settings-profile-copy">
          <span class="settings-profile-label">Vault profile</span>
          <h3>{currentProfileName}</h3>
        </div>
      </div>

      <dl class="settings-summary-list">
        <div class="settings-identity-summary">
          <dt>Sign-in method</dt>
          <dd>{accessEmail ? 'Google account' : 'Username + PIN'}</dd>
          <span>{accessEmail ? 'Connected to Google' : 'Private vault access'}</span>
        </div>
        <div class="settings-account-count">
          <dt>Saved accounts</dt>
          <dd>{accountCount}</dd>
        </div>
        <div class="settings-plan-summary">
          <dt>Current plan</dt>
          <dd>{currentPlan.name}</dd>
          <span>{accountAllowanceLabel} accounts</span>
        </div>
        <div class={`settings-cloud-summary tone-${cloudBackupSummary.tone}`} title={syncStatus || undefined}>
          <dt>Cloud backup</dt>
          <dd>{cloudBackupSummary.label}</dd>
          <span>{cloudBackupSummary.detail}</span>
        </div>
      </dl>
    </aside>

    <div class="settings-content">
      <section class="settings-section" aria-labelledby="profile-settings-title">
        <div class="settings-section-heading">
          <div>
            <h3 id="profile-settings-title">Profile</h3>
            <p>Choose the name and picture shown inside your vault.</p>
          </div>
        </div>

        <div class="settings-form-grid">
          <label class="settings-display-name">
            Display name
            <input
              value={profile.displayName}
              placeholder={displayNamePlaceholder}
              on:input={(event) => (profile = { ...profile, displayName: event.currentTarget.value })}
            />
          </label>

          <div class="settings-picture-actions">
            <label class="upload-button settings-upload-button">
              Upload picture
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                on:change={uploadProfilePicture}
              />
            </label>
            <button class="ghost small" type="button" on:click={() => (showProfileLink = !showProfileLink)}>
              {showProfileLink ? 'Hide image link' : 'Use image link'}
            </button>
          </div>

          {#if showProfileLink}
            <label class="settings-full-row">
              Profile picture link
              <input
                value={profile.avatarUrl}
                placeholder="https://example.com/profile.png"
                on:input={(event) => (profile = { ...profile, avatarUrl: event.currentTarget.value })}
              />
            </label>
          {/if}
        </div>

        <div class="settings-action-row">
          {#if profile.avatarUrl}
            <button class="ghost small" type="button" on:click={clearProfilePicture}>Clear picture</button>
          {/if}
          <button class="primary small" type="button" disabled={profileSaving} on:click={() => saveProfile(profile)}>
            {profileSaving ? 'Saving...' : 'Save profile'}
          </button>
        </div>
        {#if profileMessage}
          <p class="settings-message" aria-live="polite">{profileMessage}</p>
        {/if}
      </section>

      <section class="settings-section billing-settings-section" aria-labelledby="billing-settings-title">
        <div class="settings-section-heading billing-heading">
          <div>
            <h3 id="billing-settings-title">Plan and billing</h3>
            <p>Choose the account capacity and tools that fit your vault.</p>
          </div>
          <span class:paid={billing.plan !== 'free'} class="plan-status-badge">
            {billingLoading ? 'Checking plan' : `${currentPlan.name} plan`}
          </span>
        </div>

        <div class="billing-overview">
          <div class="billing-usage-copy">
            <span>Account capacity</span>
            <strong>{accountAllowanceLabel}</strong>
          </div>
          {#if Number.isFinite(accountLimit)}
            <div
              class="billing-usage-track"
              role="progressbar"
              aria-label="Account capacity used"
              aria-valuemin="0"
              aria-valuemax={accountLimit}
              aria-valuenow={Math.min(accountCount, accountLimit)}
            >
              <span style={`--usage: ${Math.min(100, (accountCount / accountLimit) * 100)}%`}></span>
            </div>
          {:else}
            <p class="billing-unlimited-note">Your Pro vault has no account limit.</p>
          {/if}
          {#if billing.cancelAtPeriodEnd && billing.currentPeriodEnd}
            <p class="billing-renewal-note">Your paid plan ends {formatDate(new Date(billing.currentPeriodEnd * 1000).toISOString())}.</p>
          {/if}
        </div>

        <div class="settings-action-row billing-actions">
          {#if billing.hasBillingAccount}
            <button class="ghost" type="button" disabled={Boolean(billingBusy)} on:click={openBillingPortal}>
              <IconCreditCard size={18} stroke={1.8} aria-hidden="true" />
              {billingBusy === 'portal' ? 'Opening billing...' : 'Manage billing'}
            </button>
          {/if}
          <button class="primary small" type="button" on:click={openUpgrade}>
            <IconCrown size={18} stroke={1.8} aria-hidden="true" />
            {billing.plan === 'free' ? 'View upgrade options' : 'Compare plans'}
          </button>
        </div>
        {#if billingMessage}
          <p class="settings-message" aria-live="polite">{billingMessage}</p>
        {/if}
      </section>

      <section class="settings-section" aria-labelledby="security-settings-title">
        <div class="settings-section-heading">
          <div>
            <h3 id="security-settings-title">{accessEmail ? 'Google vault security' : 'Security and PIN'}</h3>
            <p>{accessEmail
              ? 'Google sign-in authorizes access to the service-managed encryption key.'
              : 'Your PIN unlocks and decrypts this vault in the current browser session.'}</p>
          </div>
        </div>

        {#if accessEmail}
          <div class="auth-security-note">
            <span aria-hidden="true"><IconShieldLock size={19} stroke={1.9} /></span>
            <p>This convenience mode is not zero-knowledge: Account Vault stores the random key needed to decrypt your vault and releases it only to your authenticated Google session.</p>
          </div>
        {:else}
          <div class="current-pin-panel">
            <div>
              <span>Current PIN</span>
              <output aria-live="polite">{showCurrentPin ? currentSessionPin() : '••••'}</output>
              <small>{showCurrentPin ? 'Automatically hides after 10 seconds.' : 'Hidden for your privacy.'}</small>
            </div>
            <button class="ghost small" type="button" on:click={showCurrentPin ? hideCurrentPin : revealCurrentPin}>
              {showCurrentPin ? 'Hide PIN' : 'Show PIN'}
            </button>
          </div>

          <div class="pin-change-grid">
            <label>
              Current PIN
              <input
                value={currentPinCode}
                inputmode="numeric"
                maxlength="4"
                type="password"
                autocomplete="current-password"
                placeholder="0000"
                on:input={(event) => (currentPinCode = cleanPin(event.currentTarget.value))}
              />
            </label>
            <label>
              New PIN
              <input
                value={newPinCode}
                inputmode="numeric"
                maxlength="4"
                type="password"
                autocomplete="new-password"
                placeholder="0000"
                on:input={(event) => (newPinCode = cleanPin(event.currentTarget.value))}
              />
            </label>
            <label>
              Confirm new PIN
              <input
                value={confirmNewPinCode}
                inputmode="numeric"
                maxlength="4"
                type="password"
                autocomplete="new-password"
                placeholder="0000"
                on:input={(event) => (confirmNewPinCode = cleanPin(event.currentTarget.value))}
              />
            </label>
          </div>

          <div class="settings-action-row">
            <button class="primary small" type="button" disabled={pinChangeBusy} on:click={changePin}>
              {pinChangeBusy ? 'Changing...' : 'Change PIN'}
            </button>
          </div>
          {#if pinChangeMessage}
            <p class="settings-message" aria-live="polite">{pinChangeMessage}</p>
          {/if}
        {/if}
      </section>

      <section class="settings-section" aria-labelledby="appearance-settings-title">
        <div class="settings-section-heading">
          <div>
            <h3 id="appearance-settings-title">Appearance</h3>
            <p>Select the theme used across your account vault.</p>
          </div>
        </div>
        <div class="theme-choice" role="group" aria-label="Vault theme">
          <button class:active={theme === 'light'} type="button" aria-pressed={theme === 'light'} on:click={() => setTheme('light')}>
            <strong>Light</strong>
            <span>Bright and clear</span>
          </button>
          <button class:active={theme === 'dark'} type="button" aria-pressed={theme === 'dark'} on:click={() => setTheme('dark')}>
            <strong>Dark</strong>
            <span>Low-light dashboard</span>
          </button>
        </div>
      </section>

      <section class="settings-section" aria-labelledby="data-settings-title">
        <div class="settings-section-heading">
          <div>
            <h3 id="data-settings-title">Vault data</h3>
            <p>Download an encrypted backup or restore one you created earlier.</p>
          </div>
          <span class="encrypted-label">Encrypted</span>
        </div>
        <div class="settings-data-actions">
          <button class="ghost" type="button" on:click={exportEncryptedBackup}>Export encrypted backup</button>
          <label class="upload-button settings-import-button">
            Import encrypted backup
            <input type="file" accept="application/json,.json" on:change={importEncryptedBackup} />
          </label>
        </div>
      </section>

      <section class="settings-section session-section" aria-labelledby="session-settings-title">
        <div class="settings-section-heading">
          <div>
            <h3 id="session-settings-title">Session</h3>
            <p>This vault remains unlocked only for this browser tab session.</p>
          </div>
        </div>
        <div class="session-row">
          <div>
            <strong>{accessEmail ? 'Signed in with Google' : 'Signed in with username'}</strong>
            <span>{sessionIdentity}</span>
          </div>
          <div class="session-actions">
            <button class="ghost" type="button" on:click={lockVault}>Lock vault</button>
            <button class="danger" type="button" on:click={signOutAccount}>
              <IconLogout size={18} stroke={1.8} aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</section>

<style>
  :global {
    .settings-shortcut,
    .settings-profile-link {
      display: grid;
      place-items: center;
      text-decoration: none;
    }

    .account-settings-page {
      overflow: hidden;
      border: 1px solid var(--border);
      border-radius: 28px;
      background: var(--panel);
      box-shadow: var(--shadow);
      animation: pageIn 280ms ease both;
    }

    .account-settings-page.embedded-settings-page {
      border-radius: 18px;
      animation: none;
    }

    .embedded-settings-page .settings-page-header {
      align-items: center;
      padding: 18px 20px;
      background: var(--panel);
    }

    .embedded-settings-page .settings-page-header h2 {
      margin-top: 0;
      font-size: clamp(1.35rem, 2.4vw, 1.85rem);
      letter-spacing: -0.04em;
    }

    .embedded-settings-page .settings-page-header p {
      margin-top: 6px;
      font-size: 0.86rem;
    }

    .settings-header-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: 10px;
    }

    .settings-logout-button {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 40px;
      padding: 8px 14px;
    }

    .settings-page-header {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 24px;
      border-bottom: 1px solid var(--border);
      padding: 30px 32px;
      background:
        radial-gradient(circle at 92% 0%, color-mix(in srgb, var(--accent) 15%, transparent), transparent 34%),
        var(--panel-strong);
    }

    .settings-page-header h2,
    .settings-page-header p {
      margin: 0;
    }

    .settings-page-header h2 {
      margin-top: 14px;
      font-size: clamp(2rem, 4vw, 3.4rem);
      letter-spacing: -0.055em;
    }

    .settings-page-header p {
      max-width: 640px;
      margin-top: 8px;
      color: var(--muted);
      line-height: 1.55;
    }

    .settings-back {
      border: 0;
      padding: 0;
      background: transparent;
      color: var(--accent);
      font-size: 0.88rem;
      font-weight: 900;
    }

    .settings-back:hover {
      text-decoration: underline;
      text-underline-offset: 4px;
    }

    .settings-security-badge,
    .encrypted-label {
      flex: 0 0 auto;
      border: 1px solid color-mix(in srgb, #22c55e 38%, var(--border));
      border-radius: 12px;
      padding: 8px 10px;
      background: color-mix(in srgb, #22c55e 12%, var(--panel-strong));
      color: color-mix(in srgb, #16a34a 78%, var(--text));
      font-size: 0.78rem;
      font-weight: 900;
      white-space: nowrap;
    }

    .settings-layout {
      display: grid;
      grid-template-columns: 270px minmax(0, 1fr);
      min-width: 0;
    }

    .settings-profile-summary {
      min-width: 0;
      border-right: 1px solid var(--border);
      padding: 22px 18px;
      background:
        radial-gradient(circle at 8% 0%, color-mix(in srgb, var(--accent) 13%, transparent), transparent 30%),
        var(--panel-soft);
    }

    .settings-profile-header {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 12px;
      align-items: center;
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 13px;
      background: color-mix(in srgb, var(--panel-strong) 78%, transparent);
    }

    .settings-avatar {
      display: grid;
      width: 58px;
      height: 58px;
      place-items: center;
      overflow: hidden;
      border: 1px solid color-mix(in srgb, var(--accent) 40%, var(--border));
      border-radius: 17px;
      background: linear-gradient(135deg, var(--accent), var(--accent-2));
      color: white;
      font-size: 1.5rem;
      font-weight: 950;
      box-shadow: 0 16px 32px color-mix(in srgb, var(--accent) 18%, transparent);
    }

    .settings-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .settings-profile-copy {
      min-width: 0;
    }

    .settings-profile-copy h3 {
      margin: 5px 0 0;
      overflow: hidden;
      color: var(--text);
      font-size: 1.08rem;
      letter-spacing: -0.025em;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .settings-profile-label {
      color: var(--accent);
      font-size: 0.65rem;
      font-weight: 900;
      letter-spacing: 0.11em;
      text-transform: uppercase;
      white-space: nowrap;
    }

    .settings-summary-list {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      margin: 14px 0 0;
    }

    .settings-summary-list > div {
      display: grid;
      gap: 4px;
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 11px 12px;
      background: color-mix(in srgb, var(--panel-strong) 74%, transparent);
    }

    .settings-summary-list > .settings-identity-summary {
      grid-column: 1 / -1;
      border-color: color-mix(in srgb, var(--accent) 16%, var(--border));
      background:
        linear-gradient(135deg, color-mix(in srgb, var(--accent) 5%, transparent), transparent 72%),
        color-mix(in srgb, var(--panel-strong) 82%, transparent);
    }

    .settings-summary-list > .settings-account-count {
      border-color: color-mix(in srgb, var(--accent) 26%, var(--border));
      background: var(--accent-soft);
    }

    .settings-summary-list dt {
      color: var(--muted);
      font-size: 0.75rem;
      font-weight: 800;
    }

    .settings-summary-list dd {
      margin: 0;
      color: var(--text);
      font-size: 0.9rem;
      font-weight: 850;
    }

    .settings-identity-summary dd {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .settings-identity-summary span {
      color: var(--muted);
      font-size: 0.68rem;
      font-weight: 750;
    }

    .settings-account-count dd {
      color: var(--accent);
      font-size: 1.5rem;
      font-weight: 950;
      line-height: 1;
    }

    .settings-cloud-summary {
      grid-column: 1 / -1;
      border-color: color-mix(in srgb, var(--active) 28%, var(--border));
      background:
        linear-gradient(135deg, color-mix(in srgb, var(--active) 10%, transparent), transparent 72%),
        color-mix(in srgb, var(--panel-strong) 78%, transparent);
    }

    .settings-cloud-summary dd {
      overflow: visible;
      color: color-mix(in srgb, var(--active) 72%, var(--text));
      font-size: 0.98rem;
      white-space: normal;
    }

    .settings-cloud-summary span {
      color: var(--muted);
      font-size: 0.72rem;
      font-weight: 700;
      line-height: 1.35;
    }

    .settings-cloud-summary.tone-busy {
      border-color: color-mix(in srgb, var(--accent) 34%, var(--border));
      background:
        linear-gradient(135deg, color-mix(in srgb, var(--accent) 12%, transparent), transparent 72%),
        color-mix(in srgb, var(--panel-strong) 78%, transparent);
    }

    .settings-cloud-summary.tone-busy dd {
      color: var(--accent);
    }

    .settings-cloud-summary.tone-offline,
    .settings-cloud-summary.tone-warning {
      border-color: color-mix(in srgb, var(--gold) 36%, var(--border));
      background:
        linear-gradient(135deg, color-mix(in srgb, var(--gold) 12%, transparent), transparent 72%),
        color-mix(in srgb, var(--panel-strong) 78%, transparent);
    }

    .settings-cloud-summary.tone-offline dd,
    .settings-cloud-summary.tone-warning dd {
      color: color-mix(in srgb, var(--gold) 78%, var(--text));
    }

    .settings-content {
      min-width: 0;
      padding: 0 32px;
    }

    .settings-section {
      display: grid;
      gap: 20px;
      border-bottom: 1px solid var(--border);
      padding: 30px 0;
    }

    .settings-section:last-child {
      border-bottom: 0;
    }

    .settings-section-heading {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 20px;
    }

    .settings-section-heading h3,
    .settings-section-heading p {
      margin: 0;
    }

    .settings-section-heading h3 {
      color: var(--text);
      font-size: 1.15rem;
      letter-spacing: -0.02em;
    }

    .settings-section-heading p {
      max-width: 620px;
      margin-top: 5px;
      color: var(--muted);
      font-size: 0.9rem;
      line-height: 1.5;
    }

    .settings-form-grid,
    .pin-change-grid {
      display: grid;
      gap: 14px;
    }

    .settings-form-grid {
      grid-template-columns: auto auto;
      justify-content: start;
      align-items: end;
    }

    .settings-display-name {
      width: 13rem;
      max-width: 100%;
    }

    .settings-display-name input {
      width: 100%;
      max-width: 13rem;
    }

    .pin-change-grid {
      grid-template-columns: repeat(3, minmax(6.5rem, 8rem));
      justify-content: start;
    }

    .settings-full-row {
      grid-column: 1 / -1;
    }

    .settings-picture-actions,
    .settings-action-row,
    .settings-data-actions,
    .session-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
    }

    .settings-action-row {
      justify-content: flex-end;
    }

    .settings-upload-button,
    .settings-import-button {
      min-height: 46px;
      white-space: nowrap;
    }

    .settings-message {
      margin: -4px 0 0;
      color: var(--accent);
      font-size: 0.84rem;
      font-weight: 800;
    }

    .current-pin-panel {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 18px;
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 16px 18px;
      background: var(--panel-soft);
    }

    .current-pin-panel > div {
      display: grid;
      grid-template-columns: auto auto;
      gap: 4px 16px;
      align-items: center;
    }

    .current-pin-panel span {
      color: var(--muted);
      font-size: 0.78rem;
      font-weight: 850;
    }

    .current-pin-panel output {
      color: var(--text);
      font-family: ui-monospace, "SFMono-Regular", Consolas, monospace;
      font-size: 1.35rem;
      font-weight: 950;
      letter-spacing: 0.22em;
    }

    .current-pin-panel small {
      grid-column: 1 / -1;
      color: var(--muted);
      font-size: 0.76rem;
    }

    .theme-choice {
      display: grid;
      grid-template-columns: repeat(2, minmax(9rem, 11.5rem));
      justify-content: start;
      gap: 10px;
    }

    .theme-choice button {
      display: grid;
      gap: 2px;
      min-height: 0;
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 12px 14px;
      background: var(--panel-soft);
      color: var(--text);
      text-align: left;
      transition:
        border-color 160ms ease,
        background 160ms ease,
        transform 160ms ease;
    }

    .theme-choice button:hover {
      border-color: color-mix(in srgb, var(--accent) 46%, var(--border));
    }

    .theme-choice button:active {
      transform: scale(0.99);
    }

    .theme-choice button.active {
      border-color: var(--accent);
      background: var(--accent-soft);
    }

    .theme-choice button span {
      color: var(--muted);
      font-size: 0.72rem;
    }

    .settings-data-actions .ghost,
    .settings-data-actions .settings-import-button {
      flex: 0 0 auto;
      width: auto;
      min-height: 42px;
      padding-inline: 16px;
      border-radius: 12px;
      white-space: nowrap;
    }

    .session-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 16px 18px;
      background: var(--panel-soft);
    }

    .session-row > div:first-child {
      display: grid;
      gap: 4px;
      min-width: 0;
    }

    .session-row strong {
      color: var(--text);
    }

    .session-row span {
      overflow: hidden;
      color: var(--muted);
      font-size: 0.82rem;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .settings-section button:focus-visible,
    .settings-back:focus-visible,
    .settings-profile-link:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 3px;
    }

    .settings-summary-list > .settings-plan-summary {
      border-color: color-mix(in srgb, var(--gold) 34%, var(--border));
      background: color-mix(in srgb, var(--gold) 8%, var(--panel-strong));
    }

    .settings-plan-summary dd {
      color: color-mix(in srgb, var(--gold) 78%, var(--text));
    }

    .settings-plan-summary span {
      color: var(--muted);
      font-size: 0.68rem;
      font-weight: 750;
    }

    .billing-settings-section {
      position: relative;
    }

    .billing-overview {
      display: grid;
      gap: 10px;
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 17px 18px;
      background:
        linear-gradient(115deg, color-mix(in srgb, var(--accent) 7%, transparent), transparent 56%),
        var(--panel-soft);
    }

    .billing-usage-copy {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .billing-usage-copy span {
      color: var(--muted);
      font-size: 0.82rem;
      font-weight: 800;
    }

    .billing-usage-copy strong {
      color: var(--text);
      font-size: 0.98rem;
    }

    .billing-usage-track {
      width: 100%;
      height: 4px;
      overflow: hidden;
      border-radius: 999px;
      background: transparent;
    }

    .billing-usage-track span {
      display: block;
      width: var(--usage);
      height: 100%;
      border-radius: inherit;
      background: var(--accent);
      box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 24%, transparent);
      transition: width 320ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    .billing-renewal-note,
    .billing-unlimited-note {
      margin: 0;
      color: var(--muted);
      font-size: 0.8rem;
    }

    .billing-actions button {
      display: inline-flex;
      align-items: center;
      gap: 7px;
    }

    .billing-period-toggle {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      width: min(390px, 100%);
      margin: 22px 0 18px;
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 4px;
      background: var(--panel-soft);
    }

    .billing-period-toggle button {
      border: 0;
      border-radius: 10px;
      padding: 10px 12px;
      background: transparent;
      color: var(--muted);
      font-size: 0.84rem;
      font-weight: 850;
      transition: background 180ms ease, color 180ms ease, transform 180ms ease;
    }

    .billing-period-toggle button.active {
      background: var(--panel-strong);
      color: var(--text);
      box-shadow: 0 5px 16px color-mix(in srgb, var(--text) 8%, transparent);
    }

    .billing-period-toggle button:active {
      transform: scale(0.98);
    }

    .billing-period-toggle span {
      margin-left: 5px;
      color: var(--active);
      font-size: 0.7rem;
    }

    .pricing-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
    }

    .pricing-plan {
      position: relative;
      display: grid;
      grid-template-rows: auto auto auto 1fr auto;
      min-width: 0;
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 20px;
      background: var(--panel-soft);
    }

    .pricing-plan.featured {
      border-color: color-mix(in srgb, var(--accent) 62%, var(--border));
      background:
        linear-gradient(145deg, color-mix(in srgb, var(--accent) 12%, transparent), transparent 55%),
        var(--panel-soft);
      box-shadow: inset 0 1px 0 color-mix(in srgb, var(--accent) 22%, transparent);
    }

    .pricing-plan.current {
      outline: 2px solid color-mix(in srgb, var(--active) 60%, transparent);
      outline-offset: 2px;
    }

    .pricing-recommendation {
      position: absolute;
      top: 13px;
      right: 13px;
      color: var(--accent);
      font-size: 0.67rem;
      font-weight: 900;
      text-transform: uppercase;
    }

    .pricing-plan-top {
      display: grid;
      min-height: 82px;
      align-content: start;
    }

    .pricing-plan-top > span {
      color: var(--muted);
      font-size: 0.78rem;
      font-weight: 900;
      text-transform: uppercase;
    }

    .pricing-plan-top strong {
      margin-top: 4px;
      color: var(--text);
      font-size: 2rem;
      letter-spacing: -0.045em;
    }

    .pricing-plan-top small {
      color: var(--muted);
      font-size: 0.74rem;
    }

    .pricing-plan h3 {
      margin: 10px 0 5px;
      color: var(--text);
      font-size: 1.05rem;
    }

    .pricing-plan > p {
      margin: 0;
      color: var(--muted);
      font-size: 0.82rem;
      line-height: 1.45;
    }

    .pricing-plan ul {
      display: grid;
      gap: 10px;
      margin: 18px 0 20px;
      padding: 0;
      list-style: none;
    }

    .pricing-plan li {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 8px;
      align-items: start;
      color: var(--text);
      font-size: 0.8rem;
      line-height: 1.35;
    }

    .pricing-plan li svg {
      color: var(--active);
    }

    @media (max-width: 820px) {
      .pricing-grid {
        grid-template-columns: 1fr;
      }

      .pricing-plan {
        grid-template-rows: auto;
      }
    }
  }
</style>
