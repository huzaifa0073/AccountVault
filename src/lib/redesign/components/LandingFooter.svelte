<script>
  import LogoMark from './LogoMark.svelte';
  import { IconBrandInstagram } from '../icons.js';
</script>

<footer class="relative z-10 border-t border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-10">
  <div class="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1.2fr_repeat(3,minmax(0,1fr))]">
    <div>
      <a href="/" class="inline-flex items-center gap-2.5 text-ink">
        <LogoMark size={22} />
        <span class="text-[14px] font-semibold tracking-[-0.02em]">LoginScout</span>
      </a>
      <p class="mt-3 max-w-xs text-[13px] leading-relaxed text-mute">
        The private library for gaming and service logins.
      </p>
    </div>

    <div>
      <p class="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">Product</p>
      <nav class="mt-3 grid gap-2 text-[13px] text-mute">
        <a href="/#product" class="hover:text-ink">Features</a>
        <a href="/#pricing" class="hover:text-ink">Pricing</a>
        <a href="/blog" class="hover:text-ink">Blog</a>
        <a href="/onboarding" class="hover:text-ink">Tour</a>
      </nav>
    </div>

    <div>
      <p class="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">Resources</p>
      <nav class="mt-3 grid gap-2 text-[13px] text-mute">
        <a href="/help" class="hover:text-ink">Help Center</a>
        <a
          href="https://www.instagram.com/login_scout"
          class="inline-flex items-center gap-1.5 hover:text-ink"
          target="_blank"
          rel="noopener noreferrer"
        >
          <IconBrandInstagram size={15} stroke={1.7} />
          Instagram
        </a>
      </nav>
    </div>

    <div>
      <p class="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">Company</p>
      <nav class="mt-3 grid gap-2 text-[13px] text-mute">
        <a href="/contact" class="hover:text-ink">Contact us</a>
        <a href="/privacy" class="hover:text-ink">Privacy Policy</a>
        <a href="/terms" class="hover:text-ink">Terms of Service</a>
      </nav>
    </div>
  </div>

  <div
    class="mx-auto mt-10 flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-[var(--color-line)] pt-6 text-[13px] text-mute"
  >
    <span>© {new Date().getFullYear()} LoginScout</span>
    <span>Made in Texas, USA with ❤️</span>
  </div>
</footer>
