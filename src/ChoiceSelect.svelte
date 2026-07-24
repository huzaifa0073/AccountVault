<script>
  import { tick } from 'svelte';
  import { IconArchive, IconCalendarX, IconCheck, IconChevronDown } from '@tabler/icons-svelte';

  export let id = 'choice-select';
  export let value = '';
  export let options = [];
  export let ariaLabel = 'Choose an option';
  export let compact = false;
  export let narrow = false;
  export let onChange = null;

  let open = false;
  let root;
  let trigger;
  let optionButtons = [];
  let alignRight = false;

  function isSelected(optionValue, selectedValue = value) {
    return String(optionValue ?? '').trim().toLowerCase() === String(selectedValue ?? '').trim().toLowerCase();
  }

  $: selected = options.find((option) => isSelected(option.value, value)) ?? options[0] ?? null;

  function horizontalClipBounds() {
    let left = 12;
    let right = window.innerWidth - 12;
    let ancestor = root?.parentElement;

    while (ancestor) {
      const style = getComputedStyle(ancestor);
      if (/(hidden|clip|auto|scroll)/.test(style.overflowX)) {
        const rect = ancestor.getBoundingClientRect();
        left = Math.max(left, rect.left);
        right = Math.min(right, rect.right);
      }
      ancestor = ancestor.parentElement;
    }

    return { left, right };
  }

  function updateMenuAlignment() {
    if (!root) return;

    const rect = root.getBoundingClientRect();
    const preferredWidth = compact ? 320 : narrow ? 220 : rect.width;
    const bounds = horizontalClipBounds();
    const fitsRight = rect.left + preferredWidth <= bounds.right;
    const fitsLeft = rect.right - preferredWidth >= bounds.left;

    alignRight = !fitsRight && fitsLeft;
  }

  async function openMenu(direction = 'selected') {
    updateMenuAlignment();
    open = true;
    await tick();

    const selectedIndex = Math.max(0, options.findIndex((option) => isSelected(option.value)));
    const targetIndex = direction === 'last' ? options.length - 1 : selectedIndex;
    optionButtons[targetIndex]?.focus();
  }

  function closeMenu({ restoreFocus = true } = {}) {
    open = false;
    if (restoreFocus) tick().then(() => trigger?.focus());
  }

  function choose(option) {
    value = option.value;
    onChange?.(option.value);
    closeMenu();
  }

  function hideBrokenOptionIcon(event) {
    const image = event.currentTarget;
    image.hidden = true;
    const fallback = image.previousElementSibling;
    if (fallback) fallback.hidden = false;
  }

  function showLoadedOptionIcon(event) {
    const image = event.currentTarget;
    image.hidden = false;
    const fallback = image.previousElementSibling;
    if (fallback) fallback.hidden = true;
  }

  function handleTriggerKeydown(event) {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openMenu();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      openMenu('last');
    }
  }

  function handleMenuKeydown(event) {
    const currentIndex = optionButtons.indexOf(document.activeElement);

    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
      return;
    }

    if ((event.key === 'Enter' || event.key === ' ') && currentIndex >= 0) {
      event.preventDefault();
      choose(options[currentIndex]);
      return;
    }

    if (event.key === 'Tab') {
      open = false;
      return;
    }

    let nextIndex = currentIndex;
    if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % options.length;
    else if (event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + options.length) % options.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = options.length - 1;
    else return;

    event.preventDefault();
    optionButtons[nextIndex]?.focus();
  }

  function handleWindowPointerdown(event) {
    if (open && root && !root.contains(event.target)) closeMenu({ restoreFocus: false });
  }
</script>

<svelte:window
  on:pointerdown={handleWindowPointerdown}
  on:resize={() => open && updateMenuAlignment()}
/>

<div class:compact class:narrow class:open class:align-right={alignRight} class="choice-select" bind:this={root}>
  <button
    class:has-marker={Boolean(selected?.tone)}
    class="choice-trigger"
    type="button"
    aria-label={ariaLabel}
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-controls={`${id}-menu`}
    bind:this={trigger}
    on:click={() => (open ? closeMenu({ restoreFocus: false }) : openMenu())}
    on:keydown={handleTriggerKeydown}
  >
    {#if selected?.iconUrl}
      <span class="choice-brand-icon" aria-hidden="true">
        <span>{selected.label?.trim().slice(0, 1).toUpperCase() || '?'}</span>
        <img
          src={selected.iconUrl}
          alt=""
          on:load={showLoadedOptionIcon}
          on:error={hideBrokenOptionIcon}
        />
      </span>
    {/if}
    {#if selected?.tone}
      <span class={`choice-status-icon ${selected.tone}`} aria-hidden="true">
        {#if selected.tone === 'active'}
          <span class="choice-marker"></span>
        {:else if selected.tone === 'obsolete'}
          <span class="choice-status-glyph obsolete-glyph">
            <IconArchive size={17} stroke={2.2} />
          </span>
        {:else if selected.tone === 'expired'}
          <span class="choice-status-glyph expired-glyph">
            <IconCalendarX size={17} stroke={2.2} />
          </span>
        {/if}
      </span>
    {/if}
    <span class="choice-trigger-copy">{selected?.label ?? 'Choose'}</span>
    <span class="choice-chevron" aria-hidden="true">
      <IconChevronDown size={17} stroke={2.1} />
    </span>
  </button>

  {#if open}
    <div
      id={`${id}-menu`}
      class="choice-menu"
      role="listbox"
      aria-label={ariaLabel}
      tabindex="-1"
      on:keydown={handleMenuKeydown}
    >
      {#each options as option, index}
        <button
          class:has-marker={Boolean(option.tone)}
          class:selected={isSelected(option.value)}
          class="choice-option"
          type="button"
          role="option"
          aria-selected={isSelected(option.value)}
          bind:this={optionButtons[index]}
          on:click={() => choose(option)}
        >
          {#if option.iconUrl}
            <span class="choice-brand-icon" aria-hidden="true">
              <span>{option.label?.trim().slice(0, 1).toUpperCase() || '?'}</span>
              <img
                src={option.iconUrl}
                alt=""
                on:load={showLoadedOptionIcon}
                on:error={hideBrokenOptionIcon}
              />
            </span>
          {/if}
          {#if option.tone}
            <span class={`choice-status-icon ${option.tone}`} aria-hidden="true">
              {#if option.tone === 'active'}
                <span class="choice-marker"></span>
              {:else if option.tone === 'obsolete'}
                <span class="choice-status-glyph obsolete-glyph">
                  <IconArchive size={17} stroke={2.2} />
                </span>
              {:else if option.tone === 'expired'}
                <span class="choice-status-glyph expired-glyph">
                  <IconCalendarX size={17} stroke={2.2} />
                </span>
              {/if}
            </span>
          {/if}
          <span class="choice-option-copy">
            <strong>{option.label}</strong>
            {#if option.description}<small>{option.description}</small>{/if}
          </span>
          <span class="choice-check" class:visible={option.value === value} aria-hidden="true">
            <IconCheck size={17} stroke={2.4} />
          </span>
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .choice-select {
    position: relative;
    min-width: 0;
    z-index: auto;
  }

  .choice-select.open {
    z-index: var(--layer-popover, 60);
  }

  .choice-trigger,
  .choice-option {
    display: grid;
    width: 100%;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    color: var(--text);
    text-align: left;
  }

  .choice-trigger.has-marker,
  .choice-option.has-marker,
  .choice-trigger:has(.choice-brand-icon),
  .choice-option:has(.choice-brand-icon) {
    grid-template-columns: auto minmax(0, 1fr) auto;
  }

  .choice-brand-icon {
    position: relative;
    display: grid;
    width: 28px;
    height: 28px;
    place-items: center;
    overflow: hidden;
    border: 1px solid var(--brand-icon-edge);
    border-radius: 9px;
    background: var(--brand-icon-surface);
    color: var(--accent);
    font-size: 0.72rem;
    font-weight: 900;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.74),
      0 4px 10px var(--brand-icon-shadow);
  }

  .choice-brand-icon > * {
    grid-area: 1 / 1;
  }

  .choice-brand-icon img {
    width: 100%;
    height: 100%;
    padding: 3px;
    object-fit: contain;
    background: var(--brand-icon-surface);
    filter:
      drop-shadow(0 1px 1px rgba(255, 255, 255, 0.76))
      drop-shadow(0 0 1.2px rgba(9, 20, 38, 0.7));
  }

  .choice-trigger {
    min-height: 46px;
    gap: 11px;
    border: 1px solid var(--border);
    border-radius: 16px;
    padding: 0 14px;
    background: var(--input-bg, var(--panel-strong));
    box-shadow: inset 0 1px 0 color-mix(in srgb, var(--text) 5%, transparent);
    font: inherit;
    font-weight: 820;
    transition:
      transform 170ms cubic-bezier(0.16, 1, 0.3, 1),
      border-color 170ms ease,
      background-color 170ms ease,
      box-shadow 170ms ease;
  }

  .choice-trigger:hover {
    border-color: color-mix(in srgb, var(--accent) 42%, var(--border));
  }

  .choice-trigger:focus-visible,
  .choice-select.open .choice-trigger {
    border-color: color-mix(in srgb, var(--accent) 74%, var(--border));
    outline: 2px solid color-mix(in srgb, var(--accent) 46%, transparent);
    outline-offset: 1px;
    box-shadow: inset 0 1px 0 color-mix(in srgb, var(--text) 7%, transparent);
    transform: translateY(-1px);
  }

  .choice-trigger:active {
    transform: translateY(0) scale(0.99);
  }

  .choice-trigger-copy {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .choice-chevron {
    display: grid;
    width: 20px;
    height: 20px;
    flex: 0 0 auto;
    place-items: center;
    color: var(--muted);
    transform-origin: 50% 50%;
    transition:
      color 160ms ease,
      transform 220ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  .choice-chevron :global(svg) {
    display: block;
  }

  .choice-select.open .choice-chevron {
    color: var(--accent);
    transform: rotate(180deg);
  }

  .choice-menu {
    position: absolute;
    top: calc(100% + 8px);
    left: 0;
    right: 0;
    z-index: 1;
    display: grid;
    max-height: 330px;
    gap: 5px;
    overflow-y: auto;
    overscroll-behavior: contain;
    border: 1px solid color-mix(in srgb, var(--accent) 30%, var(--border));
    border-radius: 16px;
    padding: 7px;
    background:
      linear-gradient(155deg, color-mix(in srgb, var(--brand-icon-surface) 12%, var(--panel-strong)), var(--panel-strong));
    box-shadow:
      0 22px 50px color-mix(in srgb, var(--page) 58%, transparent),
      inset 0 1px 0 color-mix(in srgb, white 14%, transparent);
    animation: choice-menu-enter 180ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  .compact .choice-menu {
    right: auto;
    width: min(320px, calc(100vw - 32px));
  }

  .choice-select.align-right .choice-menu {
    right: 0;
    left: auto;
  }

  .choice-select.narrow .choice-menu {
    right: auto;
    width: min(220px, calc(100vw - 32px));
  }

  .choice-select.narrow .choice-option {
    min-height: 44px;
    padding: 7px 9px;
  }

  .choice-option {
    min-height: 52px;
    gap: 11px;
    border: 1px solid transparent;
    border-radius: 12px;
    padding: 9px 10px;
    background: transparent;
    font: inherit;
    transition:
      transform 150ms cubic-bezier(0.16, 1, 0.3, 1),
      border-color 150ms ease,
      background-color 150ms ease;
  }

  .choice-option:hover,
  .choice-option:focus-visible {
    border-color: color-mix(in srgb, var(--accent) 32%, var(--border));
    outline: none;
    background: var(--accent-soft);
    transform: translateX(2px);
  }

  .choice-option.selected {
    border-color: color-mix(in srgb, var(--accent) 44%, var(--border));
    background: color-mix(in srgb, var(--accent-soft) 78%, var(--panel-strong));
  }

  .choice-option-copy {
    display: grid;
    min-width: 0;
    gap: 2px;
  }

  .choice-option-copy strong {
    color: var(--text);
    font-size: 0.84rem;
    line-height: 1.2;
  }

  .choice-option-copy small {
    color: var(--muted);
    font-size: 0.72rem;
    font-weight: 650;
    line-height: 1.35;
  }

  .choice-check {
    display: grid;
    width: 24px;
    height: 24px;
    place-items: center;
    border-radius: 8px;
    color: var(--accent);
    opacity: 0;
    transform: scale(0.72);
    transition:
      opacity 150ms ease,
      transform 180ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  .choice-check.visible {
    opacity: 1;
    transform: scale(1);
  }

  .choice-status-icon {
    position: relative;
    display: grid;
    width: 26px;
    height: 26px;
    align-self: center;
    justify-self: center;
    flex: 0 0 26px;
    place-items: center;
    border-radius: 9px;
    line-height: 0;
    transition:
      color 160ms ease,
      background-color 160ms ease,
      transform 180ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  .choice-status-glyph {
    position: absolute;
    top: 50%;
    left: 50%;
    display: grid;
    width: 18px;
    height: 18px;
    place-items: center;
    transform: translate(-50%, -50%);
  }

  .choice-status-glyph.expired-glyph {
    transform: translate(calc(-50% - 0.5px), -50%);
  }

  .choice-status-glyph :global(svg) {
    display: block;
    width: 17px;
    height: 17px;
  }

  .choice-option:hover .choice-status-icon,
  .choice-option:focus-visible .choice-status-icon {
    transform: scale(1.06);
  }

  .choice-status-icon.active {
    background: rgba(103, 232, 111, 0.12);
  }

  .choice-status-icon.obsolete {
    background: rgba(232, 196, 84, 0.12);
    color: #e8c454;
  }

  .choice-status-icon.expired {
    background: rgba(239, 111, 117, 0.12);
    color: #ef6f75;
  }

  .choice-marker {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #67e86f;
    box-shadow: 0 0 0 4px rgba(103, 232, 111, 0.13);
  }

  @keyframes choice-menu-enter {
    from {
      opacity: 0;
      transform: translateY(-6px) scale(0.985);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  @media (max-width: 760px) {
    .compact .choice-menu,
    .choice-select.narrow .choice-menu {
      right: 0;
      width: 100%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .choice-trigger,
    .choice-chevron,
    .choice-option,
    .choice-status-icon,
    .choice-check,
    .choice-menu {
      animation: none;
      transition-duration: 0.01ms;
    }

    .choice-trigger:focus-visible,
    .choice-select.open .choice-trigger,
    .choice-option:hover,
    .choice-option:focus-visible {
      transform: none;
    }
  }
</style>
