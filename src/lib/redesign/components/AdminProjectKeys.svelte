<script>
  import { onDestroy } from 'svelte';
  import Button from './Button.svelte';
  import { adminSupportApi } from '$lib/support-client.js';
  import { IconCheck, IconCopy, IconKey, IconTrash } from '../icons.js';

  /** @type {{ id: string, name: string }} The project on screen: its keys are the ones listed. */
  export let project;
  /** @type {any[]} Every project's keys. */
  export let allKeys = [];
  /** @type {(keys: any[]) => void} The list after creating or revoking a key. */
  export let onkeys = () => {};

  let busy = false;
  /** Shown only under the project it is about. */
  let failed = { projectId: '', text: '' };
  let name = '';
  /** A new key, kept only until it is dismissed. Shown only under its own project.
   * @type {null | { id: string, key: string, name: string, projectId: string, projectName: string }} */
  let created = null;
  let copied = '';
  let hideTimer = 0;
  let confirming = '';

  $: keys = allKeys.filter((key) => key.projectId === project.id);
  /** Gone once the key is revoked or its project deleted. */
  $: shown = created && keys.some((key) => key.id === created.id) ? created : null;
  $: error = failed.projectId === project.id ? failed.text : '';

  function hideCreated() {
    created = null;
    fail('', '');
    copied = '';
    clearTimeout(hideTimer);
  }

  onDestroy(() => clearTimeout(hideTimer));

  function fail(projectId, text) {
    failed = { projectId, text };
  }

  async function call(projectId, action, payload) {
    busy = true;
    fail('', '');
    try {
      const data = await adminSupportApi(action, payload);
      onkeys(data.keys || []);
      return data;
    } catch (err) {
      fail(projectId, err?.message || 'Something went wrong. Try again.');
      return null;
    } finally {
      busy = false;
    }
  }

  async function create() {
    const target = project;
    hideCreated();
    const data = await call(target.id, 'createProjectKey', { projectId: target.id, name });
    if (!data) return;
    created = { id: data.apiKey.id, key: data.key, name: data.apiKey.name, projectId: target.id, projectName: target.name };
    hideTimer = window.setTimeout(hideCreated, 10 * 60 * 1000);
    name = '';
  }

  async function revoke(key) {
    confirming = '';
    await call(key.projectId, 'revokeProjectKey', { id: key.id });
  }

  function when(value) {
    if (!value) return 'never';
    return new Date(value).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  /** Paste-ready instructions for the agent. */
  function agentText(info) {
    return `You manage the social media and other accounts of the project "${info.projectName}" through its admin hub API.

Endpoint: ${location.origin}/api/agent/project
Header:   Authorization: Bearer ${info.key}

Read (GET):
  no parameters   the project and its accounts, without passwords
  ?id=ID          one account with its password

Change (POST, JSON body):
  {"action":"addAccount","platform":"Instagram","username":"@name","email":"a@b.com","password":"...","url":"https://instagram.com/name","notes":"..."}
  {"action":"updateAccount","id":"ID","username":"@newname"}     send only the fields that change
  {"action":"deleteAccount","id":"ID"}
  {"action":"notify","level":"info","title":"Short summary","message":"Details","url":"https://..."}

Account fields: platform, title, category (Social, Work or Gaming), username, email, password, url, notes.
Alert levels: info for updates, warning for something to look at soon, emergency when a person must act now
(locked out, hacked, banned). An emergency is also emailed to the owner, so use it only for that.

Rules:
- Save every account here as soon as you create it, and save a new username, email or password right after you change it on the site.
- addAccount answers "exists" with existingId if the account is already saved. Use updateAccount then.
- Read a password only when you need it. Never put one in a notification, a post or a chat.
- Your changes are shown to the owner, who can undo them. This key only works for ${info.projectName}.`;
  }

  async function copy(which, text) {
    try {
      await navigator.clipboard.writeText(text);
      copied = which;
      fail('', '');
      setTimeout(() => {
        if (copied === which) copied = '';
      }, 1600);
    } catch {
      fail(project.id, 'Could not copy. Select the text and copy it by hand.');
    }
  }
</script>

<section class="keys" aria-labelledby="project-keys-heading">
  <div class="head">
    <IconKey size={16} stroke={1.7} />
    <h2 id="project-keys-heading">Agent access to {project.name}</h2>
  </div>
  <p class="intro">
    Give an AI agent a key and it can run this project's accounts for you: add, read, change and delete logins,
    and send you notifications and emergencies. It can't see your other projects. You can undo its changes from
    Notifications, and revoke a key at any time.
  </p>

  <form class="create" on:submit|preventDefault={create}>
    <div class="field">
      <label for="project-key-name">Agent name</label>
      <input id="project-key-name" bind:value={name} maxlength="60" placeholder="Social media manager" autocomplete="off" disabled={busy} />
    </div>
    <Button type="submit" disabled={busy || !name.trim()}>Create key</Button>
  </form>

  {#if shown}
    <div class="created" role="status">
      <p class="created-title"><IconCheck size={15} stroke={2} /> Key created for {shown.name}.</p>
      <p class="sub">Copy the instructions and paste them to your agent. The key is inside, and it won't be shown again.</p>
      <div class="row">
        <button type="button" class="copy is-main" on:click={() => copy('agent', agentText(shown))}>
          {#if copied === 'agent'}<IconCheck size={14} stroke={2} /> Copied{:else}<IconCopy size={14} stroke={1.7} /> Copy instructions{/if}
        </button>
        <button type="button" class="copy" on:click={() => copy('key', shown.key)}>
          {#if copied === 'key'}<IconCheck size={14} stroke={2} /> Copied{:else}<IconCopy size={14} stroke={1.7} /> Copy key only{/if}
        </button>
        <button type="button" class="copy" on:click={hideCreated}>Done, hide the key</button>
      </div>
      <pre class="message">{agentText(shown)}</pre>
    </div>
  {/if}

  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}

  {#if !keys.length}
    <p class="empty">No agent keys for {project.name} yet.</p>
  {:else}
    <ul class="list">
      {#each keys as key (key.id)}
        <li>
          <div class="who"><strong>{key.name}</strong><code>{key.hint}</code></div>
          <p class="meta">
            Created {when(key.createdAt)} · Last used {when(key.lastUsedAt)}
            {#if !key.works}<span class="stopped">Not working: {key.createdBy || 'the person who made it'} is no longer an admin.</span>{/if}
          </p>
          {#if confirming === key.id}
            <div class="row">
              <button type="button" class="copy" on:click={() => (confirming = '')}>Keep it</button>
              <button type="button" class="copy danger" disabled={busy} on:click={() => revoke(key)}>Revoke now</button>
            </div>
          {:else}
            <button type="button" class="copy danger" disabled={busy} aria-label={`Revoke the key for ${key.name}`} on:click={() => (confirming = key.id)}>
              <IconTrash size={14} stroke={1.7} /> Revoke
            </button>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .keys { display: grid; gap: 12px; padding: 16px; border: 1px solid var(--color-line); border-radius: var(--radius-lg); background: var(--color-paper); }
  @media (min-width: 640px) { .keys { padding: 20px; } }
  .head { display: flex; align-items: center; gap: 8px; }
  h2 { font-size: 15px; font-weight: 600; }
  .intro { max-width: 70ch; font-size: 12px; line-height: 1.5; color: var(--color-mute); }
  .create { display: flex; flex-wrap: wrap; align-items: end; gap: 10px; }
  .field { display: grid; flex: 1 1 220px; gap: 4px; max-width: 360px; min-width: 0; }
  label { font-size: 12px; font-weight: 500; color: var(--color-mute); }
  input { width: 100%; height: 44px; padding: 0 12px; border: 1px solid var(--color-line); border-radius: 12px; outline: none; background: var(--color-paper-2); font-size: 13px; color: var(--color-ink); }
  input:focus { border-color: var(--color-accent); }

  .created { display: grid; gap: 8px; min-width: 0; padding: 12px 14px; border: 1px solid color-mix(in oklab, var(--color-ok) 40%, var(--color-line)); border-radius: 12px; background: color-mix(in oklab, var(--color-ok) 8%, var(--color-paper)); }
  .created-title { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; color: var(--color-ink); }
  .sub, .meta, .empty { font-size: 12px; color: var(--color-mute); }
  .message { max-height: 260px; margin: 0; padding: 10px 12px; overflow: auto; border: 1px solid var(--color-line); border-radius: 8px; background: var(--color-paper); font-size: 12px; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--color-ink); user-select: all; }
  .row { display: flex; flex-wrap: wrap; gap: 6px; }
  .copy { display: inline-flex; align-items: center; justify-self: start; gap: 5px; height: 34px; padding: 0 12px; border: 1px solid var(--color-line); border-radius: 10px; background: var(--color-paper); font-size: 12px; font-weight: 600; color: var(--color-ink); }
  .copy:hover { background: var(--color-paper-3); }
  .copy:disabled { opacity: 0.5; pointer-events: none; }
  .copy:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  .copy.is-main { border-color: transparent; background: var(--color-ink); color: var(--color-paper); }
  .copy.danger { color: var(--color-danger); }

  .list { display: grid; margin: 0; padding: 0; border-top: 1px solid var(--color-line); list-style: none; }
  .list li { display: grid; gap: 6px 16px; padding: 10px 0; border-bottom: 1px solid var(--color-line); }
  @media (min-width: 760px) { .list li { grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr) auto; align-items: center; } }
  .who { display: grid; min-width: 0; font-size: 13px; overflow-wrap: anywhere; }
  .who code { font-size: 12px; color: var(--color-mute); }
  .stopped { display: block; color: var(--color-danger); }
  .error { font-size: 12px; color: var(--color-danger); }
</style>
