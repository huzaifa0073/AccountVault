<script>
  import { getVaultContext } from '$lib/vault-context.js';
  import Button from '../components/Button.svelte';
  import Input from '../components/Input.svelte';
  import Label from '../components/Label.svelte';
  import Modal from '../components/Modal.svelte';
  import PasswordField from '../components/PasswordField.svelte';
  import { IconAlertTriangle, IconDownload, IconTrash } from '../icons.js';

  export let open = false;
  /** Google vaults have no PIN; their signed-in session is the re-check. */
  export let googleAccount = false;
  export let identity = '';
  export let paidPlan = false;

  const vault = getVaultContext();

  let pin = '';
  let confirmation = '';
  let busy = false;
  let error = '';

  $: pin = String(pin || '').replace(/\D/g, '').slice(0, 4);
  $: confirmed = confirmation.trim() === 'DELETE';
  $: ready = confirmed && (googleAccount || pin.length === 4) && !busy;

  function close() {
    if (busy) return;
    open = false;
    pin = '';
    confirmation = '';
    error = '';
  }

  async function submit() {
    if (!ready) return;
    busy = true;
    error = '';
    try {
      const result = await vault.deleteUserAccount({ pinCode: pin, confirmation });
      if (!result?.ok) {
        error = result?.message || 'Account deletion failed. Nothing was deleted.';
        return;
      }
      open = false;
    } finally {
      busy = false;
      pin = '';
    }
  }
</script>

<Modal {open} title="Delete account" subtitle={identity} dismissible={!busy} on:close={close}>
  <div class="grid gap-4">
    <div
      class="flex gap-3 rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--color-danger)_35%,transparent)] bg-[color-mix(in_oklab,var(--color-danger)_8%,transparent)] p-3.5 text-[13px] text-ink-2"
    >
      <IconAlertTriangle size={18} stroke={1.8} class="mt-0.5 shrink-0 text-danger" />
      <div class="grid gap-1.5">
        <p class="font-medium text-ink">This permanently deletes your account. It can't be undone.</p>
        <ul class="list-disc space-y-0.5 pl-4">
          <li>Your encrypted vault and profile, plus the 2FA codes and quick notes on this device</li>
          <li>Your temp inboxes and every email in them</li>
          <li>Burner and private numbers, and your support tickets</li>
          {#if paidPlan}
            <li>Your subscription is cancelled right away, with no refund for unused time</li>
          {/if}
        </ul>
      </div>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] px-3.5 py-3">
      <p class="text-[13px] text-mute">Want a copy first? Download an encrypted backup.</p>
      <Button variant="secondary" size="sm" disabled={busy} on:click={() => vault.exportEncryptedBackup()}>
        <IconDownload size={15} stroke={1.7} />
        Download backup
      </Button>
    </div>

    {#if !googleAccount}
      <div>
        <Label forId="rd-delete-pin" hint="4 digits">Your PIN</Label>
        <PasswordField
          id="rd-delete-pin"
          bind:value={pin}
          placeholder="••••"
          maxlength={4}
          inputmode="numeric"
          showGenerate={false}
          showCopy={false}
        />
      </div>
    {/if}

    <div>
      <Label forId="rd-delete-confirm">Type DELETE to confirm</Label>
      <Input
        id="rd-delete-confirm"
        bind:value={confirmation}
        placeholder="DELETE"
        autocomplete="off"
        mono
        on:keydown={(event) => event.key === 'Enter' && submit()}
      />
    </div>

    {#if error}
      <p class="text-[13px] text-danger" role="alert">{error}</p>
    {/if}
  </div>

  <svelte:fragment slot="footer">
    <div class="flex justify-end gap-2">
      <Button variant="secondary" disabled={busy} on:click={close}>Cancel</Button>
      <Button variant="danger" disabled={!ready} on:click={submit}>
        <IconTrash size={16} stroke={1.8} />
        {busy ? 'Deleting…' : 'Delete account'}
      </Button>
    </div>
  </svelte:fragment>
</Modal>
