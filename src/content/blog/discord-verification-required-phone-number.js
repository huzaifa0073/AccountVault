/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'discord-verification-required-phone-number',
  title: 'Discord says verification required? How the phone step works',
  excerpt:
    'Discord suddenly wants a phone number, or says yours is already in use. Here is why it happens, which numbers work, and the official fix for each error.',
  keyword: 'discord verification required phone number',
  date: '2026-12-15',
  tag: 'Guides',
  imageAlt: 'A Discord verification required screen next to a phone number field and a support ticket',
  body: [
    {
      type: 'p',
      text: 'You open Discord to answer one message and get a wall instead: "Verification Required", with a box asking for your phone number. Or worse, you type your number and Discord says it cannot be used. Now you cannot chat, cannot join that server, and the clock is ticking on whatever you were trying to do.'
    },
    {
      type: 'p',
      text: 'This guide covers why Discord asks for a phone, the rules your number has to pass, what each common error actually means, and the official routes when you are stuck. No tricks, no shady number services. Those break more accounts than they save.'
    },
    { type: 'h2', text: 'Why Discord is asking for your phone' },
    {
      type: 'p',
      text: 'There are two different places this comes from, and it helps to know which one you are looking at.'
    },
    { type: 'h3', text: 'The account-wide "Verification Required" screen' },
    {
      type: 'p',
      text: 'Discord calls this a safety measure. Sometimes its systems spot activity that looks like a spam bot and ask for more information before the account can keep going. Verifying by email or phone helps prove you are a real person and helps keep spammers out. The behavior Discord lists as possible triggers includes:'
    },
    {
      type: 'ul',
      items: [
        'Joining a lot of servers in a short period of time.',
        'Sending direct messages to many people who are not on your friends list.',
        'Posting faster than a person normally could.',
        'Using third-party clients or modifications of the Discord app.'
      ]
    },
    {
      type: 'p',
      text: 'Discord does not publish exactly what its systems score, so you may not be able to point to one thing you did. That is normal. The screen is not a ban, it is a checkpoint.'
    },
    { type: 'h3', text: 'A single server that requires a verified phone' },
    {
      type: 'p',
      text: 'Server owners pick a verification level. At the highest level, a member must have a verified phone number on their Discord account before they can talk in that server. If your account works everywhere else and only one server blocks you, this is what is going on. Discord is not flagging you, the server just has its strictest setting on.'
    },
    { type: 'h2', text: 'The rules your number has to pass' },
    {
      type: 'p',
      text: 'Most failed verifications come down to one of these. Discord Support spells them out:'
    },
    {
      type: 'ol',
      items: [
        'It has to be a mobile number. VoIP, burner and landline numbers cannot be used.',
        'It cannot already be on another Discord account. One phone number belongs to one account at a time.',
        'It has to be formatted correctly for your country, so pick the right country code before you type the digits.',
        'It may need a break. A number that was just removed from an account, or that had recent verification attempts, can sit in a timeout before it works again.'
      ]
    },
    {
      type: 'tip',
      text: 'Before you try again, open the account you think might already have your number and check User Settings, then My Account. Five seconds there saves hours of guessing.'
    },
    { type: 'h2', text: 'Fixing the common phone errors' },
    { type: 'h3', text: '"Unable to be associated with this account" or already in use' },
    {
      type: 'p',
      text: 'This means the number is already attached to a different Discord account. Very often it is your own: an old account from school, an alt you made for a bot, or an account you forgot existed. Discord says the fix is to remove the number from that other account first. If you are juggling alts, our guide on [running a Discord alt account](/blog/discord-alt-account-same-email) explains why each one needs its own details.'
    },
    {
      type: 'p',
      text: 'To remove a phone number from an account you can sign into:'
    },
    {
      type: 'ol',
      items: [
        'On desktop, open User Settings, go to the My Account tab, and choose Remove next to the phone number. Discord asks for your password to confirm.',
        'On mobile, open Account, tap the Phone field, and choose Remove Phone Number.',
        'Give it time. After a number is removed there is a waiting period before it can be added to another account, and Discord does not promise an exact time.',
        'Go back to the account that needs verifying and add the number there.'
      ]
    },
    {
      type: 'p',
      text: 'Do not know which account has it? Discord lets you type a phone number into the email field on the login screen. If the forgotten account had that number, this is often how people find it again, and a password reset by text message works when you sign in with a phone number. Our post on [Discord recovery without email](/blog/discord-account-recovery-without-email) walks through that route.'
    },
    { type: 'h3', text: 'The other account is not yours or you cannot get in' },
    {
      type: 'p',
      text: 'Discord Support can remove a number from an account, but only when the request comes from the email address tied to that account. If you no longer remember or own that email, Support will not tell you what it is and will not remove the number. At that point the honest answer is to verify with a different mobile number that you own.'
    },
    {
      type: 'p',
      text: 'If you think someone else took over an account with your number on it, treat it as a hacked account. Our [Discord hacked account recovery guide](/how-to-recover-a-hacked-discord-account) covers the steps in order.'
    },
    { type: 'h3', text: 'Invalid phone number' },
    {
      type: 'p',
      text: 'Check the country code first, then make sure you did not add an extra leading zero. If the format is right and Discord still rejects it, the number is probably a landline or VoIP line, which Discord does not accept. Some prepaid and app-based numbers fall into that group without people realizing.'
    },
    { type: 'h3', text: 'Recently used or timed out' },
    {
      type: 'p',
      text: 'Repeated verification attempts with the same number can trigger a timeout meant to stop abuse. Hammering the button only makes it worse. Stop, wait, and try again later, or use a different mobile number you own. Discord Support has said there is no exact time for when a timed-out number frees up.'
    },
    { type: 'h2', text: 'When to contact Discord Support' },
    {
      type: 'p',
      text: 'If none of the above fits, or you have questions about why your account got the Verification Required screen, Discord tells you to submit a ticket to its Support team through the help center contact form. Write it from the email on the account, include the exact error text, and say what you already tried. Keep expectations realistic: Support can explain and help with account issues, but they generally will not remove the phone requirement from a flagged account.'
    },
    {
      type: 'p',
      text: 'Do not buy or borrow verified numbers, and do not use sites that promise to verify Discord for you. Those numbers get reused across many accounts, which is exactly the pattern Discord blocks, and some of those services ask for your login. That is how a verification problem turns into a stolen account.'
    },
    { type: 'h2', text: 'Make the next one painless' },
    {
      type: 'p',
      text: 'Phone verification is one of those things you do once and forget. Then two years later you change carriers, find an old alt still holding your number, or cannot remember which email Support needs to hear from. The fix is boring: write it down. For every Discord account, save the login email, the phone number on it, whether 2FA is on, and your [backup codes](/guides/back-up-2fa-codes). If you have not turned on 2FA yet, here is [how to enable Discord 2FA](/guides/enable-discord-2fa).'
    },
    {
      type: 'p',
      text: 'LoginScout keeps each account as one card with the login, password, recovery email, 2FA backup codes and notes like "phone ending 42 is on this one", encrypted on your device. It is a [gaming password manager](/gaming-password-manager), so your main and your alts sit next to each other and you always know which number lives where.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'Discord asks for a phone when its systems see spam-like activity, or when a server uses its strictest level. Use a real mobile number that is not on another account. If it is, remove it there and wait. If you cannot, Support only acts on requests from that account\'s email. And next time, keep the details in one place: you can [start a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'Why is Discord making me verify my phone number?',
      answer:
        'Discord says the Verification Required screen is a safety measure when its systems detect activity that looks like spam, such as joining many servers quickly or messaging lots of non-friends. A single server can also require a verified phone if it uses the highest verification level.'
    },
    {
      question: 'Can I use the same phone number on two Discord accounts?',
      answer:
        'No. A phone number can only be on one Discord account at a time. To move it, remove it from the first account in User Settings, My Account, then wait out the short waiting period before adding it to the second.'
    },
    {
      question: 'Can I verify Discord with a VoIP or landline number?',
      answer:
        'No. Discord says VoIP, burner and landline numbers cannot be used for verification. You need a mobile number that you own.'
    },
    {
      question: 'Can Discord Support remove my number from an account I cannot access?',
      answer:
        'Only if the request comes from the email address on that account. If you do not know or own that email, Support will not reveal it or remove the number, so you would need to verify with a different mobile number.'
    },
    {
      question: 'How long until a removed number can be used again?',
      answer:
        'Discord says there is a waiting period after a number is removed or after repeated verification attempts, but it does not give an exact time. Wait, then try again rather than retrying over and over.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-discord-account', label: 'Recover a hacked Discord account' },
    { href: '/blog/discord-account-recovery-without-email', label: 'Discord recovery without email' },
    { href: '/blog/discord-alt-account-same-email', label: 'Discord alt account with the same email' },
    { href: '/guides/enable-discord-2fa', label: 'Enable Discord 2FA' }
  ]
};
