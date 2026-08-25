<script>
  import LogoMark from './LogoMark.svelte';
  import { IconBrandInstagram } from '../icons.js';
</script>

<footer class="border-t border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-12">
  <div class="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1.45fr_repeat(3,minmax(0,1fr))]">
    <div>
      <a href="/" class="inline-flex items-center gap-2.5 text-ink" aria-label="LoginScout home">
        <LogoMark size={26} />
        <span class="text-[15px] font-semibold tracking-[-0.03em]">LoginScout</span>
      </a>
      <p class="mt-4 max-w-xs text-[14px] leading-relaxed text-mute">
        A private account library for the login details, recovery context, and tools you actually use.
      </p>
    </div>

    <div>
      <p class="text-[13px] font-semibold text-ink">Product</p>
      <nav class="mt-4 grid gap-2.5 text-[13px] text-mute" aria-label="Product links">
        <a href="/#product" class="transition-colors hover:text-ink">Product tour</a>
        <a href="/#how-it-works" class="transition-colors hover:text-ink">How it works</a>
        <a href="/#pricing" class="transition-colors hover:text-ink">Pricing</a>
        <a href="/onboarding" class="transition-colors hover:text-ink">Set up a vault</a>
      </nav>
    </div>

    <div>
      <p class="text-[13px] font-semibold text-ink">Resources</p>
      <nav class="mt-4 grid gap-2.5 text-[13px] text-mute" aria-label="Resource links">
        <a href="/blog" class="transition-colors hover:text-ink">Blog</a>
        <a href="/help" class="transition-colors hover:text-ink">Help center</a>
        <a href="/contact" class="transition-colors hover:text-ink">Contact</a>
        <a href="https://www.instagram.com/login_scout" class="inline-flex w-fit items-center gap-1.5 transition-colors hover:text-ink" target="_blank" rel="noopener noreferrer">
          <IconBrandInstagram size={15} stroke={1.7} />
          Instagram
        </a>
      </nav>
    </div>

    <div>
      <p class="text-[13px] font-semibold text-ink">Legal</p>
      <nav class="mt-4 grid gap-2.5 text-[13px] text-mute" aria-label="Legal links">
        <a href="/privacy" class="transition-colors hover:text-ink">Privacy</a>
        <a href="/terms" class="transition-colors hover:text-ink">Terms</a>
        <a href="/login" class="transition-colors hover:text-ink">Sign in</a>
        <a href="/signup" class="transition-colors hover:text-ink">Create free vault</a>
      </nav>
    </div>
  </div>

  <div class="mx-auto mt-12 flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-[var(--color-line)] pt-6 text-[12px] text-mute">
    <span>© {new Date().getFullYear()} LoginScout</span>
    <span>Private by design. Built for your accounts.</span>
  </div>
</footer>
