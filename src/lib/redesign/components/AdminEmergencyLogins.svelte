<script>
  import { onDestroy, onMount } from 'svelte';
  import Button from './Button.svelte';
  import { adminSupportApi } from '$lib/support-client.js';
  import { IconCheck, IconCopy, IconKey, IconTrash } from '../icons.js';

  const EXPIRY = [
    { value: 1, label: '1 day' },
    { value: 7, label: '7 days' },
    { value: 30, label: '30 days' },
    { value: 0, label: 'No expiry' }
  ];

  /** @type {any[]} */
  let logins = [];
  let loaded = false;
  let busy = false;
  let error = '';
  let email = '';
  let label = '';
  let expiresInDays = 7;
  /** Optional: blank means a strong password is generated. */
  let customPassword = '';
  let showPassword = false;
  /** @type {null | { email: string, password: string, expiresAt: string | null, replaced: boolean, custom: boolean }} */
  let created = null;
  let copied = '';
  let hideTimer = 0;

  /** The password stays on screen only until "Done" or 10 minutes, whichever comes first. */
  function hideCreated() {
    created = null;
    copied = '';
    clearTimeout(hideTimer);
  }

  onDestroy(() => clearTimeout(hideTimer));

  /** Inline "Change password" on an existing login. */
  let editingId = '';
  let editPassword = '';
  let showEditPassword = false;

  async function call(action, payload = {}) {
    busy = true;
    error = '';
    try {
      const data = await adminSupportApi(action, payload);
      if (Array.isArray(data.logins)) logins = data.logins;
      return data;
    } catch (err) {
      error = err?.message || 'Something went wrong. Try again.';
      return null;
    } finally {
      busy = false;
      loaded = true;
    }
  }

  onMount(() => void call('listAdminLogins'));

  async function create(targetEmail = email, targetLabel = label, days = expiresInDays, password = customPassword) {
    created = null;
    copied = '';
    const data = await call('createAdminLogin', { email: targetEmail, label: targetLabel, expiresInDays: days, password });
    if (!data) return;
    created = {
      email: data.login.email,
      // A custom password isn't sent back; use what was typed here for the handoff message.
      password: data.custom ? password : data.password,
      expiresAt: data.login.expiresAt,
      replaced: data.replaced,
      custom: Boolean(data.custom)
    };
    clearTimeout(hideTimer);
    hideTimer = window.setTimeout(hideCreated, 10 * 60 * 1000);
    email = '';
    label = '';
    customPassword = '';
    showPassword = false;
  }

  function startEdit(login) {
    editingId = editingId === login.id ? '' : login.id;
    editPassword = '';
    showEditPassword = false;
  }

  /** Keeps the login's name and expiry; only the password changes. */
  async function savePassword(login) {
    const password = editPassword;
    created = null;
    copied = '';
    const data = await call('changeAdminPassword', { id: login.id, password });
    if (!data) return;
    created = {
      email: data.login.email,
      password: data.custom ? password : data.password,
      expiresAt: data.login.expiresAt,
      replaced: true,
      custom: Boolean(data.custom)
    };
    clearTimeout(hideTimer);
    hideTimer = window.setTimeout(hideCreated, 10 * 60 * 1000);
    editingId = '';
    editPassword = '';
    showEditPassword = false;
  }

  async function revoke(login) {
    if (!window.confirm(`Revoke the login for ${login.email}? Anyone signed in with it loses access right away.`)) return;
    if (created?.email === login.email) created = null;
    await call('revokeAdminLogin', { id: login.id });
  }

  function when(value) {
    if (!value) return '—';
    return new Date(value).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  function expiryText(login) {
    if (!login.expiresAt) return 'No expiry';
    return login.expired ? `Expired ${when(login.expiresAt)}` : `Expires ${when(login.expiresAt)}`;
  }

  function handoffText(info) {
    const lines = [
      'LoginScout admin access',
      `Sign in at: ${location.origin}/admin`,
      `Email: ${info.email}`,
      `Password: ${info.password}`,
      info.expiresAt ? `Works until: ${when(info.expiresAt)}` : 'Works until revoked'
    ];
    return lines.join('\n');
  }

  async function copy(key, text) {
    try {
      await navigator.clipboard.writeText(text);
      copied = key;
      setTimeout(() => {
        if (copied === key) copied = '';
      }, 1600);
    } catch {
      error = 'Could not copy. Select the text and copy it by hand.';
    }
  }
</script>

<section class="logins" aria-labelledby="emergency-logins-heading">
  <div class="head">
    <IconKey size={16} stroke={1.7} />
    <h2 id="emergency-logins-heading">Emergency logins</h2>
  </div>
  <p class="intro">
    Email + password logins for people who can't use Google sign-in. They get full admin access except
    managing these logins, and you can revoke them at any time. Type a password or leave it blank to generate
    a strong one, which is shown only once.
  </p>

  <form class="create" on:submit|preventDefault={() => create()}>
    <div class="field">
      <label for="emergency-email">Email</label>
      <input id="emergency-email" type="email" bind:value={email} required placeholder="helper@example.com" autocomplete="off" disabled={busy} />
    </div>
    <div class="field">
      <label for="emergency-label">Name (optional)</label>
      <input id="emergency-label" bind:value={label} maxlength="60" placeholder="Support helper" autocomplete="off" disabled={busy} />
    </div>
    <div class="field">
      <label for="emergency-expiry">Expires after</label>
      <select id="emergency-expiry" bind:value={expiresInDays} disabled={busy}>
        {#each EXPIRY as option}<option value={option.value}>{option.label}</option>{/each}
      </select>
    </div>
    <Button type="submit" disabled={busy || !email.trim()}>Create login</Button>
    <div class="field password-field">
      <label for="emergency-password">Password (leave blank to generate a strong one)</label>
      <div class="password-row">
        {#if showPassword}
          <input id="emergency-password" type="text" bind:value={customPassword} maxlength="200" autocomplete="new-password" spellcheck="false" autocapitalize="off" disabled={busy} placeholder="Generated if blank" />
        {:else}
          <input id="emergency-password" type="password" bind:value={customPassword} maxlength="200" autocomplete="new-password" disabled={busy} placeholder="Generated if blank" />
        {/if}
        <button type="button" class="link" on:click={() => (showPassword = !showPassword)} aria-pressed={showPassword}>{showPassword ? 'Hide' : 'Show'}</button>
      </div>
      {#if customPassword}
        <p class="hint">Passwords are case-sensitive.</p>
      {/if}
    </div>
  </form>

  {#if created}
    <div class="created" role="status">
      <p class="created-title">
        <IconCheck size={15} stroke={2} />
        {created.replaced ? `New password for ${created.email}. The old one no longer works.` : `Login created for ${created.email}.`}
      </p>
      <p class="warn">
        {created.custom ? 'Using the password you typed. Copy the message below before you leave this page.' : "Copy the password now. It won't be shown again."}
      </p>
      <div class="secret">
        <code>{created.password}</code>
        <button type="button" class="copy" on:click={() => copy('password', created.password)}>
          {#if copied === 'password'}<IconCheck size={14} stroke={2} /> Copied{:else}<IconCopy size={14} stroke={1.7} /> Copy password{/if}
        </button>
      </div>
      <pre class="message">{handoffText(created)}</pre>
      <button type="button" class="copy" on:click={() => copy('message', handoffText(created))}>
        {#if copied === 'message'}<IconCheck size={14} stroke={2} /> Copied{:else}<IconCopy size={14} stroke={1.7} /> Copy message to send{/if}
      </button>
      <button type="button" class="copy" on:click={hideCreated}>Done, hide the password</button>
    </div>
  {/if}

  {#if error}<p class="error" role="alert">{error}</p>{/if}

  {#if loaded && !logins.length}
    <p class="empty">No emergency logins yet.</p>
  {:else if logins.length}
    <ul class="list">
      {#each logins as login (login.id)}
        <li class:expired={login.expired}>
          <div class="who">
            <strong>{login.email}</strong>
            {#if login.label}<span>{login.label}</span>{/if}
          </div>
          <div class="meta">
            <span>{expiryText(login)}</span>
            <span>Last used {when(login.lastUsedAt)}</span>
            <span>By {login.createdBy || '—'}</span>
          </div>
          <div class="actions">
            <button type="button" class="link" disabled={busy} aria-expanded={editingId === login.id} on:click={() => startEdit(login)}>
              {editingId === login.id ? 'Cancel' : 'Change password'}
            </button>
            <button type="button" class="link danger" disabled={busy} on:click={() => revoke(login)}>
              <IconTrash size={14} stroke={1.7} /> Revoke
            </button>
          </div>
          {#if editingId === login.id}
            <form class="edit-row" on:submit|preventDefault={() => savePassword(login)}>
              <label for="edit-password-{login.id}">New password for {login.email}</label>
              <div class="password-row">
                {#if showEditPassword}
                  <input id="edit-password-{login.id}" type="text" bind:value={editPassword} maxlength="200" autocomplete="new-password" spellcheck="false" autocapitalize="off" disabled={busy} placeholder="Leave blank to generate one" />
                {:else}
                  <input id="edit-password-{login.id}" type="password" bind:value={editPassword} maxlength="200" autocomplete="new-password" disabled={busy} placeholder="Leave blank to generate one" />
                {/if}
                <button type="button" class="link" on:click={() => (showEditPassword = !showEditPassword)} aria-pressed={showEditPassword}>{showEditPassword ? 'Hide' : 'Show'}</button>
                <Button type="submit" size="sm" disabled={busy}>Save password</Button>
              </div>
              <p class="hint">Keeps the name and expiry. Anyone signed in with the old password is signed out.</p>
            </form>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .logins { display: grid; gap: 12px; padding: 16px; border: 1px solid var(--color-line); border-radius: var(--radius-lg); background: var(--color-paper); }
  .head { display: flex; align-items: center; gap: 8px; }
  h2 { font-size: 15px; font-weight: 600; }
  .intro { font-size: 12px; color: var(--color-mute); max-width: 70ch; line-height: 1.5; }
  .create { display: grid; gap: 10px; align-items: end; grid-template-columns: minmax(0, 1fr); }
  @media (min-width: 760px) { .create { grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) 150px auto; } }
  .field { display: grid; gap: 4px; min-width: 0; }
  .password-field { grid-column: 1 / -1; max-width: 32rem; }
  .password-row { display: flex; gap: 6px; align-items: center; }
  .password-row input { flex: 1; min-width: 0; }
  .edit-row { grid-column: 1 / -1; display: grid; gap: 6px; padding-top: 8px; border-top: 1px dashed var(--color-line); max-width: 36rem; }
  .edit-row label { font-size: 12px; color: var(--color-mute); }
  .hint { font-size: 12px; color: var(--color-mute); }
  label { font-size: 12px; font-weight: 500; color: var(--color-mute); }
  input, select { width: 100%; border: 1px solid var(--color-line); border-radius: 12px; background: var(--color-paper-2); padding: 9px 12px; font-size: 13px; color: var(--color-ink); outline: none; }
  input:focus, select:focus { border-color: var(--color-accent); }

  .created { display: grid; gap: 8px; padding: 12px 14px; border: 1px solid color-mix(in oklab, var(--color-ok) 40%, var(--color-line)); border-radius: 12px; background: color-mix(in oklab, var(--color-ok) 8%, var(--color-paper)); }
  .created-title { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; color: var(--color-ink); }
  .warn { font-size: 12px; color: var(--color-mute); }
  .secret { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .secret code { font-size: 16px; font-weight: 600; letter-spacing: 0.04em; color: var(--color-ink); background: var(--color-paper); border: 1px solid var(--color-line); border-radius: 8px; padding: 6px 10px; overflow-wrap: anywhere; user-select: all; }
  .message { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 12px; color: var(--color-ink); background: var(--color-paper); border: 1px solid var(--color-line); border-radius: 8px; padding: 8px 10px; user-select: all; }
  .copy { justify-self: start; display: inline-flex; align-items: center; gap: 5px; height: 30px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--color-line); background: var(--color-paper); font-size: 12px; font-weight: 600; color: var(--color-ink); }
  .copy:hover { background: var(--color-paper-3); }

  .list { list-style: none; margin: 0; padding: 0; display: grid; border-top: 1px solid var(--color-line); }
  .list li { display: grid; gap: 4px 16px; grid-template-columns: minmax(0, 1fr); padding: 10px 0; border-bottom: 1px solid var(--color-line); }
  @media (min-width: 760px) { .list li { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1.6fr) auto; align-items: center; } }
  .list li.expired { opacity: 0.6; }
  .who { display: grid; min-width: 0; }
  .who strong { font-size: 13px; overflow-wrap: anywhere; }
  .who span, .meta { font-size: 12px; color: var(--color-mute); }
  .meta { display: flex; flex-wrap: wrap; gap: 2px 12px; }
  .actions { display: flex; gap: 6px; }
  .link { display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 10px; border-radius: 8px; font-size: 12px; font-weight: 600; color: var(--color-ink); border: 1px solid var(--color-line); background: var(--color-paper-2); }
  .link:hover { background: var(--color-paper-3); }
  .link.danger { color: var(--color-danger); }
  .link:disabled, .copy:disabled { opacity: 0.5; pointer-events: none; }
  .empty { font-size: 12px; color: var(--color-mute); }
  .error { font-size: 12px; color: var(--color-danger); }
</style>
