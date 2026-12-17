/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'ea-account-linked-to-steam-not-mine',
  title: 'Someone linked their EA account to my Steam account: what now',
  excerpt:
    'Your Steam account is linked to an EA account you do not recognize? Here is how to check it, secure Steam first, unlink it the official way and get help from EA.',
  keyword: 'someone linked their ea account to my steam account',
  date: '2026-12-17',
  tag: 'Security',
  imageAlt: 'A Steam account card connected to an unfamiliar EA account with a warning badge and an unlink checklist',
  body: [
    {
      type: 'p',
      text: 'You launch an EA game on Steam, and instead of your usual profile it loads an EA account you have never seen. Different EA ID, no progress, maybe an email that is not yours. It looks like someone linked their EA account to your Steam account. That is a bad feeling, but it is fixable, and the order you do things in matters more than how fast you do them.'
    },
    {
      type: 'p',
      text: 'This guide walks through it step by step: figure out what actually happened, lock down Steam, then deal with the EA link using the tools EA Help points to. Every EA and Steam detail below comes from their official help pages.'
    },
    { type: 'h2', text: 'Why a strange EA account can show up on your Steam' },
    {
      type: 'p',
      text: 'EA games on Steam run on an EA account, and EA ties your Steam account to one EA account so it knows whose progress and items to load. That link is made from inside a Steam session. So when an EA account you do not recognize is attached to your Steam, there are really only a few ways it got there:'
    },
    {
      type: 'ul',
      items: [
        'You made it yourself, years ago. Lots of players clicked through an EA sign-up the first time they launched an EA game on Steam and forgot all about it. Check old inboxes before you panic.',
        'Someone else used your PC or your logged-in Steam. A sibling, a roommate or a friend who launched an EA game on your machine could have created or linked their own EA account.',
        'Someone got into your Steam account. If neither of the above fits, treat it as a compromise. Another person was signed in to your Steam, and the EA link is just the part you noticed.'
      ]
    },
    {
      type: 'p',
      text: 'The third case is why Steam comes first. If someone can sign in to your Steam, unlinking EA fixes nothing. They can come back and do it again, or worse.'
    },
    { type: 'h2', text: 'Step 1: secure your Steam account first' },
    {
      type: 'p',
      text: 'Do this from a device you trust. If you recently ran a cheat, a "free skins" tool or a cracked game on your PC, assume that machine is the problem and use another one for now. Then work through these, which all come from Steam Support:'
    },
    {
      type: 'ol',
      items: [
        'Check your authorized devices and sign out everywhere. Steam\'s account security recommendations point to the Authorized Devices list and a Sign out everywhere option when something looks off.',
        'Deauthorize other devices from Manage Steam Guard. Steam says this removes access from all computers and devices, and each one then needs a Steam Guard code to sign in again.',
        'Change your Steam password. In the Steam client, open Settings, then Security, and select Change Password. Steam sends a verification email with a code, and the new password cannot be one you used before. Our [password generator](/password-generator) makes a strong one in your browser.',
        'Make sure Steam Guard is still on, ideally with the mobile authenticator. If you lost the phone that had it, see [what to do when you lose your Steam Guard authenticator](/lost-steam-guard-authenticator).',
        'Change the password on the email inbox tied to Steam. If someone has your email, they can reset Steam again whenever they want.'
      ]
    },
    {
      type: 'tip',
      text: 'If you think your Steam account is actively being stolen and you cannot secure it in time, Steam has a self-locking tool that protects the account from unauthorized actions while you sort it out. If you are already locked out, follow the steps in [how to recover a hacked Steam account](/how-to-recover-a-hacked-steam-account).'
    },
    { type: 'h2', text: 'Step 2: find out exactly which EA account is linked' },
    {
      type: 'p',
      text: 'EA has a Linked Accounts Tool on EA Help for exactly this. It shows which platform accounts are connected to an EA account and whether you can link or unlink them. The useful part: EA says you can sign in to it with your Steam account if you cannot get into your EA account or do not know which EA account is connected. So you do not need the stranger\'s login to see what is going on.'
    },
    {
      type: 'p',
      text: 'Write down what you see: the EA ID, which platforms are linked, and any status message. If it turns out to be an old EA account of yours, you are not dealing with a hack at all. Reset that account\'s password, turn on its 2FA, and decide whether you want to keep it.'
    },
    { type: 'h2', text: 'Step 3: unlink it the official way' },
    {
      type: 'p',
      text: 'EA describes two routes, depending on whether you can sign in to the EA account that holds the link.'
    },
    {
      type: 'ol',
      items: [
        'If you can sign in to that EA account (for example, it was your forgotten one): go to Connected Accounts in your EA account settings and select Unlink next to the Steam account.',
        'If you cannot sign in to it: launch an EA game on Steam, choose to use another account, and continue. EA says Steam players should select Unlink and Create New. Then sign in with the EA account you actually want linked, or make a new one.'
      ]
    },
    {
      type: 'p',
      text: 'Before you click anything, read the warnings, because EA is clear about them:'
    },
    {
      type: 'ul',
      items: [
        'Progress lives on the EA account, not on Steam. EA says that if you unlink your platform account from one EA account and link it to another, your game progress does not move with it.',
        'Items stay behind. EA says entitlements such as in-game rewards, points and items remain on the EA account your platform was first linked to.',
        'Switching is limited. To protect accounts, EA limits how often you can change which platform account is linked to an EA account, so do not experiment. Check the Linked Accounts Tool first and make one clean switch.',
        'A banned or compromised EA account cannot be unlinked. EA says the Linked Accounts Tool will show your options in that case.'
      ]
    },
    {
      type: 'p',
      text: 'If the tool says you are blocked from unlinking or linking, EA says it lets you request a policy exception from there. That is the right move for a link you never made, so explain clearly that you do not recognize the EA account.'
    },
    { type: 'h2', text: 'Step 4: when to contact EA Help' },
    {
      type: 'p',
      text: 'Go to an EA advisor through EA Help when the tool cannot fix it for you. That usually means the unlink is blocked, the linked EA account is flagged as compromised, or your own EA account was the one that got taken over. If your real EA account was hacked too, follow [how to recover a hacked EA account](/how-to-recover-a-hacked-ea-account), and if the attacker changed its email, see [EA account hacked and the email changed](/blog/ea-account-hacked-email-changed).'
    },
    {
      type: 'p',
      text: 'Advisors need to confirm you own the accounts, so have this ready:'
    },
    {
      type: 'ul',
      items: [
        'Your Steam account name and the EA ID you expected to see.',
        'The EA ID that is wrongly linked, from the Linked Accounts Tool.',
        'The email address you used for your own EA account.',
        'Any EA purchase invoice numbers or product codes you have.'
      ]
    },
    {
      type: 'p',
      text: 'If you ended up with several EA accounts that each have games on them, EA says advisors may be able to help combine them. You need access to both accounts, and EA notes that not everything transfers, game progress included.'
    },
    {
      type: 'p',
      text: 'One warning while you wait. People who post "help, my account got linked" in forums and Discord servers get DMs from fake "EA support" offering a fix. EA says it never asks for your password, verification codes or login details by email, social media, forum messages or console messaging. Anyone who asks is not EA.'
    },
    { type: 'h2', text: 'Stop it from happening again' },
    {
      type: 'p',
      text: 'Most of this mess comes from one gap: nobody remembers which EA account belongs to which Steam account, which email it uses, or where the backup codes are. Fill that gap now.'
    },
    {
      type: 'ul',
      items: [
        'Use a unique password for Steam, for your EA account and for the email behind both. Never reuse one across them.',
        'Keep Steam Guard and EA two-factor authentication on, and save your backup and recovery codes somewhere that is not your phone.',
        'Write down which EA ID is linked to your Steam, PlayStation or Xbox account. Next time something looks off, you will know in seconds.',
        'Do not stay signed in to Steam on shared PCs, and sign out everywhere after you use a friend\'s machine.'
      ]
    },
    {
      type: 'p',
      text: 'LoginScout keeps that in one place. Each account gets a card with the login, password, recovery email, 2FA details and notes, encrypted on your device. Your Steam card can note the linked EA ID, and your EA card can hold its backup codes, so the answers to every support question are already written down. It works as a [gaming password manager](/gaming-password-manager) for every launcher you use.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'An EA account you do not recognize on your Steam is either an old one you forgot, someone using your PC, or someone inside your Steam account. Secure Steam first: sign out everywhere, change the password and keep Steam Guard on. Then check the link with EA\'s Linked Accounts Tool, unlink it from your EA settings or from inside an EA game on Steam, and contact EA Help if it is blocked. Remember that progress and items stay on the original EA account. Then write down which accounts belong together. You can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'How do I see which EA account is linked to my Steam account?',
      answer:
        'Use the Linked Accounts Tool on EA Help. EA says you can sign in to it with your Steam account if you do not know which EA account is connected, and it shows the linked accounts and whether you can unlink them.'
    },
    {
      question: 'Can I unlink an EA account from Steam without its password?',
      answer:
        'EA describes a route for that. Launch an EA game on Steam, choose to use another account, select Unlink and Create New, then sign in with the EA account you want. If the unlink is blocked, the Linked Accounts Tool lets you request an exception.'
    },
    {
      question: 'Will I lose my progress if I unlink my EA account from Steam?',
      answer:
        'Progress belongs to the EA account, not the Steam account. EA says progress does not move when you link Steam to a different EA account, and entitlements like items and points stay on the EA account Steam was first linked to.'
    },
    {
      question: 'Does an unknown EA link mean my Steam account was hacked?',
      answer:
        'Not always. It can be an EA account you made years ago or one someone created on your PC. If neither fits, treat it as a compromise and secure Steam first by signing out everywhere and changing your password.'
    },
    {
      question: 'Why can\'t I unlink my Steam account from EA?',
      answer:
        'EA limits how often you can switch linked platform accounts, and it does not allow unlinking from a banned or compromised EA account. The Linked Accounts Tool shows your options, including requesting a policy exception.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-ea-account', label: 'Recover a hacked EA account' },
    { href: '/how-to-recover-a-hacked-steam-account', label: 'Recover a hacked Steam account' },
    { href: '/blog/ea-app-cant-log-in', label: 'EA app can\'t log in' },
    { href: '/lost-steam-guard-authenticator', label: 'Lost Steam Guard authenticator' }
  ]
};
