<script>
  import { createEventDispatcher } from 'svelte';
  import ChatAvatar from './ChatAvatar.svelte';
  import AccountDraftCard from './AccountDraftCard.svelte';
  import ProductRecommendation from './ProductRecommendation.svelte';
  import SupportDraftCard from './SupportDraftCard.svelte';

  export let message;
  export let showAvatar = false;
  const dispatch = createEventDispatcher();
</script>

{#if message.kind === 'account-draft'}
  <div class="assistant-row rich-row">
    <ChatAvatar size={24} visible={showAvatar} />
    <AccountDraftCard draft={message.draft} busy={message.busy} on:action={(event) => dispatch('action', event.detail)} />
  </div>
{:else if message.kind === 'support-draft'}
  <div class="assistant-row rich-row">
    <ChatAvatar size={24} visible={showAvatar} />
    <SupportDraftCard draft={message.draft} busy={message.busy} on:action={(event) => dispatch('action', event.detail)} />
  </div>
{:else if message.kind === 'recommendation'}
  <div class="assistant-row rich-row">
    <ChatAvatar size={24} visible={showAvatar} />
    <ProductRecommendation planId={message.plan} on:action={(event) => dispatch('action', event.detail)} />
  </div>
{:else}
  <div class:assistant-row={message.role === 'assistant'} class:user-row={message.role === 'user'}>
    {#if message.role === 'assistant'}
      <ChatAvatar size={24} visible={showAvatar} />
    {/if}
    <p class:assistant-bubble={message.role === 'assistant'} class:user-bubble={message.role === 'user'} class="message-bubble">{message.text}</p>
  </div>
{/if}

<style>
  .assistant-row,
  .user-row {
    display: flex;
    align-items: flex-end;
    gap: 8px;
  }

  .user-row { justify-content: flex-end; }
  .rich-row { align-items: flex-start; }

  .message-bubble {
    max-width: min(84%, 300px);
    border-radius: 13px;
    padding: 9px 11px;
    font-size: 13px;
    line-height: 1.48;
  }

  .assistant-bubble {
    border: 1px solid var(--chat-line);
    border-bottom-left-radius: 5px;
    background: var(--chat-assistant-bubble);
    color: var(--color-ink);
  }

  .user-bubble {
    border-bottom-right-radius: 5px;
    background: var(--chat-user-bubble);
    color: var(--chat-user-text);
  }

  @media (max-width: 639px) {
    .message-bubble { max-width: min(86%, 330px); font-size: 14px; }
  }
</style>
