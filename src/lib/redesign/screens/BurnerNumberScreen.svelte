<script>
  import { onDestroy, onMount } from 'svelte';
  import { getVaultContext } from '$lib/vault-context.js';
  import AppShell from '../components/AppShell.svelte';
  import Badge from '../components/Badge.svelte';
  import Button from '../components/Button.svelte';
  import CopyButton from '../components/CopyButton.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Toast from '../components/Toast.svelte';
  import ImportVaultDialog from '../panels/ImportVaultDialog.svelte';
  import PaywallDialog from '../panels/PaywallDialog.svelte';
  import { appNav, categoryGroups, platformGroups } from '../nav.js';
  import { readToolStore, writeToolStore } from '../tool-storage.js';
  import {
    IconFlame,
    IconMenu2,
    IconMessage,
    IconPhone,
    IconPlus,
    IconRefresh,
    IconTrash
  } from '../icons.js';

  const STORE_KEY = 'account-vault.burner.v1';
  const AREAS = ['201', '212', '310', '415', '512', '617', '702', '718', '818', '917'];

  const vault = getVaultContext();
  const { state } = vault;

  let sidebarOpen = false;
  let paywallOpen = false;
  let importOpen = false;
  let toast = '';
  let busy = false;
  /** @type {{ id: string, number: string, region: string, createdAt: string, active: boolean, messages: { id: string, from: string, body: string, code: string, at: string }[] }[]} */
  let numbers = [];
  let selectedId = '';
  let pollTimer;

  $: snap = $state ?? {};
  $: vaultAccounts = snap.accounts ?? [];
  $: nav = appNav(vaultAccounts);
  $: accountCount = vaultAccounts.length;
  $: accountLimit = Number.isFinite(snap.accountLimit) ? snap.accountLimit : 100;
  $: planName = snap.currentPlan?.name || 'Free';
  $: userName = snap.currentProfileName || 'Vault';
  $: selected = numbers.find((n) => n.id === selectedId) || numbers[0] || null;

  onMount(() => {
    const saved = readToolStore(STORE_KEY, { numbers: [] });
    numbers = Array.isArray(saved.numbers) ? saved.numbers : [];
    if (numbers[0]) selectedId = numbers[0].id;
    pollTimer = window.setInterval(() => {
      if (selected?.active) maybeFakeSms(false);
    }, 18000);
  });

  onDestroy(() => {
    if (pollTimer) clearInterval(pollTimer);
  });

  function persist() {
    writeToolStore(STORE_KEY, { numbers });
  }

  function flash(message) {
    toast = message;
    setTimeout(() => (toast = ''), 2200);
  }

  function randomDigits(n) {
    let out = '';
    for (let i = 0; i < n; i += 1) out += Math.floor(Math.random() * 10);
    return out;
  }

  function formatNumber(area, line) {
    return `+1 (${area}) ${line.slice(0, 3)}-${line.slice(3)}`;
  }

  async function generateNumber() {
    busy = true;
    await new Promise((r) => setTimeout(r, 650));
    const area = AREAS[Math.floor(Math.random() * AREAS.length)];
    const line = randomDigits(7);
    const next = {
      id: crypto.randomUUID(),
      number: formatNumber(area, line),
      region: 'United States · Demo',
      createdAt: new Date().toISOString(),
      active: true,
      messages: []
    };
    numbers = [next, ...numbers];
    selectedId = next.id;
    persist();
    busy = false;
    flash('Burner number ready (demo)');
    setTimeout(() => maybeFakeSms(true), 1200);
  }

  function maybeFakeSms(force) {
    if (!selected?.active) return;
    if (!force && Math.random() > 0.45) return;
    const senders = ['Uber', 'Discord', 'Steam', 'Google', 'WhatsApp', 'Bank of Demo'];
    const from = senders[Math.floor(Math.random() * senders.length)];
    const code = randomDigits(6);
    const bodies = [
      `Your verification code is ${code}. Do not share it.`,
      `${code} is your ${from} security code.`,
      `Use code ${code} to finish signing in.`
    ];
    const msg = {
      id: crypto.randomUUID(),
      from,
      body: bodies[Math.floor(Math.random() * bodies.length)],
      code,
      at: new Date().toISOString()
    };
    numbers = numbers.map((n) =>
      n.id === selected.id ? { ...n, messages: [msg, ...n.messages].slice(0, 40) } : n
    );
    persist();
    if (force) flash('New SMS received (demo)');
  }

  function releaseNumber(id) {
    numbers = numbers.filter((n) => n.id !== id);
    if (selectedId === id) selectedId = numbers[0]?.id || '';
    persist();
    flash('Number released');
  }

  function formatTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString();
  }
</script>

<AppShell
  {nav}
  categories={categoryGroups(vaultAccounts)}
  platforms={platformGroups(vaultAccounts)}
  bind:sidebarOpen
  {userName}
  {planName}
  {accountCount}
  {accountLimit}
  on:upgrade={() => {
    vault.openUpgrade();
    paywallOpen = true;
  }}
  on:lock={() => vault.lockVault()}
  on:export={() => vault.exportEncryptedBackup()}
  on:import={() => (importOpen = true)}
  on:signout={() => vault.signOutAccount()}
>
  <header
    class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-4"
  >
    <div class="flex min-w-0 items-center gap-2">
      <IconButton label="Open menu" class="lg:hidden" on:click={() => (sidebarOpen = true)}>
        <IconMenu2 size={18} stroke={1.7} />
      </IconButton>
      <div class="min-w-0">
        <h1 class="truncate text-[20px] font-semibold tracking-[-0.03em] text-ink">Burner number</h1>
        <p class="truncate text-[13px] text-mute">
          Disposable phones for SMS codes — demo UI for now.
        </p>
      </div>
    </div>
    <div class="flex items-center gap-2">
      <Button
        variant="secondary"
        disabled={busy || !selected?.active}
        on:click={() => maybeFakeSms(true)}
      >
        <IconRefresh size={16} stroke={1.7} />
        Check SMS
      </Button>
      <Button disabled={busy} on:click={generateNumber}>
        <IconPlus size={16} stroke={1.9} />
        {busy ? 'Generating…' : 'Generate number'}
      </Button>
    </div>
  </header>

  <div
    class="border-b border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-warn)_10%,transparent)] px-5 py-2 text-[12px] text-ink-2"
  >
    Demo mode — numbers and texts are simulated locally. No real carrier connection yet.
  </div>

  <div class="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[280px_minmax(0,1fr)]">
    <aside class="flex min-h-0 flex-col overflow-y-auto border-r border-[var(--color-line)] bg-[var(--color-paper)] p-3 max-lg:border-b lg:max-lg:hidden">
      <p class="px-2 pb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-mute-2">Numbers</p>
      {#if numbers.length}
        <ul class="grid gap-1">
          {#each numbers as item (item.id)}
            <li>
              <button
                type="button"
                class="w-full rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors duration-150 {item.id ===
                selected?.id
                  ? 'bg-[var(--color-paper-3)]'
                  : 'hover:bg-[var(--color-paper-2)]'}"
                on:click={() => (selectedId = item.id)}
              >
                <span class="flex items-center gap-1.5">
                  <IconPhone size={14} stroke={1.7} class="shrink-0 text-mute" />
                  <span class="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">{item.number}</span>
                </span>
                <span class="mt-1 flex items-center gap-1.5">
                  <Badge tone={item.active ? 'ok' : 'neutral'}>{item.active ? 'Active' : 'Idle'}</Badge>
                  <span class="text-[11px] text-mute">{item.messages.length} SMS</span>
                </span>
              </button>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="px-2 py-6 text-[13px] text-mute">No burner numbers yet.</p>
      {/if}
    </aside>

    <div class="min-h-0 flex-1 overflow-y-auto px-5 py-5">
      {#if selected}
        <div class="mx-auto grid max-w-3xl gap-4">
          <div
            class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5"
          >
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div class="flex items-center gap-2 text-mute">
                  <IconFlame size={16} stroke={1.7} />
                  <span class="text-[12px] uppercase tracking-[0.08em]">Active line</span>
                </div>
                <p class="mt-2 text-[28px] font-semibold tracking-[-0.04em] text-ink">{selected.number}</p>
                <p class="mt-1 text-[13px] text-mute">{selected.region}</p>
              </div>
              <div class="flex flex-wrap gap-2">
                <CopyButton value={selected.number} label="Copy number" />
                <Button variant="danger" size="sm" on:click={() => releaseNumber(selected.id)}>
                  <IconTrash size={15} stroke={1.7} />
                  Release
                </Button>
              </div>
            </div>
          </div>

          <div>
            <div class="mb-2 flex items-center justify-between gap-2">
              <h2 class="text-[14px] font-medium text-ink">Inbox</h2>
              <Button variant="ghost" size="sm" on:click={() => maybeFakeSms(true)}>
                <IconMessage size={15} stroke={1.7} />
                Pull SMS
              </Button>
            </div>
            {#if selected.messages.length}
              <ul class="grid gap-2">
                {#each selected.messages as msg (msg.id)}
                  <li
                    class="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-3"
                  >
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <span class="text-[13px] font-medium text-ink">{msg.from}</span>
                      <span class="text-[11px] text-mute">{formatTime(msg.at)}</span>
                    </div>
                    <p class="mt-1.5 text-[13px] leading-relaxed text-ink-2">{msg.body}</p>
                    {#if msg.code}
                      <div class="mt-2 flex items-center gap-2">
                        <span
                          class="rounded-[var(--radius-sm)] bg-[var(--color-paper-3)] px-2.5 py-1 font-mono text-[15px] tracking-[0.18em] text-ink"
                          >{msg.code}</span
                        >
                        <CopyButton value={msg.code} label="Copy code" />
                      </div>
                    {/if}
                  </li>
                {/each}
              </ul>
            {:else}
              <EmptyState
                title="Waiting for SMS"
                body="Generate a number, then tap Check SMS. Demo messages appear automatically."
              >
                <svelte:fragment slot="icon"><IconMessage size={20} stroke={1.6} /></svelte:fragment>
              </EmptyState>
            {/if}
          </div>
        </div>
      {:else}
        <EmptyState
          title="Get a burner number"
          body="Generate a disposable US number to receive verification texts. This screen is a preview with fake data."
        >
          <svelte:fragment slot="icon"><IconPhone size={20} stroke={1.6} /></svelte:fragment>
          <Button on:click={generateNumber}>
            <IconPlus size={16} stroke={1.9} />
            Generate number
          </Button>
        </EmptyState>
      {/if}
    </div>
  </div>
</AppShell>

<PaywallDialog
  bind:open={paywallOpen}
  reason="Unlock real burner numbers with Premium."
  busy={snap.billingBusy}
  on:close={() => {
    paywallOpen = false;
    vault.closeUpgrade();
  }}
  on:checkout={(e) => vault.beginCheckout(e.detail)}
/>
<ImportVaultDialog bind:open={importOpen} />
<Toast message={toast} />
