<script>
  import Seo from '$redesign/components/Seo.svelte';
  import MarketingDocScreen from '$redesign/screens/MarketingDocScreen.svelte';

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/delete-account', name: 'Delete account' }
  ];

  const link = 'font-medium text-ink underline underline-offset-4';
  const heading = 'text-[18px] font-semibold tracking-[-0.03em] text-ink';
</script>

<Seo
  title="Delete your LoginScout account"
  description="How to delete your LoginScout account and its data, in the app or by email, what we delete, and what we keep and for how long."
  path="/delete-account"
  breadcrumbs={crumbs}
/>

<MarketingDocScreen
  kicker="Account"
  title="Delete your LoginScout account"
  lede="LoginScout, by Raja Huzaifah Mansoor. You can delete your LoginScout account and its data at any time. This page explains how, what we delete, and what we keep."
  breadcrumbs={crumbs}
>
  <h2 class={heading}>Delete it yourself</h2>
  <p>This works on the website and in the Android app. Deletion happens right away.</p>
  <ol class="list-decimal space-y-1.5 pl-5">
    <li>
      Sign in at <a class={link} href="/login">loginscout.com/login</a>. Any browser works, so you do not need the app.
    </li>
    <li>Open <strong>Settings</strong>, then the <strong>Vault data</strong> tab.</li>
    <li>Press <strong>Delete account</strong>.</li>
    <li>Type <strong>DELETE</strong>. If you sign in with a PIN, enter your PIN too.</li>
    <li>Press <strong>Delete account</strong> again to finish.</li>
  </ol>
  <p>
    Want a copy of your logins first? Use <strong>Download backup</strong> in the same window, or
    <strong>Export</strong> in Settings, before you delete.
  </p>

  <h2 class={heading}>Can't sign in, or forgot your PIN?</h2>
  <p>
    Email
    <a class={link} href="mailto:huz@loginscout.com?subject=Delete%20my%20account">huz@loginscout.com</a>. If you sign
    in with Google or another provider, send it from that email address. For username + PIN accounts, include your
    username, and we may ask a few questions to check it is yours before we delete it. We reply and finish within 30
    days.
  </p>

  <h2 class={heading}>What we delete</h2>
  <ul class="list-disc space-y-1.5 pl-5">
    <li>Your encrypted vault: every saved login, card note, recovery detail, and your profile</li>
    <li>
      Your sign-in record, including the PIN check and, if you use Google or another sign-in provider, the vault key we
      keep for you
    </li>
    <li>Failed PIN attempt counters linked to your username</li>
    <li>Your plan, billing status, and usage counts</li>
    <li>Your support tickets, their messages, and any files you attached</li>
    <li>Your LoginScout temp inboxes, the mail in them, and mail you sent from them</li>
    <li>Your burner number orders, number credits, and monthly quota</li>
    <li>Any private phone number (we give it back to the carrier), with its texts, calls, and usage</li>
    <li>Your referral code, referrals, and rewards</li>
    <li>Your welcome email record, email opt-out record, and where you signed up from</li>
  </ul>
  <p>
    If you pay for Premium, the subscription is cancelled right away when you delete. Unused time is not refunded.
  </p>

  <h2 class={heading}>What we keep, and for how long</h2>
  <ul class="list-disc space-y-1.5 pl-5">
    <li>
      <strong>Payment records.</strong> Stripe keeps your payment and invoice records for as long as tax and accounting
      laws require. We cannot delete those.
    </li>
    <li>
      <strong>Support emails.</strong> If you emailed us, those emails stay in our mailbox.
    </li>
    <li>
      <strong>Logs and security records.</strong> Our hosting keeps short-lived server logs. To stop PIN guessing we
      also keep failed sign-in counters by IP address only (a count and a time). They reset after 24 quiet hours.
    </li>
    <li>
      <strong>Bug-report recordings (website only).</strong> They stay until LogRocket deletes them at the end of its
      retention period.
    </li>
    <li>
      <strong>Things on your device.</strong> 2FA codes and quick notes are saved only on the device where you added
      them, never on our servers. Deleting your account on a device clears them from that device. On any other device,
      the saved encrypted vault, 2FA codes and quick notes stay until you clear the app's or browser's site data.
    </li>
  </ul>

  <h2 class={heading}>Questions</h2>
  <p>
    Email <a class={link} href="mailto:huz@loginscout.com">huz@loginscout.com</a>. The
    <a class={link} href="/privacy">Privacy Policy</a> explains what we collect and why.
  </p>
</MarketingDocScreen>
