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
