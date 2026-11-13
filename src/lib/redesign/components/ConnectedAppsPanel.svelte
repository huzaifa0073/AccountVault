<script>
  import { onMount } from 'svelte';
  import Button from './Button.svelte';
  import CopyButton from './CopyButton.svelte';
  import { IconAlertTriangle, IconCheck, IconExternalLink, IconPlugConnected } from '../icons.js';
  import { CLAUDE_CODE_SIGN_IN, claudeAddLink, claudeCodeCommand, cursorInstallLink, vscodeInstallLink } from '../connector-links.js';

  /** Signed-in vaults only: PIN vaults are encrypted with a PIN the server never sees. */
  export let signedIn = false;

  const GUIDE = '/guides/connect-ai-apps';
  const ACTIONS = {
    get_login: 'Read the password for',
    add_login: 'Added',
    update_login: 'Changed',
    read_inbox: 'Checked the inbox'
  };
  const linkButton =
    'inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[var(--color-line)] bg-[var(--color-paper)] px-3.5 text-[13px] font-medium text-ink transition-colors duration-150 hover:bg-[var(--color-paper-3)]';

  let loading = true;
  let error = '';
  let signedOut = false;
  let url = typeof window === 'undefined' ? 'https://loginscout.com/mcp' : `${window.location.origin}/mcp`;
  let apps = [];
  let activity = [];
  let confirming = '';
  let revoking = '';

  $: claudeCode = claudeCodeCommand(url);

  async function load() {
    loading = true;
    error = '';
    try {
      const response = await fetch('/api/connectors', { credentials: 'same-origin' });
      if (response.status === 401) {
        signedOut = true;
        return;
      }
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
      confirming = '';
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
    <p class="text-[14px] font-medium text-ink">AI apps need a vault you sign in to</p>
    <p class="mt-1 text-[13px] leading-relaxed text-mute">
      This vault is locked with a username and PIN that only you know, so AI apps can't open it. To use one, sign in with
      Google, Apple, Discord, Microsoft or email. That is a separate vault: add the logins you want the AI app to use there.
    </p>
    <a class="mt-3 inline-flex text-[13px] font-medium text-ink underline underline-offset-2" href={GUIDE}>How connecting works</a>
  </div>
{:else if signedOut}
  <div class="mt-5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-4">
    <p class="text-[14px] font-medium text-ink">Sign in again to manage AI apps</p>
    <p class="mt-1 text-[13px] text-mute">Your sign-in on this device ended.</p>
    <div class="mt-3"><Button size="sm" href="/login">Sign in</Button></div>
  </div>
{:else}
  <div class="mt-5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-4">
    <p class="text-[14px] font-medium text-ink">Connect an AI app</p>
    <p class="mt-0.5 text-[13px] text-mute">Copy this link and add it in your AI app's connector settings.</p>
    <div
      class="mt-3 flex h-10 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] pl-3 pr-1"
    >
      <code class="min-w-0 flex-1 truncate font-mono text-[13px] text-ink">{url}</code>
      <CopyButton value={url} label="Copy connector link" />
    </div>

    <p class="mt-4 text-[12px] font-medium uppercase tracking-[0.1em] text-mute">Or add it in one click</p>
    <div class="mt-2 flex flex-wrap gap-2">
      <a class={linkButton} href={claudeAddLink(url)} target="_blank" rel="noopener">
        Add to Claude <IconExternalLink size={13} stroke={1.8} />
      </a>
      <a class={linkButton} href={cursorInstallLink(url)} target="_blank" rel="noopener">
        Add to Cursor <IconExternalLink size={13} stroke={1.8} />
      </a>
      <a class={linkButton} href={vscodeInstallLink(url)} target="_blank" rel="noopener">
        Add to VS Code <IconExternalLink size={13} stroke={1.8} />
      </a>
    </div>

    <ul class="mt-4 grid gap-2 text-[13px] leading-relaxed text-mute">
      <li>
        <span class="text-ink">ChatGPT:</span> on chatgpt.com, open Plugins, click +, choose Add custom MCP server and paste the
        link, then install it from Plugins, Personal. Needs a paid plan.
      </li>
      <li>
        <span class="text-ink">Claude Code:</span> run this in a terminal, then <code class="font-mono text-[12px] text-ink"
          >{CLAUDE_CODE_SIGN_IN}</code
        > to sign in.
        <div
          class="mt-1.5 flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] pl-3 pr-1"
        >
          <code class="min-w-0 flex-1 overflow-x-auto whitespace-nowrap py-2 font-mono text-[12px] text-ink">{claudeCode}</code>
          <CopyButton value={claudeCode} label="Copy Claude Code command" />
        </div>
      </li>
    </ul>

    <p class="mt-4 text-[13px]">
      <a class="font-medium text-ink underline underline-offset-2" href={GUIDE}>Step-by-step help for every app</a>
    </p>
    <p class="mt-3 text-[12px] leading-relaxed text-mute">
      Connected apps can read every password without asking you first, up to 30 an hour each. Only connect apps you trust.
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
        <div class="px-4 py-3.5 {index ? 'border-t border-[var(--color-line)]' : ''}">
          <div class="flex items-center justify-between gap-4">
            <div class="min-w-0">
              <p class="flex items-center gap-1.5 truncate text-[14px] font-medium text-ink">
                {#if app.trusted}
                  <IconCheck size={14} stroke={2.2} class="shrink-0 text-[var(--color-ok)]" />
                  {app.client_name}
                {:else}
                  <IconAlertTriangle size={14} stroke={2} class="shrink-0 text-[var(--color-warn)]" />
                  Unrecognized app ({app.client_name})
                {/if}
              </p>
              <p class="mt-0.5 truncate text-[13px] text-mute">
                {app.redirect_host ? `${app.redirect_host} · ` : ''}Connected {ago(app.created_at)} · Last used {ago(app.last_used_at)}
              </p>
            </div>
            {#if confirming !== app.id}
              <Button variant="secondary" size="sm" on:click={() => (confirming = app.id)}>Disconnect</Button>
            {/if}
          </div>
          {#if confirming === app.id}
            <div class="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] bg-[var(--color-paper-2)] px-3 py-2.5">
              <p class="text-[13px] text-ink">It loses access right away. To use it again, connect it from the app.</p>
              <div class="flex gap-2">
                <Button variant="ghost" size="sm" disabled={revoking === app.id} on:click={() => (confirming = '')}>Keep</Button>
                <Button variant="danger" size="sm" disabled={revoking === app.id} on:click={() => disconnect(app)}>
                  {revoking === app.id ? 'Disconnecting…' : 'Disconnect'}
                </Button>
              </div>
            </div>
          {/if}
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
