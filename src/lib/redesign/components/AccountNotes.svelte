<script>
  import { onDestroy } from 'svelte';
  import CopyButton from './CopyButton.svelte';
  import { copyText } from './copy-text.js';
  import { formatNote, isSingleEmail } from '../note-format.js';
  import { IconCheck, IconCopy, IconNotes } from '../icons.js';

  /** The note exactly as stored. Display only; never rewritten. */
  export let note = '';

  // Tall enough that typical notes (a few rows, even on phones) never collapse.
  const COLLAPSED_HEIGHT = 360;

  $: blocks = formatNote(note);

  let expanded = false;
  let overflowing = false;
  let copiedEmail = '';
  let copyTimer;

  /** Only offer "Show more" when the collapsed card really hides content. */
  function measure(node) {
    const check = () => {
      overflowing = node.scrollHeight > COLLAPSED_HEIGHT + 8;
    };
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(check) : null;
    observer?.observe(node);
    check();
    return { update: check, destroy: () => observer?.disconnect() };
  }

  async function copyEmail(email) {
    if (!(await copyText(email))) return;
    copiedEmail = email;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (copiedEmail = ''), 1400);
  }

  onDestroy(() => clearTimeout(copyTimer));
</script>

<!-- Text with each detected email shown as a chip with its own copy button. -->
{#snippet parts(list)}{#each list as part}{#if 'email' in part}<span class="notes-chip"
        ><span class="notes-email">{part.email}</span><button
          type="button"
          class="notes-chip-copy"
          aria-label="Copy {part.email}"
          on:click={() => copyEmail(part.email)}
          >{#if copiedEmail === part.email}<IconCheck size={12} stroke={2} class="text-ok" />{:else}<IconCopy
              size={12}
              stroke={1.8}
            />{/if}</button
        ></span
      >{:else}{part.text}{/if}{/each}{/snippet}

<section class="mt-5">
  <div class="flex items-center justify-between gap-2">
    <p class="flex items-center gap-1.5 text-[12px] font-medium text-mute">
      <IconNotes size={13} stroke={1.8} />
      Notes
    </p>
    <CopyButton value={note} label="Copy notes" variant="tile" />
  </div>

  <div class="mt-2 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)]">
    <div
      class="notes-body relative overflow-hidden px-3 py-1"
      class:collapsed={!expanded && overflowing}
      style={!expanded && overflowing ? `max-height:${COLLAPSED_HEIGHT}px` : ''}
      use:measure={note}
    >
      {#each blocks as block, i}
        <div class="notes-block py-2" class:border-t={i > 0}>
          {#if block.type === 'field'}
            <p class="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-mute">{block.label}</p>
            {#if isSingleEmail(block.parts)}
              {@const email = block.parts.find((part) => 'email' in part).email}
              <div class="mt-0.5 flex min-w-0 items-center justify-between gap-2">
                <span class="notes-email min-w-0 text-[13.5px] font-medium text-ink">{email}</span>
                <CopyButton value={email} label="Copy {block.label}" variant="tile" />
              </div>
            {:else}
              <p class="notes-text mt-0.5 text-[13.5px] leading-relaxed text-ink">{@render parts(block.parts)}</p>
            {/if}
          {:else}
            <p class="notes-text text-[13.5px] leading-relaxed text-ink">{@render parts(block.parts)}</p>
          {/if}
        </div>
      {/each}
    </div>

    {#if overflowing}
      <button
        type="button"
        class="w-full border-t border-[var(--color-line)] px-3 py-2 text-left text-[12.5px] font-medium text-mute hover:text-ink"
        aria-expanded={expanded}
        on:click={() => (expanded = !expanded)}
      >
        {expanded ? 'Show less' : 'Show more'}
      </button>
    {/if}
  </div>
</section>

<style>
  .notes-block.border-t {
    border-color: color-mix(in oklab, var(--color-line) 70%, transparent);
  }

  .notes-text {
    white-space: pre-line;
    overflow-wrap: anywhere;
  }

  .notes-email {
    overflow-wrap: anywhere;
  }

  .notes-chip {
    display: inline-flex;
    max-width: 100%;
    align-items: center;
    gap: 2px;
    margin: 0 1px;
    padding: 0 2px 0 6px;
    border-radius: 6px;
    background: color-mix(in oklab, var(--color-accent) 14%, transparent);
    color: var(--color-ink);
    font-weight: 500;
    vertical-align: baseline;
  }

  .notes-chip .notes-email {
    min-width: 0;
  }

  .notes-chip-copy {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border-radius: 5px;
    color: var(--color-mute);
  }

  .notes-chip-copy:hover {
    color: var(--color-ink);
    background: color-mix(in oklab, var(--color-ink) 10%, transparent);
  }

  .notes-chip-copy:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 1px;
  }

  .collapsed {
    -webkit-mask-image: linear-gradient(to bottom, #000 72%, transparent);
    mask-image: linear-gradient(to bottom, #000 72%, transparent);
  }
</style>
