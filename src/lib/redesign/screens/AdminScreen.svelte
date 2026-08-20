<script>
  import { onMount } from 'svelte';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import Field from '../components/Field.svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import Select from '../components/Select.svelte';
  import {
    IconBrandGoogle,
    IconCreditCard,
    IconLogout,
    IconRefresh,
    IconSearch,
    IconShieldLock,
    IconSparkles,
    IconUsers
  } from '../icons.js';

  /** @type {'loading' | 'need_auth' | 'forbidden' | 'ready' | 'error'} */
  let phase = 'loading';
  let adminEmail = '';
  let adminName = '';
  let error = '';
  let notice = '';
  let busy = false;
  let query = '';
  let grantUserId = '';
  let grantPlan = 'premium';
  /** @type {null | { users?: number, paidSubscriptions?: number, totalAccounts?: number, burnerBuysThisMonth?: number, tempMailboxes?: number, burnerPeriod?: string }} */
  let stats = null;
  /** @type {any[]} */
  let users = [];
  let total = 0;

  const planOptions = [
    { value: 'premium', label: 'Premium (comp)' },
    { value: 'pro', label: 'Pro (comp)' }
  ];

  async function adminApi(action, payload = {}) {
    const response = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ action, ...payload })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const err = new Error(data.error || 'Admin request failed.');
      err.status = response.status;
      err.code = data.code;
      throw err;
    }
    return data;
  }

  async function bootstrap() {
    phase = 'loading';
    error = '';
    try {
      const session = await fetch('/api/auth/session', { credentials: 'same-origin' }).then((r) =>
        r.json()
      );
      if (!session?.authenticated) {
        phase = 'need_auth';
        return;
      }
      const me = await fetch('/api/admin', { credentials: 'same-origin' }).then(async (r) => ({
        ok: r.ok,
        status: r.status,
        data: await r.json().catch(() => ({}))
      }));
      if (!me.ok) {
        phase = me.status === 403 ? 'forbidden' : 'need_auth';
        error = me.data?.error || 'Admin access denied.';
        adminEmail = session.email || '';
        return;
      }
      adminEmail = me.data.email || session.email || '';
      adminName = me.data.name || session.name || '';
      await reload();
      phase = 'ready';
    } catch (err) {
      phase = 'error';
      error = err?.message || 'Could not load admin dashboard.';
    }
  }

  async function reload() {
    busy = true;
    error = '';
    try {
      const data = await adminApi('listUsers', { query, limit: 200, offset: 0 });
      users = data.users || [];
      total = Number(data.total || 0);
      stats = data.stats || null;
    } catch (err) {
      error = err?.message || 'Could not load users.';
      if (err?.status === 401) phase = 'need_auth';
      if (err?.status === 403) phase = 'forbidden';
    } finally {
      busy = false;
    }
  }

  async function grant(userId = grantUserId, plan = grantPlan) {
    const id = String(userId || '').trim();
    if (!id) {
      error = 'Enter a username or email to grant.';
      return;
    }
    busy = true;
    error = '';
    notice = '';
    try {
      const data = await adminApi('grant', { userId: id, plan });
      notice = `Granted ${data.grant?.plan || plan} to ${data.grant?.userId || id}.`;
      grantUserId = '';
      await reload();
    } catch (err) {
      error = err?.message || 'Grant failed.';
    } finally {
      busy = false;
    }
  }

  async function revoke(userId) {
    const id = String(userId || '').trim();
    if (!id) return;
    busy = true;
    error = '';
    notice = '';
    try {
      await adminApi('revoke', { userId: id });
      notice = `Revoked paid access for ${id}.`;
      await reload();
    } catch (err) {
      error = err?.message || 'Revoke failed.';
    } finally {
      busy = false;
    }
  }

  function planTone(user) {
    if (!user?.paid && user?.plan === 'free') return 'neutral';
    if (user?.complimentary) return 'warn';
    if (user?.plan === 'pro') return 'ok';
    return 'ok';
  }

  function formatLimit(limit) {
    return limit == null ? '∞' : String(limit);
  }

  function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  async function signOut() {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {
      /* ignore */
    }
    phase = 'need_auth';
    adminEmail = '';
    adminName = '';
    users = [];
    stats = null;
  }

  onMount(() => {
    void bootstrap();
  });
</script>

<svelte:head>
  <title>Admin · Account Vault</title>
</svelte:head>

<main class="rd-root min-h-[100dvh] bg-[var(--color-paper-2)] text-ink">
  <div class="mx-auto flex w-full max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6">
    <header
      class="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-4"
    >
      <div class="flex min-w-0 items-center gap-3">
        <LogoMark size={34} />
        <div class="min-w-0">
          <p class="text-[11px] uppercase tracking-[0.08em] text-mute">Account Vault</p>
          <h1 class="truncate text-[18px] font-semibold tracking-[-0.02em]">Admin dashboard</h1>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        {#if adminEmail}
          <span class="truncated text-[12px] text-mute">{adminName || adminEmail}</span>
        {/if}
        <Button size="sm" variant="secondary" href="/app">Open app</Button>
        <Button size="sm" variant="ghost" on:click={signOut}>
          <IconLogout size={15} stroke={1.7} />
          Sign out
        </Button>
      </div>
    </header>

    {#if phase === 'loading'}
      <section
        class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-10 text-center text-[14px] text-mute"
      >
        Checking admin access…
      </section>
    {:else if phase === 'need_auth'}
      <section
        class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-8"
      >
        <div class="mx-auto flex max-w-md flex-col items-center gap-3 text-center">
          <IconShieldLock size={28} stroke={1.7} class="text-mute" />
          <h2 class="text-[17px] font-semibold">Sign in with Google</h2>
          <p class="text-[13px] text-mute">
            Admin access uses your Google session and the <code class="text-ink">ADMIN_EMAILS</code> allowlist.
          </p>
          <Button href="/api/auth/google/start?next=/admin">
            <IconBrandGoogle size={16} stroke={1.7} />
            Continue with Google
          </Button>
        </div>
      </section>
    {:else if phase === 'forbidden'}
      <section
        class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-8"
      >
        <div class="mx-auto flex max-w-md flex-col items-center gap-3 text-center">
          <IconShieldLock size={28} stroke={1.7} class="text-danger" />
          <h2 class="text-[17px] font-semibold">Not on the admin list</h2>
          <p class="text-[13px] text-mute">
            Signed in as <strong class="text-ink">{adminEmail || 'unknown'}</strong>. Add this email to
            <code class="text-ink">ADMIN_EMAILS</code> in Cloudflare Pages secrets.
          </p>
          {#if error}
            <p class="text-[12px] text-danger">{error}</p>
          {/if}
        </div>
      </section>
    {:else}
      {#if error}
        <p
          class="rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--color-danger)_30%,transparent)] bg-[color-mix(in_oklab,var(--color-danger)_10%,transparent)] px-3 py-2 text-[13px] text-danger"
        >
          {error}
        </p>
      {/if}
      {#if notice}
        <p
          class="rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--color-ok)_30%,transparent)] bg-[color-mix(in_oklab,var(--color-ok)_10%,transparent)] px-3 py-2 text-[13px] text-ok"
        >
          {notice}
        </p>
      {/if}

      <section class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
          <p class="flex items-center gap-1.5 text-[12px] text-mute"><IconUsers size={14} /> Users</p>
          <p class="mt-1 text-[22px] font-semibold tracking-[-0.03em]">{stats?.users ?? '—'}</p>
        </div>
        <div class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
          <p class="flex items-center gap-1.5 text-[12px] text-mute">
            <IconCreditCard size={14} /> Paid / comp
          </p>
          <p class="mt-1 text-[22px] font-semibold tracking-[-0.03em]">
            {stats?.paidSubscriptions ?? '—'}
          </p>
        </div>
        <div class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
          <p class="flex items-center gap-1.5 text-[12px] text-mute">Accounts stored</p>
          <p class="mt-1 text-[22px] font-semibold tracking-[-0.03em]">{stats?.totalAccounts ?? '—'}</p>
        </div>
        <div class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
          <p class="flex items-center gap-1.5 text-[12px] text-mute">
            Burner buys ({stats?.burnerPeriod || 'month'})
          </p>
          <p class="mt-1 text-[22px] font-semibold tracking-[-0.03em]">
            {stats?.burnerBuysThisMonth ?? '—'}
          </p>
          <p class="mt-1 text-[11px] text-mute">Temp mailboxes: {stats?.tempMailboxes ?? '—'}</p>
        </div>
      </section>

      <section
        class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4"
      >
        <div class="mb-3 flex items-center gap-2">
          <IconSparkles size={16} stroke={1.7} />
          <h2 class="text-[15px] font-semibold">Grant complimentary plan</h2>
        </div>
        <div class="grid gap-3 md:grid-cols-[1.4fr_0.8fr_auto]">
          <Field
            label="Username or email"
            bind:value={grantUserId}
            placeholder="hatchenberg or user@email.com"
          />
          <div class="w-full">
            <p class="mb-1.5 text-[12px] font-medium text-mute">Plan</p>
            <Select options={planOptions} bind:value={grantPlan} />
          </div>
          <div class="flex items-end">
            <Button disabled={busy} on:click={() => grant()}>Grant free sub</Button>
          </div>
        </div>
        <p class="mt-2 text-[12px] text-mute">
          Writes an active complimentary subscription in D1 (no Stripe charge). You can also auto-grant via
          <code class="text-ink">FREE_PREMIUM_ALLOWLIST</code>.
        </p>
      </section>

      <section
        class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-4"
      >
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-[15px] font-semibold">Users · {total}</h2>
          <div class="flex flex-wrap items-center gap-2">
            <div class="relative">
              <IconSearch
                size={15}
                stroke={1.7}
                class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute"
              />
              <input
                class="h-9 w-[220px] rounded-full border border-[var(--color-line)] bg-[var(--color-paper-2)] pl-9 pr-3 text-[13px] outline-none focus:border-[var(--color-mute-2)]"
                placeholder="Search users"
                bind:value={query}
                on:keydown={(e) => e.key === 'Enter' && reload()}
              />
            </div>
            <Button size="sm" variant="secondary" disabled={busy} on:click={reload}>
              <IconRefresh size={15} stroke={1.7} />
              Refresh
            </Button>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[860px] border-separate border-spacing-0 text-left text-[13px]">
            <thead class="text-[11px] uppercase tracking-[0.06em] text-mute">
              <tr>
                <th class="border-b border-[var(--color-line)] px-2 py-2 font-medium">User</th>
                <th class="border-b border-[var(--color-line)] px-2 py-2 font-medium">Plan</th>
                <th class="border-b border-[var(--color-line)] px-2 py-2 font-medium">Accounts</th>
                <th class="border-b border-[var(--color-line)] px-2 py-2 font-medium">Burner</th>
                <th class="border-b border-[var(--color-line)] px-2 py-2 font-medium">Mail</th>
                <th class="border-b border-[var(--color-line)] px-2 py-2 font-medium">Joined</th>
                <th class="border-b border-[var(--color-line)] px-2 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {#each users as user (user.userId)}
                <tr class="align-top hover:bg-[var(--color-paper-2)]">
                  <td class="border-b border-[var(--color-line)] px-2 py-3">
                    <p class="font-medium text-ink">{user.userId}</p>
                    <p class="text-[11px] text-mute">{user.authKind}</p>
                  </td>
                  <td class="border-b border-[var(--color-line)] px-2 py-3">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <Badge tone={planTone(user)}>{user.paid ? user.plan : 'free'}</Badge>
                      {#if user.complimentary}
                        <Badge tone="warn">comp</Badge>
                      {/if}
                    </div>
                    <p class="mt-1 text-[11px] text-mute">{user.status}</p>
                  </td>
                  <td class="border-b border-[var(--color-line)] px-2 py-3">
                    {user.accountCount} / {formatLimit(user.accountLimit)}
                  </td>
                  <td class="border-b border-[var(--color-line)] px-2 py-3">{user.burnerBuysThisMonth}</td>
                  <td class="border-b border-[var(--color-line)] px-2 py-3">{user.mailboxCount}</td>
                  <td class="border-b border-[var(--color-line)] px-2 py-3 text-mute">
                    {formatDate(user.createdAt)}
                  </td>
                  <td class="border-b border-[var(--color-line)] px-2 py-3">
                    <div class="flex flex-wrap gap-1.5">
                      {#if user.paid}
                        <Button size="sm" variant="secondary" disabled={busy} on:click={() => revoke(user.userId)}
                          >Revoke</Button
                        >
                      {:else}
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busy}
                          on:click={() => grant(user.userId, 'premium')}>Premium</Button
                        >
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busy}
                          on:click={() => grant(user.userId, 'pro')}>Pro</Button
                        >
                      {/if}
                    </div>
                  </td>
                </tr>
              {:else}
                <tr>
                  <td colspan="7" class="px-2 py-8 text-center text-mute">No users found.</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </section>
    {/if}
  </div>
</main>
