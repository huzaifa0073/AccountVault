<script>
  import { createEventDispatcher } from 'svelte';
  import Button from './Button.svelte';
  import Field from './Field.svelte';
  import MailboxLogo from './MailboxLogo.svelte';
  import Modal from './Modal.svelte';
  import { IconTrash, IconUpload } from '../icons.js';
  import {
    MAILBOX_COLOR_OPTIONS,
    MAILBOX_ICON_OPTIONS,
    displayName,
    resolveAppearance,
    shrinkImage
  } from '../mailbox-appearance.js';

  /** @type {any} */
  export let box = null;
  export let busy = false;

  const dispatch = createEventDispatcher();

  let name = '';
  let icon = 'mail';
  let color = 'green';
  let image = '';
  let uploadError = '';
  let loadedFor = '';
  /** @type {HTMLInputElement} */
  let fileInput;

  $: if (box && box.address !== loadedFor) {
    const current = resolveAppearance(box);
    loadedFor = box.address;
    name = displayName(box);
    icon = current.icon;
    color = current.color;
    image = current.image;
    uploadError = '';
  }
  $: if (!box) loadedFor = '';

  async function onFile(event) {
    uploadError = '';
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    try {
      image = await shrinkImage(file);
    } catch (err) {
      uploadError = err?.message || 'Could not use that image.';
    }
  }

  function save() {
    dispatch('save', { address: box.address, label: name, icon, color, image });
  }
</script>

<Modal open={Boolean(box)} title="Change logo" subtitle={box?.address || ''} on:close={() => dispatch('close')}>
  {#if box}
    <form class="grid gap-4" on:submit|preventDefault={save}>
      <div class="flex items-center gap-3">
        <MailboxLogo appearance={{ icon, color, image }} size={52} />
        <div class="min-w-0 flex-1">
          <Field label="Name" bind:value={name} placeholder="Support" />
        </div>
      </div>

      <fieldset disabled={Boolean(image)} class:opacity-40={Boolean(image)}>
        <legend class="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-mute">Icon</legend>
        <div class="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
          {#each MAILBOX_ICON_OPTIONS as option (option.key)}
            <button
              type="button"
              class="flex h-9 items-center justify-center rounded-[10px] bg-[var(--color-paper-2)] text-ink transition-colors hover:bg-[var(--color-paper-3)] {icon === option.key
                ? 'ring-2 ring-[var(--color-ok)]'
                : ''}"
              aria-label={option.label}
              aria-pressed={icon === option.key}
              title={option.label}
              on:click={() => (icon = option.key)}
            >
              <svelte:component this={option.icon} size={17} stroke={1.8} />
            </button>
          {/each}
        </div>

        <p class="mb-2 mt-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-mute">Colour</p>
        <div class="flex flex-wrap gap-2.5">
          {#each MAILBOX_COLOR_OPTIONS as option (option.key)}
            <button
              type="button"
              class="h-7 w-7 rounded-full transition-transform hover:scale-110 {color === option.key
                ? 'ring-2 ring-[var(--color-ok)] ring-offset-2 ring-offset-[var(--color-paper)]'
                : ''}"
              style="background:linear-gradient(135deg, {option.from}, {option.to})"
              aria-label={option.label}
              aria-pressed={color === option.key}
              title={option.label}
              on:click={() => (color = option.key)}
            ></button>
          {/each}
        </div>
      </fieldset>

      <div>
        <input bind:this={fileInput} type="file" accept="image/png,image/jpeg,image/webp,image/gif" class="hidden" on:change={onFile} />
        {#if image}
          <div class="flex items-center gap-2">
            <Button type="button" variant="secondary" size="sm" on:click={() => fileInput.click()}>
              <IconUpload size={15} stroke={1.7} />
              Replace image
            </Button>
            <Button type="button" variant="ghost" size="sm" on:click={() => (image = '')}>
              <IconTrash size={15} stroke={1.7} />
              Use an icon instead
            </Button>
          </div>
        {:else}
          <button
            type="button"
            class="flex h-10 w-full items-center justify-center gap-2 rounded-[10px] border border-dashed border-[var(--color-line)] text-[13px] text-mute transition-colors hover:border-[var(--color-mute-2)] hover:text-ink"
            on:click={() => fileInput.click()}
          >
            <IconUpload size={15} stroke={1.7} />
            Or upload an image (PNG, JPG, WebP)
          </button>
        {/if}
        {#if uploadError}
          <p class="mt-1.5 text-[12px] text-danger" role="alert">{uploadError}</p>
        {/if}
      </div>

      <div class="flex justify-end gap-2 pt-1">
        <Button type="button" variant="secondary" on:click={() => dispatch('close')}>Cancel</Button>
        <Button type="submit" disabled={busy}>Save</Button>
      </div>
    </form>
  {/if}
</Modal>
