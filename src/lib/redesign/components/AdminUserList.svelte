<script>
  import Button from './Button.svelte';
  export let users = [];
  export let total = 0;
  export let offset = 0;
  export let query = '';
  export let view = 'active';
  export let planFilter = '';
  export let busy = false;
  export let onreload = () => {};
  export let onpage = () => {};
  export let onarchive = () => {};
  export let ongrant = () => {};
  export let onrevoke = () => {};
  /** Permanent delete; resolves true on success. Null hides Delete (emergency password logins can't delete). */
  export let ondelete = null;
  let selected = [];
  let confirming = false;
  let archiveMode = true;
  // Delete asks for the user id typed again, like Settings asks for DELETE.
  let deleteTarget = '';
  let deleteTyped = '';
  $: pageKey = users.map(user => user.userId).join('|');
  $: { pageKey; selected = []; confirming = false; deleteTarget = ''; deleteTyped = ''; }
  $: deleteReady = Boolean(deleteTarget) && deleteTyped.trim().toLowerCase() === deleteTarget.toLowerCase();
  function toggle(id) {
    selected = selected.includes(id) ? selected.filter(value => value !== id) : [...selected, id];
  }
  function filtersChanged() { selected = []; confirming = false; onpage(0); }
</script>

<section class="user-list" aria-label="User management">
  <header>
    <div><h2>Users <span>{total}</span></h2><p>Archive clutter without deleting accounts or their data.</p></div>
    <Button size="sm" variant="secondary" disabled={busy} on:click={onreload}>Refresh</Button>
  </header>
  <form class="filters" on:submit|preventDefault={filtersChanged}>
    <input aria-label="Search users" placeholder="Search username or email" bind:value={query} />
    <select aria-label="User list view" bind:value={view} on:change={filtersChanged}>
      <option value="active">Listed users</option><option value="archived">Archived</option><option value="all">All users</option>
    </select>
    <select aria-label="Filter by plan" bind:value={planFilter} on:change={filtersChanged}>
      <option value="">All plans</option><option value="free">Free</option><option value="premium">Premium</option><option value="pro">Pro</option>
    </select>
    <Button size="sm" variant="secondary" disabled={busy} type="submit">Search</Button>
  </form>
  <div class="selection">
    <label><input type="checkbox" aria-label="Select this page" disabled={busy || !users.length}
      checked={users.length > 0 && selected.length === users.length}
      on:change={(event) => selected = event.currentTarget.checked ? users.map(user => user.userId) : []} /> Select page</label>
    <span aria-live="polite">{selected.length} selected</span>
    <Button size="sm" variant="secondary" disabled={busy || !selected.length} on:click={() => { archiveMode = view !== 'archived'; confirming = true; }}>
      {view === 'archived' ? 'Restore selected' : 'Archive selected'}
    </Button>
  </div>
  {#if confirming}
    <div class="confirmation" role="group" aria-label="Confirm user list change">
      <p>{archiveMode ? 'Archive' : 'Restore'} {selected.length} selected users?
        <small>This only changes the admin list. Login, vaults, mail and subscriptions are unchanged.</small></p>
      <Button size="sm" variant="secondary" disabled={busy} on:click={() => confirming = false}>Cancel</Button>
      <Button size="sm" disabled={busy} on:click={async () => {
        const success = await onarchive(selected, archiveMode);
        if (success) { confirming = false; selected = []; }
      }}>Confirm {archiveMode ? 'archive' : 'restore'}</Button>
    </div>
  {/if}
  {#if deleteTarget && ondelete}
    <div class="confirmation" role="group" aria-label="Confirm permanent account deletion">
      <p class="danger">Permanently delete {deleteTarget}?
        <small>Cancels any subscription, releases any phone number, and erases their vault, inboxes, tickets and other data. This can't be undone. Type the username or email to confirm.</small></p>
      <input aria-label="Type the username or email to confirm" placeholder={deleteTarget} bind:value={deleteTyped} autocomplete="off" spellcheck="false" />
      <Button size="sm" variant="secondary" disabled={busy} on:click={() => { deleteTarget = ''; deleteTyped = ''; }}>Cancel</Button>
      <Button size="sm" variant="danger" disabled={busy || !deleteReady} on:click={async () => {
        if (await ondelete(deleteTarget, deleteTyped.trim())) { deleteTarget = ''; deleteTyped = ''; }
      }}>Delete forever</Button>
    </div>
  {/if}
  <ul>
    {#each users as user (user.userId)}
      <li>
        <input type="checkbox" aria-label={`Select ${user.userId}`} checked={selected.includes(user.userId)} disabled={busy} on:change={() => toggle(user.userId)} />
        <div class="identity"><strong>{user.userId}</strong><small>{user.authKind} · Joined {new Date(user.createdAt).toLocaleDateString()}{user.archived ? ' · Archived' : ''}</small></div>
        <div class="usage"><span>{user.accountCount}/{user.accountLimit === Infinity ? '∞' : user.accountLimit} accounts</span><small>{user.mailboxCount} mailboxes · {user.burnerBuysThisMonth} burner buys this month</small></div>
        <span class="plan">{user.paid ? user.plan : 'free'}{user.complimentary ? ' · comp' : ''}</span>
        <details><summary>Actions</summary><div class="actions">
          {#if user.paid}<Button size="sm" variant="secondary" disabled={busy} on:click={() => onrevoke(user.userId)}>Revoke</Button>
          {:else}<Button size="sm" variant="secondary" disabled={busy} on:click={() => ongrant(user.userId, 'premium')}>Grant Premium</Button><Button size="sm" variant="secondary" disabled={busy} on:click={() => ongrant(user.userId, 'pro')}>Grant Pro</Button>{/if}
          <Button size="sm" variant="secondary" disabled={busy} on:click={() => {
            selected = [user.userId]; archiveMode = !user.archived; confirming = true;
          }}>{user.archived ? 'Restore to list' : 'Archive from list'}</Button>
          {#if ondelete && !user.isAdmin}<Button size="sm" variant="danger" disabled={busy} on:click={() => {
            confirming = false; deleteTarget = user.userId; deleteTyped = '';
          }}>Delete account</Button>{/if}
        </div></details>
      </li>
    {:else}<li class="empty">{busy ? 'Loading users…' : 'No users match these filters.'}</li>{/each}
  </ul>
  <footer><span>{total ? offset + 1 : 0}–{Math.min(offset + users.length, total)} of {total}</span>
    <Button size="sm" variant="secondary" disabled={busy || offset === 0} on:click={() => onpage(Math.max(0, offset - 50))}>Previous</Button>
    <Button size="sm" variant="secondary" disabled={busy || offset + users.length >= total} on:click={() => onpage(offset + 50)}>Next</Button>
  </footer>
</section>

<style>
  .user-list { border: 1px solid var(--color-line); border-radius: var(--radius-lg); background: var(--color-paper); padding: 16px; }
  header, .filters, .selection, footer, .confirmation { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
  header { justify-content:space-between; margin-bottom:14px; }
  h2 { font-size:15px; font-weight:600; } h2 span { color:var(--color-mute); margin-left:6px; }
  p, small, footer, .selection { font-size:12px; color:var(--color-mute); } small { display:block; margin-top:3px; }
  .filters input { flex:1; min-width:180px; } .filters input, select { border:1px solid var(--color-line); border-radius:var(--radius-md); background:var(--color-paper-2); padding:9px 11px; font-size:13px; color:var(--color-ink); }
  input:focus-visible, select:focus-visible, summary:focus-visible { outline:2px solid var(--color-focus); outline-offset:3px; }
  input[type=checkbox] { width:18px; height:18px; accent-color:var(--color-accent); flex-shrink:0; }
  .selection { padding:12px 0; } label { display:flex; align-items:center; gap:8px; }
  ul { margin:0; padding:0; list-style:none; } li { display:grid; grid-template-columns:18px minmax(180px,1fr) minmax(190px,.65fr) 110px auto; align-items:center; gap:12px; padding:10px 6px; border-bottom:1px solid var(--color-line); }
  li:hover { background:var(--color-paper-2); } strong { font-size:13px; font-weight:600; overflow-wrap:anywhere; } .identity,.usage { min-width:0; } .usage { font-size:12px; }
  .plan { font-size:11px; text-transform:capitalize; color:var(--color-ink); }
  summary { cursor:pointer; font-size:12px; padding:8px; } details[open] { grid-column:2/-1; } .actions { display:flex; gap:6px; flex-wrap:wrap; padding:5px 8px; }
  .confirmation { background:var(--color-paper-2); padding:12px; margin-bottom:10px; border-radius:var(--radius-md); } .confirmation p { flex:1; min-width:180px; color:var(--color-ink); }
  .confirmation p.danger { color:var(--color-danger); } .confirmation input { flex:1; min-width:180px; border:1px solid var(--color-line); border-radius:var(--radius-md); background:var(--color-paper); padding:9px 11px; font-size:13px; color:var(--color-ink); }
  footer { justify-content:flex-end; margin-top:12px; } footer span { margin-right:auto; } .empty { display:block; padding:24px; text-align:center; color:var(--color-mute); }
  @media(max-width:800px) { li { grid-template-columns:18px minmax(0,1fr) auto; gap:8px; } .usage { grid-column:2; } .plan { grid-column:3; grid-row:1; } details { grid-column:3; grid-row:2; } details[open] { grid-column:2/-1; grid-row:auto; } .filters select { flex:1; min-width:120px; } }
</style>
