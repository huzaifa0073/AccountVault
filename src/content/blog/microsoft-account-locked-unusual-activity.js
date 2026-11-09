/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'microsoft-account-locked-unusual-activity',
  title: 'Microsoft account locked for unusual activity? How to get back in',
  excerpt:
    'Xbox or Minecraft says your Microsoft account is locked for unusual activity? Tell the two locks apart, get the security code, and know when to use the form.',
  keyword: 'microsoft account locked unusual activity',
  date: '2026-11-07',
  tag: 'Guides',
  imageAlt: 'A Microsoft sign-in screen showing a locked account message next to a phone receiving a security code',
  body: [
    {
      type: 'p',
      text: 'You boot up the Xbox or open the Minecraft launcher, sign in like always, and Microsoft tells you your account is locked because of unusual activity. No warning, no idea what you did. The good news: most of these locks are temporary and you can clear them yourself in a few minutes. The catch is that Microsoft has two different kinds of lock that look almost the same, and each one has its own way out.'
    },
    {
      type: 'p',
      text: 'This guide covers both, based on what Microsoft Support says, plus what to do when the security code never shows up. It matters for gamers because one Microsoft account usually holds your Xbox profile, your Game Pass, your purchases and your Minecraft login. Lock one and you lock all of them.'
    },
    { type: 'h2', text: 'Why Microsoft locks accounts for unusual activity' },
    {
      type: 'p',
      text: 'Microsoft says it temporarily locks an account when it notices unusual activity, to protect it against fraud or abuse. That does not mean you did anything wrong. Its support pages list the kinds of things that can trigger a block:'
    },
    {
      type: 'ul',
      items: [
        'Signing in from a new device, like a new console, phone or PC.',
        'Signing in through an app you just installed.',
        'Signing in from a new location, for example while travelling or on a different network.',
        'Activity that looks very different from your normal pattern, which Microsoft treats as possibly risky.'
      ]
    },
    {
      type: 'p',
      text: 'Of course, the lock can also be real protection. If someone else tried to sign in with your password, that is exactly the kind of unusual sign-in the system is built to stop. So once you are back in, you will check whether it was you. More on that below.'
    },
    { type: 'h2', text: 'First, work out which lock you have' },
    {
      type: 'p',
      text: 'Read the sign-in screen carefully, because Microsoft uses it to tell you which path you are on.'
    },
    {
      type: 'ul',
      items: [
        'Temporary lock: the sign-in screen walks you through proving it is you, usually starting with a "Let\'s prove you\'re human" step, and offers to send a security code. This is the common one.',
        'Account locked by Microsoft: there is no "Let\'s prove you\'re human" option at all. Microsoft says this means the account was locked because of suspicious activity or a violation of its Terms of Use, and the lock message includes a link that starts with aka.ms.'
      ]
    },
    {
      type: 'p',
      text: 'On an Xbox console you might see a code instead of a clear message. Xbox Support says error 80A40014 can mean the account was temporarily suspended to protect you from fraud or abuse because spam or fraudulent activity was detected, and that you need to verify you own the account to unblock it. In practice that sends you to the same Microsoft account sign-in steps below, so a phone or PC browser is the easiest place to fix it.'
    },
    { type: 'h2', text: 'Unlock a temporary lock with a security code' },
    {
      type: 'p',
      text: 'For the common lock, the fix is a security code. Do this on a phone or computer, not the console, since typing is easier and you can see the full screen.'
    },
    {
      type: 'ol',
      items: [
        'Go to the Microsoft account sign-in page and sign in with the email or phone number on the account and your password.',
        'Follow the instructions on the screen. When asked, pick where Microsoft should send the security code.',
        'Enter the code you receive. If it came by text, type the numbers in the body of the message, not the numbers in the header.',
        'Once you are in, go straight to your security settings (next section) before you jump back into a game.'
      ]
    },
    {
      type: 'p',
      text: 'Here is the part most people miss: Microsoft says the phone number you use for the unlock code does not have to be the one on your account. It does not need to be a smartphone or be online. It just needs to receive texts, so a family member\'s phone works. Microsoft does say VoIP numbers cannot be used for verification codes.'
    },
    {
      type: 'tip',
      text: 'Request one code, wait for it, then enter it. Microsoft warns that repeated code requests can get you blocked from receiving codes at all, and those blocks can be temporary or permanent. Hammering "Send code" is the fastest way to make this worse.'
    },
    { type: 'h2', text: 'When the security code does not arrive' },
    {
      type: 'p',
      text: 'A missing code is the most frustrating version of this. Microsoft lists a few reasons and fixes:'
    },
    {
      type: 'ul',
      items: [
        'Check junk or spam. Microsoft says real verification emails come from an @accountprotection.microsoft.com address.',
        'The lock itself can stop codes. Microsoft says that when an account is flagged for unusual activity or locked for security reasons, verification messages might not go through until the issue is resolved.',
        '"Usage limit exceeded" means that phone number was used too many times in a short period, or Microsoft spotted something suspicious about it. Try a different number that can get texts.',
        'Too many attempts can put a time lock on codes. Microsoft says waiting a day can be enough to lift it, and that repeated attempts may reset the timer.',
        'Sign in from a trusted device or a place you usually sign in from, if you have one. Microsoft says that can get you back in.',
        'If you saved an account recovery code earlier, it can help you regain access. You cannot look up or download an old one later, so it only helps if you saved it.'
      ]
    },
    {
      type: 'p',
      text: 'If none of that works, Microsoft points you to its "When you can\'t sign in to your Microsoft account" help, under the "I can\'t get a verification code" section, which has its sign-in helper tool.'
    },
    { type: 'h2', text: 'If there was no "prove you\'re human" step' },
    {
      type: 'p',
      text: 'This is the other lock: Microsoft locked the account for suspicious activity or a Terms of Use violation. You cannot clear it with a security code. Here is what Microsoft says to do:'
    },
    {
      type: 'ol',
      items: [
        'Select the link in the lock window that starts with aka.ms. It opens the reinstatement form.',
        'Fill it in completely and honestly. A Microsoft Online Safety agent reviews it and replies by email.',
        'Send it once. Microsoft says extra requests may slow the response down.',
        'Watch the inbox you gave on the form, including junk mail.'
      ]
    },
    {
      type: 'p',
      text: 'Microsoft also says its agents can only send password reset links or change account details after you submit that form. So anyone who DMs you offering to unlock your Microsoft or Xbox account for a fee or for your password is not Microsoft. It is a scam, and you will lose the account for real.'
    },
    { type: 'h2', text: 'Lost the phone or email on the account?' },
    {
      type: 'p',
      text: 'If you cannot reach any of the security info on file, Microsoft lets you choose "I don\'t have any of these" at the verification prompt and replace your security info. Be ready for the wait: Microsoft says that once the security info has been replaced, you must wait 30 days before you can sign in. The waiting period is there so a thief cannot swap your details and lock you out overnight.'
    },
    {
      type: 'p',
      text: 'If you forgot the password too, start with "Forgot my password" on the sign-in page. For Minecraft players stuck at that point, our [Minecraft account recovery](/blog/minecraft-account-recovery) post walks through the Microsoft recovery form, and the [hacked Xbox account guide](/how-to-recover-a-hacked-xbox-account) covers getting a stolen Xbox profile back.'
    },
    { type: 'h2', text: 'Once you are back in, check whether it was you' },
    {
      type: 'p',
      text: 'Do not skip this. The lock may have stopped someone with your password, and that password still works.'
    },
    {
      type: 'ol',
      items: [
        'Open the Recent activity page from your Microsoft account security settings.',
        'Look at anything listed under Unusual activity. If it was you, like a new console or a trip, you can confirm it.',
        'If it was not you, select "This wasn\'t me". Microsoft then asks you to change your password and update your security info.',
        'Pick a new password you have never used anywhere else. Our [password generator](/password-generator) makes one in your browser.',
        'Turn on two-step verification. Our guide to [Xbox two-step verification](/guides/enable-xbox-2fa) walks through the settings, including app passwords for older consoles.',
        'Create a fresh account recovery code and store it somewhere that is not your phone.'
      ]
    },
    { type: 'h2', text: 'Make the next lock a two minute fix' },
    {
      type: 'p',
      text: 'Every fix above depends on the same few details: the exact email or phone you sign in with, the password, which phone number and backup email are on the account, and that recovery code. People lose weeks to this not because the lock is hard, but because one of those details was missing on the day.'
    },
    {
      type: 'p',
      text: 'LoginScout keeps each account as one card with the login, password, recovery email, 2FA backup codes and notes together, encrypted on your device. Your Microsoft card can hold the sign-in email, the recovery code, which phone is on file, and a note that it also runs your Xbox and Minecraft. It is a [gaming password manager](/gaming-password-manager) built for exactly this.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'A Microsoft account locked for unusual activity is usually temporary. If you see "Let\'s prove you\'re human", request one security code to any phone that can get texts, enter it, and you are in. No code? Check junk, try another number, wait a day, and stop resending. No "prove you\'re human" step means a real lock: use the aka.ms reinstatement form once and wait for the email. Then check Recent activity, change the password if it was not you, and save your recovery details. You can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'Why did Microsoft lock my account for unusual activity?',
      answer:
        'Microsoft temporarily locks accounts when it notices unusual activity, to protect against fraud or abuse. Signing in from a new device, a new app or a new location can trigger it, and so can someone else trying your password.'
    },
    {
      question: 'How do I unlock my Microsoft account?',
      answer:
        'Sign in and follow the on-screen steps to get a security code, then enter it. Microsoft says the code can go to any phone number that receives texts, even one that is not on your account.'
    },
    {
      question: 'How long does a Microsoft account lock last?',
      answer:
        'A temporary lock ends as soon as you verify with a security code. If codes are blocked after too many attempts, Microsoft says waiting a day can be enough. If you replace your security info because you lost access to it, there is a 30 day wait before you can sign in.'
    },
    {
      question: 'Will a locked Microsoft account affect my Xbox and Minecraft?',
      answer:
        'Yes. Your Xbox profile and Minecraft login use the same Microsoft account, so you cannot sign in to them until the lock is cleared. Unlocking the Microsoft account fixes all of them at once.'
    },
    {
      question: 'What if there is no "Let\'s prove you\'re human" option?',
      answer:
        'Microsoft says that means the account was locked for suspicious activity or a Terms of Use violation. Use the aka.ms link in the lock message to send the reinstatement form once, and wait for an email reply.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-xbox-account', label: 'Recover a hacked Xbox account' },
    { href: '/blog/minecraft-account-recovery', label: 'Minecraft account recovery' },
    { href: '/guides/enable-xbox-2fa', label: 'Enable Xbox two-step verification' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' }
  ]
};
