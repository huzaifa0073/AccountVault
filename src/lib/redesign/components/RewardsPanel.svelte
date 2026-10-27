<script>
  import { onMount } from 'svelte';
  import Button from './Button.svelte';
  import CopyButton from './CopyButton.svelte';
  import Input from './Input.svelte';
  import Label from './Label.svelte';
  import Textarea from './Textarea.svelte';
  import { IconCheck, IconGift, IconStar } from '../icons.js';
  import { androidApp } from '../../../app/android-app-mode.js';

  /** { username, authHash } for PIN vaults; Google vaults use their session cookie. */
  export let credentials = {};
  /** Called after Premium was earned so the plan can refresh. */
  export let onEarned = () => {};

  let status = null;
  let loading = true;
  let error = '';

  let rating = 0;
  let found = '';
  let useFor = '';
  let improve = '';
  let sending = false;
  let formError = '';
  let thanks = '';

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  async function api(action, extra = {}) {
    const response = await fetch('/api/rewards', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ action, ...credentials, ...extra })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(data.error || 'Rewards are unavailable right now.'), { code: data.code });
    return data;
  }

  async function load() {
    loading = true;
    error = '';
    try {
      status = await api('status');
    } catch (err) {
      error = err.message;
    } finally {
      loading = false;
    }
  }

  async function claimFounding() {
    formError = '';
    if (!rating) {
      formError = 'Pick a rating from 1 to 5.';
      return;
    }
    sending = true;
    try {
      const result = await api('founding', { feedback: { rating, found, useFor, improve } });
      status = result.status;
      thanks = 'Thank you! Your 3 free months of Premium are active.';
      onEarned();
    } catch (err) {
      formError = err.message;
      if (err.code === 'already_claimed' || err.code === 'no_spots') await load();
    } finally {
      sending = false;
    }
  }

  function share() {
    navigator.share?.({
      title: 'LoginScout',
      text: 'I keep my gaming logins in LoginScout. Sign up with my link and get a month of Premium free:',
      url: status.link
    }).catch(() => {});
  }

  function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  }

  onMount(load);
</script>

{#if loading && !status}
  <p class="mt-5 text-[13px] text-mute">Loading your rewards…</p>
{:else if error && !status}
  <div class="mt-5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
    <p class="text-[13px] text-danger" role="alert">{error}</p>
    <Button class="mt-3" variant="secondary" size="sm" on:click={load}>Try again</Button>
  </div>
{:else if status}
  {#if status.grant}
    <div class="rd-rewards-active mt-5 flex items-center gap-3 rounded-[var(--radius-lg)] px-4 py-3.5" role="status">
      <IconCheck size={18} stroke={2.2} class="shrink-0 text-[var(--color-accent)]" />
      <p class="text-[13px] text-ink">
        <span class="font-medium">Free Premium is active</span> until {formatDate(status.grant.expiresAt)}.
      </p>
    </div>
  {/if}

  <section class="mt-5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5" aria-labelledby="rd-invite-title">
    <div class="flex items-start gap-3">
      <span class="rd-rewards-icon" aria-hidden="true"><IconGift size={18} stroke={1.8} /></span>
      <div>
        <h3 id="rd-invite-title" class="text-[15px] font-semibold text-ink">Invite friends, both get a month free</h3>
        <p class="mt-1 text-[13px] text-mute">
          Your friend gets 1 month of Premium when they sign up with your link. You get 1 month once they save
          {status.qualifyAccounts} logins. Earn up to {status.monthsEarned + status.monthsLeftToEarn} months.
        </p>
      </div>
    </div>

    <div class="mt-4">
      <Label forId="rd-invite-link">Your invite link</Label>
      <div class="flex flex-wrap gap-2">
        <Input id="rd-invite-link" class="min-w-0 flex-1" value={status.link} readonly mono />
        <CopyButton value={status.link} label="Copy link" />
        {#if canShare}
          <Button variant="secondary" size="sm" on:click={share}>Share</Button>
        {/if}
      </div>
    </div>

    <dl class="mt-4 grid grid-cols-2 gap-3">
      <div class="rounded-[var(--radius-md)] border border-[var(--color-line)] px-3.5 py-3">
        <dt class="text-[12px] text-mute">Friends joined</dt>
        <dd class="mt-0.5 text-[18px] font-semibold text-ink">{status.invited}</dd>
      </div>
      <div class="rounded-[var(--radius-md)] border border-[var(--color-line)] px-3.5 py-3">
        <dt class="text-[12px] text-mute">Months earned</dt>
        <dd class="mt-0.5 text-[18px] font-semibold text-ink">{status.monthsEarned}</dd>
      </div>
    </dl>
  </section>

  {#if status.founding.claimed}
    <section class="mt-5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
      <p class="text-[14px] font-medium text-ink">You're a founding member. Thank you!</p>
      <p class="mt-1 text-[13px] text-mute">{thanks || 'We read every piece of feedback. Replies arrive in Settings → Support.'}</p>
    </section>
  {:else if status.founding.spotsLeft > 0}
    <section class="mt-5 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5" aria-labelledby="rd-founding-title">
      <div class="flex items-start gap-3">
        <span class="rd-rewards-icon" aria-hidden="true"><IconStar size={18} stroke={1.8} /></span>
        <div>
          <h3 id="rd-founding-title" class="text-[15px] font-semibold text-ink">
            Become a founding member: 3 months of Premium free
          </h3>
          <p class="mt-1 text-[13px] text-mute">
            Tell us what you think. The first {status.founding.spots} people to share feedback get 3 months free.
            <span class="font-medium text-ink">{status.founding.spotsLeft} spots left.</span>
          </p>
        </div>
      </div>

      <form class="mt-4 grid gap-4" on:submit|preventDefault={claimFounding}>
        <fieldset>
          <legend class="mb-1.5 text-[13px] font-medium text-ink">How would you rate LoginScout so far?</legend>
          <div class="flex gap-1.5" role="radiogroup" aria-label="Rating from 1 to 5">
            {#each [1, 2, 3, 4, 5] as value}
              <button
                type="button"
                role="radio"
                aria-checked={rating === value}
                aria-label="{value} out of 5"
                class="rd-rating-star {rating >= value ? 'is-on' : ''}"
                on:click={() => (rating = value)}
              >
                <IconStar size={20} stroke={1.8} />
              </button>
            {/each}
          </div>
        </fieldset>
        <div>
          <Label forId="rd-feedback-found">How did you find LoginScout? <span class="font-normal text-mute">(optional)</span></Label>
          <Input id="rd-feedback-found" bind:value={found} placeholder="TikTok, a friend, Google…" />
        </div>
        <div>
          <Label forId="rd-feedback-use">What do you mainly use it for? <span class="font-normal text-mute">(optional)</span></Label>
          <Input id="rd-feedback-use" bind:value={useFor} placeholder="Fortnite alts, Steam, Discord…" />
        </div>
        <div>
          <Label forId="rd-feedback-improve">What would make LoginScout better for you?</Label>
          <Textarea id="rd-feedback-improve" bind:value={improve} rows={4} placeholder="Missing features, anything confusing, what you'd change…" />
        </div>
        {#if formError}
          <p class="text-[13px] text-danger" role="alert">{formError}</p>
        {/if}
        <div>
          <Button type="submit" disabled={sending}>{sending ? 'Sending…' : 'Send feedback & claim 3 months'}</Button>
        </div>
      </form>
    </section>
  {/if}

  <p class="mt-4 text-[12px] text-mute">
    {#if $androidApp}
      <!-- Android app (Google Play): no mention of paid plans or burner numbers. -->
      Earned Premium includes everything in Premium except sending email.
    {:else}
      Earned Premium includes everything in Premium except burner SMS numbers and sending email, which need a paid plan.
    {/if}
  </p>
{/if}

<style>
  .rd-rewards-active {
    border: 1px solid color-mix(in oklab, var(--color-accent) 40%, transparent);
    background: color-mix(in oklab, var(--color-accent) 10%, transparent);
  }

  .rd-rewards-icon {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 999px;
    background: color-mix(in oklab, var(--color-accent) 14%, transparent);
    color: var(--color-accent);
  }

  .rd-rating-star {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-md);
    color: var(--color-mute);
    transition: color 150ms, border-color 150ms, background 150ms;
  }

  .rd-rating-star:hover,
  .rd-rating-star.is-on {
    border-color: color-mix(in oklab, #f5b301 55%, transparent);
    background: color-mix(in oklab, #f5b301 12%, transparent);
    color: #f5b301;
  }
</style>
