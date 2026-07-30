<script>
  import { onDestroy } from 'svelte';
  import { IconCheck, IconCopy, IconMail, IconRefresh, IconX } from '@tabler/icons-svelte';

  export let open = false;
  export let credentials = { username: '', authHash: '' };
  export let onAddress = (_address) => {};
  export let onClose = () => {};

  let busy = false;
  let error = '';
  let mailbox = null;
  let copiedField = '';
  let pollTimer = null;
  let copiedTimer = null;
  let wasOpen = false;

  $: if (open && !wasOpen) {
    wasOpen = true;
    startSession();
  } else if (!open && wasOpen) {
    wasOpen = false;
    stopPolling();
  }

  onDestroy(() => {
    stopPolling();
    if (copiedTimer) window.clearTimeout(copiedTimer);
  });

  async function tempMailApi(action) {
    const response = await fetch('/api/mail/temp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, ...credentials })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const nextError = new Error(data.error || 'Temporary mail is unavailable.');
      nextError.status = response.status;
      throw nextError;
    }
    return data;
  }

  function stopPolling() {
    if (pollTimer) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function startPolling() {
    stopPolling();
    pollTimer = window.setInterval(() => {
      refreshInbox({ silent: true });
    }, 4000);
  }

  async function startSession() {
    if (busy) return;
    busy = true;
    error = '';
    try {
      const status = await tempMailApi('status');
      if (status.mailbox?.address) {
        mailbox = status.mailbox;
        onAddress(status.mailbox.address);
      } else {
        const created = await tempMailApi('create');
        mailbox = created.mailbox;
        if (mailbox?.address) onAddress(mailbox.address);
      }
      startPolling();
    } catch (err) {
      error = err.message || 'Could not start temporary mail.';
      mailbox = null;
    } finally {
      busy = false;
    }
  }

  async function refreshInbox({ silent = false } = {}) {
    if (!open) return;
    if (!silent) {
      busy = true;
      error = '';
    }
    try {
      const status = await tempMailApi('status');
      mailbox = status.mailbox;
      if (mailbox?.address) onAddress(mailbox.address);
    } catch (err) {
      if (!silent) error = err.message || 'Could not refresh inbox.';
    } finally {
      if (!silent) busy = false;
    }
  }

  async function regenerate() {
    busy = true;
    error = '';
    try {
      const created = await tempMailApi('create');
      mailbox = created.mailbox;
      if (mailbox?.address) onAddress(mailbox.address);
      startPolling();
    } catch (err) {
      error = err.message || 'Could not create a new address.';
    } finally {
      busy = false;
    }
  }

  async function discardAndClose() {
    busy = true;
    error = '';
    try {
      await tempMailApi('discard');
      mailbox = null;
      stopPolling();
      onClose();
    } catch (err) {
      error = err.message || 'Could not close temporary mail.';
    } finally {
      busy = false;
    }
  }

  async function copyValue(field, value) {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      copiedField = field;
      if (copiedTimer) window.clearTimeout(copiedTimer);
      copiedTimer = window.setTimeout(() => {
        copiedField = '';
        copiedTimer = null;
      }, 1400);
    } catch {
      error = 'Could not copy to clipboard.';
    }
  }
</script>

{#if open}
  <section class="temp-mail-helper" aria-label="Temporary mail">
    <header class="temp-mail-helper-header">
      <div class="temp-mail-helper-title">
        <span class="temp-mail-helper-icon" aria-hidden="true">
          <IconMail size={15} stroke={1.9} />
        </span>
        <div>
          <strong>Temp mail</strong>
          <small>Waiting for verification emails</small>
        </div>
      </div>
      <div class="temp-mail-helper-actions">
        <button
          class="temp-mail-icon-button"
          type="button"
          disabled={busy}
          aria-label="Refresh inbox"
          title="Refresh"
          on:click={() => refreshInbox()}
        >
          <IconRefresh size={15} stroke={1.9} />
        </button>
        <button
          class="temp-mail-icon-button"
          type="button"
          disabled={busy}
          aria-label="Close temporary mail"
          title="Close"
          on:click={discardAndClose}
        >
          <IconX size={15} stroke={1.9} />
        </button>
      </div>
    </header>

    {#if error}
      <p class="temp-mail-helper-error" role="alert">{error}</p>
    {/if}

    {#if mailbox?.address}
      <div class="temp-mail-row">
        <span class="temp-mail-label">Address</span>
        <code class="temp-mail-value">{mailbox.address}</code>
        <button
          class="temp-mail-icon-button"
          class:copied={copiedField === 'address'}
          type="button"
          aria-label={copiedField === 'address' ? 'Address copied' : 'Copy address'}
          title={copiedField === 'address' ? 'Copied' : 'Copy'}
          on:click={() => copyValue('address', mailbox.address)}
        >
          {#if copiedField === 'address'}
            <IconCheck size={15} stroke={2.2} />
          {:else}
            <IconCopy size={15} stroke={1.9} />
          {/if}
        </button>
      </div>

      <div class="temp-mail-row temp-mail-code-row">
        <span class="temp-mail-label">Code</span>
        {#if mailbox.latestCode}
          <strong class="temp-mail-code">{mailbox.latestCode}</strong>
          <button
            class="temp-mail-icon-button"
            class:copied={copiedField === 'code'}
            type="button"
            aria-label={copiedField === 'code' ? 'Code copied' : 'Copy code'}
            title={copiedField === 'code' ? 'Copied' : 'Copy'}
            on:click={() => copyValue('code', mailbox.latestCode)}
          >
            {#if copiedField === 'code'}
              <IconCheck size={15} stroke={2.2} />
            {:else}
              <IconCopy size={15} stroke={1.9} />
            {/if}
          </button>
        {:else}
          <span class="temp-mail-waiting">{busy ? 'Starting…' : 'Waiting for email…'}</span>
        {/if}
      </div>

      {#if mailbox.latestMessage}
        <p class="temp-mail-meta">
          {mailbox.latestMessage.subject}
          <span>· {mailbox.latestMessage.from}</span>
        </p>
      {/if}

      <button class="temp-mail-regenerate" type="button" disabled={busy} on:click={regenerate}>
        New address
      </button>
    {:else if busy}
      <p class="temp-mail-waiting">Creating temporary inbox…</p>
    {/if}
  </section>
{/if}
