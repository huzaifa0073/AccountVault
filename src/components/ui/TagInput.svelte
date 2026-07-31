<script>
  import { IconX } from '@tabler/icons-svelte';
  import {
    MAX_ACCOUNT_TAGS,
    MAX_TAG_LENGTH,
    formatTagLabel,
    normalizeTag,
    parseAccountTags,
    serializeAccountTags
  } from '../../app/tags.js';

  export let value = '';
  export let id = '';
  export let placeholder = 'main, alt, ranked';
  export let disabled = false;
  export let onChange = (_next = '') => {};

  let draft = '';
  let inputEl;

  $: tags = parseAccountTags(value);
  $: atLimit = tags.length >= MAX_ACCOUNT_TAGS;

  function emitTags(nextTags) {
    onChange(serializeAccountTags(nextTags));
  }

  function addDraft() {
    if (disabled || atLimit) {
      draft = '';
      return;
    }

    const tag = normalizeTag(draft);
    draft = '';
    if (!tag || tags.includes(tag)) return;
    emitTags([...tags, tag]);
  }

  function removeTag(tag) {
    if (disabled) return;
    emitTags(tags.filter((item) => item !== tag));
    inputEl?.focus();
  }

  function handleKeydown(event) {
    if (event.key === 'Enter' || event.key === ',' || event.key === ' ' || event.key === 'Tab') {
      if (!draft.trim()) {
        if (event.key === 'Enter') event.preventDefault();
        return;
      }
      event.preventDefault();
      addDraft();
      return;
    }

    if (event.key === 'Backspace' && !draft && tags.length) {
      event.preventDefault();
      removeTag(tags[tags.length - 1]);
    }
  }

  function handlePaste(event) {
    const text = event.clipboardData?.getData('text') || '';
    if (!text) return;
    event.preventDefault();
    const incoming = parseAccountTags(`${draft} ${text}`);
    const merged = [];
    for (const tag of [...tags, ...incoming]) {
      if (merged.includes(tag)) continue;
      merged.push(tag);
      if (merged.length >= MAX_ACCOUNT_TAGS) break;
    }
    draft = '';
    emitTags(merged);
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<div
  class="tag-input"
  class:is-disabled={disabled}
  class:at-limit={atLimit}
  role="group"
  aria-label="Account tags"
  on:click={() => inputEl?.focus()}
>
  {#each tags as tag (tag)}
    <span class="tag-chip">
      <span>{formatTagLabel(tag)}</span>
      <button
        class="tag-chip-remove"
        type="button"
        disabled={disabled}
        aria-label={`Remove ${formatTagLabel(tag)}`}
        on:click|stopPropagation={() => removeTag(tag)}
      >
        <IconX size={12} stroke={2.2} aria-hidden="true" />
      </button>
    </span>
  {/each}

  {#if !atLimit}
    <input
      {id}
      bind:this={inputEl}
      class="tag-input-field"
      type="text"
      {disabled}
      maxlength={MAX_TAG_LENGTH}
      placeholder={tags.length ? 'Add another…' : placeholder}
      autocomplete="off"
      spellcheck="false"
      aria-label="Add a short tag"
      bind:value={draft}
      on:keydown={handleKeydown}
      on:paste={handlePaste}
      on:blur={addDraft}
    />
  {/if}
</div>

<small class="tag-input-hint">
  Up to {MAX_ACCOUNT_TAGS} short tags. Press space or Enter to add.
  {#if tags.length}
    <span>{tags.length}/{MAX_ACCOUNT_TAGS}</span>
  {/if}
</small>

<style>
  :global {
    .tag-input {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      min-height: 42px;
      border: 1px solid color-mix(in srgb, var(--border) 88%, transparent);
      border-radius: 11px;
      padding: 6px 8px;
      background: color-mix(in srgb, var(--input-bg, var(--panel-strong)) 92%, transparent);
      cursor: text;
      transition:
        border-color 160ms ease,
        box-shadow 160ms ease,
        background-color 160ms ease;
    }

    .tag-input:focus-within {
      border-color: color-mix(in srgb, var(--accent) 58%, var(--border));
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 12%, transparent);
    }

    .tag-input.at-limit {
      cursor: default;
    }

    .tag-input.is-disabled {
      opacity: 0.6;
      pointer-events: none;
    }

    .tag-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      max-width: 100%;
      min-height: 26px;
      padding: 0 4px 0 8px;
      border: 1px solid color-mix(in srgb, var(--accent) 36%, var(--border));
      border-radius: 999px;
      background: color-mix(in srgb, var(--accent) 14%, transparent);
      color: color-mix(in srgb, var(--accent) 86%, var(--text));
      font-size: 0.72rem;
      font-weight: 750;
    }

    .tag-chip-remove {
      display: inline-grid;
      place-items: center;
      width: 18px;
      height: 18px;
      border: 0;
      border-radius: 999px;
      padding: 0;
      background: transparent;
      color: inherit;
      cursor: pointer;
    }

    .tag-chip-remove:hover,
    .tag-chip-remove:focus-visible {
      background: color-mix(in srgb, var(--accent) 18%, transparent);
      outline: none;
    }

    .tag-input-field {
      flex: 1 1 96px;
      min-width: 96px;
      height: 28px;
      min-height: 28px !important;
      border: 0 !important;
      padding: 0 4px !important;
      background: transparent !important;
      box-shadow: none !important;
      outline: none !important;
      color: var(--text);
      font-size: 0.8rem;
      font-weight: 600;
    }

    .tag-input-field:focus {
      transform: none !important;
    }
  }
</style>
