/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'steam-account-locked-out',
  title: 'Steam account locked out? Find your lock and the way back in',
  excerpt:
    'Locked out of Steam? A login cooldown, a Steam Support lock and a stolen account all look alike. Match yours and follow the official fix, in the right order.',
  keyword: 'steam account locked out',
  date: '2026-10-31',
  tag: 'Security',
  imageAlt: 'A Steam sign-in screen with an error message next to a checklist of lockout types',
  body: [
    {
      type: 'p',
      text: 'Your Steam account is locked out and the sale ends tonight. Before you hammer the sign-in button again, stop. "Locked out" on Steam can mean four very different things, from a short cooldown that fixes itself to a lock Steam put on purpose because it thinks someone else got in. Each one has a different fix, and the wrong move can make a short wait much longer.'
    },
    {
      type: 'p',
      text: 'This guide helps you work out which lock you have, then gives you the official way back in for each, based on what Steam Support says. Where Steam does not publish a detail, like an exact wait time, we say so instead of guessing.'
    },
    { type: 'h2', text: 'Step one: read the exact message' },
    {
      type: 'p',
      text: 'Do not click anything yet. Read the full message on your screen, and screenshot it if you can. It almost always tells you which of these you are dealing with:'
    },
    {
      type: 'ul',
      items: [
        'A login cooldown: Steam says there have been too many login failures from your network in a short time, and asks you to wait and try again later.',
        'A Steam Guard problem: your password works, but you cannot get or enter the code.',
        'A lock on the account: Steam Support or the account owner locked it, and you see an unlock flow or a Suspicious Content alert.',
        'A takeover: your password, email or phone was changed and you did not do it.',
        'Not a lock at all: the Steam client cannot reach Steam because of maintenance or a network problem.'
      ]
    },
    {
      type: 'tip',
      text: 'Before you try anything else, write down the exact wording of the error. Support asks what you saw, and it is the quickest way to tell a cooldown from a real lock.'
    },
    { type: 'h2', text: 'Too many login failures: wait, and stop retrying' },
    {
      type: 'p',
      text: 'This is the most common lockout and the least scary. Steam shows it after a run of failed sign-ins, and the message itself tells you two useful things. First, the fix is to wait. Second, it is about your network, not just your account. That means other failed sign-ins on the same connection can count too, which is why it sometimes shows up on a shared home or school network when you barely tried.'
    },
    {
      type: 'p',
      text: 'Steam does not publish how long the wait is, so do not trust anyone who gives you an exact number. What helps:'
    },
    {
      type: 'ol',
      items: [
        'Stop trying to sign in, on every device and in the browser. More failed attempts during the wait work against you.',
        'Find the right password while you wait. If you really do not know it, plan to reset it instead of guessing.',
        'When you come back, make one careful attempt with the right account name and password. Remember that Steam signs you in with your account name, not the display name your friends see.',
        'If you still cannot remember the password, use the "Help, I can\'t sign in" option on Steam Support and reset it through your email.'
      ]
    },
    {
      type: 'p',
      text: 'If you are sure the password is right and the message keeps coming back, it is worth checking whether someone else is trying to get into your account. Change your email password first, then your Steam password, as described in the takeover section below.'
    },
    { type: 'h2', text: 'Steam Guard is the thing locking you out' },
    {
      type: 'p',
      text: 'Plenty of people say "locked out" when the password is fine and the real blocker is Steam Guard. Steam Guard email codes go to the last email address registered on your Steam account, so an old inbox you forgot about is a common cause. Check spam, and make sure you are looking in the right inbox.'
    },
    {
      type: 'p',
      text: 'If the code never shows up, our walkthrough on [Steam Guard not sending a code](/blog/steam-guard-not-sending-code) goes through every check in order. If the codes come from the Steam Mobile app and that phone is lost, broken or reset, read [what to do after a lost Steam Guard authenticator](/lost-steam-guard-authenticator) before you contact support.'
    },
    { type: 'h2', text: 'Your account was locked on purpose' },
    {
      type: 'p',
      text: 'Sometimes the lock is not an accident. Steam can lock an account to protect it, and the account owner can lock it too after a hijack. These look scary, but they exist to stop a thief from doing more damage.'
    },
    { type: 'h3', text: 'Suspicious Content lock' },
    {
      type: 'p',
      text: 'If you got a Suspicious Content alert, Steam Support classified something your account posted or upvoted as suspicious, like a phishing or scam link. If you do not recognize that content, Steam says it is likely someone else had access to your account. The alert should point to the content that was flagged.'
    },
    {
      type: 'p',
      text: 'Steam asks you to secure things before you contact support:'
    },
    {
      type: 'ol',
      items: [
        'Scan your computer for malware. Steam warns that viruses, key loggers and spyware can steal your account name and password.',
        'Secure the email account linked to Steam with a new, unique password.',
        'Read Steam\'s Account Security Recommendations.',
        'Contact Steam Support to recover the account and remove the lock.'
      ]
    },
    {
      type: 'p',
      text: 'Do not skip the malware scan. Steam notes that an account which keeps posting malicious content can be permanently banned from Steam Community features. If you really did post the content yourself and think Steam got it wrong, contact Steam Support and explain.'
    },
    { type: 'h3', text: 'Locked with an unlock code' },
    {
      type: 'p',
      text: 'Steam also has an unlock flow that uses an unlock code sent to your email. You sign in to Steam Support and enter the code. Before you unlock, Steam asks you to confirm you have secured your email account, your computer and your Steam account. Take that seriously. Unlocking an account while the thief still has your email or a keylogger on your PC just hands it back to them.'
    },
    { type: 'h2', text: 'Someone took over the account' },
    {
      type: 'p',
      text: 'If your password, email or phone changed without you, this is a hijack, not a lockout. Steam says accounts are commonly compromised after the linked email is compromised, so the order matters:'
    },
    {
      type: 'ol',
      items: [
        'Clean up your computer first, with a full malware scan.',
        'Change the password on your email account and turn on its two-factor sign-in.',
        'Recover your Steam account by changing your Steam password through Steam Support.',
        'If the email on the Steam account was changed and you cannot get the reset, contact Steam Support with proof that the account is yours.'
      ]
    },
    {
      type: 'p',
      text: 'Our full guide on [how to recover a hacked Steam account](/how-to-recover-a-hacked-steam-account) walks through this in more detail. If the thief swapped the email and you have nothing left to reset with, read [how to recover a Steam account without email](/blog/recover-steam-account-without-email) for the kind of proof Steam Support asks for.'
    },
    {
      type: 'p',
      text: 'One rule while you are stressed: Steam Support representatives will never ask for your password. Anyone in a DM or email who offers to unlock your account in exchange for your login is a scammer, not Steam.'
    },
    { type: 'h2', text: 'When it is not a lock at all' },
    {
      type: 'p',
      text: 'If sign-in fails in the Steam client but works in a browser, the account may be fine. Steam Support notes that the client reaches your account differently than a browser does. Steam maintenance, a local network issue or a problem with your internet provider can all stop it from signing in. Other programs on your PC can interfere too. In that case, waiting a few hours and trying again can be enough, and Steam\'s network connectivity troubleshooting page is the next stop.'
    },
    { type: 'h2', text: 'How to avoid the next lockout' },
    {
      type: 'p',
      text: 'Almost every lockout above gets worse because something is missing on the bad day: the exact account name, the password, the email that Steam Guard uses, or the recovery code for the mobile app. Fix that while you still have access.'
    },
    {
      type: 'ul',
      items: [
        'Save your exact Steam account name, not your display name.',
        'Use a unique password you have never used anywhere else. Our free [password generator](/password-generator) makes one in your browser.',
        'Note which email is on the account, and keep that inbox secured.',
        'If you use the Steam Mobile authenticator, save the recovery code somewhere you can reach without that phone.',
        'Add a short note with when you made the account and anything support might ask about, like your first purchase.'
      ]
    },
    {
      type: 'p',
      text: 'That is exactly what LoginScout is for. It is a [gaming password manager](/gaming-password-manager) where each account keeps its login, password, recovery email, 2FA codes and notes together, encrypted on your device. Next time Steam locks you out, you have everything you need in one place instead of digging through old inboxes.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'Read the exact message first. A login failure cooldown means wait and stop retrying. A Steam Guard problem means check the right inbox or the authenticator. A Suspicious Content lock or unlock code means secure your PC and email first, then deal with Steam Support. A takeover means email first, then Steam. And so this never costs you an evening again, you can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'How long does a Steam login lockout last?',
      answer:
        'Steam does not publish an exact time for the too many login failures message. It asks you to wait and try again later. Stop signing in on every device while you wait, and come back with the right password for one careful attempt.'
    },
    {
      question: 'Why does Steam say too many login failures when I only tried once?',
      answer:
        'The message is about failures from your network, not only your own attempts. On a shared connection, other sign-ins can count. If you keep seeing it, also make sure nobody else is trying to get into your account.'
    },
    {
      question: 'What is a Steam Suspicious Content lock?',
      answer:
        'It means Steam Support classified something your account posted or upvoted, such as a scam or phishing link, as suspicious. Steam asks you to scan your PC for malware and secure your email before you contact Steam Support to remove the lock.'
    },
    {
      question: 'Will Steam Support ask for my password to unlock my account?',
      answer:
        'No. Steam says its support representatives will never ask for your password. Anyone who asks for it to unlock your account is trying to steal it.'
    },
    {
      question: 'Can I contact Steam Support if I cannot sign in?',
      answer:
        'Yes. The Steam Support site has a "Help, I can\'t sign in" path for forgotten passwords, stolen accounts and missing Steam Guard codes, so you can start there without being signed in.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-steam-account', label: 'Recover a hacked Steam account' },
    { href: '/lost-steam-guard-authenticator', label: 'Lost Steam Guard authenticator' },
    { href: '/blog/steam-guard-not-sending-code', label: 'Steam Guard not sending a code' },
    { href: '/blog/recover-steam-account-without-email', label: 'Recover a Steam account without email' }
  ]
};
