<script>
  import { onDestroy, tick } from 'svelte';
  import { browser } from '$app/environment';
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';

  export let open = false;
  /** Which side of the trigger the panel opens toward. */
  export let placement = 'down';
  export let align = 'start';
  export let width = 'min-w-[220px]';

  /** @type {HTMLElement | undefined} */
  let root;
  /** @type {HTMLElement | undefined} */
  let panel;

  function items() {
    if (!panel) return [];
    return /** @type {HTMLElement[]} */ ([...panel.querySelectorAll('[role="menuitem"]')]).filter(
      (el) => !el.hasAttribute('disabled')
    );
  }

  function onDocPointer(e) {
    if (!open || !root) return;
    if (!root.contains(/** @type {Node} */ (e.target))) open = false;
  }

  function onKey(e) {
    if (!open) return;
    if (e.key === 'Escape') {
      open = false;
      focusTrigger();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const list = items();
    if (!list.length) return;
    e.preventDefault();
    const current = list.indexOf(/** @type {HTMLElement} */ (document.activeElement));
    const step = e.key === 'ArrowDown' ? 1 : -1;
    const next = current === -1 ? (step === 1 ? 0 : list.length - 1) : (current + step + list.length) % list.length;
    list[next].focus();
  }

  function bindDoc(on) {
    if (!browser) return;
    if (on) {
      document.addEventListener('pointerdown', onDocPointer);
      document.addEventListener('keydown', onKey);
    } else {
      document.removeEventListener('pointerdown', onDocPointer);
      document.removeEventListener('keydown', onKey);
    }
  }

  $: bindDoc(open);
  $: if (open) void focusFirst();

  async function focusFirst() {
    await tick();
    const list = items();
    const selected = list.find((el) => el.getAttribute('aria-selected') === 'true');
    (selected || list[0])?.focus();
  }

  /** Escape should hand focus back to the control that opened the menu. */
  function focusTrigger() {
    const trigger = root?.querySelector('button, a, [tabindex]');
    if (trigger instanceof HTMLElement) trigger.focus();
  }

  onDestroy(() => bindDoc(false));
</script>

<div class="relative {$$props.class || ''}" bind:this={root}>
  <slot name="trigger" {open} />

  {#if open}
    <div
      bind:this={panel}
      class="absolute z-50 {width} overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] py-1 shadow-[0_12px_40px_color-mix(in_oklab,var(--color-ink)_18%,transparent)] {placement ===
      'up'
        ? 'bottom-full mb-2'
        : 'top-full mt-2'} {align === 'end' ? 'right-0' : 'left-0'}"
      transition:fly={{ y: placement === 'up' ? 6 : -6, duration: 160, easing: cubicOut }}
      role="menu"
      tabindex="-1"
    >
      <slot />
    </div>
  {/if}
</div>
