<script>
  import ToolShell from '$redesign/components/tools/ToolShell.svelte';
  import TotpTool from '$redesign/components/tools/TotpTool.svelte';
  import { toolPage } from '$lib/free-tools/tool-pages.js';

  const page = toolPage('/2fa-code-generator');

  const faqs = [
    {
      question: 'Why is my 2FA code not working?',
      answer:
        'Check your device clock first. Codes change every 30 seconds, so a clock that is off by a minute gives wrong codes. Then check that you pasted the whole key, and that the site uses a standard authenticator app rather than its own, like Steam Guard.'
    },
    {
      question: 'Is this the same as Google Authenticator or Microsoft Authenticator?',
      answer:
        'It uses the same open standard, TOTP (RFC 6238). The same setup key gives the same code here, in Google Authenticator, in Authy, and in the LoginScout vault.'
    },
    {
      question: 'Does this site save my setup key?',
      answer:
        'No. The key stays in this browser tab. It is not sent to LoginScout, not stored in cookies or local storage, and it is gone when you close the tab.'
    },
    {
      question: 'Can I get my 2FA codes without my phone?',
      answer:
        'Only if you saved the setup key or the backup codes when you turned 2FA on. With the key, you can make codes here or in any authenticator. Without either, use the site’s account recovery.'
    },
    {
      question: 'What is an otpauth:// link?',
      answer:
        'It is what a 2FA QR code contains: the setup key plus the account name, digits, and time period. Paste the whole link here and the settings fill themselves in.'
    }
  ];
</script>

<ToolShell
  {page}
  {faqs}
  faqHeading="2FA code questions"
  kicker="2FA code generator"
  heading="2FA code generator (TOTP)"
  lede="Paste a setup key from any site that supports authenticator apps and get the current 6-digit code, plus the next one. Works for Discord, Epic Games, Roblox, Google, and more."
>
  <svelte:fragment slot="tool"><TotpTool /></svelte:fragment>

  <section class="tool-section">
    <div>
      <h2>How to get a code from a setup key</h2>
      <ol>
        <li>On the site, turn on two-factor authentication and choose the authenticator app option.</li>
        <li>Under the QR code, look for a link like “Can’t scan the code?” or “Enter a setup key”. It shows a key of letters A–Z and numbers 2–7.</li>
        <li>Paste that key above. Type the 6-digit code back into the site to finish turning 2FA on.</li>
        <li>Save the key and the backup codes somewhere safe. This page forgets the key when you close it.</li>
      </ol>
      <p>
        The key is the whole secret. Anyone who has it can make your codes, so keep it as carefully as the password. In
        LoginScout you can paste the key into the notes of that login’s card, where it is encrypted with your vault. The
        <a href="/authenticator">2FA tab</a> saves codes only on this device.
      </p>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>Steam Guard works differently</h2>
      <p>
        Steam Guard codes are five characters of letters and numbers, not six digits, and Steam does not show a standard
        setup key. That means no ordinary TOTP generator, including this one, can make Steam Guard codes. Use the Steam
        mobile app.
      </p>
      <p>
        Lost the phone with Steam Guard on it? Follow the steps in
        <a href="/lost-steam-guard-authenticator">how to get back into Steam without your authenticator</a>.
      </p>
    </div>
  </section>

  <section class="tool-section">
    <div>
      <h2>Is an online 2FA code generator safe?</h2>
      <p>
        This one computes codes locally with your browser’s built-in cryptography. Nothing leaves the page. Even so, a web
        page is a tool for a moment, not a home for your keys:
      </p>
      <ul>
        <li>Use it to finish a setup, test a key, or get in when your phone is away.</li>
        <li>For accounts you care about, keep the key in an authenticator app or an encrypted vault.</li>
        <li>Never paste a key someone else sent you. “Here is the 2FA for the account you bought” is a common scam: the seller keeps a copy and takes the account back.</li>
      </ul>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>How TOTP codes work</h2>
      <p>
        When you turn on 2FA, the site and your authenticator share one secret key. Every 30 seconds, both sides mix that
        key with the current time using a hash (HMAC-SHA1 in almost every case) and keep 6 digits of the result. If your
        digits match the site’s, you are in.
      </p>
      <p>
        That is why codes need an accurate clock, why they expire so fast, and why the same key gives the same code in any
        app. It is also why a stolen key is as bad as a stolen phone.
      </p>
    </div>
  </section>
</ToolShell>
