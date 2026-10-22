<script>
  import Avatar from '$redesign/components/Avatar.svelte';
  import Badge from '$redesign/components/Badge.svelte';
  import Button from '$redesign/components/Button.svelte';
  import Checkbox from '$redesign/components/Checkbox.svelte';
  import Combobox from '$redesign/components/Combobox.svelte';
  import CopyButton from '$redesign/components/CopyButton.svelte';
  import Divider from '$redesign/components/Divider.svelte';
  import EmptyState from '$redesign/components/EmptyState.svelte';
  import FavoriteButton from '$redesign/components/FavoriteButton.svelte';
  import Field from '$redesign/components/Field.svelte';
  import FieldRow from '$redesign/components/FieldRow.svelte';
  import FileDrop from '$redesign/components/FileDrop.svelte';
  import IconButton from '$redesign/components/IconButton.svelte';
  import Label from '$redesign/components/Label.svelte';
  import LogoMark from '$redesign/components/LogoMark.svelte';
  import Menu from '$redesign/components/Menu.svelte';
  import MenuItem from '$redesign/components/MenuItem.svelte';
  import Modal from '$redesign/components/Modal.svelte';
  import PasswordField from '$redesign/components/PasswordField.svelte';
  import ProgressBar from '$redesign/components/ProgressBar.svelte';
  import SearchInput from '$redesign/components/SearchInput.svelte';
  import SectionToggle from '$redesign/components/SectionToggle.svelte';
  import Segmented from '$redesign/components/Segmented.svelte';
  import Select from '$redesign/components/Select.svelte';
  import SlideOver from '$redesign/components/SlideOver.svelte';
  import StatusPill from '$redesign/components/StatusPill.svelte';
  import StepDots from '$redesign/components/StepDots.svelte';
  import TagInput from '$redesign/components/TagInput.svelte';
  import Textarea from '$redesign/components/Textarea.svelte';
  import ThemeToggle from '$redesign/components/ThemeToggle.svelte';
  import Toast from '$redesign/components/Toast.svelte';
  import Toggle from '$redesign/components/Toggle.svelte';
  import AccountCard from '$redesign/components/AccountCard.svelte';
  import AccountDetailPanel from '$redesign/panels/AccountDetailPanel.svelte';
  import AccountFormPanel from '$redesign/panels/AccountFormPanel.svelte';
  import DeleteConfirm from '$redesign/panels/DeleteConfirm.svelte';
  import AccountLimitDialog from '$redesign/panels/AccountLimitDialog.svelte';
  import PaywallDialog from '$redesign/panels/PaywallDialog.svelte';
  import { categoryOptions, demoAccounts, platformCatalog, statusOptions } from '$redesign/demo-data.js';
  import { getRedesignTheme } from '$redesign/theme.js';
  import { IconDots, IconPencil, IconPlus, IconTrash } from '$redesign/icons.js';

  const { theme, toggleTheme } = getRedesignTheme();

  let text = 'hatchyyyyy';
  let password = 'w8Tq-2Lm9-Vc4X';
  let notes = '';
  let tags = ['pc', 'main'];
  let category = categoryOptions[0];
  let status = statusOptions[0];
  let platform = '';
  let search = '';
  let seg = 'grid';
  let toggled = true;
  let checked = false;
  let menuOpen = false;
  let modalOpen = false;
  let slideOpen = false;
  let detailOpen = false;
  let formOpen = false;
  let deleteOpen = false;
  let paywallOpen = false;
  let accountLimitOpen = false;
  let toast = '';

  const sections = [
    'Buttons',
    'Inputs',
    'Selection',
    'Display',
    'Overlays',
    'Cards'
  ];
</script>

<svelte:head>
  <title>Components · Redesign</title>
</svelte:head>

<div class="mx-auto max-w-4xl px-5 py-10">
  <header class="flex items-start justify-between gap-4">
    <div>
      <div class="flex items-center gap-2.5">
        <LogoMark size={30} />
        <div>
          <p class="text-[15px] font-semibold tracking-[-0.02em] text-ink">Component gallery</p>
          <p class="text-[12px] uppercase tracking-[0.1em] text-mute">Redesign primitives</p>
        </div>
      </div>
      <p class="mt-4 max-w-xl text-[14px] leading-relaxed text-mute">
        Every primitive used by the redesign screens, in one place. Toggle the theme to check both modes.
      </p>
      <div class="mt-3 flex flex-wrap gap-1.5">
        {#each sections as section}
          <Badge>{section}</Badge>
        {/each}
      </div>
    </div>
    <ThemeToggle theme={$theme} on:click={toggleTheme} />
  </header>

  <section class="mt-10">
    <h2 class="text-[15px] font-semibold tracking-[-0.02em] text-ink">Buttons</h2>
    <div class="mt-3 flex flex-wrap items-center gap-2 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
      <Button>Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="danger">Danger</Button>
      <Button disabled>Disabled</Button>
      <Button size="sm">
        <IconPlus size={15} stroke={1.9} />
        Small
      </Button>
      <IconButton label="Edit"><IconPencil size={16} stroke={1.7} /></IconButton>
      <IconButton label="Delete"><IconTrash size={16} stroke={1.7} /></IconButton>
      <FavoriteButton active />
      <CopyButton value="copied text" />
    </div>
  </section>

  <section class="mt-8">
    <h2 class="text-[15px] font-semibold tracking-[-0.02em] text-ink">Inputs</h2>
    <div class="mt-3 grid gap-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
      <Field id="g-text" label="Username" hint="Required" bind:value={text} placeholder="your-name" />
      <Field id="g-error" label="With error" value="" error="Enter a value to continue." placeholder="Broken field" />
      <div>
        <Label forId="g-password">Password</Label>
        <PasswordField id="g-password" bind:value={password} />
      </div>
      <SearchInput bind:value={search} shortcut="/" />
      <div>
        <Label>Platform combobox</Label>
        <Combobox options={platformCatalog} bind:value={platform} />
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Category</Label>
          <Select options={categoryOptions} bind:value={category} />
        </div>
        <div>
          <Label>Status (searchable)</Label>
          <Select options={statusOptions} bind:value={status} searchable />
        </div>
      </div>
      <div>
        <Label>Tags</Label>
        <TagInput bind:tags />
      </div>
      <div>
        <Label forId="g-notes">Notes</Label>
        <Textarea id="g-notes" bind:value={notes} placeholder="Anything else to remember" />
      </div>
      <FileDrop />
    </div>
  </section>

  <section class="mt-8">
    <h2 class="text-[15px] font-semibold tracking-[-0.02em] text-ink">Selection</h2>
    <div class="mt-3 grid gap-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
      <Segmented
        bind:value={seg}
        options={[
          { id: 'grid', label: 'Grid' },
          { id: 'list', label: 'List' }
        ]}
      />
      <Toggle bind:checked={toggled} label="Use a temp mail address" detail="Creates a disposable inbox." />
      <Checkbox bind:checked label="Remember this device" />
      <StepDots total={5} current={2} />
    </div>
  </section>

  <section class="mt-8">
    <h2 class="text-[15px] font-semibold tracking-[-0.02em] text-ink">Display</h2>
    <div class="mt-3 grid gap-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
      <div class="flex flex-wrap items-center gap-2">
        <Badge>Neutral</Badge>
        <Badge tone="ok">Ok</Badge>
        <Badge tone="warn">Warn</Badge>
        <Badge tone="danger">Danger</Badge>
        <StatusPill status="Active" />
        <StatusPill status="Expired" />
        <StatusPill status="Obsolete" />
        <Avatar name="Hatchyyyyy" />
      </div>
      <ProgressBar value={4} max={5} label="Vault capacity" caption="4 of 5" />
      <Divider label="or" />
      <div>
        <FieldRow label="Email" value="player@steam.example" />
        <FieldRow label="Password" value="w8Tq-2Lm9-Vc4X" mono masked revealable />
        <FieldRow label="Recovery" value="" />
      </div>
      <SectionToggle title="Linked accounts" caption="Discord, Xbox, Gmail…" count={2}>
        <p class="text-[13px] text-mute">Collapsible group content.</p>
      </SectionToggle>
      <EmptyState title="Nothing here yet" body="Empty states keep the same border and spacing rhythm as cards.">
        <Button variant="secondary">Primary action</Button>
      </EmptyState>
    </div>
  </section>

  <section class="mt-8">
    <h2 class="text-[15px] font-semibold tracking-[-0.02em] text-ink">Overlays</h2>
    <div class="mt-3 flex flex-wrap items-center gap-2 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
      <Menu bind:open={menuOpen} width="w-[220px]">
        <svelte:fragment slot="trigger">
          <Button variant="secondary" on:click={() => (menuOpen = !menuOpen)}>
            <IconDots size={16} stroke={1.8} />
            Open menu
          </Button>
        </svelte:fragment>
        <MenuItem label="Edit account" on:click={() => (menuOpen = false)}>
          <svelte:fragment slot="icon"><IconPencil size={15} stroke={1.7} /></svelte:fragment>
        </MenuItem>
        <MenuItem label="Duplicate" detail="Copy every field" on:click={() => (menuOpen = false)} />
        <MenuItem label="Delete" danger on:click={() => (menuOpen = false)}>
          <svelte:fragment slot="icon"><IconTrash size={15} stroke={1.7} /></svelte:fragment>
        </MenuItem>
      </Menu>

      <Button variant="secondary" on:click={() => (modalOpen = true)}>Modal</Button>
      <Button variant="secondary" on:click={() => (slideOpen = true)}>Slide-over</Button>
      <Button variant="secondary" on:click={() => (detailOpen = true)}>Account detail</Button>
      <Button variant="secondary" on:click={() => (formOpen = true)}>Account form</Button>
      <Button variant="secondary" on:click={() => (deleteOpen = true)}>Delete confirm</Button>
      <Button variant="secondary" on:click={() => (paywallOpen = true)}>Paywall</Button>
      <Button variant="secondary" on:click={() => (accountLimitOpen = true)}>Account limit</Button>
      <Button
        variant="secondary"
        on:click={() => {
          toast = 'Saved to your vault';
          setTimeout(() => (toast = ''), 1800);
        }}
      >
        Toast
      </Button>
    </div>
  </section>

  <section class="mt-8 mb-10">
    <h2 class="text-[15px] font-semibold tracking-[-0.02em] text-ink">Cards</h2>
    <div class="mt-3 grid gap-3 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
      <div class="grid gap-3 sm:grid-cols-2">
        <AccountCard account={demoAccounts[0]} />
        <AccountCard account={demoAccounts[2]} selected />
      </div>
      <AccountCard account={demoAccounts[1]} layout="list" />
    </div>
  </section>

  <Button variant="secondary" href="/redesign">Back to redesign index</Button>
</div>

<Modal bind:open={modalOpen} title="Modal title" subtitle="Short supporting sentence.">
  <p class="text-[13px] leading-relaxed text-mute">
    Modals fade the backdrop, scale in, and close on Escape or backdrop click.
  </p>
  <svelte:fragment slot="footer">
    <div class="flex justify-end gap-2">
      <Button variant="secondary" on:click={() => (modalOpen = false)}>Cancel</Button>
      <Button on:click={() => (modalOpen = false)}>Confirm</Button>
    </div>
  </svelte:fragment>
</Modal>

{#if slideOpen}
  <div class="fixed inset-y-0 right-0 z-30 flex">
    <SlideOver
      bind:open={slideOpen}
      backdrop
      title="Slide-over"
      subtitle="Fixed right panel with backdrop"
      on:close={() => (slideOpen = false)}
    >
      <p class="text-[13px] leading-relaxed text-mute">
        Slide-overs fly in from the right and close on Escape, the backdrop, or the close button.
      </p>
    </SlideOver>
  </div>
{/if}

{#if detailOpen}
  <div class="fixed inset-y-0 right-0 z-30 flex">
    <AccountDetailPanel
      bind:open={detailOpen}
      backdrop
      account={demoAccounts[0]}
      on:close={() => (detailOpen = false)}
    />
  </div>
{/if}

{#if formOpen}
  <div class="fixed inset-y-0 right-0 z-30 flex">
    <AccountFormPanel bind:open={formOpen} backdrop mode="add" on:close={() => (formOpen = false)} />
  </div>
{/if}

<DeleteConfirm
  open={deleteOpen}
  name="Steam"
  on:cancel={() => (deleteOpen = false)}
  on:confirm={() => (deleteOpen = false)}
/>

<PaywallDialog bind:open={paywallOpen} on:close={() => (paywallOpen = false)} />
<AccountLimitDialog bind:open={accountLimitOpen} on:close={() => (accountLimitOpen = false)} />

<Toast message={toast} />
