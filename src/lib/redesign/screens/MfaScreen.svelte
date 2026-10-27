<script>
  import { onDestroy, onMount } from 'svelte';
  import { getVaultContext } from '$lib/vault-context.js';
  import AppShell from '../components/AppShell.svelte';
  import Button from '../components/Button.svelte';
  import CopyButton from '../components/CopyButton.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import Field from '../components/Field.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Menu from '../components/Menu.svelte';
  import MenuItem from '../components/MenuItem.svelte';
  import Modal from '../components/Modal.svelte';
  import Toast from '../components/Toast.svelte';
  import ImportVaultDialog from '../panels/ImportVaultDialog.svelte';
  import PaywallDialog from '../panels/PaywallDialog.svelte';
  import { appNav, categoryGroups, platformGroups } from '../nav.js';
  import { isValidBase32Secret, parseOtpAuthUri, toOtpAuthUri, totpCode, totpRemaining } from '../totp.js';
  import { readToolStore, writeToolStore } from '../tool-storage.js';
  import {
    IconDots,
    IconDownload,
    IconPlus,
    IconQrcode,
    IconScan,
    IconShieldLock,
    IconTrash,
    IconUpload
  } from '../icons.js';

  const STORE_KEY = 'account-vault.mfa.v1';

  const vault = getVaultContext();
  const { state } = vault;

  let sidebarOpen = false;
  let paywallOpen = false;
  let importOpen = false;
  let toast = '';
  let addOpen = false;
  let scanOpen = false;
  let moreActionsOpen = false;
  let label = '';
  let issuer = '';
  let secret = '';
  let scanText = '';
  /** @type {{ id: string, label: string, issuer: string, secret: string, createdAt: string }[]} */
  let entries = [];
  /** @type {Record<string, string>} */
  let codes = {};
  let remaining = 30;
  let tickTimer;
  /** @type {HTMLInputElement | null} */
  let importInput;

  $: snap = $state ?? {};
  $: vaultAccounts = snap.accounts ?? [];
  $: nav = appNav(vaultAccounts);
  $: accountCount = vaultAccounts.length;
  $: accountLimit = Number.isFinite(snap.accountLimit) ? snap.accountLimit : 100;
  $: planName = snap.currentPlan?.name || 'Free';
  $: userName = snap.currentProfileName || 'Vault';
  $: userAvatar = snap.currentProfileAvatar || '';

  onMount(() => {
    const saved = readToolStore(STORE_KEY, { entries: [] });
    entries = Array.isArray(saved.entries) ? saved.entries : [];
    void refreshCodes();
    tickTimer = window.setInterval(() => {
      remaining = totpRemaining();
      if (remaining === 30 || Object.keys(codes).length === 0) void refreshCodes();
    }, 1000);
  });

  onDestroy(() => {
    if (tickTimer) clearInterval(tickTimer);
  });

  function persist() {
    writeToolStore(STORE_KEY, { entries });
  }

  function flash(message) {
    toast = message;
    setTimeout(() => (toast = ''), 2200);
  }

  async function refreshCodes() {
    remaining = totpRemaining();
    /** @type {Record<string, string>} */
    const next = {};
    await Promise.all(
      entries.map(async (entry) => {
        next[entry.id] = await totpCode(entry.secret);
      })
    );
    codes = next;
  }

  function resetForm() {
    label = '';
    issuer = '';
    secret = '';
    scanText = '';
  }

  function addEntry(partial, { silent = false } = {}) {
    const next = {
      id: crypto.randomUUID(),
      label: String(partial.label || 'Account').trim() || 'Account',
      issuer: String(partial.issuer || 'MFA').trim() || 'MFA',
      secret: String(partial.secret || '')
        .replace(/\s+/g, '')
        .toUpperCase(),
      createdAt: new Date().toISOString()
    };
    if (!next.secret) {
      if (!silent) flash('Secret is required');
      return false;
    }
    if (!isValidBase32Secret(next.secret)) {
      if (!silent) flash('That secret key is not valid. Use the letters A–Z and digits 2–7 from your service.');
      return false;
    }
    next.secret = next.secret.replace(/-/g, '');
    entries = [next, ...entries];
    persist();
    void refreshCodes();
    if (!silent) flash('Authenticator added');
    return true;
  }

  function saveManual() {
    if (addEntry({ label, issuer, secret })) {
      addOpen = false;
      resetForm();
    }
  }

  function saveScan() {
    const parsed = parseOtpAuthUri(scanText);
    if (parsed) {
      addEntry(parsed);
      scanOpen = false;
      resetForm();
      return;
    }
    // Allow raw base32 secret paste
    if (/^[A-Z2-7\s]+=*$/i.test(scanText.trim()) && scanText.replace(/\s+/g, '').length >= 8) {
      addEntry({ label: label || 'Scanned account', issuer: issuer || 'MFA', secret: scanText });
      scanOpen = false;
      resetForm();
      return;
    }
    flash('Paste an otpauth:// URI or base32 secret');
  }

  function removeEntry(id) {
    entries = entries.filter((e) => e.id !== id);
    persist();
    void refreshCodes();
    flash('Removed');
  }

  function exportMfa() {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      entries: entries.map((e) => ({
        label: e.label,
        issuer: e.issuer,
        secret: e.secret,
        uri: toOtpAuthUri(e)
      }))
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `account-vault-mfa-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flash('MFA export downloaded');
  }

  async function importMfaFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : parsed.entries;
      if (!Array.isArray(list) || !list.length) {
        flash('No MFA entries in that file');
        return;
      }
      let added = 0;
      for (const row of list) {
        if (row.uri) {
          const fromUri = parseOtpAuthUri(row.uri);
          if (fromUri && addEntry(fromUri, { silent: true })) added += 1;
        } else if (row.secret) {
          if (addEntry({ label: row.label, issuer: row.issuer, secret: row.secret }, { silent: true }))
            added += 1;
        }
      }
      flash(`Imported ${added} authenticator${added === 1 ? '' : 's'}`);
    } catch {
      flash('Could not read that MFA export');
    } finally {
      if (importInput) importInput.value = '';
    }
  }
</script>

<AppShell
  {nav}
  categories={categoryGroups(vaultAccounts)}
  platforms={platformGroups(vaultAccounts)}
  bind:sidebarOpen
  {userName}
  {userAvatar}
  {planName}
  {accountCount}
  {accountLimit}
  on:upgrade={() => {
    vault.openUpgrade();
    paywallOpen = true;
  }}
  on:lock={() => vault.lockVault()}
  on:export={() => vault.exportEncryptedBackup()}
  on:import={() => (importOpen = true)}
  on:signout={() => vault.signOutAccount()}
>
  <header
    class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-4"
  >
    <div class="flex min-w-0 items-center gap-2">
      <div class="min-w-0">
        <h1 class="truncate text-[20px] font-semibold tracking-[-0.03em] text-ink"><span class="lg:hidden">2FA codes</span><span class="max-lg:hidden">MFA</span></h1>
        <p class="truncate text-[13px] text-mute">
          Authenticator codes, saved only on this device. Export them to keep a copy.
        </p>
      </div>
    </div>
    <!-- Phones: round actions like the Accounts tab; import and export live in the menu. -->
    <div class="flex shrink-0 items-center gap-2 pb-0.5 lg:hidden">
      <Menu bind:open={moreActionsOpen} align="end" width="w-[200px]">
        <svelte:fragment slot="trigger">
          <button
            type="button"
            class="rd-m-round"
            aria-label="More 2FA actions"
            aria-haspopup="menu"
            aria-expanded={moreActionsOpen}
            on:click={() => (moreActionsOpen = !moreActionsOpen)}
          >
            <IconDots size={19} stroke={1.8} />
          </button>
        </svelte:fragment>
        <MenuItem label="Import codes" on:click={() => { moreActionsOpen = false; importInput?.click(); }}>
          <svelte:fragment slot="icon"><IconUpload size={15} stroke={1.7} /></svelte:fragment>
        </MenuItem>
        <MenuItem label="Export codes" disabled={!entries.length} on:click={() => { moreActionsOpen = false; exportMfa(); }}>
          <svelte:fragment slot="icon"><IconDownload size={15} stroke={1.7} /></svelte:fragment>
        </MenuItem>
      </Menu>
      <button type="button" class="rd-m-round" aria-label="Scan a QR code" on:click={() => (scanOpen = true)}>
        <IconScan size={19} stroke={1.8} />
      </button>
      <button type="button" class="rd-m-round rd-btn-primary" aria-label="Add authenticator" on:click={() => (addOpen = true)}>
        <IconPlus size={21} stroke={2.2} />
      </button>
    </div>
    <div class="flex flex-wrap items-center gap-2 max-lg:hidden">
      <Button variant="secondary" on:click={() => importInput?.click()}>
        <IconUpload size={16} stroke={1.7} />
        Import
      </Button>
      <Button variant="secondary" disabled={!entries.length} on:click={exportMfa}>
        <IconDownload size={16} stroke={1.7} />
        Export
      </Button>
      <Button variant="secondary" on:click={() => (scanOpen = true)}>
        <IconScan size={16} stroke={1.7} />
        Scan
      </Button>
      <Button on:click={() => (addOpen = true)}>
        <IconPlus size={16} stroke={1.9} />
        Add
      </Button>
    </div>
  </header>

  <input
    bind:this={importInput}
    type="file"
    accept="application/json,.json"
    class="sr-only"
    on:change={(e) => importMfaFile(e.currentTarget.files?.[0])}
  />

  <div class="min-h-0 flex-1 overflow-y-auto px-5 py-5">
    {#if entries.length}
      <div class="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-3">
        <div class="flex items-center justify-between text-[12px] text-mute">
          <span>{entries.length} authenticator{entries.length === 1 ? '' : 's'}</span>
          <span>Refreshes in {remaining}s</span>
        </div>
        {#each entries as entry (entry.id)}
          <article
            class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-4"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0 flex-1">
                <p class="truncate text-[14px] font-medium text-ink">{entry.issuer}</p>
                <p class="truncate text-[13px] text-mute">{entry.label}</p>
              </div>
              <IconButton label="Remove authenticator" size="sm" on:click={() => removeEntry(entry.id)}>
                <IconTrash size={15} stroke={1.7} />
              </IconButton>
            </div>
            <div class="mt-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p class="font-mono text-[32px] font-semibold tracking-[0.22em] text-ink">
                  {codes[entry.id] || '······'}
                </p>
                <div class="mt-2 h-1.5 w-40 overflow-hidden rounded-full bg-[var(--color-paper-3)]">
                  <div
                    class="h-full rounded-full bg-[var(--color-accent)] transition-[width] duration-1000 linear"
                    style="width: {(remaining / 30) * 100}%"
                  ></div>
                </div>
              </div>
              <CopyButton value={codes[entry.id] || ''} label="Copy code" />
            </div>
          </article>
        {/each}
      </div>
    {:else}
      <EmptyState
        title="No authenticators yet"
        body="Add a secret, scan an otpauth:// URI, or import a JSON export from another MFA app."
      >
        <svelte:fragment slot="icon"><IconShieldLock size={20} stroke={1.6} /></svelte:fragment>
        <div class="flex flex-wrap justify-center gap-2">
          <Button variant="secondary" on:click={() => (scanOpen = true)}>
            <IconQrcode size={16} stroke={1.7} />
            Scan / paste
          </Button>
          <Button on:click={() => (addOpen = true)}>
            <IconPlus size={16} stroke={1.9} />
            Add manually
          </Button>
        </div>
      </EmptyState>
    {/if}
  </div>
</AppShell>

<Modal
  bind:open={addOpen}
  title="Add authenticator"
  subtitle="Enter the account label and base32 secret from your service."
  width="max-w-md"
  on:close={() => {
    addOpen = false;
    resetForm();
  }}
>
  <div class="grid gap-3">
    <Field label="Issuer" bind:value={issuer} placeholder="Google, Discord, Steam…" />
    <Field label="Account" bind:value={label} placeholder="you@email.com" />
    <Field label="Secret key" bind:value={secret} placeholder="JBSWY3DPEHPK3PXP" mono />
  </div>
  <svelte:fragment slot="footer">
    <div class="flex justify-end gap-2">
      <Button variant="secondary" on:click={() => (addOpen = false)}>Cancel</Button>
      <Button on:click={saveManual}>Save</Button>
    </div>
  </svelte:fragment>
</Modal>

<Modal
  bind:open={scanOpen}
  title="Scan or paste"
  subtitle="Camera scan is coming. Paste an otpauth:// link or secret from a QR for now."
  width="max-w-md"
  on:close={() => {
    scanOpen = false;
    resetForm();
  }}
>
  <div class="grid gap-3">
    <div
      class="flex flex-col items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-line)] bg-[var(--color-paper-2)] px-4 py-8 text-center"
    >
      <span
        class="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-paper)] text-mute"
      >
        <IconQrcode size={22} stroke={1.6} />
      </span>
      <p class="text-[13px] font-medium text-ink">QR camera preview</p>
      <p class="max-w-xs text-[12px] text-mute">
        Point your camera at a setup QR, or paste the otpauth URI below.
      </p>
    </div>
    <Field
      label="otpauth URI or secret"
      bind:value={scanText}
      placeholder="otpauth://totp/Issuer:account?secret=…"
      mono
    />
  </div>
  <svelte:fragment slot="footer">
    <div class="flex justify-end gap-2">
      <Button variant="secondary" on:click={() => (scanOpen = false)}>Cancel</Button>
      <Button on:click={saveScan}>
        <IconScan size={16} stroke={1.7} />
        Add from scan
      </Button>
    </div>
  </svelte:fragment>
</Modal>

<PaywallDialog
  bind:open={paywallOpen}
  reason="Unlock 100 accounts, a private temp mailbox, and burner numbers."
  busy={snap.billingBusy}
  message={snap.billingMessage}
  on:close={() => {
    paywallOpen = false;
    vault.closeUpgrade();
  }}
  on:checkout={(e) => vault.beginCheckout('premium', e.detail)}
/>
<ImportVaultDialog bind:open={importOpen} />
<Toast message={toast} />
