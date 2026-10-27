<script>
  import { onMount } from 'svelte';
  import { flip } from 'svelte/animate';
  import { fade, scale } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { getVaultContext } from '$lib/vault-context.js';
  import AppShell from '../components/AppShell.svelte';
  import Button from '../components/Button.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import IconButton from '../components/IconButton.svelte';
  import { backLayer, isCompactScreen } from '../back-layers.js';
  import Toast from '../components/Toast.svelte';
  import ImportVaultDialog from '../panels/ImportVaultDialog.svelte';
  import PaywallDialog from '../panels/PaywallDialog.svelte';
  import { appNav, categoryGroups, platformGroups } from '../nav.js';
  import { readToolStore, writeToolStore } from '../tool-storage.js';
  import { IconNotes, IconPlus, IconTrash } from '../icons.js';

  const STORE_KEY = 'account-vault.notes.v1';

  const COLORS = [
    { id: 'lemon', bg: '#FEF08A', ink: '#422006' },
    { id: 'mint', bg: '#BBF7D0', ink: '#14532D' },
    { id: 'peach', bg: '#FED7AA', ink: '#7C2D12' },
    { id: 'sky', bg: '#BAE6FD', ink: '#0C4A6E' },
    { id: 'lilac', bg: '#E9D5FF', ink: '#581C87' },
    { id: 'rose', bg: '#FECDD3', ink: '#881337' },
    { id: 'paper', bg: '#F4F4F5', ink: '#18181B' },
    { id: 'sand', bg: '#F5E6C8', ink: '#44403C' }
  ];

  const vault = getVaultContext();
  const { state } = vault;

  let sidebarOpen = false;
  let paywallOpen = false;
  let importOpen = false;
  let toast = '';
  /** @type {{ id: string, title: string, body: string, color: string, pinned: boolean, updatedAt: string }[]} */
  let notes = [];
  let activeId = '';
  let draftTitle = '';
  let draftBody = '';
  let draftColor = 'lemon';

  $: snap = $state ?? {};
  $: vaultAccounts = snap.accounts ?? [];
  $: nav = appNav(vaultAccounts);
  $: accountCount = vaultAccounts.length;
  $: accountLimit = Number.isFinite(snap.accountLimit) ? snap.accountLimit : 100;
  $: planName = snap.currentPlan?.name || 'Free';
  $: userName = snap.currentProfileName || 'Vault';
  $: userAvatar = snap.currentProfileAvatar || '';
  $: ordered = [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
  $: active = notes.find((n) => n.id === activeId) || null;
  $: colorMeta = COLORS.find((c) => c.id === draftColor) || COLORS[0];

  onMount(() => {
    const saved = readToolStore(STORE_KEY, { notes: [] });
    notes = Array.isArray(saved.notes) ? saved.notes : [];
    if (!notes.length) {
      notes = [
        {
          id: crypto.randomUUID(),
          title: 'Welcome sticky',
          body: 'Pin recovery ideas, PINs you trust, or random vault thoughts. Colors are just for vibes.',
          color: 'mint',
          pinned: true,
          updatedAt: new Date().toISOString()
        }
      ];
      persist();
    }
  });

  function persist() {
    writeToolStore(STORE_KEY, { notes });
  }

  function flash(message) {
    toast = message;
    setTimeout(() => (toast = ''), 1800);
  }

  function colorFor(id) {
    return COLORS.find((c) => c.id === id) || COLORS[0];
  }

  function createNote() {
    const next = {
      id: crypto.randomUUID(),
      title: '',
      body: '',
      color: COLORS[Math.floor(Math.random() * COLORS.length)].id,
      pinned: false,
      updatedAt: new Date().toISOString()
    };
    notes = [next, ...notes];
    openNote(next);
    persist();
  }

  /** @param {typeof notes[0]} note */
  function openNote(note) {
    activeId = note.id;
    draftTitle = note.title;
    draftBody = note.body;
    draftColor = note.color;
  }

  // Phones: Back saves and closes the open note.
  const editorLayer = backLayer(() => closeEditor(), isCompactScreen);
  $: editorLayer.sync(Boolean(active));

  function closeEditor() {
    if (active) saveActive();
    activeId = '';
  }

  function saveActive() {
    if (!activeId) return;
    const title = draftTitle.trim();
    const body = draftBody.trim();
    if (!title && !body) {
      notes = notes.filter((n) => n.id !== activeId);
      persist();
      return;
    }
    notes = notes.map((n) =>
      n.id === activeId
        ? {
            ...n,
            title,
            body,
            color: draftColor,
            updatedAt: new Date().toISOString()
          }
        : n
    );
    persist();
  }

  function togglePin(id) {
    notes = notes.map((n) =>
      n.id === id ? { ...n, pinned: !n.pinned, updatedAt: new Date().toISOString() } : n
    );
    persist();
  }

  function removeNote(id) {
    notes = notes.filter((n) => n.id !== id);
    if (activeId === id) activeId = '';
    persist();
    flash('Note deleted');
  }
</script>

<AppShell
  {nav}
  categories={categoryGroups(vaultAccounts)}
  platforms={platformGroups(vaultAccounts)}
  bind:sidebarOpen
  {userName}
  {userAvatar}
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
      <div class="min-w-0">
        <h1 class="truncate text-[20px] font-semibold tracking-[-0.03em] text-ink">Notes</h1>
        <p class="truncate text-[13px] text-mute">Sticky pads with Keep-style colors, local to this device.</p>
      </div>
    </div>
    <Button class="max-lg:hidden" on:click={createNote}>
      <IconPlus size={16} stroke={1.9} />
      New note
    </Button>
    <button type="button" class="rd-m-round rd-btn-primary mb-0.5 lg:hidden" aria-label="New note" on:click={createNote}>
      <IconPlus size={21} stroke={2.2} />
    </button>
  </header>

  <div class="min-h-0 flex-1 overflow-y-auto px-5 py-5">
    {#if ordered.length}
      <div
        class="columns-1 gap-3 sm:columns-2 xl:columns-3 2xl:columns-4"
        style="column-fill: balance;"
      >
        {#each ordered as note (note.id)}
          {@const tone = colorFor(note.color)}
          <button
            type="button"
            class="mb-3 inline-block w-full break-inside-avoid rounded-[18px] border border-black/5 p-4 text-left shadow-[0_1px_0_rgba(0,0,0,0.04)] transition-transform duration-150 hover:-translate-y-0.5"
            style="background: {tone.bg}; color: {tone.ink};"
            animate:flip={{ duration: 220 }}
            on:click={() => openNote(note)}
          >
            {#if note.pinned}
              <span class="mb-2 inline-block text-[10px] font-semibold uppercase tracking-[0.12em] opacity-70"
                >Pinned</span
              >
            {/if}
            {#if note.title}
              <p class="text-[15px] font-semibold tracking-[-0.02em]">{note.title}</p>
            {/if}
            {#if note.body}
              <p
                class="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed opacity-90"
                class:mt-0={!note.title}
              >
                {note.body}
              </p>
            {/if}
            {#if !note.title && !note.body}
              <p class="text-[13px] opacity-60">Empty note</p>
            {/if}
          </button>
        {/each}
      </div>
    {:else}
      <EmptyState title="No notes yet" body="Create a sticky pad for codes, reminders, or vault scribbles.">
        <svelte:fragment slot="icon"><IconNotes size={20} stroke={1.6} /></svelte:fragment>
        <Button on:click={createNote}>
          <IconPlus size={16} stroke={1.9} />
          New note
        </Button>
      </EmptyState>
    {/if}
  </div>
</AppShell>

{#if active}
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4" role="presentation">
    <div
      class="absolute inset-0 bg-[color-mix(in_oklab,var(--color-ink)_40%,transparent)]"
      transition:fade={{ duration: 140 }}
      on:click={closeEditor}
      on:keydown={(e) => e.key === 'Enter' && closeEditor()}
      role="presentation"
    ></div>
    <div
      class="relative w-full max-w-lg overflow-hidden rounded-[22px] border border-black/10 shadow-xl"
      style="background: {colorMeta.bg}; color: {colorMeta.ink};"
      transition:scale={{ start: 0.97, duration: 180, easing: cubicOut }}
      role="dialog"
      aria-modal="true"
      aria-label="Edit note"
    >
      <div class="flex items-center justify-between gap-2 px-4 pt-3">
        <div class="flex flex-wrap gap-1.5">
          {#each COLORS as c (c.id)}
            <button
              type="button"
              class="h-6 w-6 rounded-full border transition-transform duration-150 {draftColor === c.id
                ? 'scale-110 border-black/40'
                : 'border-black/15 hover:scale-105'}"
              style="background: {c.bg};"
              aria-label="Color {c.id}"
              on:click={() => (draftColor = c.id)}
            ></button>
          {/each}
        </div>
        <div class="flex items-center gap-1">
          <button
            type="button"
            class="rounded-full px-2.5 py-1 text-[12px] font-medium opacity-80 hover:bg-black/5"
            on:click={() => togglePin(active.id)}
          >
            {active.pinned ? 'Unpin' : 'Pin'}
          </button>
          <IconButton label="Delete note" size="sm" on:click={() => removeNote(active.id)}>
            <IconTrash size={15} stroke={1.7} />
          </IconButton>
        </div>
      </div>
      <input
        class="w-full bg-transparent px-5 pt-3 text-[18px] font-semibold tracking-[-0.03em] outline-none placeholder:opacity-45"
        style="color: inherit;"
        placeholder="Title"
        bind:value={draftTitle}
      />
      <textarea
        class="min-h-[220px] w-full resize-none bg-transparent px-5 pb-4 pt-2 text-[14px] leading-relaxed outline-none placeholder:opacity-45"
        style="color: inherit;"
        placeholder="Write something…"
        bind:value={draftBody}
      ></textarea>
      <div class="flex justify-end border-t border-black/10 px-4 py-3">
        <Button
          size="sm"
          on:click={closeEditor}
          class="!bg-black/85 !text-white hover:!bg-black"
        >
          Done
        </Button>
      </div>
    </div>
  </div>
{/if}

<PaywallDialog
  bind:open={paywallOpen}
  reason="Unlock 100 accounts, a private temp mailbox, and burner numbers."
  busy={snap.billingBusy}
  message={snap.billingMessage}
  on:close={() => {
    paywallOpen = false;
    vault.closeUpgrade();
  }}
  on:checkout={(e) => vault.beginCheckout('premium', e.detail)}
/>
<ImportVaultDialog bind:open={importOpen} />
<Toast message={toast} />
