<script context="module">
  let tagInputCount = 0;
</script>

<script>
  import { MAX_ACCOUNT_TAGS, MAX_TAG_LENGTH, validateAccountTag } from '../../../app/tags.js';
  import { IconX } from '../icons.js';

  /** @type {string[]} */
  export let tags = [];
  export let placeholder = 'Add a tag…';
  export let max = MAX_ACCOUNT_TAGS;
  export let hint = '';
  /** Accessible name for the text box; the placeholder alone is not a label. */
  export let label = 'Add a tag';

  const helpId = `rd-tag-input-help-${++tagInputCount}`;

  let draft = '';
  let error = '';
  $: atLimit = tags.length >= max;

  function add() {
    const result = validateAccountTag(draft, tags, max);
    error = result.error;
    if (!result.tag) return;
    tags = [...tags, result.tag];
    draft = '';
    error = '';
  }

  function remove(tag) {
    tags = tags.filter((t) => t !== tag);
    error = '';
  }

  function onKeydown(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      add();
      return;
    }
    if (e.key === 'Backspace' && !draft && tags.length) {
      tags = tags.slice(0, -1);
    }
  }
</script>

<div class={$$props.class || ''}>
  <div
    class="flex min-h-11 flex-wrap items-center gap-1.5 rounded-[var(--radius-md)] border {error ? 'border-[var(--color-danger)]' : 'border-[var(--color-line)]'} bg-[var(--color-paper-2)] px-2 py-1.5 focus-within:border-[var(--color-ink)]"
    role="group"
    aria-label="Account tags"
  >
    {#each tags as tag (tag)}
      <span
        class="inline-flex items-center gap-1 rounded-full bg-[var(--color-paper-3)] py-0.5 pl-2.5 pr-1 text-[12px] text-ink"
      >
        {tag}
        <button
          type="button"
          class="flex h-5 w-5 items-center justify-center rounded-full text-mute transition-colors duration-150 hover:text-ink"
          aria-label="Remove {tag}"
          on:click={() => remove(tag)}
        >
          <IconX size={12} stroke={2} />
        </button>
      </span>
    {/each}

    <input
      type="text"
      bind:value={draft}
      placeholder={atLimit ? 'Tag limit reached' : tags.length ? 'Add another…' : placeholder}
      disabled={atLimit}
      aria-label={label}
      aria-invalid={Boolean(error)}
      aria-describedby={helpId}
      class="h-8 min-w-[120px] flex-1 border-0 bg-transparent px-1.5 text-sm text-ink placeholder:text-mute-2 focus:outline-none"
      on:keydown={onKeydown}
      on:input={() => (error = '')}
    />
  </div>
  <p id={helpId} class="mt-1.5 flex items-center justify-between gap-2 text-[12px] {atLimit ? 'text-danger' : 'text-mute'}">
    <span>{atLimit ? `Limit reached. Remove a tag to add another.` : hint || `Up to ${max} tags, ${MAX_TAG_LENGTH} characters each. Press Enter to add.`}</span>
    <span class="shrink-0">{tags.length}/{max}</span>
  </p>
  {#if error}
    <p class="mt-1 text-[12px] text-danger" role="alert">{error}</p>
  {/if}
</div>
