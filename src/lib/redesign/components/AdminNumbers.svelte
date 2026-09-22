<script>
  import { onDestroy, onMount } from 'svelte';
  import Badge from './Badge.svelte';
  import Button from './Button.svelte';
  import IconButton from './IconButton.svelte';
  import Modal from './Modal.svelte';
  import { IconCopy, IconEye, IconRefresh, IconTrash, IconX } from '../icons.js';

  /** @type {any[]} */
  export let orders = [];
  export let busy = false;
  export let oncheck = (_id) => {};
  export let oncancel = (_id) => {};
  export let onremove = (_id) => {};
  export let oncopy = (_value, _label) => {};

  let now = Date.now();
  let detailId = '';
  let removeId = '';
  /** @type {ReturnType<typeof setInterval> | null} */
  let timer = null;

  onMount(() => {
    timer = setInterval(() => {
      now = Date.now();
    }, 1000);
  });
  onDestroy(() => {
    if (timer) clearInterval(timer);
  });

  $: detail = orders.find((order) => String(order.id) === String(detailId)) || null;
  $: removeTarget = orders.find((order) => String(order.id) === String(removeId)) || null;

  function pretty(value) {
    return String(value || '')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }

  function formatPhone(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length === 11 && digits.startsWith('1')) {
      return `+1 ${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
    }
    if (!digits) return String(phone || '—');
    return String(phone || '').trim().startsWith('+') ? `+${digits}` : `+${digits}`;
  }

  function statusView(status) {
    const value = String(status || '').toUpperCase();
    if (value === 'RECEIVED') return { label: 'Received', tone: 'ok' };
    if (value === 'TIMEOUT' || value === 'EXPIRED') return { label: 'Expired', tone: 'neutral' };
    if (value === 'CANCELED' || value === 'CANCELLED') return { label: 'Cancelled', tone: 'danger' };
    if (value === 'BANNED' || value === 'ERROR') return { label: 'Error', tone: 'danger' };
    if (value === 'FINISHED') return { label: 'Finished', tone: 'neutral' };
    return { label: 'Waiting', tone: 'warn' };
  }

  function closed(status) {
    return ['CANCELED', 'CANCELLED', 'TIMEOUT', 'BANNED', 'FINISHED', 'EXPIRED'].includes(
      String(status || '').toUpperCase()
    );
  }

  function remaining(expires, status) {
    if (closed(status) || String(status || '').toUpperCase() === 'RECEIVED') return '—';
    const end = new Date(expires || '').getTime();
    if (!end) return '—';
    const seconds = Math.max(0, Math.floor((end - now) / 1000));
    const minutes = Math.floor(seconds / 60);
    return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function messageText(order) {
    return order?.latestSms?.text || order?.sms?.[0]?.text || '';
  }
</script>

<div class="numbers">
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Number</th>
          <th>Service</th>
          <th>Country</th>
          <th>Owner</th>
          <th>Status</th>
          <th>Time</th>
          <th>Code</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {#each orders as order (order.id)}
          {@const badge = statusView(order.status)}
          <tr>
            <td>
              <button type="button" class="phone" on:click={() => (detailId = String(order.id))}>
                {formatPhone(order.phone)}
              </button>
            </td>
            <td>{pretty(order.product)}</td>
            <td>{pretty(order.country)}</td>
            <td class="owner">{order.userId || '—'}</td>
            <td><Badge tone={badge.tone}>{badge.label}</Badge></td>
            <td class="mono">{remaining(order.expires, order.status)}</td>
            <td class="mono code">{order.latestCode || '—'}</td>
            <td>
              <div class="actions">
                {#if order.phone}
                  <IconButton label="Copy number" size="sm" on:click={() => oncopy(order.phone, 'Copied number')}>
                    <IconCopy size={14} stroke={1.7} />
                  </IconButton>
                {/if}
                {#if order.latestCode}
                  <IconButton label="Copy code" size="sm" on:click={() => oncopy(order.latestCode, 'Copied code')}>
                    <IconCopy size={14} stroke={1.7} />
                  </IconButton>
                {/if}
                {#if !closed(order.status)}
                  <IconButton label="Check SMS" size="sm" disabled={busy} on:click={() => oncheck(order.id)}>
                    <IconRefresh size={14} stroke={1.7} />
                  </IconButton>
                  <IconButton label="Cancel number" size="sm" disabled={busy} on:click={() => oncancel(order.id)}>
                    <IconX size={14} stroke={1.7} />
                  </IconButton>
                {/if}
                <IconButton label="View SMS" size="sm" on:click={() => (detailId = String(order.id))}>
                  <IconEye size={14} stroke={1.7} />
                </IconButton>
                {#if closed(order.status)}
                  <IconButton label="Remove from history" size="sm" disabled={busy} on:click={() => (removeId = String(order.id))}>
                    <IconTrash size={14} stroke={1.7} />
                  </IconButton>
                {/if}
              </div>
            </td>
          </tr>
        {:else}
          <tr>
            <td colspan="8" class="empty">No numbers yet.</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <div class="cards">
    {#each orders as order (order.id)}
      {@const badge = statusView(order.status)}
      <article class="card">
        <button type="button" class="card-main" on:click={() => (detailId = String(order.id))}>
          <p class="phone">{formatPhone(order.phone)}</p>
          <p class="meta">{pretty(order.product)} · {pretty(order.country)}</p>
          <div class="card-status">
            <Badge tone={badge.tone}>{badge.label}</Badge>
            <span class="mono">{remaining(order.expires, order.status)}</span>
          </div>
          {#if order.latestCode}
            <p class="mono code">{order.latestCode}</p>
          {/if}
          <p class="owner">{order.userId || '—'}</p>
        </button>
        <div class="actions">
          {#if !closed(order.status)}
            <Button size="sm" variant="secondary" disabled={busy} on:click={() => oncheck(order.id)}>Check SMS</Button>
          {/if}
          <Button size="sm" variant="ghost" on:click={() => (detailId = String(order.id))}>More</Button>
        </div>
      </article>
    {:else}
      <p class="empty">No numbers yet.</p>
    {/each}
  </div>
</div>

<Modal open={Boolean(detail)} title={detail ? formatPhone(detail.phone) : ''} subtitle={detail ? `${pretty(detail.product)} · ${pretty(detail.country)}` : ''} on:close={() => (detailId = '')}>
  {#if detail}
    {@const badge = statusView(detail.status)}
    <div class="detail">
      <div class="detail-grid">
        <div><p class="k">Owner</p><p>{detail.userId || '—'}</p></div>
        <div><p class="k">Status</p><Badge tone={badge.tone}>{badge.label}</Badge></div>
        <div><p class="k">Expires in</p><p class="mono">{remaining(detail.expires, detail.status)}</p></div>
      </div>
      <div class="inbox">
        <p class="k">SMS inbox</p>
        {#if detail.sms?.length}
          {#if detail.latestCode}
            <div class="code-row">
              <div>
                <p class="k">Verification code</p>
                <p class="mono code">{detail.latestCode}</p>
              </div>
              <Button size="sm" variant="secondary" on:click={() => oncopy(detail.latestCode, 'Copied code')}>Copy</Button>
            </div>
          {/if}
          {#each detail.sms as msg, index (`${detail.id}-${index}`)}
            <p class="from">{msg.sender || 'SMS received'}</p>
            <p class="body">{msg.text || msg.code}</p>
          {/each}
        {:else}
          <p class="waiting">Waiting for SMS...</p>
        {/if}
      </div>
      <div class="detail-actions">
        {#if !closed(detail.status)}
          <Button size="sm" disabled={busy} on:click={() => oncheck(detail.id)}>Check SMS</Button>
          <Button size="sm" variant="secondary" disabled={busy} on:click={() => oncancel(detail.id)}>Cancel number</Button>
        {:else}
          <Button size="sm" variant="secondary" disabled={busy} on:click={() => (removeId = String(detail.id))}>Remove from history</Button>
        {/if}
      </div>
    </div>
  {/if}
</Modal>

<Modal open={Boolean(removeTarget)} title="Remove number from history?" subtitle={removeTarget ? formatPhone(removeTarget.phone) : ''} on:close={() => (removeId = '')}>
  {#if removeTarget}
    <p class="confirm">This only removes the saved record. It does not cancel a live provider number.</p>
    <div class="detail-actions">
      <Button size="sm" variant="secondary" on:click={() => (removeId = '')}>Cancel</Button>
      <Button
        size="sm"
        disabled={busy}
        on:click={() => {
          const id = removeTarget.id;
          removeId = '';
          detailId = '';
          onremove(id);
        }}>Remove</Button>
    </div>
  {/if}
</Modal>

<style>
  .table-wrap { display: none; overflow-x: auto; border: 1px solid var(--color-line); border-radius: var(--radius-md); }
  table { width: 100%; border-collapse: collapse; text-align: left; font-size: 13px; }
  th { padding: 8px 10px; font-size: 10px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--color-mute); border-bottom: 1px solid var(--color-line); }
  td { padding: 10px; border-bottom: 1px solid var(--color-line); vertical-align: middle; }
  tr:last-child td { border-bottom: 0; }
  .phone { font-family: ui-monospace, monospace; font-weight: 600; color: var(--color-ink); background: none; border: 0; padding: 0; cursor: pointer; text-align: left; }
  .owner { max-width: 180px; overflow: hidden; text-overflow: ellipsis; color: var(--color-mute); font-size: 12px; }
  .mono { font-family: ui-monospace, monospace; font-variant-numeric: tabular-nums; }
  .code { font-size: 15px; letter-spacing: 0.06em; font-weight: 650; }
  .actions { display: flex; flex-wrap: wrap; gap: 4px; }
  .empty { padding: 28px 12px; text-align: center; color: var(--color-mute); }
  .cards { display: grid; gap: 8px; }
  .card { border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: 12px; background: var(--color-paper); }
  .card-main { display: grid; gap: 4px; width: 100%; background: none; border: 0; padding: 0; text-align: left; cursor: pointer; color: inherit; }
  .meta, .owner { color: var(--color-mute); font-size: 12px; }
  .card-status { display: flex; align-items: center; gap: 8px; margin-top: 4px; }
  .card .actions { margin-top: 10px; }
  .detail { display: grid; gap: 14px; }
  .detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .k { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--color-mute); margin-bottom: 3px; }
  .inbox { display: grid; gap: 6px; border-top: 1px solid var(--color-line); padding-top: 12px; }
  .code-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .from { font-size: 12px; color: var(--color-mute); }
  .body { white-space: pre-wrap; }
  .waiting { color: var(--color-mute); }
  .detail-actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .confirm { font-size: 13px; color: var(--color-mute); margin-bottom: 12px; }
  @media (min-width: 768px) {
    .table-wrap { display: block; }
    .cards { display: none; }
  }
  @media (max-width: 767px) {
    .card .actions :global(button) { min-height: 36px; }
  }
</style>
