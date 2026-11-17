/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'ubisoft-2-step-verification-not-working',
  title: 'Ubisoft 2-Step verification not working: codes, resets, recovery',
  excerpt:
    'Ubisoft 2-Step code rejected or never arriving? Here is what to check for email and authenticator codes, how recovery codes work, and the reset route.',
  keyword: 'ubisoft 2 step verification not working',
  date: '2026-11-17',
  tag: 'Guides',
  imageAlt: 'A Ubisoft 2-Step verification code prompt next to a phone authenticator app',
  body: [
    {
      type: 'p',
      text: 'You type your password into Ubisoft Connect, the 2-Step verification screen pops up, and then nothing. The email code never lands, or the authenticator code gets rejected every single time. When Ubisoft 2-Step verification is not working, you are stuck one screen away from your games, and it feels like the security feature turned against you.'
    },
    {
      type: 'p',
      text: 'The good news: there are only a handful of reasons this happens, and Ubisoft\'s own help pages cover a fix for each one. Work through this list in order and test your login after each step. That is also what Ubisoft\'s troubleshooting article asks you to do, because once something works there is no reason to keep going.'
    },
    { type: 'h2', text: 'First, figure out which method your account uses' },
    {
      type: 'p',
      text: 'Ubisoft offers two ways to get 2-Step verification codes, and the fixes are different for each. If you are not sure which one you set up, think about where the code is supposed to come from.'
    },
    {
      type: 'ul',
      items: [
        'Email: Ubisoft sends a code to the email address on your Ubisoft account every time you log in from a device it does not trust yet.',
        'Authenticator app: an app on your phone shows a fresh six digit code that changes every short while. Nothing is sent to you. The app makes the code on the phone.',
        'Recovery codes: whichever method you picked, Ubisoft gave you six single use recovery codes when you turned 2-Step verification on. Each one can stand in for a normal code exactly once.'
      ]
    },
    {
      type: 'p',
      text: 'Once you know your method, jump to the matching section below. If you have no idea at all, check your inbox for an old Ubisoft email about activating 2-Step verification. It usually tells you which option you chose.'
    },
    { type: 'h2', text: 'If the email code never arrives' },
    {
      type: 'p',
      text: 'This is the most common version of the problem, and it is almost always a mail filter, not a Ubisoft outage. Go through these checks before you request another code.'
    },
    {
      type: 'ol',
      items: [
        'Check every folder. Ubisoft says to look in spam, junk and promotional folders, not just the main inbox. Gmail tabs and Outlook\'s Other folder count too.',
        'Whitelist Ubisoft\'s senders. Ubisoft recommends adding its official addresses to your safe senders or contacts: AccountSupport@ubi.com, no-reply.account@ubisoft.com and updates@account.ubisoft.com. Ubisoft\'s advice is to do this before you try to log in again.',
        'Make sure you are checking the right inbox. The code goes to the email on your Ubisoft account, which may be an old address you have not opened in years.',
        'Do not hammer the resend button. Request one code, give it a few minutes, and if several arrive, use the newest one.',
        'Look for forwarding rules or filters in your email settings that move or delete messages from Ubisoft. If you did not create them, change your email password right away.'
      ]
    },
    {
      type: 'tip',
      text: 'Add the three Ubisoft sender addresses to your contacts today, even if your codes work fine. The same addresses send Ubisoft\'s security alerts, so whitelisting them means you also see warnings about sign in attempts you did not make.'
    },
    { type: 'h2', text: 'If the authenticator code is rejected' },
    {
      type: 'p',
      text: 'Authenticator codes are generated on your phone, so when they fail, the problem is usually on the phone side. A few things to rule out quickly:'
    },
    {
      type: 'ul',
      items: [
        'Check that you are reading the Ubisoft entry. If your authenticator app holds a dozen accounts, it is easy to copy the code from the wrong one.',
        'Type the code before it rolls over. Authenticator codes expire after a short window, and a code entered as it changes can fail. Wait for a fresh one and enter it straight away.',
        'Check the phone\'s clock. This is a general rule for authenticator apps, not something specific to Ubisoft: the codes are based on the current time, so a phone with a manually set clock or the wrong time zone can produce codes the server will not accept. Set the date and time to update automatically.',
        'Think about whether you reinstalled the app or moved to a new phone. If the Ubisoft entry was never moved over, the codes on the new phone are not linked to your account.'
      ]
    },
    {
      type: 'p',
      text: 'If the codes still fail, Ubisoft\'s troubleshooting article is clear about the next step: log in with one of your recovery codes instead. Then follow the reset steps in the next section so you are not relying on a broken setup.'
    },
    { type: 'h2', text: 'Use a recovery code, then reset 2-Step verification' },
    {
      type: 'p',
      text: 'Recovery codes are the escape hatch for exactly this moment. Ubisoft hands out six of them when you turn on 2-Step verification, and each one works once in place of an email or authenticator code. Here is the clean way to use one and fix the problem for good.'
    },
    {
      type: 'ol',
      items: [
        'On the 2-Step verification screen, choose the option to use a recovery code and enter one of your six codes. Cross it off your list, because it will not work again.',
        'Once you are in, open the Security section of the Ubisoft Account Management website.',
        'In the 2-Step verification area, choose to deactivate it for your current method.',
        'Turn 2-Step verification back on straight away. Ubisoft strongly recommends reactivating it, and doing so gives you a brand new set of recovery codes.',
        'If you use an authenticator app, set it up again from scratch so the phone and your Ubisoft account are back in sync.',
        'Save the new recovery codes somewhere safe before you close the page.'
      ]
    },
    {
      type: 'p',
      text: 'That deactivate and reactivate cycle is also Ubisoft\'s answer when you have simply run out of recovery codes or lost the old list. As long as you can still log in, it replaces the whole set. Turning on the authenticator option may ask you to add a recovery phone number first, and the activation link arrives by email, so have both handy.'
    },
    {
      type: 'p',
      text: 'Want a second line of defence? Ubisoft lets you mark a device as trusted by ticking "Remember this device" when you log in. A trusted device does not ask for a 2-Step code every time, so your main gaming PC keeps working even on a day when codes are slow. Only do this on a device that is yours and that nobody else uses.'
    },
    { type: 'h2', text: 'If you have no codes and no working method' },
    {
      type: 'p',
      text: 'This is the scary one: the authenticator phone is gone or the email is unreachable, and you never saved the recovery codes. It is still fixable. Ubisoft says it is possible to recover access to your Ubisoft account even if you have lost your verification method and your recovery codes.'
    },
    {
      type: 'ul',
      items: [
        'Do not expect support to read out your old recovery codes. Ubisoft\'s support FAQ says support cannot view or retrieve them.',
        'Start from Ubisoft Help and the account recovery route. Ubisoft\'s troubleshooting article says that if the problems persist after its steps, you may need to recover your account.',
        'Have proof ready that the account is yours: the original email, your username, linked console or Steam accounts, and receipts for games or subscriptions.',
        'If you also lost the email on the account, our walkthrough for a [Ubisoft account where the email was changed](/blog/ubisoft-account-hacked-email-changed) covers the Account Recovery Form in detail.'
      ]
    },
    {
      type: 'p',
      text: 'One more warning that Ubisoft repeats: never share your account login or codes with anyone, including people who message you claiming to be support. Ubisoft representatives will never ask for your password. A real recovery happens through Ubisoft Help, not through a DM.'
    },
    { type: 'h2', text: 'How to make sure this never locks you out again' },
    {
      type: 'p',
      text: 'Nearly every 2-Step lockout comes down to one missing thing: the recovery codes. People screenshot them, the screenshot ends up buried in a camera roll, and the phone gets replaced. Do these three things once and the next failed code becomes a thirty second problem.'
    },
    {
      type: 'ol',
      items: [
        'Store your six Ubisoft recovery codes somewhere you will find them on a bad day. Ubisoft suggests a secure place such as local storage or a password manager. Our guide to [backing up 2FA codes](/guides/back-up-2fa-codes) walks through the options.',
        'Write down which method you use (email or authenticator app) and which email is on the account. Most people forget both.',
        'When you change phones, move your authenticator entries before you wipe the old one, and test a Ubisoft login on the new phone first.'
      ]
    },
    {
      type: 'p',
      text: 'This is the exact job LoginScout was built for. It keeps your gaming logins, 2FA details and recovery notes together in a private vault that is encrypted on your device, so your Ubisoft recovery codes can sit right next to your Steam, Epic and Riot entries instead of in a screenshot. You can also keep TOTP [authenticator codes](/authenticator) in the same app as your logins. Read more on the [gaming password manager](/gaming-password-manager) page.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'Email codes missing? Check spam and promotions, whitelist AccountSupport@ubi.com, no-reply.account@ubisoft.com and updates@account.ubisoft.com, then request one fresh code. Authenticator codes rejected? Check you are reading the right entry and that the phone clock is set automatically. Still stuck? Log in with a recovery code, deactivate 2-Step verification, turn it back on and save the new codes. No codes and no method? Go through Ubisoft Help and recover the account. Then keep those codes somewhere safe. You can [create a free vault](/signup) for up to five accounts and store them there.'
    }
  ],
  faqs: [
    {
      question: 'Why is my Ubisoft 2-Step verification email not arriving?',
      answer:
        'Usually a mail filter is catching it. Check spam, junk and promotional folders, and add AccountSupport@ubi.com, no-reply.account@ubisoft.com and updates@account.ubisoft.com to your safe senders before you try to log in again.'
    },
    {
      question: 'How do I get new Ubisoft recovery codes?',
      answer:
        'Log in, go to the Security section of the Account Management website, deactivate 2-Step verification, then activate it again. Ubisoft gives you a fresh set of six single use recovery codes when you reactivate it.'
    },
    {
      question: 'Can Ubisoft support tell me my recovery codes?',
      answer:
        'No. Ubisoft says support cannot view or retrieve your recovery codes. If you lost them and cannot log in any other way, you need to go through the account recovery process in Ubisoft Help instead.'
    },
    {
      question: 'Can I recover my Ubisoft account without 2-Step verification codes?',
      answer:
        'Yes. Ubisoft says it is possible to recover access even if you lost your verification method and your recovery codes. Start from Ubisoft Help and have proof of ownership ready, like your original email, linked accounts and purchase receipts.'
    },
    {
      question: 'What does "Remember this device" do on Ubisoft?',
      answer:
        'It marks the device as trusted, so it does not ask for a 2-Step verification code every time you log in. The option only appears while 2-Step verification is active, and you should only use it on a device that is yours.'
    }
  ],
  related: [
    { href: '/blog/ubisoft-account-hacked-email-changed', label: 'Ubisoft account hacked and email changed' },
    { href: '/guides/back-up-2fa-codes', label: 'How to back up your 2FA codes' },
    { href: '/authenticator', label: 'LoginScout authenticator' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' }
  ]
};
