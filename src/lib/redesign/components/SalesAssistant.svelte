<script>
  import { goto } from '$app/navigation';
  import { onDestroy } from 'svelte';
  import { fly } from 'svelte/transition';
  import { IconChevronRight, IconMessage, IconSparkles, IconX } from '../icons.js';

  let open = false;
  let typing = false;
  /** @type {ReturnType<typeof setTimeout>[]} */
  let timers = [];

  let messages = [
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi, I am the LoginScout Assistant. What would you like to know?'
    }
  ];

  const actions = [
    {
      id: 'trial',
      label: 'Create free vault',
      reply: 'You can create a free vault now. It includes room for five accounts and does not require a card.',
      destination: 'signup'
    },
    {
      id: 'pricing',
      label: 'View pricing',
      reply: 'LoginScout starts free. Premium adds more account space, encrypted cloud sync, a private temp mailbox, and quick links.',
      destination: 'pricing'
    },
    {
      id: 'what',
      label: 'What is LoginScout?',
      reply: 'It is a private account library for credentials, recovery context, notes, and authenticator codes.',
      destination: ''
    },
    {
      id: 'how',
      label: 'How it works',
      reply: 'Create a vault, add the account details you own, then use search and context to find them again quickly.',
      destination: 'how-it-works'
    }
  ];

  onDestroy(() => {
    timers.forEach((timer) => clearTimeout(timer));
  });

  function toggle() {
    open = !open;
  }

  function close() {
    open = false;
  }

  function handleKeydown(event) {
    if (event.key === 'Escape' && open) close();
  }

  /** @param {{ id: string; label: string; reply: string; destination: string }} action */
  function choose(action) {
    if (typing) return;
    messages = [...messages, { id: `user-${Date.now()}`, role: 'user', text: action.label }];
    typing = true;

    const timer = setTimeout(() => {
      typing = false;
      messages = [...messages, { id: `assistant-${Date.now()}`, role: 'assistant', text: action.reply }];
      if (action.destination === 'signup') {
        void goto('/signup');
      } else if (action.destination) {
        document.getElementById(action.destination)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 360);

    timers = [...timers, timer];
  }
</script>

<svelte:window on:keydown={handleKeydown} />

<div class="fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6">
  {#if open}
    <div
      id="sales-assistant-panel"
      class="sales-panel mb-3 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] shadow-[0_20px_60px_color-mix(in_oklab,var(--color-ink)_18%,transparent)]"
      role="dialog"
      aria-labelledby="sales-assistant-title"
      transition:fly={{ y: 12, duration: 180 }}
    >
      <div class="flex items-center justify-between border-b border-[var(--color-line)] bg-[var(--color-paper-2)] px-4 py-3">
        <div class="flex items-center gap-2.5">
          <span class="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[color-mix(in_oklab,var(--color-accent)_18%,var(--color-paper))] text-ink">
            <IconSparkles size={17} stroke={1.8} />
          </span>
          <div>
            <h2 id="sales-assistant-title" class="text-[14px] font-semibold tracking-[-0.02em] text-ink">LoginScout Assistant</h2>
            <p class="text-[11px] text-mute">Automated product guide</p>
          </div>
        </div>
        <button type="button" class="inline-flex h-8 w-8 items-center justify-center rounded-full text-mute transition-colors hover:bg-[var(--color-paper-3)] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]" aria-label="Close LoginScout Assistant" on:click={close}>
          <IconX size={17} stroke={1.8} />
        </button>
      </div>

      <div class="sales-messages max-h-[min(360px,45dvh)] overflow-y-auto p-4" aria-live="polite">
        <div class="grid gap-3">
          {#each messages as message (message.id)}
            <p class:assistant-message={message.role === 'assistant'} class:user-message={message.role === 'user'} class="max-w-[88%] rounded-[12px] px-3 py-2.5 text-[13px] leading-relaxed">
              {message.text}
            </p>
          {/each}
          {#if typing}
            <div class="assistant-message flex w-fit items-center gap-1 rounded-[12px] px-3 py-3" aria-label="Assistant is typing">
              <span></span><span></span><span></span>
            </div>
          {/if}
        </div>
      </div>

      <div class="sales-actions grid gap-1.5 border-t border-[var(--color-line)] p-3">
        {#each actions as action (action.id)}
          <button type="button" class="group flex min-h-10 items-center justify-between rounded-[10px] px-2.5 py-2 text-left text-[13px] font-medium text-ink transition-colors hover:bg-[var(--color-paper-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)] disabled:cursor-not-allowed disabled:opacity-50" disabled={typing} on:click={() => choose(action)}>
            {action.label}
            <IconChevronRight size={16} stroke={1.8} class="text-mute transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-ink" />
          </button>
        {/each}
      </div>
    </div>
  {/if}

  <button type="button" class="sales-trigger ml-auto inline-flex h-12 w-12 items-center justify-center gap-2 rounded-full border border-[color-mix(in_oklab,var(--color-accent)_40%,var(--color-line))] bg-[var(--color-ink)] px-0 text-[13px] font-semibold text-[var(--color-paper)] shadow-[0_12px_30px_color-mix(in_oklab,var(--color-ink)_24%,transparent)] transition-[transform,background-color] duration-150 hover:-translate-y-0.5 hover:bg-[var(--color-ink-2)] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)] sm:w-auto sm:px-4" aria-expanded={open} aria-controls="sales-assistant-panel" aria-label={open ? 'Minimize LoginScout Assistant' : 'Open LoginScout Assistant'} on:click={toggle}>
    <IconMessage size={18} stroke={1.8} />
    <span class="hidden sm:inline">{open ? 'Minimize' : 'Ask LoginScout'}</span>
  </button>
</div>

<style>
  .assistant-message {
    background: var(--color-paper-3);
    color: var(--color-ink);
  }

  .user-message {
    margin-left: auto;
    background: var(--color-ink);
    color: var(--color-paper);
  }

  .assistant-message span {
    width: 5px;
    height: 5px;
    border-radius: 999px;
    background: var(--color-mute);
    animation: sales-typing 900ms ease-in-out infinite;
  }

  .assistant-message span:nth-child(2) {
    animation-delay: 120ms;
  }

  .assistant-message span:nth-child(3) {
    animation-delay: 240ms;
  }

  @keyframes sales-typing {
    0%, 100% { transform: translateY(0); opacity: 0.45; }
    50% { transform: translateY(-2px); opacity: 1; }
  }

  @media (prefers-reduced-motion: reduce) {
    .assistant-message span { animation: none; }
  }

  @media (max-width: 639px) {
    .sales-panel {
      max-height: min(312px, calc(100dvh - 124px));
    }

    .sales-messages {
      max-height: 68px;
      padding: 10px;
    }

    .sales-actions {
      gap: 0;
      padding: 8px;
    }

    .sales-actions button {
      min-height: 36px;
      padding-block: 6px;
    }
  }
</style>
