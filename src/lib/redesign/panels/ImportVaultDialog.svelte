<script>
  import { createEventDispatcher } from 'svelte';
  import { getVaultContext } from '$lib/vault-context.js';
  import { PLAN_DETAILS } from '../../../app/constants.js';
  import {
    IMPORT_SOURCES,
    getImportSource,
    limitImportSelection,
    markDuplicates,
    parseImportFile,
    planImportBatch,
    remainingImportSlots
  } from '../../../app/import/index.js';
  import Button from '../components/Button.svelte';
  import Modal from '../components/Modal.svelte';
  import {
    IconCheck,
    IconChevronLeft,
    IconUpload,
    IconAlertTriangle
  } from '../icons.js';

  export let open = false;
  /** Optional source id to open directly, e.g. "google" */
  export let initialSource = '';

  const dispatch = createEventDispatcher();
  const vault = getVaultContext();
  const { state } = vault;

  /** @type {'select' | 'guide' | 'preview' | 'done'} */
  let step = 'select';
  let sourceId = '';
  /** @type {import('../../../app/import/parse.js').ImportPreviewItem[]} */
  let items = [];
  let formatLabel = '';
  let fileName = '';
  let error = '';
  let busy = false;
  let dragOver = false;
  let resultSummary = { added: 0, truncated: 0, duplicates: 0 };
  /** @type {HTMLInputElement | null} */
  let fileInput;
  let appliedInitial = false;

  $: source = getImportSource(sourceId);
  $: snap = $state ?? {};
  $: existingAccounts = snap.accounts ?? [];
  $: accountLimit = Number.isFinite(snap.accountLimit) ? snap.accountLimit : PLAN_DETAILS.free.limit;
  $: planName = snap.currentPlan?.name || 'Free';
  $: remainingSlots = remainingImportSlots(existingAccounts.length, accountLimit);
  $: selectedCount = items.filter((i) => i.selected).length;
  $: duplicateCount = items.filter((i) => i.duplicate).length;
  $: selectableCount = items.filter((i) => !i.duplicate).length;
  $: overPlanLimit = Number.isFinite(remainingSlots) && selectableCount > remainingSlots;
  $: title =
    step === 'select'
      ? 'Import into LoginScout'
      : step === 'guide'
        ? `Import from ${source?.label || 'source'}`
        : step === 'preview'
          ? 'Review import'
          : 'Import complete';
  $: subtitle =
    step === 'select'
      ? 'Bring logins from Google, Apple, 1Password, Dashlane, CSV, and more.'
      : step === 'guide'
        ? 'Follow the steps, then drop your export file.'
        : step === 'preview'
          ? `${selectedCount} selected · ${items.length} found${
              duplicateCount ? ` · ${duplicateCount} duplicates skipped` : ''
            }`
          : 'Your vault is updated.';

  $: if (open && !appliedInitial) {
    appliedInitial = true;
    if (initialSource) pickSource(initialSource);
  }
  $: if (!open) appliedInitial = false;

  function reset() {
    step = 'select';
    sourceId = '';
    items = [];
    formatLabel = '';
    fileName = '';
    error = '';
    busy = false;
    dragOver = false;
    resultSummary = { added: 0, truncated: 0, duplicates: 0 };
  }

  function close() {
    reset();
    open = false;
    dispatch('close');
  }

  /** @param {string} id */
  function pickSource(id) {
    const next = getImportSource(id);
    if (!next) return;
    sourceId = id;
    error = '';
    items = [];
    fileName = '';
    step = 'guide';
  }

  function back() {
    error = '';
    if (step === 'preview') {
      step = 'guide';
      items = [];
      return;
    }
    if (step === 'guide' || step === 'done') {
      step = 'select';
      sourceId = '';
      items = [];
      fileName = '';
    }
  }

  function openSourcePage() {
    if (!source?.openUrl) return;
    window.open(source.openUrl, '_blank', 'noopener,noreferrer');
  }

  /** @param {File | undefined | null} file */
  async function handleFile(file) {
    if (!file || !source) return;
    error = '';
    busy = true;
    fileName = file.name;
    try {
      const parsed = await parseImportFile(file, source.id);
      if (!parsed.ok) {
        error = parsed.error || 'Could not read that file.';
        return;
      }

      if (parsed.kind === 'vault-backup') {
        const result = await vault.importEncryptedBackup(file);
        if (result?.ok === false) {
          error = result.error || 'Could not import that backup.';
          return;
        }
        resultSummary = { added: 0, truncated: 0, duplicates: 0 };
        step = 'done';
        dispatch('imported', { kind: 'vault-backup' });
        return;
      }

      const marked = markDuplicates(parsed.items || [], existingAccounts);
      const capped = limitImportSelection(marked, remainingSlots);
      items = capped.items;
      formatLabel = parsed.format || source.id;
      step = 'preview';
    } catch {
      error = 'Could not read that file. Try exporting again as CSV.';
    } finally {
      busy = false;
      if (fileInput) fileInput.value = '';
    }
  }

  function toggleAll(selected) {
    if (!selected) {
      items = items.map((item) => (item.duplicate ? item : { ...item, selected: false, blockedByLimit: false }));
      return;
    }
    items = limitImportSelection(
      items.map((item) => (item.duplicate ? item : { ...item, selected: true })),
      remainingSlots
    ).items;
  }

  /** @param {number} room */
  function planLimitMessage(room) {
    if (room <= 0) {
      return `Your ${planName} plan is full. Upgrade to import more, or remove an account first.`;
    }
    const noun = room === 1 ? 'account' : 'accounts';
    return `Your ${planName} plan has room for ${room} more ${noun}. Choose which logins to keep — nothing past that limit is imported.`;
  }

  /**
   * @param {string} key
   * @param {boolean} checked
   * @param {HTMLInputElement | null} [input]
   */
  function toggleItem(key, checked, input = null) {
    if (checked && Number.isFinite(remainingSlots)) {
      const already = items.filter((row) => row.selected && row.key !== key).length;
      if (already >= remainingSlots) {
        if (input) input.checked = false;
        error = planLimitMessage(remainingSlots);
        return;
      }
    }
    error = '';
    items = items.map((row) => (row.key === key ? { ...row, selected: checked, blockedByLimit: false } : row));
  }

  async function confirmImport() {
    const chosen = items.filter((i) => i.selected && !i.duplicate).map((i) => i.account);
    if (!chosen.length) {
      error = remainingSlots === 0
        ? planLimitMessage(0)
        : 'Select at least one account to import.';
      if (remainingSlots === 0) dispatch('limit');
      return;
    }
    const decision = planImportBatch(chosen.length, existingAccounts.length, accountLimit);
    if (!decision.ok) {
      items = limitImportSelection(items, decision.room).items;
      error = planLimitMessage(decision.room);
      if (decision.room <= 0) dispatch('limit');
      return;
    }
    busy = true;
    error = '';
    try {
      const result = await vault.mergeImportedAccounts(chosen);
      if (!result.ok && result.error === 'limit') {
        const room = Number.isFinite(result.room) ? result.room : remainingSlots;
        error = planLimitMessage(room);
        if (room <= 0) dispatch('limit');
        return;
      }
      if (!result.ok) {
        error = result.error || 'Import failed.';
        return;
      }
      resultSummary = {
        added: result.added,
        truncated: result.truncated,
        duplicates: duplicateCount
      };
      step = 'done';
      dispatch('imported', { kind: 'accounts', ...resultSummary });
    } catch {
      error = 'Something went wrong while saving. Try again.';
    } finally {
      busy = false;
    }
  }
</script>

<Modal bind:open {title} {subtitle} width="max-w-2xl" on:close={close}>
  {#if step === 'select'}
    <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {#each IMPORT_SOURCES as option (option.id)}
        <button
          type="button"
          class="group flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] px-3 py-3 text-left transition-colors duration-150 hover:border-[var(--color-mute-2)] hover:bg-[var(--color-paper-2)]"
          on:click={() => pickSource(option.id)}
        >
          <span
            class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-line)]"
            style="background: {option.logoBg || '#fff'};"
          >
            <img
              src={option.logo}
              alt=""
              width="22"
              height="22"
              class="h-[22px] w-[22px] object-contain"
              loading="lazy"
              decoding="async"
            />
          </span>
          <span class="min-w-0">
            <span class="block text-[13px] font-medium text-ink">{option.label}</span>
            <span class="mt-0.5 block text-[12px] leading-snug text-mute">{option.blurb}</span>
          </span>
        </button>
      {/each}
    </div>
  {:else if step === 'guide' && source}
    <div class="grid gap-4">
      <div
        class="flex items-center gap-3.5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 py-3"
      >
        <span
          class="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)] bg-white shadow-sm"
        >
          <img
            src={source.logo}
            alt=""
            width="32"
            height="32"
            class="h-8 w-8 object-contain"
            decoding="async"
          />
        </span>
        <div class="min-w-0">
          <p class="text-[15px] font-semibold tracking-[-0.02em] text-ink">{source.label}</p>
          <p class="mt-0.5 text-[12px] leading-snug text-mute">{source.blurb}</p>
        </div>
      </div>

      <ol class="grid gap-2.5">
        {#each source.steps as line, index}
          <li class="flex gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2.5">
            <span
              class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-ink)] text-[11px] font-semibold text-paper"
            >
              {index + 1}
            </span>
            <span class="pt-0.5 text-[13px] leading-relaxed text-ink">{line}</span>
          </li>
        {/each}
      </ol>

      <p class="text-[12px] leading-relaxed text-mute">{source.tip}</p>

      <div class="flex flex-wrap gap-2">
        {#if source.openUrl}
          <Button on:click={openSourcePage}>
            <img src={source.logo} alt="" class="h-4 w-4 object-contain" width="16" height="16" />
            {source.openLabel || `Open ${source.label}`}
          </Button>
        {/if}
        <Button
          variant="secondary"
          on:click={() => fileInput?.click()}
          disabled={busy}
        >
          <IconUpload size={16} stroke={1.7} />
          Choose file
        </Button>
      </div>

      <button
        type="button"
        class="flex w-full flex-col items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-dashed px-4 py-8 text-center transition-colors duration-150 {dragOver
          ? 'border-[var(--color-ink)] bg-[var(--color-paper-3)]'
          : 'border-[var(--color-line)] bg-[var(--color-paper)] hover:border-[var(--color-mute-2)]'}"
        on:dragover|preventDefault={() => (dragOver = true)}
        on:dragleave={() => (dragOver = false)}
        on:drop|preventDefault={(e) => {
          dragOver = false;
          handleFile(e.dataTransfer?.files?.[0]);
        }}
        on:click={() => fileInput?.click()}
      >
        <span
          class="flex h-12 w-12 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)]"
          style="background: {source.logoBg || '#fff'};"
        >
          <img
            src={source.logo}
            alt=""
            width="28"
            height="28"
            class="h-7 w-7 object-contain"
            decoding="async"
          />
        </span>
        <span class="text-[13px] font-medium text-ink">
          {busy ? 'Reading export…' : `Drop your ${source.label} export here`}
        </span>
        <span class="text-[12px] text-mute">
          Accepts {source.kind === 'json' ? 'JSON backup' : 'CSV'} · stays on this device until saved to your vault
        </span>
        {#if fileName}
          <span class="text-[12px] text-ink-2">{fileName}</span>
        {/if}
      </button>

      <input
        bind:this={fileInput}
        type="file"
        accept={source.accept}
        class="sr-only"
        on:change={(e) => handleFile(e.currentTarget.files?.[0])}
      />
    </div>
  {:else if step === 'preview'}
    <div class="grid gap-3">
      {#if source}
        <div class="flex items-center gap-2.5">
          <span
            class="flex h-8 w-8 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-line)]"
            style="background: {source.logoBg || '#fff'};"
          >
            <img src={source.logo} alt="" class="h-4 w-4 object-contain" width="16" height="16" />
          </span>
          <p class="text-[13px] font-medium text-ink">{source.label}</p>
        </div>
      {/if}
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-[12px] text-mute">
          Detected as <span class="font-medium text-ink">{formatLabel}</span>
          {#if fileName}
            · {fileName}
          {/if}
        </p>
        <div class="flex gap-2">
          <button
            type="button"
            class="text-[12px] font-medium text-ink-2 underline-offset-2 hover:underline"
            on:click={() => toggleAll(true)}
          >
            Select all
          </button>
          <button
            type="button"
            class="text-[12px] font-medium text-ink-2 underline-offset-2 hover:underline"
            on:click={() => toggleAll(false)}
          >
            Clear
          </button>
        </div>
      </div>

      {#if overPlanLimit}
        <div
          class="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2.5 text-[12px] leading-relaxed text-ink"
        >
          <IconAlertTriangle size={15} stroke={1.7} class="mt-0.5 shrink-0 text-warn" />
          <span>
            {planLimitMessage(remainingSlots)}
            {#if remainingSlots === 0}
              <button type="button" class="ml-1 font-medium text-ink underline underline-offset-2" on:click={() => dispatch('limit')}>
                Upgrade
              </button>
            {/if}
          </span>
        </div>
      {/if}

      <div
        class="max-h-[320px] overflow-y-auto rounded-[var(--radius-md)] border border-[var(--color-line)]"
      >
        {#each items as item (item.key)}
          <label
            class="flex cursor-pointer items-start gap-3 border-b border-[var(--color-line)] px-3 py-2.5 last:border-b-0 {item.duplicate
              ? 'opacity-55'
              : 'hover:bg-[var(--color-paper-2)]'}"
          >
            <input
              type="checkbox"
              class="mt-1"
              checked={item.selected}
              disabled={item.duplicate}
              on:change={(e) => toggleItem(item.key, e.currentTarget.checked, e.currentTarget)}
            />
            <span class="min-w-0 flex-1">
              <span class="block truncate text-[13px] font-medium text-ink">{item.title}</span>
              <span class="block truncate text-[12px] text-mute">{item.subtitle || 'No username'}</span>
              {#if item.duplicate}
                <span class="mt-0.5 block text-[11px] text-warn">Already in your vault</span>
              {:else if item.blockedByLimit}
                <span class="mt-0.5 block text-[11px] text-warn">Not selected — over your plan limit</span>
              {/if}
            </span>
          </label>
        {/each}
      </div>

      {#if source?.id === 'vault'}
        <div
          class="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2.5 text-[12px] text-mute"
        >
          <IconAlertTriangle size={15} stroke={1.7} class="mt-0.5 shrink-0" />
          Encrypted backups replace the whole vault on this device.
        </div>
      {/if}
    </div>
  {:else if step === 'done'}
    <div class="flex flex-col items-center gap-3 py-4 text-center">
      <span
        class="flex h-12 w-12 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--color-ok)_18%,transparent)] text-ok"
      >
        <IconCheck size={22} stroke={2.2} />
      </span>
      {#if resultSummary.added > 0}
        <p class="text-[15px] font-medium text-ink">
          Imported {resultSummary.added}
          {resultSummary.added === 1 ? 'account' : 'accounts'}
        </p>
        <p class="max-w-sm text-[13px] text-mute">
          They’re in your library now. Edit any card to fix the platform name or category.
        </p>
      {:else}
        <p class="text-[15px] font-medium text-ink">Encrypted backup imported</p>
        <p class="max-w-sm text-[13px] text-mute">
          Unlock with the PIN from that backup to open the restored vault.
        </p>
      {/if}
      {#if resultSummary.truncated}
        <p class="text-[12px] text-warn">
          {resultSummary.truncated} left out because of your plan limit.
        </p>
      {/if}
    </div>
  {/if}

  {#if error}
    <p class="mt-3 text-[13px] text-danger">{error}</p>
  {/if}

  <svelte:fragment slot="footer">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        {#if step !== 'select' && step !== 'done'}
          <Button variant="ghost" on:click={back} disabled={busy}>
            <IconChevronLeft size={16} stroke={1.7} />
            Back
          </Button>
        {/if}
      </div>
      <div class="flex flex-wrap justify-end gap-2">
        {#if step === 'done'}
          <Button on:click={close}>Done</Button>
        {:else if step === 'preview'}
          <Button variant="secondary" on:click={close} disabled={busy}>Cancel</Button>
          <Button on:click={confirmImport} disabled={busy || selectedCount === 0}>
            Import {selectedCount || ''}
          </Button>
        {:else}
          <Button variant="secondary" on:click={close}>Close</Button>
        {/if}
      </div>
    </div>
  </svelte:fragment>
</Modal>
