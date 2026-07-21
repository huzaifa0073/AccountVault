<script>
  import { IconAlertTriangle, IconDownload, IconKey, IconX } from '@tabler/icons-svelte';

  export let email = '';
  export let vaultApi;
  export let authHashFor;
  export let deriveVaultKey;
  export let encryptVault;

  let open = false;
  let busy = false;
  let error = '';
  let backup = null;
  let newPin = '';
  let confirmPin = '';
  let acknowledged = false;

  function cleanPin(value) {
    return String(value ?? '').replace(/\D/g, '').slice(0, 4);
  }

  function close() {
    if (busy) return;
    open = false;
    error = '';
    backup = null;
    newPin = '';
    confirmPin = '';
    acknowledged = false;
  }

  async function beginRecovery() {
    open = true;
    busy = true;
    error = '';
    try {
      backup = await vaultApi('recoveryBackup');
    } catch (requestError) {
      error = requestError?.message || 'Could not prepare PIN recovery. Please try again.';
    } finally {
      busy = false;
    }
  }

  function downloadBackup() {
    if (!backup?.vault) return;
    const payload = {
      format: 'account-vault-encrypted-backup',
      exportedAt: new Date().toISOString(),
      email,
      revision: backup.revision,
      accountCount: backup.accountCount,
      vault: backup.vault
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `account-vault-encrypted-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function resetPin() {
    error = '';
    if (!backup?.revision) {
      error = 'Reload the encrypted backup before resetting your PIN.';
      return;
    }
    if (!/^\d{4}$/.test(newPin)) {
      error = 'Enter a new 4-digit PIN.';
      return;
    }
    if (newPin !== confirmPin) {
      error = 'The two PIN codes do not match.';
      return;
    }
    if (!acknowledged) {
      error = 'Confirm that the existing cloud vault will be replaced.';
      return;
    }

    busy = true;
    try {
      downloadBackup();
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const vaultKey = await deriveVaultKey(newPin, salt);
      const emptyVault = await encryptVault(
        { accounts: [], profile: {}, updatedAt: new Date().toISOString() },
        vaultKey,
        salt
      );
      const newAuthHash = await authHashFor(email, newPin);
      await vaultApi('resetPin', {
        newAuthHash,
        vault: emptyVault,
        expectedRevision: backup.revision,
        confirm: 'RESET_VAULT'
      });

      localStorage.removeItem('account-vault.encrypted.v1');
      localStorage.removeItem('account-vault.pending-sync.v1');
      sessionStorage.removeItem('account-vault.session-pin.v1');
      sessionStorage.removeItem('account-vault.session-auth.v1');
      window.location.assign(`${window.location.pathname}?pin_reset=success`);
    } catch (requestError) {
      error = requestError?.message || 'Could not reset the PIN. Your existing vault was not changed.';
      if (requestError?.status === 409) backup = null;
    } finally {
      busy = false;
    }
  }
</script>

<button class="recovery-link" type="button" on:click={beginRecovery}>
  <IconKey size={15} stroke={2} />
  Forgot your PIN?
</button>

{#if open}
  <div class="recovery-backdrop" role="presentation" on:click|self={close}>
    <div class="recovery-card" role="dialog" aria-modal="true" aria-labelledby="pin-recovery-title">
      <button class="recovery-close" type="button" aria-label="Close PIN recovery" on:click={close}>
        <IconX size={18} stroke={2} />
      </button>
      <span class="recovery-icon" aria-hidden="true"><IconKey size={23} stroke={1.9} /></span>
      <div class="recovery-heading">
        <p>Google account recovery</p>
        <h2 id="pin-recovery-title">Create a new PIN</h2>
        <span>Signed in as {email}</span>
      </div>

      {#if busy && !backup}
        <p class="recovery-loading">Preparing a protected backup...</p>
      {:else if backup}
        <div class="backup-ready">
          <IconDownload size={18} stroke={2} />
          <span>
            <strong>Encrypted backup ready</strong>
            <small>{backup.accountCount} saved {backup.accountCount === 1 ? 'account' : 'accounts'} · old PIN required to decrypt</small>
          </span>
          <button type="button" on:click={downloadBackup}>Download</button>
        </div>

        <div class="warning">
          <IconAlertTriangle size={19} stroke={2} />
          <p><strong>Your old data cannot be decrypted without the old PIN.</strong> Resetting starts a new empty cloud vault. The downloaded backup preserves the encrypted copy.</p>
        </div>

        <div class="pin-grid">
          <label>
            New 4-digit PIN
            <input
              value={newPin}
              type="password"
              inputmode="numeric"
              maxlength="4"
              autocomplete="new-password"
              on:input={(event) => (newPin = cleanPin(event.currentTarget.value))}
            />
          </label>
          <label>
            Confirm new PIN
            <input
              value={confirmPin}
              type="password"
              inputmode="numeric"
              maxlength="4"
              autocomplete="new-password"
              on:input={(event) => (confirmPin = cleanPin(event.currentTarget.value))}
            />
          </label>
        </div>

        <label class="acknowledgement">
          <input type="checkbox" bind:checked={acknowledged} />
          <span>I understand the backup still requires my old PIN and the cloud vault will restart empty.</span>
        </label>
        <button class="reset-button" type="button" disabled={busy} on:click={resetPin}>
          {busy ? 'Resetting securely...' : 'Download backup and reset PIN'}
        </button>
      {:else}
        <button class="retry-button" type="button" on:click={beginRecovery}>Try again</button>
      {/if}

      {#if error}<p class="recovery-error" role="alert">{error}</p>{/if}
    </div>
  </div>
{/if}

<style>
  .recovery-link {
    display: inline-flex;
    align-self: center;
    align-items: center;
    gap: 6px;
    border: 0;
    padding: 2px 4px;
    background: transparent;
    color: var(--muted);
    font: inherit;
    font-size: 0.75rem;
    font-weight: 750;
    cursor: pointer;
  }
  .recovery-link:hover { color: var(--accent); }
  .recovery-backdrop {
    position: fixed;
    z-index: 100;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 18px;
    background: rgba(6, 8, 14, 0.7);
    backdrop-filter: blur(12px);
  }
  .recovery-card {
    position: relative;
    display: grid;
    width: min(100%, 520px);
    max-height: calc(100vh - 36px);
    overflow: auto;
    gap: 16px;
    border: 1px solid var(--border);
    border-radius: 24px;
    padding: 26px;
    background: var(--panel-strong);
    box-shadow: 0 28px 90px rgba(0, 0, 0, 0.42);
  }
  .recovery-close {
    position: absolute;
    top: 16px;
    right: 16px;
    display: grid;
    width: 32px;
    height: 32px;
    place-items: center;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--panel);
    color: var(--muted);
    cursor: pointer;
  }
  .recovery-icon {
    display: grid;
    width: 44px;
    height: 44px;
    place-items: center;
    border-radius: 14px;
    background: var(--accent-soft);
    color: var(--accent);
  }
  .recovery-heading { display: grid; gap: 4px; }
  .recovery-heading p, .recovery-heading h2, .recovery-heading span, .warning p { margin: 0; }
  .recovery-heading p {
    color: var(--accent);
    font-size: 0.7rem;
    font-weight: 850;
    letter-spacing: 0.09em;
    text-transform: uppercase;
  }
  .recovery-heading h2 { color: var(--text); font-size: 1.38rem; }
  .recovery-heading span, .recovery-loading { color: var(--muted); font-size: 0.78rem; }
  .backup-ready {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    border: 1px solid color-mix(in srgb, var(--accent) 24%, var(--border));
    border-radius: 14px;
    padding: 11px;
    background: color-mix(in srgb, var(--accent-soft) 34%, transparent);
    color: var(--accent);
  }
  .backup-ready span { display: grid; gap: 2px; }
  .backup-ready strong { color: var(--text); font-size: 0.78rem; }
  .backup-ready small { color: var(--muted); font-size: 0.66rem; line-height: 1.35; }
  .backup-ready button, .retry-button {
    border: 1px solid var(--border);
    border-radius: 9px;
    padding: 7px 10px;
    background: var(--panel);
    color: var(--text);
    font: inherit;
    font-size: 0.7rem;
    font-weight: 800;
    cursor: pointer;
  }
  .warning {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 9px;
    border: 1px solid rgba(245, 158, 11, 0.34);
    border-radius: 14px;
    padding: 12px;
    background: rgba(245, 158, 11, 0.08);
    color: #d99008;
  }
  .warning p { color: var(--muted); font-size: 0.73rem; line-height: 1.5; }
  .warning strong { color: var(--text); }
  .pin-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .pin-grid label { display: grid; gap: 6px; color: var(--muted); font-size: 0.7rem; font-weight: 800; }
  .pin-grid input {
    width: 100%;
    min-height: 44px;
    border: 1px solid var(--border);
    border-radius: 11px;
    padding: 0 12px;
    background: var(--panel);
    color: var(--text);
    font: inherit;
    font-size: 1rem;
    letter-spacing: 0.18em;
  }
  .acknowledgement {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: start;
    gap: 9px;
    color: var(--muted);
    font-size: 0.71rem;
    font-weight: 650;
    line-height: 1.45;
    cursor: pointer;
  }
  .acknowledgement input { margin-top: 2px; accent-color: var(--accent); }
  .reset-button {
    min-height: 45px;
    border: 0;
    border-radius: 12px;
    background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 70%, #915eff));
    color: white;
    font: inherit;
    font-weight: 850;
    cursor: pointer;
    box-shadow: 0 12px 28px color-mix(in srgb, var(--accent) 22%, transparent);
  }
  .reset-button:disabled { opacity: 0.62; cursor: wait; }
  .recovery-error { margin: 0; color: #ef6f77; font-size: 0.74rem; font-weight: 750; }
  @media (max-width: 560px) {
    .recovery-card { padding: 21px 17px; border-radius: 19px; }
    .pin-grid { grid-template-columns: 1fr; }
    .backup-ready { grid-template-columns: auto 1fr; }
    .backup-ready button { grid-column: 1 / -1; }
  }
</style>
