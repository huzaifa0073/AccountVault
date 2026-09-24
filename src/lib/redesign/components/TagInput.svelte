<script>
  import { MAX_ACCOUNT_TAGS } from '../../../app/tags.js';
  import { IconX } from '../icons.js';

  /** @type {string[]} */
  export let tags = [];
  export let placeholder = 'Add a tag…';
  export let max = MAX_ACCOUNT_TAGS;
  export let hint = '';

  let draft = '';

  function add() {
    const next = draft.trim().replace(/,/g, '');
    if (!next || tags.includes(next) || tags.length >= max) {
      draft = '';
      return;
    }
    tags = [...tags, next];
    draft = '';
  }

  function remove(tag) {
    tags = tags.filter((t) => t !== tag);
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
    class="flex min-h-11 flex-wrap items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-2 py-1.5 focus-within:border-[var(--color-ink)]"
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
      placeholder={tags.length ? 'Add another…' : placeholder}
      class="h-8 min-w-[120px] flex-1 border-0 bg-transparent px-1.5 text-sm text-ink placeholder:text-mute-2 focus:outline-none"
      on:keydown={onKeydown}
    />
  </div>
  <p class="mt-1.5 text-[12px] text-mute">
    {hint || `Up to ${max} short tags. Press Enter to add.`}
  </p>
</div>
