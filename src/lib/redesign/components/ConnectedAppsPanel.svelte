<script>
  import { onMount } from 'svelte';
  import Button from './Button.svelte';
  import CopyButton from './CopyButton.svelte';
  import { IconPlugConnected } from '../icons.js';

  /** Signed-in vaults only: PIN vaults are encrypted with a PIN the server never sees. */
  export let signedIn = false;

  const ACTIONS = {
    get_login: 'Read the password for',
    add_login: 'Added',
    update_login: 'Changed'
  };

  let loading = true;
  let error = '';
  let url = typeof window === 'undefined' ? 'https://loginscout.com/mcp' : `${window.location.origin}/mcp`;
  let apps = [];
  let activity = [];
  let revoking = '';

  async function load() {
    loading = true;
    error = '';
    try {
      const response = await fetch('/api/connectors', { credentials: 'same-origin' });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not load connected apps.');
      url = data.url || url;
      apps = data.apps || [];
      activity = data.activity || [];
    } catch (err) {
      error = err.message;
    } finally {
      loading = false;
    }
  }

  async function disconnect(app) {
    revoking = app.id;
    error = '';
    try {
      const response = await fetch('/api/connectors', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'revoke', id: app.id })
      });
      if (!response.ok) throw new Error('Could not disconnect it. Try again.');
      await load();
    } catch (err) {
      error = err.message;
    } finally {
      revoking = '';
    }
  }

  function ago(iso) {
    const time = Date.parse(iso || '');
    if (!time) return 'never';
    const minutes = Math.round((Date.now() - time) / 60000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} h ago`;
    const days = Math.round(hours / 24);
    if (days < 30) return `${days} d ago`;
    return new Date(time).toLocaleDateString();
  }

  onMount(() => {
    if (signedIn) void load();
  });
</script>

{#if !signedIn}
  <div class="mt-5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-4">
    <p class="text-[14px] font-medium text-ink">Sign in to use AI apps</p>
    <p class="mt-1 text-[13px] leading-relaxed text-mute">
      This vault is locked with a PIN that only you know, so AI apps can't open it. Move it to Google, Apple, Discord,
      Microsoft or email sign-in to connect one.
    </p>
  </div>
{:else}
  <div class="mt-5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-4">
    <p class="text-[14px] font-medium text-ink">Connector link</p>
    <p class="mt-0.5 text-[13px] text-mute">Paste this into any AI app that supports MCP connectors.</p>
    <div
      class="mt-3 flex h-10 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] pl-3 pr-1"
    >
      <code class="min-w-0 flex-1 truncate font-mono text-[13px] text-ink">{url}</code>
      <CopyButton value={url} label="Copy connector link" />
    </div>
    <ul class="mt-3 grid gap-1.5 text-[13px] leading-relaxed text-mute">
      <li><span class="text-ink">Claude:</span> Settings → Connectors → Add custom connector.</li>
      <li><span class="text-ink">ChatGPT:</span> turn on Developer mode in Settings, then create a connector with this link.</li>
      <li>
        <span class="text-ink">Claude Code:</span>
        <code class="font-mono text-[12px] text-ink">claude mcp add --transport http loginscout {url}</code>
      </li>
    </ul>
    <p class="mt-3 text-[12px] leading-relaxed text-mute">
      Connected apps can read every password without asking you first. Each app can read up to 30 passwords an hour.
    </p>
  </div>

  {#if error}
    <p class="mt-4 text-[13px] text-[var(--color-danger)]" role="alert">{error}</p>
  {/if}

  <h3 class="mt-7 text-[14px] font-semibold text-ink">Connected apps</h3>
  <div class="mt-2 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)]">
    {#if loading}
      <p class="px-4 py-3.5 text-[13px] text-mute">Loading…</p>
    {:else if !apps.length}
      <div class="flex items-center gap-3 px-4 py-3.5 text-[13px] text-mute">
        <IconPlugConnected size={16} stroke={1.7} class="shrink-0" />
        No AI apps are connected.
      </div>
    {:else}
      {#each apps as app, index (app.id)}
        <div
          class="flex items-center justify-between gap-4 px-4 py-3.5 {index ? 'border-t border-[var(--color-line)]' : ''}"
        >
          <div class="min-w-0">
            <p class="truncate text-[14px] font-medium text-ink">{app.client_name}</p>
            <p class="mt-0.5 truncate text-[13px] text-mute">
              {app.redirect_host ? `${app.redirect_host} · ` : ''}Connected {ago(app.created_at)} · Last used {ago(app.last_used_at)}
            </p>
          </div>
          <Button variant="secondary" size="sm" disabled={revoking === app.id} on:click={() => disconnect(app)}>
            {revoking === app.id ? 'Disconnecting…' : 'Disconnect'}
          </Button>
        </div>
      {/each}
    {/if}
  </div>

  {#if activity.length}
    <h3 class="mt-7 text-[14px] font-semibold text-ink">Recent activity</h3>
    <ul class="mt-2 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)]">
      {#each activity as item, index}
        <li
          class="flex items-center justify-between gap-4 px-4 py-2.5 text-[13px] {index ? 'border-t border-[var(--color-line)]' : ''}"
        >
          <span class="min-w-0 truncate text-ink">
            <span class="text-mute">{item.client_name || 'An app'}:</span>
            {ACTIONS[item.action] || item.action} {item.account_name}
          </span>
          <span class="shrink-0 text-mute">{ago(item.created_at)}</span>
        </li>
      {/each}
    </ul>
  {/if}
{/if}
