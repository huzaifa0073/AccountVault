/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'steam-suspicious-content-alert',
  title: 'Steam suspicious content alert: what it means and what to do',
  excerpt:
    'Steam says something you posted or upvoted looks malicious, and you have no idea what. Here is what the alert means and how to secure the account first.',
  keyword: 'steam suspicious content alert',
  date: '2026-11-27',
  tag: 'Security',
  imageAlt: 'A Steam account alert card next to a checklist for securing the account',
  body: [
    {
      type: 'p',
      text: 'You open Steam and there is a suspicious content alert on your account. It says something you posted or upvoted was flagged as malicious, and you are pretty sure you did nothing all week except play. That gap between "what Steam saw" and "what you did" is the whole story here, and it usually points to one thing: someone else has been using your account.'
    },
    {
      type: 'p',
      text: 'This guide covers what the alert actually means according to Steam Support, how to tell a real alert from a fake one, and the order to fix things in so you do not get locked a second time.'
    },
    { type: 'h2', text: 'What the suspicious content alert means' },
    {
      type: 'p',
      text: 'Steam Support has a page for this called the Suspicious Content Lock. In plain terms, Steam classified something your account posted or upvoted as suspicious. Steam counts links, messages and other content used for account theft, scams, phishing and other malicious or illegal activity as suspicious content.'
    },
    {
      type: 'p',
      text: 'The alert should point to the specific content that was flagged. That detail matters, because it tells you which of two situations you are in.'
    },
    {
      type: 'ul',
      items: [
        'You do not recognize the content. Steam Support says this means someone with access to your account posted or upvoted it. Treat it as a compromised account.',
        'You did post it, maybe a link you thought was fine. Then it is a conduct question, and Steam points you to its Online Conduct Agreement and Community Rules before you contact Support.'
      ]
    },
    {
      type: 'p',
      text: 'Separately, when Steam suspects a community item contains something malicious, it temporarily hides the links attached to that content and reviews it automatically to confirm whether it is malicious. So a hidden link on its own is not a lock. The account alert is the bigger deal.'
    },
    { type: 'h2', text: 'First, make sure the alert is real' },
    {
      type: 'p',
      text: 'Scammers love fake versions of this exact message, because "your account is flagged" gets people to panic and click. Steam Support is very clear on a few points:'
    },
    {
      type: 'ul',
      items: [
        'Valve employees never contact you about your account through any chat system, including Steam Chat and Discord.',
        'Any alert telling you to talk to an agent on Steam Chat, Discord, email or anywhere other than help.steampowered.com is fake.',
        'Steam Support will never ask for your password or your mobile authenticator code.',
        'Any claim that you were reported by mistake or "accidentally" flagged for fraud is a scam.'
      ]
    },
    {
      type: 'p',
      text: 'The safe check is simple. Do not click anything in a message. Open the Steam client or type help.steampowered.com into your browser yourself, sign in, and look for the alert there. If there is nothing on your account, the message was a scam and you can ignore it. If a "Steam admin" added you on Discord about this, that is the scam. We cover that pattern in our guide to [recovering a hacked Steam account](/how-to-recover-a-hacked-steam-account).'
    },
    { type: 'h2', text: 'If you did not post it: secure everything, in this order' },
    {
      type: 'p',
      text: 'Steam Support says that if you did not post or upvote the content, you need to secure your Steam account, the email address tied to it and your computer, then contact Support to recover the account and remove the lock. Here is how that looks step by step.'
    },
    {
      type: 'ol',
      items: [
        'Scan your PC for malware before anything else. If a stealer is still running, a new password gets stolen just as fast as the old one. Steam lists a malware scan as one of the first steps.',
        'Secure your email. Steam notes that accounts are commonly compromised after the linked email gets compromised. Change that email password, make it different from your Steam password, and turn on two-step verification for the email account.',
        'Change your Steam password to something new and unique. Our [password generator](/password-generator) makes one in your browser.',
        'Check your authorized devices on Steam. If anything looks odd, use Sign out everywhere so any session the attacker has gets kicked.',
        'Turn on the Steam Guard Mobile Authenticator if you have not already. Steam calls it the best level of account security because logins need a device you physically have. Save the recovery code it gives you.',
        'Contact Steam Support through help.steampowered.com to have the lock reviewed. Use the flow linked from the alert itself so your ticket lands in the right place.'
      ]
    },
    {
      type: 'tip',
      text: 'Do the malware scan and the email password change before you touch the Steam password. Fixing Steam first while the email or PC is still compromised is the classic way people get hit twice in one week.'
    },
    {
      type: 'p',
      text: 'If the attacker went further than posting, for example changing your email or phone, the lock is the smaller problem. Switch to the full recovery process. If you already had the authenticator on and still got hijacked, read [Steam account hacked with mobile authenticator](/blog/steam-account-hacked-with-mobile-authenticator) for how that happens.'
    },
    { type: 'h2', text: 'If you did post it' },
    {
      type: 'p',
      text: 'Maybe you shared a link in a group chat or upvoted a review with a link in it, and it turned out to be bad. Steam says to review the Online Conduct Agreement and the Community Rules, and then contact Support if you think the flag was a mistake and want to talk about getting access back.'
    },
    {
      type: 'p',
      text: 'Be honest in the ticket. Explain what you posted and why. Do not ask other people to "report" or "vote" for you, and ignore anyone offering to get the lock lifted faster for a fee. Steam Support is the only place that can remove it.'
    },
    {
      type: 'p',
      text: 'One warning worth taking seriously: Steam says an account that keeps posting malicious content may be permanently banned from Steam Community features. If the account was compromised and you never secured it, the attacker can keep posting and that history lands on you. That is another reason to lock things down right away.'
    },
    { type: 'h2', text: 'How accounts end up posting scam links' },
    {
      type: 'p',
      text: 'Almost every case of "my account posted a link I never sent" comes down to the attacker getting a working login. The usual routes, based on Steam\'s own scam warnings, look like this:'
    },
    {
      type: 'ul',
      items: [
        'A fake login page. Someone sends a link to a "tournament vote", a gift or a trade site, and the page asks you to sign in with Steam. Steam warns against typing your username, password or authenticator code into any site Valve does not run.',
        'A fake Valve or Steam Support contact on Discord or Steam Chat who walks you through "security steps".',
        'A reused password. If your Steam password matches one from a site that got breached, attackers can simply try it.',
        'Malware on the PC that grabs logins and sessions.'
      ]
    },
    {
      type: 'p',
      text: 'Once in, compromised accounts get used to spread the same scam to your friends list, which is exactly the kind of content Steam flags. If your friends got weird links from you, tell them it was not you so they do not click.'
    },
    { type: 'h2', text: 'Keep your Steam recovery details ready' },
    {
      type: 'p',
      text: 'The players who get through this quickly are the ones who can answer Support without digging. Know your exact Steam account name (not your profile name), the email on file, whether you use the mobile authenticator, and where your Steam Guard recovery code lives. If you lose the phone with the authenticator, our [lost Steam Guard authenticator](/lost-steam-guard-authenticator) guide explains the next steps.'
    },
    {
      type: 'p',
      text: 'This is the kind of stuff LoginScout is built to hold. Each account gets a card with the login, password, recovery email, 2FA backup codes and notes, encrypted on your device, so it is findable on the day you need it. It works as a [gaming password manager](/gaming-password-manager) for Steam, Epic, Riot, Discord and the rest.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'A suspicious content alert means Steam flagged something your account posted or upvoted. Confirm the alert inside Steam, never through a chat message. If you did not post it, clean your PC, secure your email, change your Steam password, sign out everywhere and contact Steam Support. Then save your recovery details somewhere safe. You can [create a free vault](/signup) for up to five accounts and keep your Steam login and recovery code in one place.'
    }
  ],
  faqs: [
    {
      question: 'Why did Steam flag content I never posted?',
      answer:
        'Steam Support says that if you did not post or upvote the flagged content, someone with access to your account did. Treat it as a compromised account and secure your PC, email and Steam login before contacting Support.'
    },
    {
      question: 'Is a Steam account alert on Discord real?',
      answer:
        'No. Valve employees never contact you about your account through Steam Chat, Discord or any other chat system. Check for alerts by signing in to Steam or help.steampowered.com yourself.'
    },
    {
      question: 'How do I remove the suspicious content lock on Steam?',
      answer:
        'Secure your account first, then contact Steam Support through help.steampowered.com, ideally from the link in the alert. Support reviews the case and is the only place that can remove the lock.'
    },
    {
      question: 'Can a suspicious content alert lead to a ban?',
      answer:
        'Steam says an account that keeps posting malicious content may be permanently banned from Steam Community features. Securing a compromised account quickly stops an attacker from adding to that record.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-steam-account', label: 'Recover a hacked Steam account' },
    { href: '/blog/steam-account-hacked-with-mobile-authenticator', label: 'Steam hacked with mobile authenticator' },
    { href: '/lost-steam-guard-authenticator', label: 'Lost Steam Guard authenticator' },
    { href: '/password-generator', label: 'Password generator' }
  ]
};
