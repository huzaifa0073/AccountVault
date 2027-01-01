/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'roblox-one-time-code-login',
  title: 'Roblox one-time code login: how it works and when it fails',
  excerpt:
    'How to log into Roblox with a six-digit email code instead of a password, why the button is missing for some players, and what to do when the code fails.',
  keyword: 'roblox one time code login',
  date: '2027-01-01',
  tag: 'Guides',
  imageAlt: 'A Roblox login screen with an Email Me a One-Time Code button next to an inbox showing a six-digit code',
  body: [
    {
      type: 'p',
      text: 'Forgot your Roblox password but you can still open your email? Roblox has a login option that skips the password completely. You ask for a one-time code, Roblox emails you six digits, you type them in, and you are in. It is fast when it works. When it does not, the reasons are oddly specific: the button is missing, the code never lands, or the code gets rejected. Here is how the feature works, every fix Roblox lists, and the one rule that keeps the code from becoming a way to steal your account.'
    },
    {
      type: 'p',
      text: 'Everything below comes from the Roblox Help Center. Roblox tweaks its login screens from time to time, so match the wording to what you actually see.'
    },
    { type: 'h2', text: 'What the Roblox one-time code login is' },
    {
      type: 'p',
      text: 'It is a passwordless sign-in that uses your email. Instead of typing a password, you prove you own the account by reading a code out of the inbox that is verified on it. It is not the same thing as Quick Login. Quick Login uses a code shown on a new device and approved from a device that is already signed in, and that code lasts 5 minutes. The one-time code login sends the code to your email instead. If you were looking for the device-to-device version, read our post on the [Roblox Quick Login code](/blog/roblox-quick-login-code).'
    },
    {
      type: 'p',
      text: 'It is also different from the email code you might get during 2-Step Verification. That code is a second check after your password. The one-time code login replaces the password step itself.'
    },
    { type: 'h2', text: 'How to log in with a one-time code, step by step' },
    {
      type: 'ol',
      items: [
        'Open the Roblox login page on the device you want to play on.',
        'Select Email Me a One-Time Code.',
        'Enter the email address that is verified on your Roblox account. Type it exactly as it appears on the account.',
        'Check that inbox for an email from Roblox with a six-digit code.',
        'Enter the code on the same device where you asked for it.',
        'If that email address is verified on more than one Roblox account, Roblox lets you pick which account to log into after you enter the code.'
      ]
    },
    {
      type: 'p',
      text: 'That last step surprises people. Plenty of families put one parent email on several kids\' accounts, and plenty of players verify the same email on a main and an alt. The code gets you to a list, and you choose the right account from there. It is also a handy way to find out which accounts are tied to an email you forgot about.'
    },
    {
      type: 'tip',
      text: 'Before you need this, open Account Info in your Roblox settings and confirm the email shows as verified. No verified email means no one-time code, and that is the worst thing to discover while you are locked out.'
    },
    { type: 'h2', text: 'Why the one-time code button is missing' },
    {
      type: 'p',
      text: 'There are two reasons Roblox gives, and neither one is a bug on your end.'
    },
    {
      type: 'ul',
      items: [
        'Roblox says one-time codes are only available to some users. If you do not see the option, you may simply not have it yet.',
        'The feature needs a verified email on the account. If the email was never verified, or it was removed, the code has nowhere to go. You can check the status on the Account Info page once you are logged in another way.',
        'If you switched on Enhanced Protection, Roblox expects a passkey or security key for sign-in and 2-Step Verification, and email codes no longer count for 2-Step Verification. Our post on [Roblox Enhanced Protection](/blog/roblox-enhanced-protection) covers what changes.'
      ]
    },
    {
      type: 'p',
      text: 'If the button is not there, your normal username and password login still works, and so does the Forgot Password flow. Forgot the username too? Our guide on [finding a forgotten Roblox username](/blog/roblox-forgot-username) walks through the options.'
    },
    { type: 'h2', text: 'The code never arrived' },
    {
      type: 'p',
      text: 'This is the most common complaint. Roblox suggests working through these checks in order:'
    },
    {
      type: 'ol',
      items: [
        'Look in your spam, junk and any promotions or updates folders. Automated codes land there a lot.',
        'Confirm you typed the email exactly as it appears on your Roblox account. One wrong letter sends the code nowhere.',
        'Use the Resend option to get a fresh code instead of waiting on the first one.',
        'If codes still do not show up, log in with your password instead.'
      ]
    },
    {
      type: 'p',
      text: 'If no Roblox email ever reaches you, not even verification emails, the problem is usually the inbox and not the code. Our post on [Roblox email verification not sending](/blog/roblox-email-verification-not-sending) goes through the inbox side in more detail.'
    },
    { type: 'h2', text: 'The code arrived but does not work' },
    {
      type: 'p',
      text: 'A rejected code almost always comes down to one of these:'
    },
    {
      type: 'ul',
      items: [
        'You entered it on a different device. Roblox says to enter the code on the same device you requested it from. Asking on your phone and typing it on your PC will not work.',
        'You used an older code after pressing Resend. Always use the newest email and ignore the rest.',
        'You hit a limit. Roblox says you may need to wait a while before one-time codes work again for your email. It does not publish an exact wait, so step away for a bit before you try again.'
      ]
    },
    {
      type: 'p',
      text: 'If a fresh code on the same device still fails, Roblox\'s advice is simple: log in with your password. If you do not know it, reset it through Forgot Password. If none of that works and you think someone else got in, follow our guide to [recover a hacked Roblox account](/how-to-recover-a-hacked-roblox-account).'
    },
    { type: 'h2', text: 'Never share the code, and what a surprise code email means' },
    {
      type: 'p',
      text: 'That six-digit code is as good as your password. Anyone who has it, and your email address, can log in as you. Roblox is direct about this: it will never contact you to ask for the code. So a "Roblox moderator" in your DMs, a trade helper on Discord or a free Robux site that asks you to read out a code is trying to take your account. Close the chat and report them. Our post on [Roblox account recovery scams](/blog/roblox-account-recovery-scam) shows the usual scripts.'
    },
    {
      type: 'p',
      text: 'What if a one-time code email shows up and you did not ask for one? Roblox says you can ignore it. It also strongly advises changing the email on your account and setting up 2-Step Verification with an authenticator app. A code you did not request means someone typed your email into the login page. They cannot get in without the code, but it is a good nudge to tighten things up.'
    },
    {
      type: 'ul',
      items: [
        'Do not click anything in a code email you did not ask for. Just leave it.',
        'Turn on 2-Step Verification with an authenticator app, and save the backup codes somewhere safe. Our guide on [backing up 2FA codes](/guides/back-up-2fa-codes) explains how.',
        'Make sure your password is long and unique to Roblox. The free [password generator](/password-generator) makes one in a click.'
      ]
    },
    { type: 'h2', text: 'Keep the email on every Roblox account written down' },
    {
      type: 'p',
      text: 'The one-time code login only helps if you know which email is verified on which account. That is exactly what people forget, especially in houses with a main, an alt and a couple of siblings\' accounts all logged in on one PC. LoginScout is a [gaming password manager](/gaming-password-manager) built for that. Each account gets a card with the username, password, recovery email, 2FA backup codes and notes, encrypted on your device. Add a line like "one-time code goes to the family email" and you will never have to guess again.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'On the Roblox login page, choose Email Me a One-Time Code, enter your verified email, and type the six-digit code on the same device. If the button is missing, Roblox may not offer the feature to you yet, or your email is not verified. If the code does not arrive, check spam, check the address and resend. If it fails, use the newest code, wait a while, or use your password. Never give the code to anyone. Then write down which email belongs to which account: you can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'How do I log into Roblox with a one-time code?',
      answer:
        'On the login page, select Email Me a One-Time Code and enter the email verified on your account. Roblox emails you a six-digit code, and you enter it on the same device to log in.'
    },
    {
      question: 'Why can I not see the one-time code option on Roblox?',
      answer:
        'Roblox says one-time codes are only available to some users. The feature also needs a verified email on your account, so check Account Info once you are logged in another way.'
    },
    {
      question: 'Why is my Roblox one-time code not working?',
      answer:
        'Make sure you enter it on the same device you requested it from and that you use the newest code. If it still fails, Roblox says you may need to wait a while before codes work again, or log in with your password.'
    },
    {
      question: 'I got a Roblox one-time code I did not ask for. What should I do?',
      answer:
        'Roblox says you can ignore it, and strongly advises changing the email on your account and setting up 2-Step Verification with an authenticator app. Never share the code with anyone.'
    },
    {
      question: 'Can one email log into several Roblox accounts with a one-time code?',
      answer:
        'Yes. If your email is verified on more than one account, Roblox lets you choose which account to log into after you enter the code.'
    }
  ],
  related: [
    { href: '/games/roblox', label: 'Roblox account security hub' },
    { href: '/blog/roblox-quick-login-code', label: 'Roblox Quick Login code' },
    { href: '/blog/roblox-email-verification-not-sending', label: 'Roblox email verification not sending' },
    { href: '/how-to-recover-a-hacked-roblox-account', label: 'Recover a hacked Roblox account' }
  ]
};
