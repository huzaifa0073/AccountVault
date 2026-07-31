<script>
  import { onDestroy, onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import AccountCard from './AccountCard.svelte';
  import DesktopFrame from './DesktopFrame.svelte';
  import LogoMark from './LogoMark.svelte';
  import { demoAccounts } from '../demo-data.js';
  import { showcaseFeatures } from '../landing-content.js';

  export let activeId = 'library';

  let timer;
  $: active = showcaseFeatures.find((f) => f.id === activeId) || showcaseFeatures[0];
  $: urlPath =
    activeId === 'library'
      ? '/app'
      : activeId === 'themes'
        ? '/app/settings'
        : `/app/${activeId === 'burner' ? 'burner' : activeId}`;

  onMount(() => {
    timer = window.setInterval(() => {
      const idx = showcaseFeatures.findIndex((f) => f.id === activeId);
      const next = showcaseFeatures[(idx + 1) % showcaseFeatures.length];
      activeId = next.id;
    }, 4500);
  });

  onDestroy(() => {
    if (timer) clearInterval(timer);
  });

  function select(id) {
    activeId = id;
    if (timer) {
      clearInterval(timer);
      timer = window.setInterval(() => {
        const idx = showcaseFeatures.findIndex((f) => f.id === activeId);
        const next = showcaseFeatures[(idx + 1) % showcaseFeatures.length];
        activeId = next.id;
      }, 4500);
    }
  }
</script>

<div class="grid gap-6">
  <div class="flex flex-wrap gap-2">
    {#each showcaseFeatures as feature (feature.id)}
      <button
        type="button"
        class="rounded-full px-3.5 py-1.5 text-[13px] transition-colors duration-150 {activeId ===
        feature.id
          ? 'bg-[var(--color-ink)] text-paper'
          : 'bg-[var(--color-paper)] text-ink-2 ring-1 ring-[var(--color-line)] hover:bg-[var(--color-paper-3)]'}"
        on:click={() => select(feature.id)}
      >
        {feature.label}
      </button>
    {/each}
  </div>

  <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-end">
    <DesktopFrame title="Account Vault" url="vault.privatesolution.org{urlPath}">
      {#key activeId}
        <div class="h-full" in:fade={{ duration: 280 }}>
          {#if activeId === 'library'}
            <div class="flex h-full min-h-[280px] md:min-h-[360px]">
              <aside
                class="hidden w-[160px] shrink-0 border-r border-[var(--color-line)] bg-[var(--color-paper)] p-3 md:block"
              >
                <div class="mb-4 flex items-center gap-2 px-1">
                  <LogoMark size={20} />
                  <span class="text-[12px] font-semibold">Account Vault</span>
                </div>
                <div class="grid gap-1 text-[12px]">
                  <span class="rounded-md bg-[var(--color-paper-3)] px-2 py-1.5 font-medium">All accounts</span>
                  <span class="px-2 py-1.5 text-mute">Favorites</span>
                  <span class="px-2 py-1.5 text-mute">Temp mail</span>
                  <span class="px-2 py-1.5 text-mute">MFA</span>
                  <span class="px-2 py-1.5 text-mute">Notes</span>
                </div>
              </aside>
              <div class="min-w-0 flex-1 p-3 md:p-4">
                <div class="mb-3 flex items-center justify-between">
                  <div>
                    <p class="text-[15px] font-semibold tracking-[-0.03em]">Saved accounts</p>
                    <p class="text-[12px] text-mute">3 accounts</p>
                  </div>
                  <span
                    class="rounded-md bg-[var(--color-ink)] px-2.5 py-1 text-[11px] font-medium text-paper"
                    >Add</span
                  >
                </div>
                <div class="grid gap-2 sm:grid-cols-3">
                  {#each demoAccounts.slice(0, 3) as account (account.id)}
                    <AccountCard {account} />
                  {/each}
                </div>
              </div>
            </div>
          {:else if activeId === 'temp-mail'}
            <div class="grid h-full min-h-[280px] grid-cols-1 md:min-h-[360px] md:grid-cols-[200px_1fr]">
              <aside class="border-b border-[var(--color-line)] bg-[var(--color-paper)] p-3 md:border-b-0 md:border-r">
                <p class="px-1 text-[11px] uppercase tracking-[0.08em] text-mute">Addresses</p>
                <div class="mt-2 rounded-md bg-[var(--color-paper-3)] px-2.5 py-2 text-[12px]">
                  hatch.42@privatesolution.org
                </div>
                <div class="mt-1 px-2.5 py-2 text-[12px] text-mute">demo.19@privatesolution.org</div>
              </aside>
              <div class="p-4">
                <p class="text-[15px] font-semibold">Inbox</p>
                <div class="mt-3 grid gap-2">
                  <div class="rounded-md border border-[var(--color-line)] bg-[var(--color-paper)] px-3 py-2.5">
                    <div class="flex justify-between text-[12px]">
                      <span class="font-medium">Steam</span>
                      <span class="text-mute">Just now</span>
                    </div>
                    <p class="mt-1 text-[13px] text-ink-2">Your verification code is 482913</p>
                    <span
                      class="mt-2 inline-block rounded bg-[var(--color-paper-3)] px-2 py-0.5 font-mono text-[14px] tracking-[0.16em]"
                      >482913</span
                    >
                  </div>
                  <div class="rounded-md border border-[var(--color-line)] bg-[var(--color-paper)] px-3 py-2.5 opacity-70">
                    <div class="flex justify-between text-[12px]">
                      <span class="font-medium">Epic Games</span>
                      <span class="text-mute">12m</span>
                    </div>
                    <p class="mt-1 text-[13px] text-mute">Confirm your email to continue</p>
                  </div>
                </div>
              </div>
            </div>
          {:else if activeId === 'mfa'}
            <div class="grid gap-3 p-4 md:p-5">
              <div class="flex items-center justify-between">
                <p class="text-[15px] font-semibold">MFA</p>
                <span class="text-[12px] text-mute">Refreshes in 18s</span>
              </div>
              {#each [['Discord', 'hatch#4821', '839204'], ['GitHub', 'hatchyyyyy', '551027'], ['Steam', 'player@steam', '104883']] as [issuer, label, code]}
                <div class="rounded-lg border border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-3">
                  <p class="text-[13px] font-medium">{issuer}</p>
                  <p class="text-[12px] text-mute">{label}</p>
                  <p class="mt-2 font-mono text-[28px] font-semibold tracking-[0.2em]">{code}</p>
                  <div class="mt-2 h-1.5 w-36 overflow-hidden rounded-full bg-[var(--color-paper-3)]">
                    <div class="lp-totp-bar h-full rounded-full bg-[var(--color-accent)]"></div>
                  </div>
                </div>
              {/each}
            </div>
          {:else if activeId === 'notes'}
            <div class="columns-2 gap-3 p-4 md:columns-3 md:p-5">
              {#each [['Recovery plan', 'Print backup codes before wiping the old authenticator.', '#BBF7D0'], ['Season checklist', 'Renew Xbox · claim Epic rewards · rotate Steam email.', '#FEF08A'], ['PIN reminder', 'Vault PIN is the short one from the desk card.', '#BAE6FD'], ['Trading rules', 'Never share recovery codes in DMs.', '#E9D5FF'], ['Launch notes', 'Use temp mail for closed betas.', '#FED7AA']] as [title, body, bg]}
                <div
                  class="mb-3 break-inside-avoid rounded-[16px] p-3 text-left shadow-sm"
                  style="background:{bg};color:#18181b;"
                >
                  <p class="text-[13px] font-semibold">{title}</p>
                  <p class="mt-1 text-[12px] leading-relaxed opacity-80">{body}</p>
                </div>
              {/each}
            </div>
          {:else if activeId === 'burner'}
            <div class="grid gap-4 p-4 md:p-5">
              <div class="rounded-lg border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
                <p class="text-[11px] uppercase tracking-[0.08em] text-mute">Active line</p>
                <p class="mt-2 text-[26px] font-semibold tracking-[-0.04em]">+1 (415) 628-9041</p>
                <p class="mt-1 text-[12px] text-mute">United States · Demo</p>
              </div>
              <div class="rounded-lg border border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-3">
                <div class="flex justify-between text-[12px]">
                  <span class="font-medium">WhatsApp</span>
                  <span class="text-mute">Just now</span>
                </div>
                <p class="mt-1 text-[13px]">Your code is 719455. Do not share it.</p>
                <span
                  class="mt-2 inline-block rounded bg-[var(--color-paper-3)] px-2 py-0.5 font-mono text-[14px] tracking-[0.16em]"
                  >719455</span
                >
              </div>
            </div>
          {:else}
            <div class="grid gap-4 p-4 md:grid-cols-2 md:p-5">
              <div class="rounded-lg border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
                <p class="text-[13px] font-medium">Color</p>
                <div class="mt-3 flex flex-wrap gap-2">
                  {#each ['#a3a3a3', '#B3FFAA', '#38bdf8', '#fb7185', '#a78bfa'] as swatch}
                    <span
                      class="h-8 w-8 rounded-md border border-black/10 {swatch === '#B3FFAA'
                        ? 'ring-2 ring-[var(--color-ink)]'
                        : ''}"
                      style="background:{swatch}"
                    ></span>
                  {/each}
                </div>
              </div>
              <div class="rounded-lg border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
                <p class="text-[13px] font-medium">Background</p>
                <div
                  class="mt-3 h-24 rounded-md border border-[var(--color-line)]"
                  style="background-image:linear-gradient(to right, rgba(10,10,10,.08) 1px, transparent 1px),linear-gradient(to bottom, rgba(10,10,10,.08) 1px, transparent 1px);background-size:16px 16px;background-color:#e9fce4;"
                ></div>
              </div>
              <div
                class="rounded-lg border border-[var(--color-line)] bg-[color-mix(in_oklab,#B3FFAA_35%,var(--color-paper))] p-4 md:col-span-2"
              >
                <p class="text-[13px] font-medium">Mint mist · glass · soft radius</p>
                <p class="mt-1 text-[12px] text-mute">Mix mode, accent, atmosphere, and CTA style freely.</p>
                <button
                  type="button"
                  class="mt-3 rounded-md px-3 py-2 text-[12px] font-medium text-[#0a0a0a]"
                  style="background:#B3FFAA"
                >
                  Save appearance
                </button>
              </div>
            </div>
          {/if}
        </div>
      {/key}
    </DesktopFrame>

    <div class="lp-enter">
      <p class="text-[12px] font-medium uppercase tracking-[0.12em] text-mute">{active.label}</p>
      <h3 class="mt-2 text-[22px] font-semibold tracking-[-0.04em] text-ink">{active.title}</h3>
      <p class="mt-2 text-[14px] leading-relaxed text-mute">{active.body}</p>
    </div>
  </div>
</div>

<style>
  :global(.lp-totp-bar) {
    width: 60%;
    animation: lp-totp 30s linear infinite;
  }

  @keyframes lp-totp {
    from {
      width: 100%;
    }
    to {
      width: 0%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.lp-totp-bar) {
      animation: none;
      width: 60%;
    }
  }
</style>
