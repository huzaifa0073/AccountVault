<script>
  import { IconBrandAppleFilled, IconBrandDiscordFilled, IconMail } from '../icons.js';

  /** google | apple | discord | microsoft */
  export let provider = 'google';
  export let size = 16;
</script>

{#if provider === 'email'}
  <span class="pm pm-email" style="--pm-size:{size}px" aria-hidden="true"><IconMail size={size} stroke={2} /></span>
{:else if provider === 'apple'}
  <span class="pm pm-apple" style="--pm-size:{size}px" aria-hidden="true"><IconBrandAppleFilled size={size} /></span>
{:else if provider === 'discord'}
  <span class="pm pm-discord" style="--pm-size:{size}px" aria-hidden="true"><IconBrandDiscordFilled size={size} /></span>
{:else if provider === 'microsoft'}
  <span class="pm pm-ms" style="--pm-size:{size}px" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
{:else}
  <svg class="pm" style="--pm-size:{size}px" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
{/if}

<style>
  .pm {
    display: inline-flex;
    flex: none;
    width: var(--pm-size);
    height: var(--pm-size);
    align-items: center;
    justify-content: center;
  }
  .pm-apple { color: var(--color-ink); }
  .pm-email { color: color-mix(in oklab, var(--color-accent) 80%, var(--color-ink)); }
  .pm-discord { color: #5865f2; }
  .pm-ms {
    display: inline-grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 1fr 1fr;
    align-items: stretch;
    justify-content: stretch;
    gap: 1.5px;
    padding: 1px;
  }
  .pm-ms i:nth-child(1) { background: #f25022; }
  .pm-ms i:nth-child(2) { background: #7fba00; }
  .pm-ms i:nth-child(3) { background: #00a4ef; }
  .pm-ms i:nth-child(4) { background: #ffb900; }
</style>
