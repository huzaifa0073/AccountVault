/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'discord-new-login-location-verify-email',
  title: 'Discord new login location detected? How to get past it',
  excerpt:
    'Discord says "New login location detected, please check your email" and nothing shows up. Here is why it happens, how to fix it, and how to stop it.',
  keyword: 'discord login from new location verify email',
  date: '2026-12-08',
  tag: 'Security',
  imageAlt: 'A Discord sign in screen showing a new login location warning next to an inbox waiting for a verify email',
  body: [
    {
      type: 'p',
      text: 'You type your Discord password on a new laptop, a friend\'s PC or a fresh install, and instead of your servers you get "New login location detected, please check your email." So you check your email. Nothing. You try again. Still nothing. Now you are stuck outside your own account because of a button in an inbox you cannot find.'
    },
    {
      type: 'p',
      text: 'This is one of the most common Discord sign in walls, and it is not a ban or a hack on its own. It is a safety check. Once you know why Discord sends it and where the email tends to hide, it usually takes a couple of minutes to get through. This guide covers what the message means, how to find or resend the email, what to do if the email is a surprise, and the one setting that makes these emails stop for good.'
    },
    { type: 'h2', text: 'What "new login location detected" actually means' },
    {
      type: 'p',
      text: 'In its post on multi-factor authentication, Discord explains that accounts with a verified email get a Login Verification email when someone signs in from a location the account has not used recently. You approve the sign in by pressing the verify button inside that email. Until you do, the new device stays on the login screen.'
    },
    {
      type: 'p',
      text: 'The point is simple. If someone grabs your password from a leak or a fake login page, they still need your inbox to get in from their own location. Annoying for you, much more annoying for them.'
    },
    {
      type: 'p',
      text: '"Location" here is about where your connection appears to come from, not your street address. Things that commonly trigger it:'
    },
    {
      type: 'ul',
      items: [
        'Signing in on a new computer, phone or browser.',
        'Using Discord on a different network, like school Wi-Fi, a hotel or mobile data.',
        'Turning on a VPN, or switching VPN servers.',
        'Signing in after a long break, when the account has not been used from that place recently.'
      ]
    },
    {
      type: 'p',
      text: 'If you just did one of those things, the email is expected. Go find it. If you did not, skip down to the section on emails you did not ask for, because that changes everything.'
    },
    { type: 'h2', text: 'How to find the verify email, in order' },
    {
      type: 'p',
      text: 'Work through these one at a time. Most people are done by step three.'
    },
    {
      type: 'ol',
      items: [
        'Make sure you are checking the right inbox. It goes to the email on your Discord account, which might be an old school address or a throwaway you made years ago. If you are not sure which one, search your other inboxes for older Discord mail. The address that got it is the one to check.',
        'Look in spam, junk, promotions and any "other" or "updates" tabs. Search the whole mailbox for "Discord" instead of scrolling.',
        'Allowlist Discord. In its article on resending verification emails, Discord recommends adding notifications@discord.com, support@discord.com and noreply@discord.com to your safe senders.',
        'Try the sign in again to trigger a fresh email, then open the newest one. Do not keep hammering the login button every few seconds. Give the email a few minutes to land.',
        'Switch device or network. Discord\'s same article suggests requesting the email again from a different device if you can, and if you are on a phone, trying mobile data instead of Wi-Fi.',
        'Open the email on the device you are trying to sign in from, or at least while that login screen is still open, and press the verify button. Then go back and sign in again.'
      ]
    },
    {
      type: 'tip',
      text: 'School and work email accounts often block outside senders without telling you. If your Discord email is a school or office address, that filter is a likely reason nothing arrives. Once you are back in, move the account to a personal inbox you control.'
    },
    { type: 'h2', text: 'Still nothing? Where it usually goes wrong' },
    {
      type: 'p',
      text: 'If you have done all of the above and the email still will not show up, it is almost always one of these.'
    },
    {
      type: 'h3',
      text: 'You are checking the wrong email'
    },
    {
      type: 'p',
      text: 'This is the big one. Plenty of players made their Discord years ago with an address they forgot about. If you still have Discord open on any other device (an old phone, a desktop app at home, a browser tab), go to User Settings, then My Account, and look at the email listed there. That is where the verify email goes.'
    },
    {
      type: 'h3',
      text: 'You lost access to that inbox'
    },
    {
      type: 'p',
      text: 'If the email on the account belongs to an inbox you can no longer open, Discord has no way to send you the button. Your first move is recovering the email account itself through your email provider. We wrote up the full picture in [Discord account recovery without email](/blog/discord-account-recovery-without-email), including what to do if you are still signed in somewhere.'
    },
    {
      type: 'h3',
      text: 'A filter is eating it'
    },
    {
      type: 'p',
      text: 'Forwarding rules, aggressive spam filters and blocked sender lists can all swallow the email before it reaches your inbox. Check your mail settings for rules that move or delete messages, and make sure discord.com is not on a block list.'
    },
    {
      type: 'p',
      text: 'If none of that helps, contact Discord through its Help Center by submitting a support ticket. Discord\'s own ticket article tells you to watch spam and junk for the reply too, and to add support@discord.com to your contacts.'
    },
    { type: 'h2', text: 'Got a verify email you did not ask for?' },
    {
      type: 'p',
      text: 'This is the part people skip, and it is the most important. A Login Verification email only goes out when someone gets past the password step. If you were not trying to sign in, somebody else typed your correct password from a new location. The email is the only thing that stopped them.'
    },
    {
      type: 'ol',
      items: [
        'Do not press the verify button. That would let them in.',
        'Sign in to Discord yourself on a device you trust, the normal way, without using any link from the email.',
        'Change your Discord password right away to something long and unique. Our [password generator](/password-generator) makes one in a second.',
        'If you used that same password anywhere else, change it there too. That reused password is probably how they got it.',
        'Turn on two-factor authentication with an authenticator app. Our guide to [enabling Discord 2FA](/guides/enable-discord-2fa) walks through it.',
        'Secure the email account too. Whoever has your Discord password may be trying your inbox next.'
      ]
    },
    {
      type: 'p',
      text: 'Also, double check that the email is real before you do anything with it. Discord\'s notice about its emails says official account messages can come from the m.discord.com domain. Scammers copy the look of these emails to get you onto a fake login page. The safe habit is to never sign in from an email link you did not expect. Open Discord directly instead. If someone already got in, follow our steps to [recover a hacked Discord account](/how-to-recover-a-hacked-discord-account).'
    },
    { type: 'h2', text: 'How to stop getting these emails' },
    {
      type: 'p',
      text: 'There is no toggle that just switches off login location checks. What Discord does say, in its post on keeping accounts safe, is that turning on any form of multi-factor authentication disables Login Verification emails. That makes sense. With 2FA on, a new sign in already needs a second factor, so the email step is redundant.'
    },
    {
      type: 'p',
      text: 'Discord lists passkeys, authenticator apps, SMS and QR code login as ways to secure your account, and it recommends passkeys or an authenticator app as the stronger options. So the fix for "I travel a lot and these emails drive me nuts" is the same as the fix for "someone tried my password": turn on 2FA.'
    },
    {
      type: 'p',
      text: 'Just do it properly. When you turn on an authenticator, Discord gives you backup codes. Those codes are your way back in if your phone dies, so save them somewhere that is not that phone. If you skip this, you have traded one lockout for a worse one. Read [lost your Discord 2FA and backup codes](/blog/discord-lost-2fa-and-backup-codes) if you want to see how painful that gets, and our [guide to backing up 2FA codes](/guides/back-up-2fa-codes) for how to avoid it.'
    },
    { type: 'h2', text: 'Keep the details you need in one place' },
    {
      type: 'p',
      text: 'Nearly every "I cannot get past the verify email" story has the same root cause: the player did not know which email was on the account, or lost the password to that inbox years ago. The fix is boring and it works. Write down, for every gaming account, the login, the email it uses, whether 2FA is on, and where the backup codes are.'
    },
    {
      type: 'p',
      text: 'That is what LoginScout is built for. Each account gets a card with the login, password, recovery email, 2FA backup codes and notes, encrypted on your device. It works as a [gaming password manager](/gaming-password-manager) for Discord, Steam, Epic, Riot and the rest, so the next time a new location check pops up, you already know exactly which inbox to open.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: '"New login location detected" means Discord wants you to confirm a sign in from somewhere new by pressing a button in your email. Check the right inbox, look in spam, allowlist Discord\'s addresses and try again from another device or network. If you did not try to sign in, do not press it, change your password and turn on 2FA. Turning on 2FA also stops these emails for good. Then save your backup codes somewhere safe. You can [create a free vault](/signup) for up to five accounts and keep your Discord email and codes in it today.'
    }
  ],
  faqs: [
    {
      question: 'Why does Discord keep saying new login location detected?',
      answer:
        'Discord sends a Login Verification email when your account is signed in from a location it has not seen recently, such as a new device, network or VPN server. You need to press the verify button in that email before the sign in goes through.'
    },
    {
      question: 'How do I turn off the Discord new location email?',
      answer:
        'There is no separate switch for it. Discord says turning on any form of multi-factor authentication disables Login Verification emails, so setting up an authenticator app or passkey stops them. Save your backup codes when you do.'
    },
    {
      question: 'Why is the Discord verification email not arriving?',
      answer:
        'The usual causes are checking the wrong inbox, spam filtering, or a school or work account blocking outside mail. Discord suggests allowlisting notifications@discord.com, support@discord.com and noreply@discord.com, then requesting the email again from another device or over mobile data.'
    },
    {
      question: 'I got a Discord login verification email but did not log in. What should I do?',
      answer:
        'Do not press the verify button. Someone likely has your password, so sign in to Discord directly, change the password, and turn on two-factor authentication. Change that password anywhere else you used it too.'
    },
    {
      question: 'Does using a VPN trigger the Discord new location check?',
      answer:
        'It can, because a VPN makes your connection appear to come from somewhere else. If you switch VPN servers often, turning on two-factor authentication is the cleaner fix, since it replaces the email check.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-discord-account', label: 'Recover a hacked Discord account' },
    { href: '/guides/enable-discord-2fa', label: 'Set up Discord 2FA' },
    { href: '/blog/discord-account-recovery-without-email', label: 'Discord recovery without email' },
    { href: '/guides/back-up-2fa-codes', label: 'Back up your 2FA codes' }
  ]
};
