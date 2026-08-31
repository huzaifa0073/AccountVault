<script>
  import { createEventDispatcher } from 'svelte';
  import Button from '../components/Button.svelte';
  import Modal from '../components/Modal.svelte';
  import { IconAlertTriangle } from '../icons.js';

  export let open = false;
  export let name = 'this account';
  /** Svelte 5 callback props; `on:cancel` / `on:confirm` still map here. */
  export let oncancel = undefined;
  export let onconfirm = undefined;

  const dispatch = createEventDispatcher();

  function cancel() {
    if (typeof oncancel === 'function') oncancel();
    dispatch('cancel');
  }

  function confirm() {
    if (typeof onconfirm === 'function') onconfirm();
    dispatch('confirm');
  }
</script>

<Modal
  {open}
  width="max-w-md"
  title="Delete {name}?"
  subtitle="This removes the entry and every saved detail from your vault."
  on:close={cancel}
>
  <div
    class="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--color-danger)_30%,var(--color-line))] bg-[color-mix(in_oklab,var(--color-danger)_7%,transparent)] px-3.5 py-3 text-[13px] leading-relaxed text-ink"
  >
    <span class="mt-0.5 shrink-0 text-danger"><IconAlertTriangle size={16} stroke={1.8} /></span>
    Deleting is permanent. Export your vault first if you might need these details later.
  </div>

  <svelte:fragment slot="footer">
    <div class="flex justify-end gap-2">
      <Button variant="secondary" onclick={cancel}>Keep account</Button>
      <Button variant="danger" onclick={confirm}>Delete account</Button>
    </div>
  </svelte:fragment>
</Modal>
