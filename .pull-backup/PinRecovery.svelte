<script>
  import { IconAlertTriangle, IconDownload, IconKey, IconX } from '@tabler/icons-svelte';
  import { rememberTrustedDevicePin } from './lib/trustedDevice.js';

  export let email = '';
  export let displayName = '';
  export let avatarUrl = '';

  const STORAGE_KEY = 'account-vault.encrypted.v1';
  const SESSION_PIN_KEY = 'account-vault.session-pin.v1';
  const SESSION_AUTH_KEY = 'account-vault.session-auth.v1';
  const USERNAME_KEY = 'account-vault.username.v1';
  const PENDING_SYNC_KEY = 'account-vault.pending-sync.v1';

  let open = false;
  let loading = false;
  let resetting = false;
  let snapshot = null;
  let newPin = '';
  let confirmPin = '';
  let acknowledged = false;
  let error = '';

  $: validPins = /^\d{4}$/.test(newPin) && newPin === confirmPin;
  $: canReset = validPins && acknowledged && snapshot && !resetting;

  function cleanPin(value) {
    return String(value ?? '').replace(/\D/g, '').slice(0, 4);
  }

  async function vaultApi(action, payload = {}) {
    const response = await fetch('/api/vault', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, ...payload })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const requestError = new Error(data.error || 'PIN recovery failed.');
      requestError.status = response.status;
      throw requestError;
    }
    return data;
  }

  async function openRecovery() {
    open = true;
    error = '';
    loading = true;
    try {
      snapshot = await vaultApi('recoveryBackup');
    } catch (requestError) {
      error = requestError.message;
    } finally {
      loading = false;
    }
  }

  function closeRecovery() {
    if (resetting) return;
    open = false;
    newPin = '';
    confirmPin = '';
    acknowledged = false;
    error = '';
  }

  function downloadEncryptedBackup(vault) {
    const blob = new Blob([JSON.stringify(vault, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `account-vault-before-pin-reset-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function bytesToBase64(bytes) {
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  }

  async function sha256Hex(value) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  async function deriveVaultKey(pin, salt) {
    const material = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(pin),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt']
    );
  }

  async function createEmptyVault(pin) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveVaultKey(pin, salt);
    const payload = {
      accounts: [],
      profile: {
        displayName: String(displayName || email.split('@')[0] || '').trim().slice(0, 120),
        avatarUrl: String(avatarUrl || '').startsWith('https://') ? String(avatarUrl).slice(0, 2048) : ''
      }
    };
    const encoded = new TextEncoder().encode(JSON.stringify(payload));
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);

    return {
      version: 1,
      kdf: 'PBKDF2-SHA256',
      iterations: 250000,
      cipher: 'AES-GCM-256',
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
      updatedAt: new Date().toISOString()
    };
  }

  async function resetPin() {
    error = '';
    if (!validPins) {
      error = 'Enter the same 4-digit PIN twice.';
      return;
    }
    if (!acknowledged) {
      error = 'Confirm that you understand the old encrypted data cannot be opened without its original PIN.';
      return;
    }

    resetting = true;
    try {
      const recovery = snapshot ?? (await vaultApi('recoveryBackup'));
      downloadEncryptedBackup(recovery.vault);

      const username = email.trim().toLowerCase();
      const encryptedVault = await createEmptyVault(newPin);
      const newAuthHash = await sha256Hex(`account-vault-auth:v1:${username}:${newPin}`);
      const result = await vaultApi('resetPin', {
        username,
        newAuthHash,
        vault: encryptedVault,
        expectedRevision: recovery.revision,
        confirm: 'RESET_VAULT'
      });

      localStorage.setItem(STORAGE_KEY, JSON.stringify(encryptedVault));
      localStorage.removeItem(PENDING_SYNC_KEY);
      localStorage.setItem(USERNAME_KEY, username);
      sessionStorage.setItem(SESSION_PIN_KEY, newPin);
      sessionStorage.setItem(SESSION_AUTH_KEY, newAuthHash);
      await rememberTrustedDevicePin(username, newPin).catch(() => false);
      window.location.replace(`/?pin_reset=success&revision=${encodeURIComponent(result.revision || '')}`);
    } catch (requestError) {
      error = requestError.message;
      resetting = false;
    }
  }
</script>

{#if !open}
  <button class="forgot-pin" type="button" on:click={openRecovery}>
    <IconKey size={17} stroke={2} />
    <span>Forgot your PIN?</span>
  </button>
{:else}
  <section class="recovery-card" aria-labelledby="pin-recovery-title">
    <header>
      <span class="recovery-icon" aria-hidden="true"><IconAlertTriangle size={19} stroke={2} /></span>
      <span class="recovery-heading">
        <strong id="pin-recovery-title">Reset with Google</strong>
        <small>Creates a new empty encrypted vault</small>
      </span>
      <button class="recovery-close" type="button" aria-label="Cancel PIN reset" on:click={closeRecovery}>
        <IconX size={16} stroke={2.2} />
      </button>
    </header>

    {#if loading}
      <p class="recovery-status">Checking your cloud vault…</p>
    {:else if snapshot}
      <div class="backup-notice">
        <IconDownload size={17} stroke={2} aria-hidden="true" />
        <p>
          An encrypted backup will download before reset.
          <strong>
            {snapshot.accountCount === 1
              ? 'It contains 1 saved account.'
              : `It contains ${snapshot.accountCount ?? 0} saved accounts.`}
          </strong>
        </p>
      </div>

      <div class="recovery-pin-grid">
        <label>
          New 4-digit PIN
          <input
            value={newPin}
            inputmode="numeric"
            maxlength="4"
            type="password"
            autocomplete="new-password"
            placeholder="New PIN"
            on:input={(event) => (newPin = cleanPin(event.currentTarget.value))}
          />
        </label>
        <label>
          Confirm new PIN
          <input
            value={confirmPin}
            inputmode="numeric"
            maxlength="4"
            type="password"
            autocomplete="new-password"
            placeholder="Type it again"
            on:input={(event) => (confirmPin = cleanPin(event.currentTarget.value))}
          />
        </label>
      </div>

      <label class="recovery-confirm">
        <input type="checkbox" bind:checked={acknowledged} />
        <span>
          I understand the backup still requires my old PIN and the cloud vault will restart empty.
        </span>
      </label>

      <button class="reset-button" type="button" disabled={!canReset} on:click={resetPin}>
        {resetting ? 'Downloading backup and resetting…' : 'Download backup and reset PIN'}
      </button>
    {/if}

    {#if error}<p class="recovery-error" role="alert">{error}</p>{/if}
  </section>
{/if}

<style>
  .forgot-pin {
    display: inline-flex;
    justify-self: center;
    align-items: center;
    gap: 7px;
    min-height: 36px;
    border: 0;
    padding: 4px 10px;
    background: transparent;
    color: var(--accent);
    font: inherit;
    font-size: 0.78rem;
    font-weight: 800;
    cursor: pointer;
  }

  .forgot-pin:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .recovery-card {
    display: grid;
    gap: 12px;
    border: 1px solid color-mix(in srgb, #f59e0b 32%, var(--border));
    border-radius: 16px;
    padding: 14px;
    background: color-mix(in srgb, #f59e0b 6%, var(--panel-strong));
    animation: recovery-in 200ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  header {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
  }

  .recovery-icon {
    display: grid;
    width: 34px;
    height: 34px;
    place-items: center;
    border-radius: 11px;
    background: color-mix(in srgb, #f59e0b 15%, transparent);
    color: #f59e0b;
  }

  .recovery-heading {
    display: grid;
    gap: 2px;
  }

  .recovery-heading strong {
    color: var(--text);
    font-size: 0.9rem;
  }

  .recovery-heading small,
  .recovery-status {
    color: var(--muted);
    font-size: 0.72rem;
  }

  .recovery-close {
    display: grid;
    width: 30px;
    height: 30px;
    place-items: center;
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 0;
    background: var(--panel);
    color: var(--muted);
    cursor: pointer;
  }

  .backup-notice {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: start;
    gap: 9px;
    border-radius: 12px;
    padding: 10px;
    background: color-mix(in srgb, var(--accent-soft) 45%, transparent);
    color: var(--accent);
  }

  .backup-notice p {
    display: grid;
    gap: 3px;
    margin: 0;
    color: var(--muted);
    font-size: 0.72rem;
    line-height: 1.4;
  }

  .backup-notice strong {
    color: var(--text);
  }

  .recovery-pin-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .recovery-pin-grid label {
    display: grid;
    gap: 6px;
    color: var(--muted);
    font-size: 0.72rem;
    font-weight: 750;
  }

  .recovery-pin-grid input {
    width: 100%;
    height: 44px;
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 0 12px;
    background: var(--input-bg, var(--panel));
    color: var(--text);
    font: inherit;
  }

  .recovery-confirm {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: start;
    gap: 9px;
    color: var(--muted);
    font-size: 0.7rem;
    line-height: 1.4;
    cursor: pointer;
  }

  .recovery-confirm input {
    width: 16px;
    height: 16px;
    margin: 2px 0 0;
    accent-color: var(--accent);
  }

  .reset-button {
    min-height: 44px;
    border: 1px solid color-mix(in srgb, #ef4444 38%, var(--border));
    border-radius: 12px;
    padding: 0 14px;
    background: color-mix(in srgb, #ef4444 12%, var(--panel));
    color: #ef6f75;
    font: inherit;
    font-size: 0.78rem;
    font-weight: 850;
    cursor: pointer;
  }

  .reset-button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .recovery-error {
    margin: 0;
    border-radius: 10px;
    padding: 9px 10px;
    background: color-mix(in srgb, #ef4444 10%, transparent);
    color: #ef6f75;
    font-size: 0.72rem;
    font-weight: 750;
    line-height: 1.4;
  }

  @keyframes recovery-in {
    from {
      opacity: 0;
      transform: translateY(-5px) scale(0.99);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  @media (max-width: 520px) {
    .recovery-pin-grid {
      grid-template-columns: 1fr;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .recovery-card {
      animation: none;
    }
  }
</style>
