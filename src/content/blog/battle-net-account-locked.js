/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'battle-net-account-locked',
  title: 'Battle.net account locked? How to get back in safely',
  excerpt:
    'Locked out of Battle.net after a security check? Here is why Blizzard locks accounts, the official ways to unlock yours, and how to stop it happening again.',
  keyword: 'battle.net account locked',
  date: '2026-11-26',
  tag: 'Security',
  imageAlt: 'A locked Battle.net account card next to a phone showing an unlock code',
  body: [
    {
      type: 'p',
      text: 'You come back to Overwatch or Diablo after a few months, type your password, and Battle.net says the account is locked. No warning, no ban message, just a wall. A Battle.net account locked like this is usually not a punishment. It is Blizzard running a security check because something about the login looked off, and there are only a few official ways out.'
    },
    {
      type: 'p',
      text: 'This guide covers why the lock happens, the unlock routes Blizzard Support describes, what to do if you think someone else really did get in, and the small setup that makes the next lock a 30 second fix instead of a support ticket.'
    },
    { type: 'h2', text: 'Why Blizzard locks a Battle.net account' },
    {
      type: 'p',
      text: 'Blizzard says it may run a security check on an account when it sees an unusual or suspicious login. It also lists a quieter trigger: a change in access. That covers things like a long gap since your last login, or signing in from a location the account has not seen before.'
    },
    {
      type: 'ul',
      items: [
        'Coming back after a long break. Plenty of players hit this when a new season or expansion pulls them back.',
        'Logging in from somewhere new, like a friend\'s house, a new country or a different network.',
        'Someone else trying your password. If your password leaked from another site, a stranger testing it can trip the check even if they never got past it.',
        'A real compromise, where someone did sign in and Blizzard noticed.'
      ]
    },
    {
      type: 'p',
      text: 'Blizzard says the owner should get an email explaining why the account received the check. That email is your first clue, so open it before you try anything else.'
    },
    {
      type: 'tip',
      text: 'If you only do one thing right now, search the inbox on your Battle.net email for messages from Blizzard, including spam and promotions folders. The lock email usually holds the fastest way back in.'
    },
    { type: 'h2', text: 'A lock is not a ban' },
    {
      type: 'p',
      text: 'It helps to know which wall you hit. A security lock is about protecting the account. A suspension or ban is a penalty for breaking game rules, and Blizzard handles those through separate appeal pages for each game. The fixes below are for security locks only.'
    },
    {
      type: 'p',
      text: 'Some lock screens come with an error code. Two that Blizzard documents are BLZBNTBGS0000A413 and BLZBNTTAS00000005. For both, Blizzard says it sends an email to the address on the account with a link to reset the password, and using that link unlocks the account.'
    },
    { type: 'h2', text: 'How to unlock your Battle.net account' },
    {
      type: 'p',
      text: 'Work through these in order. Most people are back in after the first or second step.'
    },
    {
      type: 'ol',
      items: [
        'Read the email from Blizzard. It should explain why the check ran, and for some lock codes it contains the password reset link that removes the lock.',
        'If you have Battle.net phone notifications (SMS Protect) set up, enter the code sent to your phone. Blizzard says that code unlocks the account.',
        'Reset your password through Blizzard\'s self service password reset. Blizzard says a reset removes most account locks. Pick a new password you have never used anywhere else. Our free [password generator](/password-generator) makes one in your browser.',
        'If none of that works, go to the Can\'t Log In page on Blizzard Support. It is the official recovery route for getting back into an account you cannot sign in to.',
        'If you cannot reach the email on the account and recovery fails, contact Blizzard Customer Support through the support site.'
      ]
    },
    {
      type: 'p',
      text: 'One thing to skip: do not hammer the phone code or reset button. The Blizzard setup guide notes that too many SMS requests can block texts for a while, and adding a phone again can mean waiting 24 hours. Request once, wait for it, then try again.'
    },
    {
      type: 'p',
      text: 'If the account shows as Active on the support site but still refuses to sign in, Blizzard has a separate article for that case and says to contact them directly.'
    },
    { type: 'h2', text: 'If you think someone actually got in' },
    {
      type: 'p',
      text: 'A lock after a long break is usually just a lock. But if the email mentions a login you do not recognize, your password stopped working on its own, or you see changes you did not make, treat it as a hijack. Blizzard has a dedicated Account Hacked path for this, and our guide on [how to recover a hacked Battle.net account](/how-to-recover-a-hacked-battle-net-account) walks through it step by step.'
    },
    {
      type: 'p',
      text: 'Before you reset anything, secure the email account first. If someone controls your inbox, they can reset the Blizzard password right after you do. Change the email password, turn on 2FA there, and sign out of other sessions. Then reset the Battle.net password and check the account details once you are back in.'
    },
    {
      type: 'ul',
      items: [
        'Confirm the email address and phone number on the account are still yours.',
        'Check whether an authenticator is attached that you did not add.',
        'Make sure the password is unique. If it was reused anywhere, change it on those sites too.',
        'Scan the PC you play on if you are not sure how the password leaked.'
      ]
    },
    { type: 'h2', text: 'Stop the next lock before it happens' },
    {
      type: 'p',
      text: 'Blizzard says using the Battle.net Authenticator can prevent future security checks. That is the single biggest change you can make. Our guide to [setting up the Battle.net Authenticator](/guides/set-up-battle-net-authenticator) covers it in the mobile app, plus the serial number and restore code you must save on the day you set it up.'
    },
    {
      type: 'p',
      text: 'Phone notifications are the second piece. With a phone number on the account, a text can unlock a locked account, remove a lost authenticator, help recover your account name or approve a password reset. It also alerts you when the password or security settings change. If your phone with the authenticator ever goes missing, read [what to do when the Battle.net authenticator phone is lost](/blog/battle-net-authenticator-lost-phone).'
    },
    {
      type: 'ol',
      items: [
        'Attach the Battle.net Authenticator in the mobile app.',
        'Write down the serial number and restore code it shows you, and store them away from the phone.',
        'Add a phone number you actually keep for years, not a work phone or a prepaid number you might drop.',
        'Make sure the email on the account is one you still check, with its own 2FA turned on.',
        'Use a unique password for Battle.net, and never type it into a site you reached from a chat link.'
      ]
    },
    { type: 'h2', text: 'Keep the recovery details where you can find them' },
    {
      type: 'p',
      text: 'Locks are annoying when everything is in order. They turn into a week of support tickets when the recovery details are scattered. The account email, the phone number, the authenticator serial and restore code, and your BattleTag all need to live in one place you can reach from any device.'
    },
    {
      type: 'p',
      text: 'That is what LoginScout is for. Each account is a card with the login, password, recovery email, 2FA backup codes and notes together, encrypted on your device, so on lock day you are not digging through old texts. It works the same way for your other launchers, and our guide on [backing up 2FA codes](/guides/back-up-2fa-codes) explains what to save for each one.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'A locked Battle.net account usually means Blizzard saw an unusual login or a change in access. Check the email Blizzard sent, use the phone code if you have one, or reset your password, which removes most locks. If that fails, use Can\'t Log In, then contact Blizzard Support. Add the authenticator and a phone number so the next check is painless, and keep every recovery detail together. You can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'Why is my Battle.net account locked?',
      answer:
        'Blizzard runs a security check when it sees an unusual or suspicious login, or a change in access such as a long time since your last login or a login from an unfamiliar location. Blizzard says the owner should get an email explaining why the check happened.'
    },
    {
      question: 'Does resetting my password unlock my Battle.net account?',
      answer:
        'In most cases, yes. Blizzard says resetting your password through its self service tool removes most account locks, and for some lock error codes the email it sends contains the reset link that unlocks the account.'
    },
    {
      question: 'How do I unlock Battle.net with my phone?',
      answer:
        'If you set up Battle.net phone notifications before the lock, Blizzard sends a code to your mobile phone. Entering that code unlocks the account. Avoid requesting it over and over, since too many SMS requests can block texts for a while.'
    },
    {
      question: 'What if I cannot access the email on my Battle.net account?',
      answer:
        'Try the Can\'t Log In page on Blizzard Support first. If you still cannot recover the account through email, Blizzard says to contact its Customer Support team.'
    },
    {
      question: 'How do I stop Battle.net locking my account?',
      answer:
        'Blizzard says the Battle.net Authenticator can prevent future security checks. Adding a phone number for SMS notifications also means a future lock can be cleared with a single text code.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-battle-net-account', label: 'Recover a hacked Battle.net account' },
    { href: '/guides/set-up-battle-net-authenticator', label: 'Set up the Battle.net Authenticator' },
    { href: '/blog/battle-net-authenticator-lost-phone', label: 'Battle.net authenticator lost phone' },
    { href: '/games/overwatch-2', label: 'Overwatch 2 account security' }
  ]
};
