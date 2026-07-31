<script>
  import { IconPhoto, IconUpload } from '../icons.js';

  export let label = 'Upload picture';
  export let hint = 'PNG, JPG, WEBP or SVG under 2 MB';
  export let preview = '';
  export let accept = 'image/png,image/jpeg,image/webp,image/svg+xml';

  let over = false;
  let error = '';

  function readFile(file) {
    error = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      error = 'Choose a PNG, JPG, WEBP, or SVG image.';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      error = 'Use an image smaller than 2 MB.';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      preview = String(reader.result || '');
    };
    reader.onerror = () => {
      error = 'That image could not be loaded. Try another file.';
    };
    reader.readAsDataURL(file);
  }
</script>

<div class={$$props.class || ''}>
  <label
    class="flex cursor-pointer items-center gap-3 rounded-[var(--radius-md)] border border-dashed px-3 py-3 transition-colors duration-150 {over
      ? 'border-[var(--color-ink)] bg-[var(--color-paper-3)]'
      : 'border-[var(--color-line)] bg-[var(--color-paper)] hover:border-[var(--color-mute-2)]'}"
    on:dragover|preventDefault={() => (over = true)}
    on:dragleave={() => (over = false)}
    on:drop|preventDefault={(e) => {
      over = false;
      readFile(e.dataTransfer?.files?.[0]);
    }}
  >
    <span
      class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-line)] bg-[var(--color-paper-2)] text-mute"
    >
      {#if preview}
        <img src={preview} alt="" class="h-full w-full object-cover" />
      {:else}
        <IconPhoto size={18} stroke={1.6} />
      {/if}
    </span>
    <span class="min-w-0 flex-1">
      <span class="flex items-center gap-1.5 text-[13px] font-medium text-ink">
        <IconUpload size={15} stroke={1.7} />
        {label}
      </span>
      <span class="mt-0.5 block text-[12px] text-mute">{hint}</span>
    </span>
    <input
      type="file"
      {accept}
      class="sr-only"
      on:change={(e) => readFile(e.currentTarget.files?.[0])}
    />
  </label>
  {#if error}
    <p class="mt-1.5 text-[12px] text-danger">{error}</p>
  {/if}
</div>
