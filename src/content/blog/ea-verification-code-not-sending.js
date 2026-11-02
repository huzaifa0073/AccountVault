/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'ea-verification-code-not-sending',
  title: 'EA verification code not sending? Check these fixes in order',
  excerpt:
    'Stuck on the EA login screen waiting for a verification code? Work through these fixes in order, from spam filters to backup codes, before you contact EA.',
  keyword: 'ea verification code not sending',
  date: '2026-11-02',
  tag: 'Guides',
  imageAlt: 'An EA login verification screen waiting on a code, next to a checklist of fixes',
  body: [
    {
      type: 'p',
      text: 'You opened the EA app to jump into a match, typed your password, and EA asked for a verification code. Now the inbox is empty, the Resend button has had a workout, and your squad is waiting. Good news: an EA verification code that is "not sending" is usually being sent. It is getting filtered, going to a different address, or it was never supposed to arrive by email in the first place. This guide walks through the fixes in the order that solves it fastest, based on what EA says on its own help pages.'
    },
    { type: 'h2', text: 'First, check where your codes are supposed to come from' },
    {
      type: 'p',
      text: 'EA calls this feature two-factor authentication (older help pages call it Login Verification). EA can send your codes three ways: by email, by text message, or through an authenticator app. Which one your account uses decides where you should be looking.'
    },
    {
      type: 'ul',
      items: [
        'Email: EA sends the code to the email address on your EA Account. This is the method most people mean when they say the code is not sending.',
        'Text message: the code goes by SMS to the phone number on your account. If you changed numbers, the code is going to the old one.',
        'Authenticator app: EA never sends anything. The code is generated inside an app on your phone, such as Google Authenticator, which is the app EA names in its setup guide.'
      ]
    },
    {
      type: 'p',
      text: 'If you switched on the authenticator method a while back and forgot, you can wait on your inbox all day and nothing will show up. Open the authenticator app on your phone and look for an EA entry before you try anything else.'
    },
    {
      type: 'tip',
      text: 'Once you are back in, write down which verification method your EA Account uses and where the backup codes live. Next time this takes five seconds.'
    },
    { type: 'h2', text: 'Email code not arriving: work through this list' },
    {
      type: 'p',
      text: 'If your account really does use email codes, go through these in order. Most of them come straight from EA’s own troubleshooting advice for codes that do not show up.'
    },
    {
      type: 'ol',
      items: [
        'Resend the code once. EA’s first suggestion is simply to resend it. Then use only the newest email, not an older one further down the thread.',
        'Check spam and junk. EA lists the spam folder as one of the first places to look. Also check tabs like Promotions or Updates if your email service sorts mail automatically.',
        'Make sure your inbox is not full. EA calls this out specifically. A mailbox that is over its storage limit can bounce new mail, including your code.',
        'Check that your email provider is not blocking EA. Some providers and filters quietly reject automated mail. EA lists a provider block as a possible cause.',
        'Confirm you are signing in to the right EA Account. EA warns that if you are logged in to a different EA Account, your codes might go to the wrong email. Players with an old account from their FIFA days and a newer one hit this all the time.',
        'Whitelist EA’s sender. EA suggests finding a past email from ea@e.ea.com and allowing images to be displayed, then resending the code. Adding that address to your contacts or safe senders list helps future codes get through too.'
      ]
    },
    {
      type: 'p',
      text: 'One honest note about hammering Resend: EA does not publish a code expiry time or a resend limit on the pages we checked, so we will not make one up. What reliably helps is requesting one fresh code after you fix the filtering problem and using only that one.'
    },
    { type: 'h2', text: 'Text message or authenticator codes not working' },
    {
      type: 'p',
      text: 'If your codes come by text, check that the phone number on your EA Account is one you still have. EA lets you change it on the Account information page by selecting Edit next to Phone number, but it asks you to verify your identity with a code first. So if you are fully locked out, that step has to wait until you are back in through another method.'
    },
    {
      type: 'p',
      text: 'With the authenticator method, "not sending" really means "not accepted". A few things to check:'
    },
    {
      type: 'ul',
      items: [
        'Type the code that is on screen right now. Authenticator codes refresh on a short timer, so one that just rolled over will not work.',
        'Pick the right entry. If you have more than one EA Account in the same app, the entries look almost the same. Check the email label next to each code.',
        'Check your phone’s date and time. Authenticator codes are time based, so a phone clock that is off can produce codes the server rejects. Setting time to automatic is sensible general advice, though EA does not spell it out.',
        'New phone? EA says to save your backup codes and transfer your authenticator app data, if your app supports it, before you remove or reset the old device. If the old phone is already wiped, jump to backup codes below.'
      ]
    },
    {
      type: 'p',
      text: 'Curious why a code from a minute ago gets rejected? Our [2FA code generator](/2fa-code-generator) shows the same kind of six digit code ticking over in your browser, so you can see the timing for yourself.'
    },
    { type: 'h2', text: 'No code at all? Backup codes are your way in' },
    {
      type: 'p',
      text: 'This is the big one. EA says that if you lose your phone, your authenticator app stops working, or you cannot access your email address, backup codes are the only way to sign in to your EA Account from a new device.'
    },
    {
      type: 'ul',
      items: [
        'Where they live: in your EA Account Security settings, under Backup Codes. Select View to see them.',
        'When to save them: EA’s setup guide says to select View backup codes right after you turn on two-factor authentication and write them down somewhere safe.',
        'You can renew them. EA lets you view and renew backup codes from the same section, which is worth doing if you think an old list was exposed.',
        'Keep them off your phone. If your codes only exist on the phone that runs your authenticator, losing the phone takes both with it.'
      ]
    },
    {
      type: 'p',
      text: 'If you are locked out right now and never saved backup codes, they cannot help this time. The minute you get back in, save a set. Our [backup codes guide](/guides/back-up-2fa-codes) shows where EA and a dozen other platforms keep theirs.'
    },
    { type: 'h2', text: 'Still stuck: when to contact EA' },
    {
      type: 'p',
      text: 'If you cannot reach the email address on your account at all, EA suggests contacting your email provider first to see if you can recover that mailbox. Getting the inbox back is often faster than any other route. If you no longer have access to your email and cannot log in using a connected account, EA says it can try to recover your account through EA Help.'
    },
    {
      type: 'p',
      text: 'Go through EA’s official help site, and never through someone in a Discord server, a comment section or a DM who offers to fix your account. EA says it will never ask for your password, verification codes or login details through email, social media, forum messages or console messaging. Anyone asking for a code is not EA.'
    },
    {
      type: 'p',
      text: 'If the code problem started right after a password reset you did not request, or the email on your account changed, treat it as a possible hack. Our guide on [what to do when your EA account email was changed](/blog/ea-account-hacked-email-changed) and the full [EA account recovery walkthrough](/how-to-recover-a-hacked-ea-account) cover what EA Support asks for.'
    },
    { type: 'h2', text: 'Getting codes you never asked for?' },
    {
      type: 'p',
      text: 'The flip side of this problem: EA verification codes showing up in your inbox for an account you do not recognize. EA notes this can happen when someone types the wrong email address while creating an EA Account. Whatever the cause, EA’s advice is the same. Do not select links in the message, do not share the code with anyone, and contact EA if you want help securing your account.'
    },
    {
      type: 'p',
      text: 'If the codes are for your own account and you did not try to sign in, someone may have your password. Change it to something unique (our [password generator](/password-generator) runs in your browser), and check the trusted devices in your EA security settings. EA says you can remove any trusted device you did not log in to yourself.'
    },
    { type: 'h2', text: 'Set it up so this never happens again' },
    {
      type: 'p',
      text: 'Once you are back in, spend five minutes making the next lockout a non-event. EA itself recommends keeping more than one verification method so you can always reach your account.'
    },
    {
      type: 'ol',
      items: [
        'Make sure the email on your EA Account is one you actually check, and add ea@e.ea.com to your safe senders.',
        'Set up the authenticator app as a second method, so a filtered email never locks you out again.',
        'Keep your phone number current on the Account information page if you use text codes.',
        'View your backup codes in Security settings and store them somewhere that is not your phone.',
        'Write down which methods are active, which phone holds the authenticator, and which consoles are linked.'
      ]
    },
    {
      type: 'p',
      text: 'That last step is where most players fall down, especially with an EA Account linked to Xbox, PlayStation and Steam. LoginScout keeps each login with its password, recovery email, 2FA codes and recovery notes together, encrypted on your device. Our [EA Sports FC security hub](/games/ea-sports-fc) covers the rest of the settings worth checking.'
    },
    {
      type: 'p',
      text: 'Most lockouts come down to one missing detail at the worst moment. Keep those details where you can find them. You can [create a free LoginScout vault](/signup) for up to five accounts and start with your EA login, its verification method and your backup codes.'
    }
  ],
  faqs: [
    {
      question: 'Why is EA not sending my verification code?',
      answer:
        'Usually the email is in spam, your inbox is full, your email provider is blocking EA, or you are signing in to a different EA Account than you think. Your account may also use an authenticator app, in which case no code is sent at all.'
    },
    {
      question: 'What email address do EA verification codes come from?',
      answer:
        'EA’s help pages point to ea@e.ea.com. EA suggests finding a past email from that address, allowing images to be displayed, and then resending the code.'
    },
    {
      question: 'Can I log in to EA without a verification code?',
      answer:
        'Yes, with a backup code. EA says backup codes are the only way to sign in from a new device if you lose your phone, your authenticator stops working or you cannot reach your email.'
    },
    {
      question: 'Where do I find my EA backup codes?',
      answer:
        'In your EA Account Security settings, go to Backup Codes and select View. You can also renew them there, and EA recommends writing them down right after you turn on two-factor authentication.'
    },
    {
      question: 'What if I cannot access the email on my EA Account?',
      answer:
        'EA suggests contacting your email provider to try to recover the mailbox first. If you cannot get it back and cannot log in through a connected account, contact EA Help and they can try to recover your account.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-ea-account', label: 'Recover a hacked EA account' },
    { href: '/blog/ea-account-hacked-email-changed', label: 'EA account hacked and email changed' },
    { href: '/guides/back-up-2fa-codes', label: 'Where every platform keeps 2FA backup codes' },
    { href: '/games/ea-sports-fc', label: 'EA Sports FC account security hub' }
  ]
};
