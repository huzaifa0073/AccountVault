<script>
  import { onDestroy } from 'svelte';
  import {
    attachmentLimitFor,
    formatBytes,
    guessAttachmentKind,
    SUPPORT_ACCEPT,
    SUPPORT_LIMITS
  } from '$lib/support-shared.js';
  import { adminSupportApi, supportApi, uploadSupportFile } from '$lib/support-client.js';
  import { IconFileText, IconPaperclip, IconPhoto, IconPlayerPlay, IconX } from '../../icons.js';

  /** Vault mailCredentials for username vaults; ignored for admins. */
  export let credentials = {};
  export let admin = false;
  export let disabled = false;
  export let compact = false;
  /** @type {{ key: string, name: string, size: number, kind: string, progress: number, status: 'uploading' | 'done' | 'error', id?: string, error?: string, preview?: string, abort?: () => void }[]} */
  export let items = [];

  let input;
  let dragging = false;
  let notice = '';
  let seq = 0;

  export function reset() {
    items.forEach((item) => item.preview && URL.revokeObjectURL(item.preview));
    items = [];
    notice = '';
  }

  function update(key, patch) {
    items = items.map((item) => (item.key === key ? { ...item, ...patch } : item));
  }

  function addFiles(fileList) {
    notice = '';
    const files = [...(fileList || [])];
    for (const file of files) {
      if (items.length >= SUPPORT_LIMITS.attachmentsPerMessage) {
        notice = `You can attach up to ${SUPPORT_LIMITS.attachmentsPerMessage} files.`;
        break;
      }
      const kind = guessAttachmentKind(file.name, file.type);
      if (!kind) {
        notice = `${file.name}: use PNG, JPG, WebP, MP4, WebM, PDF, or a text log.`;
        continue;
      }
      const limit = attachmentLimitFor(kind);
      if (file.size > limit) {
        notice = `${file.name} is too large (max ${formatBytes(limit)}).`;
        continue;
      }
      const key = `f${++seq}`;
      const preview = kind === 'image' ? URL.createObjectURL(file) : '';
      const upload = uploadSupportFile(file, {
        credentials,
        admin,
        onProgress: (fraction) => update(key, { progress: fraction })
      });
      items = [
        ...items,
        { key, name: file.name, size: file.size, kind, progress: 0, status: 'uploading', preview, abort: upload.abort }
      ];
      upload.promise
        .then((attachment) => update(key, { status: 'done', progress: 1, id: attachment.id, abort: undefined }))
        .catch((error) => {
          if (error?.aborted) return;
          update(key, { status: 'error', error: error.message, abort: undefined });
        });
    }
  }

  async function remove(item) {
    items = items.filter((entry) => entry.key !== item.key);
    if (item.preview) URL.revokeObjectURL(item.preview);
    if (item.status === 'uploading') item.abort?.();
    if (item.status === 'done' && item.id) {
      const request = admin
        ? adminSupportApi('supportRemoveAttachment', { attachmentId: item.id })
        : supportApi('removeAttachment', { attachmentId: item.id }, credentials);
      request.catch(() => {});
    }
  }

  function onDrop(event) {
    event.preventDefault();
    dragging = false;
    if (!disabled) addFiles(event.dataTransfer?.files);
  }

  function onPick(event) {
    addFiles(event.currentTarget.files);
    event.currentTarget.value = '';
  }

  onDestroy(() => {
    items.forEach((item) => {
      if (item.preview) URL.revokeObjectURL(item.preview);
      if (item.status === 'uploading') item.abort?.();
    });
  });
</script>

<div
  class="rounded-[var(--radius-md)] border border-dashed transition-colors duration-150 {dragging
    ? 'border-[var(--color-accent)] bg-[color-mix(in_oklab,var(--color-accent)_8%,transparent)]'
    : 'border-[var(--color-line)] bg-[var(--color-paper-2)]'} {compact ? 'p-2' : 'p-3'}"
  role="group"
  aria-label="Attachments"
  on:dragenter|preventDefault={() => !disabled && (dragging = true)}
  on:dragover|preventDefault={() => !disabled && (dragging = true)}
  on:dragleave={() => (dragging = false)}
  on:drop={onDrop}
>
  <input
    bind:this={input}
    type="file"
    class="sr-only"
    multiple
    accept={SUPPORT_ACCEPT}
    tabindex="-1"
    aria-hidden="true"
    on:change={onPick}
  />
  <div class="flex flex-wrap items-center gap-2">
    <button
      type="button"
      class="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-[var(--color-paper)] px-3 text-[13px] font-medium text-ink transition-colors hover:bg-[var(--color-paper-3)] disabled:opacity-40"
      {disabled}
      on:click={() => input?.click()}
    >
      <IconPaperclip size={15} stroke={1.8} />
      Add attachment
    </button>
    {#if !compact}
      <span class="hidden text-[12px] text-mute sm:inline">or drop files here · images up to 8 MB, video up to 25 MB</span>
    {/if}
  </div>

  {#if items.length}
    <ul class="mt-2 grid gap-1.5">
      {#each items as item (item.key)}
        <li class="flex min-w-0 items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] px-2.5 py-2">
          <span class="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-[var(--color-paper-3)] text-mute">
            {#if item.preview}
              <img src={item.preview} alt="" class="h-full w-full object-cover" />
            {:else if item.kind === 'video'}
              <IconPlayerPlay size={16} stroke={1.8} />
            {:else if item.kind === 'image'}
              <IconPhoto size={16} stroke={1.8} />
            {:else}
              <IconFileText size={16} stroke={1.8} />
            {/if}
          </span>
          <span class="min-w-0 flex-1">
            <span class="block truncate text-[13px] font-medium text-ink">{item.name}</span>
            {#if item.status === 'error'}
              <span class="block truncate text-[12px] text-danger">{item.error}</span>
            {:else if item.status === 'uploading'}
              <span class="mt-1 block h-1.5 overflow-hidden rounded-full bg-[var(--color-paper-3)]" role="progressbar" aria-label="Uploading {item.name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(item.progress * 100)}>
                <span class="block h-full rounded-full bg-[var(--color-accent)] transition-[width] duration-150" style="width: {Math.max(4, Math.round(item.progress * 100))}%"></span>
              </span>
            {:else}
              <span class="block text-[12px] text-mute">{formatBytes(item.size)} · ready</span>
            {/if}
          </span>
          <button
            type="button"
            class="grid h-8 w-8 shrink-0 place-items-center rounded-full text-mute transition-colors hover:bg-[var(--color-paper-3)] hover:text-ink"
            aria-label="Remove {item.name}"
            on:click={() => remove(item)}
          >
            <IconX size={15} stroke={2} />
          </button>
        </li>
      {/each}
    </ul>
  {/if}
  {#if notice}
    <p class="mt-2 text-[12px] text-danger" role="alert">{notice}</p>
  {/if}
</div>
