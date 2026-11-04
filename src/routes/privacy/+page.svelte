<script>
  import Seo from '$redesign/components/Seo.svelte';
  import MarketingDocScreen from '$redesign/screens/MarketingDocScreen.svelte';

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/privacy', name: 'Privacy' }
  ];

  const link = 'font-medium text-ink underline underline-offset-4';
  const heading = 'text-[18px] font-semibold tracking-[-0.03em] text-ink';
</script>

<Seo
  title="Privacy Policy · LoginScout"
  description="What LoginScout collects, why, which service providers handle it, how long we keep it, and how to delete your account."
  path="/privacy"
  breadcrumbs={crumbs}
/>

<MarketingDocScreen
  kicker="Company"
  title="Privacy Policy"
  lede="Last updated October 26, 2026. This page explains, in plain words, what LoginScout collects, why, who helps us handle it, and how to delete it."
  breadcrumbs={crumbs}
>
  <h2 class={heading}>Who we are</h2>
  <p>
    This policy covers the LoginScout website at loginscout.com and the LoginScout Android app, which shows the same
    website. “We” means LoginScout.
  </p>
  <p>
    LoginScout is run by Raja Huzaifah Mansoor, an independent developer in Toronto, Ontario, Canada. Contact:
    <a class={link} href="mailto:huz@loginscout.com">huz@loginscout.com</a>.
  </p>

  <h2 class={heading}>Your vault</h2>
  <p>
    Your vault holds the logins, card notes, recovery details, and profile you save. It is encrypted on your device with
    AES-256-GCM before it is saved to your account, and we store only the encrypted copy. Every account is saved this way,
    free or paid, so it can sync between your devices.
  </p>
  <p>
    Please know the limits. Your PIN is 4 digits, and we store a check value made from your username and PIN so we can
    sign you in. Someone with access to our database could use it to guess the PIN and open the vault. If you sign in with
    Google (or Apple, Discord, or Microsoft where offered), we keep your vault key on our servers and give it only to
    your signed-in session. We do not try to open vaults, and our admin tools do not show vault contents.
  </p>
  <p>
    2FA codes (the Authenticator tab) and quick notes (the Notes tab) are saved only on this device, in the browser's or
    app's storage. They are not encrypted, they are not part of your vault or its backup, and they are not sent to our
    servers.
  </p>

  <h2 class={heading}>The browser extension</h2>
  <p>
    The LoginScout browser extension watches for sign-in and sign-up forms on the pages you visit, so it can offer to
    save a login, fill one in, or create a new account. Everything it reads from a page stays in your browser. The only
    thing it sends anywhere is the login you save, and that goes encrypted to your own vault at loginscout.com, the same
    way the website saves it. It does not send browsing history, page contents, or the sites you visit to us or to
    anyone else. Your PIN is never stored by the extension; the key that unlocks the vault lives in memory until the
    browser closes. You can switch off automatic saving in the extension's popup and remove the extension at any time.
  </p>

  <h2 class={heading}>What else we collect</h2>
  <ul class="list-disc space-y-1.5 pl-5">
    <li>
      <strong>Account details.</strong> Your vault username, or the email and name from Google (or Apple, Discord, or
      Microsoft where offered). Your plan, billing status, how many accounts you have saved, and when you signed up.
    </li>
    <li>
      <strong>Where you came from.</strong> When you sign up, the site or campaign link that brought you, and a referral
      code if a friend invited you.
    </li>
    <li>
      <strong>Payments.</strong> Stripe takes your card details. We never see or store full card numbers. We keep the
      Stripe customer and subscription IDs and your plan status.
    </li>
    <li>
      <strong>Support.</strong> Tickets, messages, and files you send us, and emails you send to our address.
    </li>
    <li>
      <strong>Temp mail.</strong> Mail sent to inboxes we issue to you, and mail you send from them. The free temp mail
      page, which needs no account, keeps a scrambled (hashed) form of your IP address so each visitor gets one inbox a
      day.
    </li>
    <li>
      <strong>Phone numbers.</strong> For burner numbers we keep the order, the number, and the codes it receives. For a
      private number, where offered, we keep the number and its texts and calls.
    </li>
    <li>
      <strong>Website icons.</strong> When you add a website to a card, our server asks that site, and sometimes
      Google's favicon service, for its icon. Only the website address is sent. After that, your device loads the icon
      straight from that website or from Google, and some built-in game logos load from Wikimedia, 1000logos.net and
      Simple Icons. Those sites see your IP address, like any image on the web.
    </li>
    <li>
      <strong>Account assistant.</strong> It reads the text you type to work out which game or site you mean. If AI help
      is turned on, that short text goes to Cloudflare Workers AI. Passwords are not sent.
    </li>
    <li>
      <strong>IP addresses.</strong> Our hosting sees your IP address on every request. We use it to block abuse, to
      rate limit, and to stop PIN guessing (we keep failed sign-in counts by username and IP address).
    </li>
    <li>
      <strong>Usage and bug reports.</strong> Ahrefs Web Analytics counts page visits on the website. On the website,
      LogRocket records how the LoginScout app is used (clicks and screens) so we can fix bugs. It hides everything you
      type and all page text, drops the content of requests, does not record your IP address, and links the recording to
      your username, or to your email and name if you sign in with Google or another provider. LogRocket is not used in
      the Android app.
    </li>
  </ul>

  <h2 class={heading}>Free tools</h2>
  <p>
    The password generator, password strength checker, and 2FA code generator run in your browser. What you type into
    them is not sent to us. The optional leak check sends only the first five characters of a SHA-1 hash of the password
    to Have I Been Pwned, which cannot recover the password from it.
  </p>
  <p>
    When you press Generate with AI in the username generator, the description, platform, style, and optional name you
    entered are sent to Cloudflare Workers AI to make name ideas. We do not store or log that text. Your IP address is
    used briefly to rate limit requests.
  </p>

  <h2 class={heading}>Service providers</h2>
  <p>These companies process data for us, only to run LoginScout:</p>
  <ul class="list-disc space-y-1.5 pl-5">
    <li><strong>Cloudflare</strong>: hosting, our database (D1), receiving temp mail, and Workers AI for AI username ideas and assistant hints.</li>
    <li><strong>Stripe</strong>: payments on the website.</li>
    <li><strong>Resend</strong> and <strong>Postmark</strong>: sending email, such as welcome emails, notices, and mail you send from a LoginScout inbox.</li>
    <li><strong>LogRocket</strong>: session replay on the website only, with typed text hidden.</li>
    <li><strong>Ahrefs</strong>: website visit counts.</li>
    <li><strong>Google</strong>: Google sign-in, and website icon lookups through Google's favicon service.</li>
    <li><strong>Apple, Discord, and Microsoft</strong>: sign-in, if you choose them where offered.</li>
    <li><strong>5sim</strong>: burner phone numbers for verification codes, on the website.</li>
    <li><strong>Telnyx</strong>: private phone numbers, where offered.</li>
    <li><strong>Have I Been Pwned</strong>: the optional password leak check.</li>
  </ul>
  <p>We do not sell your personal information, and we do not share it for advertising.</p>

  <h2 class={heading}>Cookies and device storage</h2>
  <p>
    If you sign in with Google or another provider, we set one sign-in cookie that lasts up to 30 days, plus short
    cookies that last 10 minutes while you sign in. The app also uses your device's local and session storage for the
    encrypted vault, your sign-in state, settings, the 2FA codes and quick notes you add, and how you found us. Ahrefs and LogRocket may use their own cookies or storage on the website.
  </p>

  <h2 class={heading}>How long we keep data</h2>
  <ul class="list-disc space-y-1.5 pl-5">
    <li>Your account, vault, and support tickets: until you delete your account.</li>
    <li>Temp inboxes: deleted with their mail when they expire, unless you chose to keep the inbox.</li>
    <li>Payment records: Stripe keeps them as long as tax and accounting laws require.</li>
    <li>Server logs: kept for a short time. Failed sign-in counts stay so we can stop PIN guessing.</li>
    <li>LogRocket recordings: kept for a limited time, then deleted by LogRocket.</li>
    <li>2FA codes and quick notes: on your device until you delete them or clear the app's or browser's site data.</li>
  </ul>

  <h2 class={heading}>Deleting your account</h2>
  <p>
    You can delete your account yourself in Settings, or ask us by email if you can't sign in. The
    <a class={link} href="/delete-account">Delete your account</a> page explains the steps, what we delete, and what we
    keep.
  </p>

  <h2 class={heading}>Children</h2>
  <p>
    LoginScout is not for anyone under 18. We do not knowingly collect data from children. If you think a child has an
    account, email us and we will delete it.
  </p>

  <h2 class={heading}>Your rights</h2>
  <p>
    You can ask what we hold about you, ask us to correct it, or ask us to delete it. You can download your vault any time
    with Export in Settings. Depending on where you live, you may have more rights under local law. Email
    <a class={link} href="mailto:huz@loginscout.com">huz@loginscout.com</a> and we will reply within 30 days.
  </p>

  <h2 class={heading}>Changes to this policy</h2>
  <p>If we change this policy, we update the date at the top of this page.</p>

  <h2 class={heading}>Contact</h2>
  <p>
    Privacy questions:
    <a class={link} href="mailto:huz@loginscout.com">huz@loginscout.com</a>
    or
    <a class={link} href="/contact">Contact us</a>.
  </p>
</MarketingDocScreen>
