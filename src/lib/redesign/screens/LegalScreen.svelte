<script>
  import LogoMark from '../components/LogoMark.svelte';

  /** @type {'privacy' | 'terms'} */
  export let kind = 'privacy';

  $: title = kind === 'privacy' ? 'Privacy Policy' : 'Terms of Service';
  $: updated = 'August 7, 2026';
</script>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <header class="border-b border-[var(--color-line)]">
    <div class="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-5">
      <a href="/" class="flex items-center gap-2.5">
        <LogoMark size={26} />
        <span class="text-[14px] font-semibold tracking-[-0.02em]">Login Scout</span>
      </a>
      <nav class="flex items-center gap-4 text-[13px] text-mute">
        <a href="/privacy" class="hover:text-ink">Privacy</a>
        <a href="/terms" class="hover:text-ink">Terms</a>
        <a href="/login" class="hover:text-ink">Sign in</a>
      </nav>
    </div>
  </header>

  <main class="mx-auto max-w-3xl px-5 py-12">
    <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-mute">Login Scout</p>
    <h1 class="mt-2 text-[clamp(1.8rem,4vw,2.4rem)] font-semibold tracking-[-0.04em]">{title}</h1>
    <p class="mt-2 text-[13px] text-mute">Last updated {updated}</p>

    <div class="legal prose mt-8 grid gap-6 text-[14.5px] leading-relaxed text-mute">
      {#if kind === 'privacy'}
        <section>
          <h2>Who we are</h2>
          <p>
            Login Scout (<a href="https://loginscout.com">loginscout.com</a>) is a private account
            library for storing your own game logins, recovery notes, temporary mail addresses, and
            related account metadata. We are not Google, Steam, Discord, a bank, or any other third
            party. We never ask for another company’s passwords on a fake login page.
          </p>
        </section>
        <section>
          <h2>What we collect</h2>
          <ul>
            <li>
              <strong>Account identity:</strong> email/name from Google sign-in (via Google’s official
              OAuth flow), or a username you choose.
            </li>
            <li>
              <strong>Encrypted vault ciphertext:</strong> when cloud sync is enabled, we store only
              encrypted blobs. Your PIN/password stays on your device and is used to decrypt locally.
            </li>
            <li>
              <strong>Billing data:</strong> handled by Stripe when you upgrade. We do not store full
              card numbers.
            </li>
            <li>
              <strong>Product usage:</strong> basic operational logs needed to run the service (for
              example API errors and rate limits).
            </li>
          </ul>
        </section>
        <section>
          <h2>What we do not do</h2>
          <ul>
            <li>We do not sell personal data.</li>
            <li>We do not ask you to type Google, bank, or platform passwords into Login Scout forms.</li>
            <li>We do not install software through misleading download prompts.</li>
            <li>We do not impersonate other brands or operating-system warning screens.</li>
          </ul>
        </section>
        <section>
          <h2>Google sign-in</h2>
          <p>
            “Continue with Google” sends you to Google’s real sign-in pages
            (<code>accounts.google.com</code>). Login Scout only receives a verified email/profile
            after you approve access. We never see your Google password.
          </p>
        </section>
        <section>
          <h2>Contact</h2>
          <p>
            Privacy or security questions:
            <a href="mailto:security@loginscout.com">security@loginscout.com</a>
          </p>
        </section>
      {:else}
        <section>
          <h2>The service</h2>
          <p>
            Login Scout provides a personal encrypted vault for organizing accounts you already own.
            You are responsible for the credentials and notes you store, and for complying with the
            terms of the platforms those accounts belong to.
          </p>
        </section>
        <section>
          <h2>Acceptable use</h2>
          <ul>
            <li>Do not use Login Scout to phish, steal, or traffic accounts that are not yours.</li>
            <li>Do not attempt to break encryption, abuse APIs, or disrupt the service.</li>
            <li>Do not use temp mail / burner features for fraud, spam, or illegal activity.</li>
          </ul>
        </section>
        <section>
          <h2>Accounts and billing</h2>
          <p>
            Free and paid plans are described in the product. Paid subscriptions are billed through
            Stripe. You can cancel according to the options shown in billing settings.
          </p>
        </section>
        <section>
          <h2>No warranty</h2>
          <p>
            The service is provided as-is. Keep your own backups of critical credentials. If you
            forget your vault PIN, we cannot recover plaintext secrets.
          </p>
        </section>
        <section>
          <h2>Contact</h2>
          <p>
            Questions:
            <a href="mailto:security@loginscout.com">security@loginscout.com</a>
          </p>
        </section>
      {/if}
    </div>
  </main>
</div>

<style>
  .legal :global(h2) {
    margin: 0 0 0.5rem;
    color: var(--color-ink);
    font-size: 1.05rem;
    font-weight: 600;
    letter-spacing: -0.02em;
  }
  .legal :global(p),
  .legal :global(li) {
    margin: 0;
  }
  .legal :global(ul) {
    margin: 0;
    padding-left: 1.2rem;
    display: grid;
    gap: 0.45rem;
  }
  .legal :global(a) {
    color: var(--color-ink);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .legal :global(code) {
    font-size: 0.92em;
  }
  .legal :global(strong) {
    color: var(--color-ink);
    font-weight: 600;
  }
</style>
