<script>
  import { createEventDispatcher, onMount } from 'svelte';
  import { fade, scale } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import Button from './Button.svelte';
  import IconButton from './IconButton.svelte';
  import { backLayer, isCompactScreen } from '../back-layers.js';
  import {
    IconAlertTriangle,
    IconPaperclip,
    IconSend,
    IconTrash,
    IconX
  } from '../icons.js';

  export let open = false;
  export let mailboxes = [];
  export let defaultFrom = '';
  /** @type {null | { to?: string, subject?: string, body?: string, isReplyOrForward?: boolean }} */
  export let initialData = null;
  /** @type {(action: string, payload?: any) => Promise<any>} */
  export let tempMailApi;

  const dispatch = createEventDispatcher();

  let from = '';
  let to = '';
  let cc = '';
  let bcc = '';
  let showCc = false;
  let showBcc = false;
  let subject = '';
  let body = '';
  let attachments = [];
  let isReplyOrForward = false;

  let sending = false;
  let error = '';
  let fileInput;
  let discardConfirmOpen = false;
  let outboundReady = null;
  let outboundReason = '';

  $: if (open) {
    initFields();
  }

  $: availableSenders = mailboxes.length
    ? mailboxes.map((b) => b.address).filter(Boolean)
    : defaultFrom
      ? [defaultFrom]
      : [];

  function initFields() {
    from = defaultFrom || (mailboxes[0]?.address ?? '');
    if (initialData) {
      to = initialData.to || '';
      subject = initialData.subject || '';
      body = initialData.body || '';
      isReplyOrForward = Boolean(initialData.isReplyOrForward);
    } else {
      to = '';
      subject = '';
      body = '';
      isReplyOrForward = false;
    }
    cc = '';
    bcc = '';
    showCc = false;
    showBcc = false;
    attachments = [];
    error = '';
    discardConfirmOpen = false;
    checkOutboundStatus();
  }

  async function checkOutboundStatus() {
    try {
      const data = await tempMailApi('outbound-status');
      outboundReady = Boolean(data?.outbound?.ready);
      outboundReason = data?.outbound?.reason || '';
    } catch {
      outboundReady = false;
      outboundReason = 'Could not check outbound sending readiness.';
    }
  }

  function isDirty() {
    return Boolean(to.trim() || subject.trim() || body.trim() || attachments.length);
  }

  // Phones: Back closes the message, or asks first when there's unsaved text.
  const layer = backLayer(() => {
    handleCloseRequest();
    return open ? false : undefined;
  }, isCompactScreen);
  $: layer.sync(open);

  function handleCloseRequest() {
    if (isDirty()) {
      discardConfirmOpen = true;
      return;
    }
    close();
  }

  function forceDiscard() {
    discardConfirmOpen = false;
    close();
  }

  function close() {
    open = false;
    dispatch('close');
  }

  function handleFileSelect(e) {
    const files = Array.from(e.target?.files || []);
    if (!files.length) return;

    for (const file of files) {
      if (/\.(exe|bat|cmd|sh|vbs|scr|msi|ps1|com)$/i.test(file.name)) {
        error = `Executable files are not permitted: ${file.name}`;
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        error = `File "${file.name}" exceeds the 5MB size limit.`;
        continue;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        attachments = [
          ...attachments,
          {
            name: file.name,
            size: file.size,
            mime: file.type || 'application/octet-stream',
            dataUrl: event.target.result
          }
        ];
      };
      reader.readAsDataURL(file);
    }

    if (fileInput) fileInput.value = '';
  }

  function removeAttachment(index) {
    attachments = attachments.filter((_, i) => i !== index);
  }

  function formatSize(bytes) {
    if (!bytes) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  async function handleSend() {
    error = '';
    if (!from) {
      error = 'Please select a From sender address.';
      return;
    }
    if (!to.trim()) {
      error = 'Please enter at least one recipient (To).';
      return;
    }
    if (!body.trim()) {
      error = 'Please write a message before sending.';
      return;
    }

    sending = true;
    try {
      const payload = {
        from,
        to,
        cc: showCc ? cc : undefined,
        bcc: showBcc ? bcc : undefined,
        subject,
        text: body,
        attachments,
        isReplyOrForward
      };

      const result = await tempMailApi('send', payload);
      dispatch('sent', result);
      open = false;
    } catch (err) {
      error = err.message || 'Could not send email. Please try again.';
    } finally {
      sending = false;
    }
  }
</script>

{#if open}
  <div class="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4" role="presentation">
    <div
      class="absolute inset-0 bg-[color-mix(in_oklab,var(--color-ink)_45%,transparent)] transition-opacity"
      transition:fade={{ duration: 150 }}
      on:click={handleCloseRequest}
      role="presentation"
    ></div>

    <div
      class="relative flex flex-col w-full max-sm:h-[94vh] max-sm:rounded-t-[20px] sm:max-w-2xl sm:rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] shadow-2xl overflow-hidden max-h-[92vh]"
      transition:scale={{ start: 0.97, duration: 200, easing: cubicOut }}
      role="dialog"
      aria-modal="true"
      aria-label="New Message"
    >
      <!-- Header -->
      <header class="flex items-center justify-between border-b border-[var(--color-line)] bg-[var(--color-paper-2)] px-4 py-3 sm:px-5">
        <h2 class="text-[15px] font-semibold text-ink tracking-tight">
          {isReplyOrForward ? 'Reply to message' : 'New message'}
        </h2>
        <div class="flex items-center gap-1">
          <IconButton label="Close" size="sm" on:click={handleCloseRequest}>
            <IconX size={16} stroke={1.7} />
          </IconButton>
        </div>
      </header>

      <!-- Outbound Status Notice if Unconfigured -->
      {#if outboundReady === false}
        <div class="flex items-start gap-2.5 border-b border-amber-200/50 bg-amber-500/10 px-4 py-2.5 text-[12px] text-amber-800 dark:text-amber-300">
          <IconAlertTriangle size={16} class="shrink-0 mt-0.5" />
          <div class="min-w-0">
            <span class="font-semibold">Outbound sending configuration pending:</span>
            <span class="opacity-90">{outboundReason || 'Provider API key (e.g. RESEND_API_KEY) and DNS records (SPF/DKIM) must be added for @loginscout.com.'}</span>
          </div>
        </div>
      {/if}

      <!-- Compose Form -->
      <div class="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-3">
        {#if error}
          <div class="rounded-lg border border-red-500/20 bg-red-500/10 px-3.5 py-2 text-[13px] text-red-600 dark:text-red-400">
            {error}
          </div>
        {/if}

        <!-- From -->
        <div class="flex items-center gap-3 border-b border-[var(--color-line)] pb-2.5">
          <span class="w-16 text-[13px] font-medium text-mute shrink-0">From</span>
          {#if availableSenders.length > 1}
            <select
              bind:value={from}
              class="flex-1 bg-transparent text-[13px] font-medium text-ink focus:outline-none cursor-pointer"
            >
              {#each availableSenders as sender}
                <option value={sender}>{sender}</option>
              {/each}
            </select>
          {:else}
            <span class="text-[13px] font-medium text-ink">{from || 'No mailbox selected'}</span>
          {/if}
        </div>

        <!-- To -->
        <div class="flex items-center gap-3 border-b border-[var(--color-line)] pb-2.5">
          <span class="w-16 text-[13px] font-medium text-mute shrink-0">To</span>
          <input
            type="email"
            bind:value={to}
            placeholder="recipient@example.com"
            class="flex-1 bg-transparent text-[13px] text-ink placeholder:text-mute-2 focus:outline-none"
          />
          <div class="flex items-center gap-1.5 text-[12px] text-mute">
            {#if !showCc}
              <button
                type="button"
                class="hover:text-ink transition-colors px-1"
                on:click={() => (showCc = true)}
              >
                Cc
              </button>
            {/if}
            {#if !showBcc}
              <button
                type="button"
                class="hover:text-ink transition-colors px-1"
                on:click={() => (showBcc = true)}
              >
                Bcc
              </button>
            {/if}
          </div>
        </div>

        <!-- Cc (Optional) -->
        {#if showCc}
          <div class="flex items-center gap-3 border-b border-[var(--color-line)] pb-2.5">
            <span class="w-16 text-[13px] font-medium text-mute shrink-0">Cc</span>
            <input
              type="text"
              bind:value={cc}
              placeholder="optional@example.com"
              class="flex-1 bg-transparent text-[13px] text-ink placeholder:text-mute-2 focus:outline-none"
            />
          </div>
        {/if}

        <!-- Bcc (Optional) -->
        {#if showBcc}
          <div class="flex items-center gap-3 border-b border-[var(--color-line)] pb-2.5">
            <span class="w-16 text-[13px] font-medium text-mute shrink-0">Bcc</span>
            <input
              type="text"
              bind:value={bcc}
              placeholder="hidden@example.com"
              class="flex-1 bg-transparent text-[13px] text-ink placeholder:text-mute-2 focus:outline-none"
            />
          </div>
        {/if}

        <!-- Subject -->
        <div class="flex items-center gap-3 border-b border-[var(--color-line)] pb-2.5">
          <span class="w-16 text-[13px] font-medium text-mute shrink-0">Subject</span>
          <input
            type="text"
            bind:value={subject}
            placeholder="Subject of your email"
            class="flex-1 bg-transparent text-[13px] text-ink placeholder:text-mute-2 focus:outline-none font-medium"
          />
        </div>

        <!-- Body -->
        <div class="flex-1 min-h-[160px] flex flex-col">
          <textarea
            bind:value={body}
            placeholder="Write your message here..."
            class="flex-1 w-full bg-transparent text-[13px] text-ink placeholder:text-mute-2 focus:outline-none resize-none leading-relaxed font-sans"
          ></textarea>
        </div>

        <!-- Attachments List -->
        {#if attachments.length}
          <div class="border-t border-[var(--color-line)] pt-3 flex flex-col gap-1.5">
            <span class="text-[11px] font-medium uppercase tracking-wider text-mute">Attachments ({attachments.length})</span>
            <div class="flex flex-wrap gap-2">
              {#each attachments as att, i}
                <div class="flex items-center gap-2 rounded-md border border-[var(--color-line)] bg-[var(--color-paper-2)] px-2.5 py-1 text-[12px] text-ink">
                  <span class="max-w-[140px] truncate">{att.name}</span>
                  <span class="text-[11px] text-mute">{formatSize(att.size)}</span>
                  <button
                    type="button"
                    class="text-mute hover:text-red-500 transition-colors ml-1"
                    on:click={() => removeAttachment(i)}
                    title="Remove attachment"
                  >
                    <IconX size={13} />
                  </button>
                </div>
              {/each}
            </div>
          </div>
        {/if}

        <!-- Footer preview note -->
        <div class="border-t border-[var(--color-line)] pt-2 text-[11px] text-mute flex items-center justify-between">
          <span>Sent with <a href="https://loginscout.com" target="_blank" rel="noopener noreferrer" class="underline text-mute hover:text-ink">LoginScout</a> secure email will be appended.</span>
        </div>
      </div>

      <!-- Actions Bar -->
      <footer class="flex items-center justify-between border-t border-[var(--color-line)] bg-[var(--color-paper-2)] px-4 py-3 sm:px-5">
        <div class="flex items-center gap-2">
          <input
            type="file"
            multiple
            class="hidden"
            bind:this={fileInput}
            on:change={handleFileSelect}
          />
          <Button
            variant="ghost"
            size="sm"
            on:click={() => fileInput?.click()}
            title="Attach a file (Max 5MB)"
          >
            <IconPaperclip size={16} stroke={1.7} />
            <span class="max-sm:hidden">Attach file</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            on:click={handleCloseRequest}
            title="Discard draft"
          >
            <IconTrash size={16} stroke={1.7} />
            <span class="max-sm:hidden">Discard</span>
          </Button>
        </div>

        <div class="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            disabled={sending || outboundReady === false}
            loading={sending}
            on:click={handleSend}
          >
            <IconSend size={15} stroke={1.8} />
            <span>Send</span>
          </Button>
        </div>
      </footer>

      <!-- Discard Confirmation Dialog -->
      {#if discardConfirmOpen}
        <div class="absolute inset-0 z-20 flex items-center justify-center bg-[color-mix(in_oklab,var(--color-ink)_30%,transparent)] p-4">
          <div class="w-full max-w-xs rounded-xl border border-[var(--color-line)] bg-[var(--color-paper)] p-4 shadow-xl">
            <h3 class="text-[14px] font-semibold text-ink">Discard draft?</h3>
            <p class="mt-1 text-[12px] text-mute">Your message hasn't been sent. Any changes will be lost.</p>
            <div class="mt-4 flex items-center justify-end gap-2">
              <Button variant="ghost" size="sm" on:click={() => (discardConfirmOpen = false)}>
                Keep editing
              </Button>
              <Button variant="danger" size="sm" on:click={forceDiscard}>
                Discard
              </Button>
            </div>
          </div>
        </div>
      {/if}
    </div>
  </div>
{/if}
