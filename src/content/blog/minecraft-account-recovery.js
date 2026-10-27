/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'minecraft-account-recovery',
  title: 'Minecraft account recovery: get back in through Microsoft',
  excerpt:
    'Locked out of Minecraft? Recovery runs through your Microsoft account now. Find the right login, reset it, and fill in the recovery form so it actually works.',
  keyword: 'minecraft account recovery',
  date: '2026-10-22',
  tag: 'Guides',
  imageAlt: 'A Microsoft sign in screen for Minecraft with a list of old passwords, a gamertag and a recovery code ready to use',
  body: [
    {
      type: 'p',
      text: 'You boot the launcher, it asks you to sign in, and suddenly you have no idea which email you used back when you bought the game. Or the password reset sends a code to a phone number you dropped years ago. Minecraft account recovery trips up a lot of players because the account is not really a Minecraft account anymore. It is a Microsoft account, and the fix lives on Microsoft\'s side.'
    },
    {
      type: 'p',
      text: 'This guide goes through it in order: find the right login, try the quick reset, then use the Microsoft account recovery form properly if the quick reset fails. Everything here comes from Minecraft and Microsoft support pages. Nobody in a DM or a server "support" channel can recover your account for you, so do not hand them anything.'
    },
    { type: 'h2', text: 'Minecraft runs on Microsoft accounts now' },
    {
      type: 'p',
      text: 'Mojang moved everyone over. Java Edition has required a Microsoft account to play since March 10, 2022, and since July 25, 2022 every version of Minecraft needs one. That has a few consequences people miss:'
    },
    {
      type: 'ul',
      items: [
        'Your password, security info and two-step verification are all Microsoft settings. Recovery goes through Microsoft, not Mojang.',
        'The same Microsoft account can also be your Xbox profile, Outlook email and Game Pass. Getting it back gets all of them back.',
        'The voluntary migration from old Mojang accounts ended on September 19, 2023. Since then, unmigrated Mojang accounts cannot sign in to migrate, and Minecraft Support says it can no longer help with migration tickets.'
      ]
    },
    {
      type: 'p',
      text: 'That last one is the painful pitfall. If you never moved an old Mojang login over, there is no recovery path left for it, and anyone claiming they can "migrate it for you" is running a scam. If you are starting fresh, our guide on [how to make a Minecraft account](/how-to-make-a-minecraft-account) covers the clean Microsoft signup.'
    },
    { type: 'h2', text: 'Step 1: find out which Microsoft account owns the game' },
    {
      type: 'p',
      text: 'A lot of "lost" Minecraft accounts are just the wrong Microsoft account. Plenty of players have two or three of them without realizing it. Before you reset anything, check which one actually has the game:'
    },
    {
      type: 'ul',
      items: [
        'On Windows, Minecraft signs in automatically with the gamertag that bought it from the Microsoft Store. If the game says you do not own it, you may be signed in to the Xbox app with a different account.',
        'On Xbox, the game uses whichever profile is active on the console. Switch profiles and try again.',
        'On mobile, sign out under Settings, then Profile, and sign back in. The Xbox account page shows your profile photo, gamertag and Microsoft account email, so check that it matches the account you expect.',
        'Search every inbox you own for "Minecraft" and "Microsoft". The purchase receipt shows which address bought the game.'
      ]
    },
    {
      type: 'p',
      text: 'If a parent or someone else set the account up for you, ask them. They may know the email it was made with.'
    },
    { type: 'h2', text: 'Step 2: try the normal password reset' },
    {
      type: 'p',
      text: 'If you know the email but not the password, start with the standard reset. It is the fastest path by far when your security info still works.'
    },
    {
      type: 'ol',
      items: [
        'Go to the Microsoft sign in page by typing the address yourself, not from a link in a message.',
        'Enter the email, phone or Skype name on the account and choose Forgot password.',
        'Pick where to send the verification code. The options are the email addresses and phone numbers saved as security info on the account.',
        'If you do not recognize any of the options, or none are shown, Microsoft points you to its sign-in helper tool instead.',
        'Set a brand new password once you are in. Our [password generator](/password-generator) makes one right in your browser.'
      ]
    },
    {
      type: 'tip',
      text: 'Do it on a device you have signed in from before, from a place you usually sign in. Microsoft recommends exactly that for resets and the recovery form.'
    },
    { type: 'h2', text: 'Step 3: fill in the recovery form so it actually works' },
    {
      type: 'p',
      text: 'When the reset cannot reach you, the Microsoft account recovery form is the official route. Support agents cannot send you a reset link or change account details by hand, so the form is it. The more you put in, the better your chances. Here is what Microsoft recommends:'
    },
    {
      type: 'ul',
      items: [
        'Give a contact email you can open that is not the account you are recovering. If you have none, you can make a free Outlook.com address from the Microsoft sign in page.',
        'List every old password you may have used on the account. Check the passwords saved in your browsers, and think about passwords you reused on other accounts.',
        'If the account is an Outlook.com or Hotmail address, you will be asked about contacts and email subject lines. Subject lines need to be exact, so ask friends you emailed from that account.',
        'Collect details about any Microsoft services you used with the account, like Xbox or purchases. Minecraft counts.',
        'Guess when you are not sure. Microsoft says wrong answers do not count against you.'
      ]
    },
    {
      type: 'p',
      text: 'After you submit, watch your contact email, including the junk and spam folders. If it fails, you can try again, but Microsoft limits attempts to two per day. Do not resend the same form again and again either. Microsoft says repeat submissions only slow things down unless you remembered something new and significant.'
    },
    { type: 'h2', text: 'The two-step verification trap' },
    {
      type: 'p',
      text: 'Two-step verification is the best protection you can turn on. It also has one hard edge. Microsoft says that if two-step verification is on and you cannot reach any of your alternate verification methods, it cannot help you. No form, no ticket, no exception.'
    },
    {
      type: 'p',
      text: 'The way out is a recovery code, and you have to set it up before you need it. Microsoft lets you generate a recovery code from your security settings while you are signed in. A few things to know about it:'
    },
    {
      type: 'ul',
      items: [
        'You cannot look up or download an existing recovery code later. If you lose it, generate a new one while you can still sign in.',
        'Creating a new code makes all older codes stop working, so replace the saved copy every time.',
        'The code is not case sensitive and does not need the spaces or dashes.',
        'If you can no longer sign in at all, you cannot generate a new one. That is why it belongs somewhere safe today.'
      ]
    },
    {
      type: 'p',
      text: 'If you use an authenticator app for the codes, the [authenticator in LoginScout](/authenticator) keeps them in the same app as your logins. Those codes are saved only on that device, so export a copy before you switch phones.'
    },
    { type: 'h2', text: 'If the account was hacked' },
    {
      type: 'p',
      text: 'A changed password, a new email you do not recognize or a strange gamertag means someone else got in. Recovery still runs through the same Microsoft steps above, with extra cleanup once you are back. Our walkthrough on how to [recover a hacked Minecraft account](/how-to-recover-a-hacked-minecraft-account) covers the common ways accounts get stolen, like fake mods and fake server "verification" pages. Since the same login is your Xbox profile, also check [recovering a hacked Xbox account](/how-to-recover-a-hacked-xbox-account) for the console side.'
    },
    { type: 'h2', text: 'Make the next lockout a two minute fix' },
    {
      type: 'p',
      text: 'Most failed recoveries come down to one missing detail: which email, which old password, where the recovery code went. Write it down now while you still know it.'
    },
    {
      type: 'ol',
      items: [
        'Save the Microsoft account email and the gamertag, plus your Minecraft username if it differs.',
        'Note which platforms you play on, since each signs in a little differently.',
        'Turn on two-step verification, then generate a recovery code and store it.',
        'Keep the receipt or rough purchase date for the game.',
        'Add a second email or phone to the Microsoft account so a reset always has somewhere to go.'
      ]
    },
    {
      type: 'p',
      text: 'That is what a [gaming password manager](/gaming-password-manager) is for. In LoginScout, each account is one card with the platform, login, password, recovery email, 2FA backup codes and notes, encrypted on your device. Your Minecraft card can hold the Microsoft email, gamertag, recovery code and purchase date, so the next lockout means opening one card.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'Minecraft logins are Microsoft accounts. Find which account owns the game, try Forgot password, and if that fails, fill in the recovery form with every old password and detail you can find. Turn on two-step verification and save a recovery code so you never hit the dead end. You can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'Can Mojang recover my Minecraft account?',
      answer:
        'No. Minecraft uses Microsoft accounts now, so recovery goes through Microsoft\'s password reset and account recovery form. Minecraft Support also says it no longer handles migration tickets for old Mojang accounts.'
    },
    {
      question: 'Can I still migrate an old Mojang account?',
      answer:
        'No. The migration to Microsoft accounts ended on September 19, 2023. Unmigrated Mojang accounts can no longer sign in to migrate.'
    },
    {
      question: 'How many times can I submit the Microsoft account recovery form?',
      answer:
        'Microsoft limits it to two attempts per day. Only send a new form when you remember significant new information, because repeat submissions slow down the review.'
    },
    {
      question: 'What if I lost my phone and have two-step verification on?',
      answer:
        'Use another verification method or your recovery code if you have one. Microsoft says that if two-step verification is on and you cannot reach any alternate method, it cannot help, so save a recovery code while you can still sign in.'
    },
    {
      question: 'Does LoginScout recover Minecraft accounts?',
      answer:
        'No. Only Microsoft can recover the account. LoginScout stores the email, passwords, recovery code and notes that make recovery much faster when you need it.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-minecraft-account', label: 'Recover a hacked Minecraft account' },
    { href: '/how-to-make-a-minecraft-account', label: 'How to make a Minecraft account' },
    { href: '/how-to-recover-a-hacked-xbox-account', label: 'Recover a hacked Xbox account' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' }
  ]
};
