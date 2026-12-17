<script>
  import { tick } from 'svelte';
  import Button from './Button.svelte';
  import Field from './Field.svelte';
  import LogoMark from './LogoMark.svelte';
  import Modal from './Modal.svelte';
  import { IconPlus } from '../icons.js';

  /** @type {{ id: string, name: string, url?: string }[]} */
  export let projects = [];
  export let selectedId = '';
  /** Built-in project: shown with the LoginScout logo. */
  export let mainId = '';
  /** @type {Record<string, number>} Logins per project id. */
  export let counts = {};
  /** False until the saved projects have loaded. */
  export let ready = false;
  /** @type {(id: string) => void} */
  export let onselect = () => {};
  /** @type {(project: { id?: string, name: string, url: string }) => Promise<void>} Throws with a message to show. */
  export let onsave = async () => {};
  /** @type {(id: string) => Promise<void>} Throws with a message to show. */
  export let ondelete = async () => {};

  let open = false;
  let editing = null;
  let name = '';
  let url = '';
  let busy = false;
  let error = '';
  let confirming = false;

  $: loginCount = editing ? counts[editing.id] || 0 : 0;

  function show(project) {
    editing = project;
    name = project?.name || '';
    url = project?.url || '';
    error = '';
    confirming = false;
    open = true;
  }

  export function edit(project) {
    show(project);
  }

  function close() {
    if (!busy) open = false;
  }

  async function run(task, fallback) {
    if (busy) return;
    busy = true;
    error = '';
    try {
      await task();
      open = false;
    } catch (err) {
      error = err?.message || fallback;
    } finally {
      busy = false;
    }
  }

  const save = () => run(() => onsave({ id: editing?.id, name, url }), 'Could not save the project.');
  const remove = () => run(() => ondelete(editing.id), 'Could not delete the project.');

  function focusFirst(node) {
    void tick().then(() => node.querySelector('input')?.focus());
  }

  /** Keeps the selected tab in view when the row scrolls sideways on a phone. */
  function keepInView(node, selected) {
    const update = (on) => on && node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    update(selected);
    return { update };
  }
</script>

<nav class="project-bar" aria-label="Projects">
  <ul class="project-list">
    {#each projects as project (project.id)}
      {@const selected = project.id === selectedId}
      <li use:keepInView={selected}>
        <button type="button" class="project-tab" class:is-selected={selected} aria-current={selected ? 'true' : undefined} on:click={() => onselect(project.id)}>
          {#if project.id === mainId}
            <LogoMark size={22} />
          {:else}
            <span class="project-mark" aria-hidden="true">{[...project.name][0]?.toUpperCase()}</span>
          {/if}
          <span class="project-name">{project.name}</span>
          {#if ready}
            <span class="project-count" aria-label={`${counts[project.id] || 0} logins`}>{counts[project.id] || 0}</span>
          {/if}
        </button>
      </li>
    {/each}
  </ul>
  <button type="button" class="project-add" disabled={!ready} on:click={() => show(null)}>
    <IconPlus size={15} stroke={1.8} />
    <span class="max-sm:sr-only">New project</span>
  </button>
</nav>

<Modal
  {open}
  title={editing ? `Edit ${editing.name}` : 'New project'}
  subtitle={editing ? '' : 'It gets its own tab and its own logins.'}
  width="max-w-md"
  dismissible={!busy}
  on:close={close}
>
  <form class="grid gap-4" use:focusFirst on:submit|preventDefault={save}>
    <Field id="project-name" label="Project name" bind:value={name} placeholder="ReadSurah" disabled={busy} />
    <Field id="project-url" label="Website (optional)" bind:value={url} placeholder="readsurah.com" disabled={busy} />
    {#if error}
      <p class="text-[13px] text-danger" role="alert">{error}</p>
    {/if}
    <div class="flex flex-wrap items-center gap-2">
      <Button type="submit" disabled={busy || !name.trim()}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create project'}</Button>
      <Button variant="secondary" disabled={busy} on:click={close}>Cancel</Button>
    </div>
    {#if editing}
      <div class="border-t border-[var(--color-line)] pt-4">
        {#if loginCount}
          <p class="text-[13px] text-mute">
            To delete this project, first move or delete its {loginCount === 1 ? 'login' : `${loginCount} logins`}.
          </p>
        {:else if confirming}
          <div class="flex flex-wrap items-center gap-2">
            <p class="mr-auto text-[13px] text-ink">Delete {editing.name}? This can't be undone.</p>
            <Button size="sm" variant="secondary" disabled={busy} on:click={() => (confirming = false)}>Keep it</Button>
            <Button size="sm" variant="danger" disabled={busy} on:click={remove}>Delete project</Button>
          </div>
        {:else}
          <Button size="sm" variant="ghost" disabled={busy} on:click={() => (confirming = true)}>Delete project</Button>
        {/if}
      </div>
    {/if}
  </form>
</Modal>

<style>
  .project-bar {
    position: sticky;
    top: 8px;
    z-index: 30;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-lg);
    background: var(--color-paper);
    box-shadow: 0 10px 28px rgb(0 0 0 / 0.14);
  }

  .project-list {
    display: flex;
    flex: 0 1 auto;
    gap: 4px;
    min-width: 0;
    margin: 0;
    padding: 0;
    overflow-x: auto;
    list-style: none;
    scrollbar-width: thin;
  }

  .project-list li {
    flex-shrink: 0;
  }

  .project-tab,
  .project-add {
    display: inline-flex;
    align-items: center;
    height: 44px;
    border: 1px solid transparent;
    border-radius: 14px;
    color: var(--color-mute);
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    transition: background-color 150ms ease, color 150ms ease;
  }

  .project-tab {
    gap: 9px;
    padding: 0 12px 0 10px;
  }

  .project-add {
    flex-shrink: 0;
    gap: 6px;
    padding: 0 14px;
  }

  .project-tab:hover,
  .project-add:hover:not(:disabled) {
    background: var(--color-paper-2);
    color: var(--color-ink);
  }

  .project-add:disabled {
    opacity: 0.5;
    cursor: default;
  }

  .project-tab:focus-visible,
  .project-add:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: -2px;
  }

  .project-tab.is-selected {
    border-color: var(--color-line);
    background: var(--color-paper-3);
    color: var(--color-ink);
  }

  .project-mark {
    display: inline-flex;
    width: 22px;
    height: 22px;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--color-line);
    border-radius: 7px;
    background: var(--color-paper-2);
    color: var(--color-ink);
    font-size: 11px;
    font-weight: 700;
    line-height: 1;
  }

  .project-name {
    max-width: 200px;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .project-count {
    color: var(--color-mute);
    font-size: 12px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }

  @media (max-width: 639px) {
    .project-add {
      width: 44px;
      padding: 0;
      justify-content: center;
    }
  }
</style>
