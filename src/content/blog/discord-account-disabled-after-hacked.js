/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'discord-account-disabled-after-hacked',
  title: 'Discord account disabled after being hacked? What to do next',
  excerpt:
    'Someone hijacked your Discord, spammed your friends, and now the account is disabled. Here is the official route back, step by step, and what to avoid.',
  keyword: 'discord account disabled after being hacked',
  date: '2026-11-28',
  tag: 'Security',
  imageAlt: 'A disabled Discord account notice next to a checklist for recovery and appeal',
  body: [
    {
      type: 'p',
      text: 'Getting hacked is bad. Getting your Discord account disabled after being hacked feels worse, because now it looks like you did the thing. Someone grabbed your login, blasted scam links to every friend and server, maybe bought Nitro on your card, and Discord shut the account down. You open the app and get locked out of your own name.'
    },
    {
      type: 'p',
      text: 'The good news is that Discord has separate routes for hacked accounts and for actions taken against an account, and you can use both. The bad news is that panicking (spamming tickets, disputing charges with your bank, trusting a "Discord staff" DM) can make it slower or permanent. Here is how to do it in the right order.'
    },
    { type: 'h2', text: 'Why a hacked account ends up disabled' },
    {
      type: 'p',
      text: 'From Discord\'s side, a hijacked account looks like an account breaking the rules. The person who took it usually uses it straight away, because a trusted account with real friends is worth more to a scammer than a fresh one.'
    },
    {
      type: 'ul',
      items: [
        'Spam and scam links. Hijacked accounts are often used to send "free Nitro" or "try my game" links to everyone on the friends list. That activity can earn violations on your account.',
        'Purchases you did not make. Discord\'s billing help says an Early Fraud Warning from a bank or card issuer can happen when an account may have been compromised and someone else made purchases. For high risk cases, Discord says the account is suspended pending further investigation.',
        'Server raids or content that breaks the rules. Anything the attacker posts is tied to your account, not theirs.'
      ]
    },
    {
      type: 'p',
      text: 'So "disabled" usually means one of two things: Discord took an action because of what was done on the account, or a payment problem triggered a suspension. Knowing which one you have decides where you go next.'
    },
    { type: 'h2', text: 'Step 1: Work out what kind of block it is' },
    {
      type: 'p',
      text: 'Before you file anything, figure out what you are dealing with. Check the email inbox tied to the account (and its spam folder) for messages from Discord about the account, a suspension, or an email change.'
    },
    {
      type: 'ol',
      items: [
        'Try to sign in. Discord\'s warning system page says suspended users can still log in to see their violations and how long the suspension lasts. If you get in, go to User Settings, then My Account, then Standing, and read exactly what is listed.',
        'Look for an email titled "Discord Email Address changed". Discord\'s hacked account article says that notice includes a link that can temporarily revert the email change. If the attacker swapped your email, this is the fastest fix you have, so use it before anything else.',
        'Look for a billing or suspension email. If the block came from unauthorized charges or a fraud warning, the email explains the suspension and gives appeal instructions. Do not sit on it. The deadlines for payment related suspensions are short, as covered below.'
      ]
    },
    {
      type: 'tip',
      text: 'Check the "Discord Email Address changed" email first. Reverting the email change gives you back control of password resets, and every other step gets easier after that.'
    },
    { type: 'h2', text: 'Step 2: Report the account as hacked' },
    {
      type: 'p',
      text: 'Discord\'s official hacked account route is a ticket through its support form at dis.gd/hackedaccount. Their guide says to choose "Hacked Account" from the dropdown and give the original details so they can match you to the account.'
    },
    {
      type: 'ol',
      items: [
        'Open the support form and choose Hacked Account.',
        'Enter the original username and the original email on the account, not the ones the attacker set.',
        'Add your User ID if you have it. If you ever turned on Developer Mode, you may have copied it somewhere. Old screenshots, bot logs or a friend\'s DMs sometimes show it too.',
        'Explain plainly what happened and when: when you lost access, what changed, and that the spam, posts or purchases were not you.',
        'Send it once. Discord says it aims to resolve requests within 72 hours, though some cases take longer, and asks for only one support ticket per issue because duplicates slow things down.'
      ]
    },
    {
      type: 'p',
      text: 'If you need the full recovery checklist for a hijacked Discord, including what to do when the attacker turned on their own 2FA, our guide on [how to recover a hacked Discord account](/how-to-recover-a-hacked-discord-account) walks through it.'
    },
    { type: 'h2', text: 'Step 3: Appeal the violation itself' },
    {
      type: 'p',
      text: 'Getting control back and getting the account unrestricted can be two different jobs. If you can sign in and see violations on the Standing page, appeal those directly.'
    },
    {
      type: 'ol',
      items: [
        'Go to User Settings, then My Account, then Standing.',
        'Select the violation the attacker caused.',
        'Press "Let us know" and explain that the account was compromised at the time, and that you have since secured it.'
      ]
    },
    {
      type: 'p',
      text: 'Two details from Discord\'s own pages are worth knowing. Appeals are per violation, so you cannot appeal your standing as a whole. Appeal each violation the attacker caused. And if other violations are still active, Discord notes you may not get full access back even after one is removed. Its warning system page also says most violations expire after 90 days.'
    },
    { type: 'h2', text: 'If the block came from charges you did not make' },
    {
      type: 'p',
      text: 'This is the part where people lose accounts for good, so slow down. If the attacker bought Nitro or anything else on your card, your first instinct is to call the bank. Discord\'s billing guidance says to bring billing and refund problems to Discord\'s support team first, because disputing a Discord charge with your bank can itself lead to a suspension pending investigation.'
    },
    {
      type: 'ul',
      items: [
        'Unauthorized transactions suspension: Discord\'s FAQ says you can appeal within 48 hours of the suspension notice, through dis.gd/request, choosing Appeals & Age Update Requests and then the option for an action taken on your account.',
        'Evidence: the FAQ asks for a billing statement screenshot or a photo of the card used on Discord, with every digit hidden except the last four.',
        'Not your card? If a parent or someone else owns the payment method, Discord says that person has to withdraw all open fraud reports within the same 48 hour window to restore access.',
        'Fraudulent charge violation: Discord states that if an account is found in violation of its Terms because of a fraudulent charge, the suspension is permanent and not eligible for appeal. That is why the 48 hour window matters so much.'
      ]
    },
    {
      type: 'p',
      text: 'When you report the charges, Discord\'s billing guide asks for the transaction date, the amount, the payment method and a payment identifier, plus screenshots. Gather them before you write the ticket.'
    },
    { type: 'h2', text: 'What not to do while you wait' },
    {
      type: 'ul',
      items: [
        'Do not trust anyone who DMs you offering to help. Discord says its staff will never contact users through the Discord app for support matters. A "Discord employee" or "Trust & Safety agent" in your DMs is a scammer, often the same crew that took the account.',
        'Do not pay a "recovery service" or give anyone your password, email login or 2FA codes.',
        'Do not file ten tickets. One clear ticket with all the details beats a pile of duplicates.',
        'Do not make a new account to dodge the restriction. Wait for the result, and if you start fresh later, do it cleanly rather than to get around an action on your old account.',
        'Do not ignore your email account. If the attacker got into your inbox too, secure that first. Otherwise they can take Discord back the moment you recover it.'
      ]
    },
    { type: 'h2', text: 'Once you are back in, lock it down' },
    {
      type: 'p',
      text: 'Most hijacked Discord accounts are taken through a stolen token, a fake login page or a "try my game" file, not a guessed password. Discord\'s hacked account guidance gives a short list, and it is worth doing all of it the same day.'
    },
    {
      type: 'ol',
      items: [
        'Reset your password to a new, unique one. Our free [password generator](/password-generator) makes one in your browser.',
        'Turn on multi factor authentication with an authenticator app. Our walkthrough on how to [enable Discord 2FA](/guides/enable-discord-2fa) covers it.',
        'Save the backup codes Discord gives you somewhere you will actually find them. See [how to back up 2FA codes](/guides/back-up-2fa-codes).',
        'Open User Settings, then Authorized Apps, and press Deauthorize on anything you do not recognize.',
        'Change the password on your email account too, and turn on 2FA there.',
        'Run a malware scan if you downloaded or ran anything someone sent you.'
      ]
    },
    {
      type: 'p',
      text: 'If you want to understand how attackers get past 2FA in the first place, read [why Discord accounts get hacked even with 2FA enabled](/blog/discord-account-hacked-with-2fa-enabled).'
    },
    { type: 'h2', text: 'Keep the proof you will need next time' },
    {
      type: 'p',
      text: 'Notice how much of this depends on details people never write down: the original email, the User ID, which phone has the authenticator, where the backup codes went. On a calm day, save them. LoginScout keeps each account as one card with the login, password, recovery email, 2FA backup codes and notes, encrypted on your device. It is a [gaming password manager](/gaming-password-manager), so your Discord, Steam and Epic details sit next to each other instead of in five different notes apps.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'Check your email for the "Discord Email Address changed" revert link. File one Hacked Account ticket with your original username, email and User ID. Appeal each violation from the Standing page. If charges caused the suspension, appeal within 48 hours and do not dispute with your bank first. Ignore anyone in your DMs claiming to be staff. Then lock everything down and write the recovery details somewhere safe. You can [create a free vault](/signup) for up to five accounts and keep all of it in one place.'
    }
  ],
  faqs: [
    {
      question: 'Can I get my Discord account back if it was disabled after being hacked?',
      answer:
        'Often, yes, but it depends on why it was disabled. Report the compromise through Discord\'s Hacked Account form and appeal the specific violations from the Standing page. Suspensions from fraudulent charge violations are a separate case that Discord says cannot be appealed.'
    },
    {
      question: 'How long does Discord take to respond to a hacked account ticket?',
      answer:
        'Discord says it aims to resolve requests within 72 hours, but some cases take longer. Send only one ticket per issue, because duplicates can slow down the response.'
    },
    {
      question: 'Where do I appeal a Discord violation?',
      answer:
        'In the Discord app, go to User Settings, My Account, then Standing. Select the violation and press "Let us know". Appeals are per violation, so appeal each one the attacker caused.'
    },
    {
      question: 'Should I dispute the hacker\'s Discord purchases with my bank?',
      answer:
        'Contact Discord support first. Discord warns that disputing a Discord charge with your bank can lead to the account being suspended pending investigation. Report the charges with the date, amount, payment method and screenshots.'
    },
    {
      question: 'Is a Discord staff member messaging me about my disabled account real?',
      answer:
        'No. Discord says its staff never contact users through the Discord app for support matters. Treat any DM like that as a scam and do not share your login, email or codes.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-discord-account', label: 'Recover a hacked Discord account' },
    { href: '/blog/discord-account-hacked-with-2fa-enabled', label: 'Discord hacked with 2FA enabled' },
    { href: '/guides/enable-discord-2fa', label: 'Enable Discord 2FA' },
    { href: '/blog/discord-lost-2fa-and-backup-codes', label: 'Lost Discord 2FA and backup codes' }
  ]
};
