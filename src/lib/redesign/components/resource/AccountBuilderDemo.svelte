<script>
  import Button from '../Button.svelte';
  import Input from '../Input.svelte';
  import Label from '../Label.svelte';
  import PasswordField from '../PasswordField.svelte';
  import Select from '../Select.svelte';
  import SavedAccountPreview from './SavedAccountPreview.svelte';
  import { generateEmail } from '../../utils.js';
  import { saveHandoff } from '../../first-account-handoff.js';

  const platforms = [
    { value: 'Fortnite', label: 'Fortnite', logo: '/brands/fortnite-f-lettermark.png' },
    { value: 'Steam', label: 'Steam', logo: '/brands/steam.png' },
    { value: 'Roblox', label: 'Roblox', logo: '/brands/roblox.png' },
    { value: 'Minecraft', label: 'Minecraft', logo: '/brands/minecraft.png' }
  ];

  let platform = 'Fortnite';
  let username = '';
  let email = '';
  let password = '';

  $: current = platforms.find((item) => item.value === platform) || platforms[0];
  $: ready = Boolean(username.trim() && email && password);

  function makeEmail() {
    email = generateEmail(username || platform);
  }

  // The sample email is not a real inbox, so only the platform, username and password carry over.
  function saveDemo() {
    if (username.trim() || password) saveHandoff({ platform, username, password, source: 'account-builder' });
  }
</script>

<div class="grid items-start gap-6 lg:grid-cols-2">
  <div class="grid gap-4">
    <div>
      <Label>Platform</Label>
      <Select options={platforms} bind:value={platform} ariaLabel="Platform" />
    </div>
    <div>
      <Label forId="demo-username">Username</Label>
      <Input id="demo-username" placeholder="hatch.fn" maxlength={32} autocomplete="off" bind:value={username} />
    </div>
    <div>
      <Label forId="demo-email">Private email</Label>
      <div class="flex flex-col gap-2 sm:flex-row">
        <Input
          id="demo-email"
          class="min-w-0 flex-1"
          placeholder="name1234@loginscout.com"
          readonly
          bind:value={email}
        />
        <Button type="button" variant="secondary" class="w-full sm:w-auto" on:click={makeEmail}>Generate private email</Button>
      </div>
      <p class="mt-2 text-[12px] leading-relaxed text-mute">A sample address only. Issued inboxes are Premium.</p>
    </div>
    <div>
      <Label forId="demo-password" hint="Not saved">Password</Label>
      <PasswordField id="demo-password" autocomplete="new-password" bind:value={password} />
    </div>
    <p class="text-[13px] leading-relaxed text-mute">
      This demo stays in the browser. It does not create a {platform} account, and nothing is stored until you open a vault.
    </p>
  </div>

  <div class="min-w-0 rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-4 sm:p-5">
    <SavedAccountPreview
      title={current.value}
      logo={current.logo}
      {username}
      {email}
      {password}
      showMfa={ready}
      secure={ready}
      tempMailHref={email ? '/temporary-email' : ''}
    />
    <div class="mt-4">
      <Button href="/signup" class="w-full sm:w-auto" on:click={saveDemo}>Create free vault</Button>
    </div>
  </div>
</div>
