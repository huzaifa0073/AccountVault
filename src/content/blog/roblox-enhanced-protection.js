/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'roblox-enhanced-protection',
  title: 'Roblox Enhanced Protection: what it needs and how to turn it on',
  excerpt:
    'Roblox Enhanced Protection makes passkeys the only way past sign-in checks. Here is what you need first, how to switch it on, and the lockout risk to plan for.',
  keyword: 'roblox enhanced protection',
  date: '2026-12-31',
  tag: 'Security',
  imageAlt: 'A Roblox Security settings screen with Enhanced Protection switched on and a passkey prompt on a phone',
  body: [
    {
      type: 'p',
      text: 'Roblox Enhanced Protection is the strictest security setting on a Roblox account. Turn it on and a stolen password stops being enough, and so does a phished email code. Only a passkey or a hardware security key gets past the check. That is exactly why it works, and exactly why it can lock you out if you set it up carelessly. Here is what it changes, what you need before the button even appears, how to turn it on, and how to make sure you never lose the account to your own security.'
    },
    {
      type: 'p',
      text: 'Everything below comes from the Roblox Help Center. Roblox moves menus around between app updates, so match the wording to what you see on your screen.'
    },
    { type: 'h2', text: 'What Enhanced Protection actually changes' },
    {
      type: 'p',
      text: 'Normal 2-Step Verification on Roblox lets you prove it is you with an email code, an authenticator app code or a passkey. Those codes are the weak spot. A fake "free Robux" site or a scammer in your DMs can ask you to type a code in, and once they have it, they are in.'
    },
    {
      type: 'p',
      text: 'Enhanced Protection is a stricter form of 2-Step Verification built to stop that. According to Roblox:'
    },
    {
      type: 'ul',
      items: [
        'Passkeys become your main sign-in method and the way you solve 2-Step Verification challenges.',
        'Email one-time codes and authenticator app codes are disabled for those challenges.',
        'Hardware security keys you already use stay active, and you can add new ones as passkeys.',
        'Turning it back off requires a challenge with a passkey or hardware security key.'
      ]
    },
    {
      type: 'p',
      text: 'The reason passkeys are called phishing-resistant is simple. A passkey is tied to Roblox itself, so a fake login page cannot trick it into working. There is no six digit code for anyone to talk you out of.'
    },
    { type: 'h2', text: 'What you need before you can turn it on' },
    {
      type: 'p',
      text: 'Roblox will not let you enable Enhanced Protection on a bare account. You need all of these first:'
    },
    {
      type: 'ol',
      items: [
        'At least one passkey on the account.',
        'A verified email address.',
        'Either a verified phone number or backup codes.'
      ]
    },
    {
      type: 'p',
      text: 'That third item is the important one. Roblox asks for it so that if you lose your passkeys, you can still pass two separate challenges to prove you own the account. It is the safety net, so treat it like one.'
    },
    {
      type: 'p',
      text: 'If your email is not verified yet, fix that first. If the verification email never shows up, our post on [Roblox email verification not sending](/blog/roblox-email-verification-not-sending) walks through what to check.'
    },
    { type: 'h3', text: 'Adding a passkey' },
    {
      type: 'p',
      text: 'Passkeys live under login methods, not the Security tab, which trips a lot of people up. Roblox lists the steps like this:'
    },
    {
      type: 'ol',
      items: [
        'Open Settings in the Roblox app on iOS or Android, or on the website, and log in if asked.',
        'Under Account Info, find Login Methods and press Add Passkey.',
        'Confirm it is you with your password or a one-time code sent to your email if prompted.',
        'Unlock your device (face, fingerprint or PIN) to finish creating the passkey.'
      ]
    },
    {
      type: 'p',
      text: 'If you already have one, the button says Manage instead. Roblox says to only add passkeys to devices you personally own, and passkeys cannot be added on shared devices. So no passkey on the family iPad or a friend\'s laptop. On Chrome and Android, Roblox says a hardware security key can also work as your passkey.'
    },
    {
      type: 'p',
      text: 'Roblox lists support for phones on at least iOS 16, computers on at least Windows 10, macOS Ventura or ChromeOS 109, FIDO2 hardware keys, and browsers like Chrome 109, Safari 16 and Edge 109 or newer. Device support changes over time, so if the option is missing, update your system and browser first.'
    },
    { type: 'h2', text: 'How to turn on Roblox Enhanced Protection' },
    {
      type: 'p',
      text: 'Once the passkey, verified email and backup method are in place, the switch itself is quick:'
    },
    {
      type: 'ol',
      items: [
        'Log in to your Roblox account.',
        'Go to Settings.',
        'Select the Security tab.',
        'Find the Enhanced Protection section.',
        'Complete the eligibility prompts on screen.',
        'Click Turn on.'
      ]
    },
    {
      type: 'p',
      text: 'After that, expect sign-in and verification to ask for your passkey. Any habit of waiting for an email code is over for this account, which is the point. If you were used to email codes, our post on the [Roblox 2-Step Verification code not sending](/blog/roblox-2-step-verification-code-not-sending) explains why no code arrives once Enhanced Protection is on.'
    },
    { type: 'h3', text: 'Turning it off' },
    {
      type: 'p',
      text: 'Roblox says you can turn it off any time, though it strongly recommends keeping it on. The path is the same: Settings, Security tab, Enhanced Protection section, Turn off. You then have to pass a challenge with a passkey or hardware security key. That means an attacker with only your password cannot quietly switch it off, but it also means you need your passkey to do it.'
    },
    { type: 'h2', text: 'The lockout risk, and how to plan for it' },
    {
      type: 'p',
      text: 'Here is the honest trade-off. Roblox says that if you lose access to your passkey, you will need to complete a multi-step recovery process to prove you own the account, and if you cannot complete it, you may be blocked from the account. Lose your phone and your backups at the same time and the setting that kept hackers out now keeps you out.'
    },
    {
      type: 'p',
      text: 'So set it up like someone who expects to drop their phone in a lake one day:'
    },
    {
      type: 'ul',
      items: [
        'Add more than one passkey if you can, for example your phone and your own computer, so losing one device is not the end.',
        'Generate backup codes from the Security tab (Roblox asks for your password) and keep them somewhere you can reach without the phone.',
        'Remember each backup code works once. Creating a new set deactivates every older code, so throw out the old list when you make a new one.',
        'Keep the verified phone number current. If you change numbers, update Roblox before you cancel the old one.',
        'Write down which devices hold your passkeys, so recovery is not a guessing game.'
      ]
    },
    {
      type: 'tip',
      text: 'Before you click Turn on, take one minute to generate fresh backup codes and store them away from your phone. That single step is the difference between a bad day and a lost account.'
    },
    {
      type: 'p',
      text: 'Our guide to [backing up 2FA codes](/guides/back-up-2fa-codes) covers where backup codes should and should not live. And if you are already locked out or something looks wrong on the account, go straight to [recover a hacked Roblox account](/how-to-recover-a-hacked-roblox-account).'
    },
    { type: 'h2', text: 'Who should actually turn it on' },
    {
      type: 'p',
      text: 'Enhanced Protection makes the most sense on accounts that are worth stealing: limited items, a big Robux balance, a group you own, or a game you publish. Those are the accounts phishers go after, and the ones where a one-time code typed into the wrong page hurts the most.'
    },
    {
      type: 'p',
      text: 'It is a weaker fit if you play on lots of shared devices, or on consoles. Roblox notes that some devices, such as Xbox, do not support passkeys and points players there to Quick Login instead. Our post on the [Roblox Quick Login code](/blog/roblox-quick-login-code) explains how that works and the scam to watch for.'
    },
    {
      type: 'p',
      text: 'If you are not ready for Enhanced Protection, standard 2-Step Verification with an authenticator app is still a big step up from email codes alone. Pair it with a unique password from our free [password generator](/password-generator).'
    },
    { type: 'h2', text: 'Keep your Roblox recovery details in one place' },
    {
      type: 'p',
      text: 'Enhanced Protection only works if you can find your backups when it counts. Most lockouts end in the same scramble: which email is on this account, where did the backup codes go, which phone had the passkey? Players running a main, a builder alt and a younger sibling\'s account on the same PC feel this the most.'
    },
    {
      type: 'p',
      text: 'LoginScout is a private vault for gaming logins. You can save each Roblox account with its username, email, password, 2FA codes and recovery notes, like "passkey on my phone and laptop, backup codes generated in December." It is encrypted on your device before anything is stored. Free covers 5 accounts and Premium covers 100.'
    },
    {
      type: 'p',
      text: 'Turn on Enhanced Protection, save your backup codes, and [create a free vault](/signup) so the recovery details are there the day you need them.'
    }
  ],
  faqs: [
    {
      question: 'What is Enhanced Protection on Roblox?',
      answer:
        'It is a stricter form of 2-Step Verification. Passkeys or hardware security keys become the required way to pass sign-in and verification challenges, and email codes and authenticator app codes stop working for those challenges.'
    },
    {
      question: 'Why can\'t I turn on Enhanced Protection on Roblox?',
      answer:
        'Roblox requires at least one passkey, a verified email, and either a verified phone number or backup codes before it lets you switch it on. Check each one in Settings, and add a passkey under Account Info, Login Methods if you do not have one yet.'
    },
    {
      question: 'What happens if I lose my passkey with Enhanced Protection on?',
      answer:
        'Roblox says you will need to complete a multi-step recovery process to prove you own the account, and you may be blocked if you cannot complete it. That is why it requires a verified phone or backup codes first, so keep those current and reachable.'
    },
    {
      question: 'Can I turn off Roblox Enhanced Protection?',
      answer:
        'Yes. Go to Settings, the Security tab, the Enhanced Protection section and click Turn off. You have to pass a challenge with a passkey or hardware security key to finish, so you need one of them on hand.'
    },
    {
      question: 'Does Enhanced Protection work on Xbox?',
      answer:
        'Roblox notes that some devices, such as Xbox, do not support passkeys. For those devices Roblox recommends using Quick Login from a device you are already signed in on.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-roblox-account', label: 'How to recover a hacked Roblox account' },
    { href: '/blog/roblox-quick-login-code', label: 'Roblox Quick Login code: how it works' },
    { href: '/blog/roblox-2-step-verification-code-not-sending', label: 'Roblox 2-Step Verification code not sending' },
    { href: '/guides/back-up-2fa-codes', label: 'How to back up your 2FA codes' }
  ]
};
