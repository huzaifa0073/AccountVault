<script>
  import Button from './Button.svelte';
  import Modal from './Modal.svelte';
  import { IconAlertTriangle, IconBell, IconInfoCircle, IconKey } from '../icons.js';

  /**
   * What agents sent or changed, across every project.
   * @type {{ id: string, projectId: string, agent: string, kind: 'alert' | 'added' | 'changed' | 'deleted', level: 'info' | 'warning' | 'emergency',
   *   title: string, message: string, url: string, createdAt: string, read: boolean, undone: boolean, canUndo: boolean }[]}
   */
  export let events = [];
  /** @type {{ id: string, name: string }[]} */
  export let projects = [];
  export let open = false;
  /** There are older events than the ones listed. */
  export let older = false;
  /** Switching projects is off while a login is being saved. */
  export let locked = false;
  /** @type {() => Promise<void>} */
  export let onolder = async () => {};
  /** @type {(ids: string[]) => Promise<void>} */
  export let onread = async () => {};
  /** @type {(id: string) => Promise<void>} */
  export let onundo = async () => {};
  /** @type {(projectId: string) => void} */
  export let onproject = () => {};

  const BANNERS = 3;
  const LEVEL_LABEL = { emergency: 'Emergency: ', warning: 'Warning: ' };
  let busy = false;
  let error = '';
  /** The event the error is about, so it shows next to the button that was pressed. */
  let errorAt = '';

  $: emergencies = events.filter((event) => event.level === 'emergency' && !event.read);
  /** Emergencies are only ever cleared one by one. */
  $: unreadIds = events.filter((event) => !event.read && event.level !== 'emergency').map((event) => event.id);
  $: clearError(open);

  const projectName = (id, list) => list.find((item) => item.id === id)?.name || 'Deleted project';

  function when(value) {
    return new Date(value).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  /** An error belongs to what is on screen: opening or closing the feed clears it. */
  function clearError(_open) {
    error = '';
  }

  async function run(task, id = '') {
    if (busy) return;
    busy = true;
    error = '';
    errorAt = id;
    try {
      await task();
    } catch (err) {
      error = err?.message || 'Something went wrong. Try again.';
    } finally {
      busy = false;
    }
  }

  const markRead = (id) => run(() => onread([id]), id);
  const markAll = () => run(() => onread(unreadIds));
  const undo = (id) => run(() => onundo(id), id);
  const showOlder = () => run(onolder, 'older');

  function goTo(projectId) {
    open = false;
    onproject(projectId);
  }
</script>

{#if emergencies.length}
  <section class="emergencies" role="alert" aria-label="Emergencies">
    {#each emergencies.slice(0, BANNERS) as event (event.id)}
      <div class="emergency">
        <IconAlertTriangle size={18} stroke={1.8} />
        <div class="text">
          <p class="title">{event.title}</p>
          {#if event.message}<p class="message">{event.message}</p>{/if}
          <p class="meta">{projectName(event.projectId, projects)} · {event.agent} · {when(event.createdAt)}</p>
        </div>
        <div class="actions">
          {#if event.url}<a class="action" href={event.url} target="_blank" rel="noreferrer">Open link</a>{/if}
          <button type="button" class="action" disabled={busy} on:click={() => markRead(event.id)}>Got it</button>
        </div>
      </div>
    {/each}
    {#if emergencies.length > BANNERS}
      <button type="button" class="action more" on:click={() => (open = true)}>See {emergencies.length - BANNERS} more</button>
    {/if}
    {#if error && !open && emergencies.some((event) => event.id === errorAt)}<p class="meta">{error}</p>{/if}
  </section>
{/if}

<Modal {open} title="Notifications" subtitle="Alerts and account changes from your agents, in every project." width="max-w-2xl" on:close={() => (open = false)}>
  {#if error && !errorAt}<p class="mb-3 text-[13px] text-danger" role="alert">{error}</p>{/if}
  {#if events.length}
    {#if unreadIds.length}
      <div class="mb-2 flex justify-end">
        <Button size="sm" variant="secondary" disabled={busy} on:click={markAll}>Mark all read</Button>
      </div>
    {/if}
    <ul class="feed">
      {#each events as event (event.id)}
        <li class:unread={!event.read} class:is-emergency={event.level === 'emergency'} class:is-warning={event.level === 'warning'}>
          <span class="icon" aria-hidden="true">
            {#if event.kind !== 'alert'}
              <IconKey size={16} stroke={1.7} />
            {:else if event.level === 'info'}
              <IconInfoCircle size={16} stroke={1.7} />
            {:else}
              <IconAlertTriangle size={16} stroke={1.7} />
            {/if}
          </span>
          <div class="text">
            <p class="title">
              {#if !event.read}<span class="sr-only">Unread.</span>{/if}
              {LEVEL_LABEL[event.level] || ''}{event.title}
            </p>
            {#if event.message}<p class="message">{event.message}</p>{/if}
            <p class="meta">
              <button type="button" class="project" disabled={locked} on:click={() => goTo(event.projectId)}>{projectName(event.projectId, projects)}</button>
              · {event.agent} · {when(event.createdAt)}{event.undone ? ' · Undone' : ''}
            </p>
          </div>
          <div class="actions">
            {#if event.url}<a class="action" href={event.url} target="_blank" rel="noreferrer">Open link</a>{/if}
            {#if event.canUndo}<button type="button" class="action" disabled={busy} aria-label={`Undo: ${event.title}`} on:click={() => undo(event.id)}>Undo</button>{/if}
            {#if !event.read}<button type="button" class="action" disabled={busy} aria-label={`Mark read: ${event.title}`} on:click={() => markRead(event.id)}>Mark read</button>{/if}
          </div>
          {#if error && errorAt === event.id}<p class="row-error" role="alert">{error}</p>{/if}
        </li>
      {/each}
      {#if older}
        <li class="older">
          <button type="button" class="action" disabled={busy} on:click={showOlder}>Show older</button>
          {#if error && errorAt === 'older'}<p class="row-error" role="alert">{error}</p>{/if}
        </li>
      {/if}
    </ul>
  {:else}
    <div class="empty">
      <IconBell size={20} stroke={1.6} />
      <p>Nothing yet. Create an agent key in a project, and its alerts and account changes show up here.</p>
    </div>
  {/if}
</Modal>

<style>
  .emergencies { display: grid; gap: 8px; }
  .emergency {
    display: flex; flex-wrap: wrap; align-items: flex-start; gap: 10px; padding: 12px 14px;
    border: 1px solid color-mix(in oklab, var(--color-danger) 55%, var(--color-line)); border-radius: var(--radius-lg);
    background: color-mix(in oklab, var(--color-danger) 12%, var(--color-paper)); color: var(--color-danger);
  }
  .text { display: grid; flex: 1 1 220px; gap: 2px; min-width: 0; }
  .title { font-size: 13px; font-weight: 600; color: var(--color-ink); overflow-wrap: anywhere; }
  .message { font-size: 13px; line-height: 1.5; color: var(--color-ink); white-space: pre-wrap; overflow-wrap: anywhere; }
  .emergency .message { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 4; line-clamp: 4; }
  .meta { font-size: 12px; color: var(--color-mute); }
  .actions { display: flex; flex-wrap: wrap; gap: 6px; }
  .action {
    display: inline-flex; align-items: center; height: 32px; padding: 0 12px; border: 1px solid var(--color-line); border-radius: 10px;
    background: var(--color-paper); color: var(--color-ink); font-size: 12px; font-weight: 600; white-space: nowrap;
  }
  .action:hover { background: var(--color-paper-3); }
  .action:disabled { opacity: 0.5; pointer-events: none; }
  .action:focus-visible, .project:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  .more { justify-self: start; }

  .feed { display: grid; max-height: min(62vh, 620px); margin: 0; padding: 0; overflow-y: auto; list-style: none; }
  .feed li { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 10px; padding: 12px 4px; border-top: 1px solid var(--color-line); }
  .feed li:first-child { border-top: 0; }
  .feed li:not(.unread) .title { font-weight: 500; color: var(--color-mute); }
  .icon { display: inline-flex; padding-top: 2px; color: var(--color-mute); }
  .is-emergency .icon { color: var(--color-danger); }
  .is-warning .icon { color: var(--color-warn, #d97706); }
  .project { color: var(--color-ink); font-weight: 600; }
  .project:hover { text-decoration: underline; }
  .project:disabled { pointer-events: none; }
  .row-error { flex: 1 0 100%; font-size: 13px; color: var(--color-danger); }
  .feed .older { justify-content: center; }
  .empty { display: grid; justify-items: center; gap: 8px; padding: 28px 12px; text-align: center; font-size: 13px; color: var(--color-mute); }

  @media (max-width: 639px) {
    .feed { max-height: none; }
    .action { height: 40px; }
  }
</style>
