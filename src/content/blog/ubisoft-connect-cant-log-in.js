/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'ubisoft-connect-cant-log-in',
  title: "Ubisoft Connect can't log in? Split app problems from account ones",
  excerpt:
    "Ubisoft Connect won't log you in? One quick test tells you if the app or the account is the problem, then follow the official fix for that side only.",
  keyword: "ubisoft connect can't log in",
  date: '2026-11-23',
  tag: 'Guides',
  imageAlt: 'A Ubisoft Connect login screen split into an app checklist and an account checklist',
  body: [
    {
      type: 'p',
      text: "Ubisoft Connect can't log you in, the spinner just keeps going, and your squad is already in the lobby. Most people start by reinstalling the launcher, then resetting the password, then reinstalling again. That is a lot of guessing. There is a faster way: one quick test that tells you whether the problem is the app on your PC or console, or the Ubisoft account itself. Once you know which side is broken, you only need the fixes for that side."
    },
    {
      type: 'p',
      text: "Everything below sticks to what Ubisoft's own help pages recommend. Where Ubisoft does not give a detail, this guide says so instead of guessing."
    },
    { type: 'h2', text: 'The 60 second test: app or account?' },
    {
      type: 'p',
      text: 'Before you touch anything, try to sign in to your Ubisoft account somewhere other than the app that is failing. Open the Ubisoft account website in a browser on your phone or another device and log in with the same email and password.'
    },
    {
      type: 'ul',
      items: [
        'The website logs you in fine. Your account and password work, so the problem is the app, the console link or your connection. Skip to the app section.',
        "The website rejects your password. The account side is the problem. Ubisoft's own login checklist starts with confirming your credentials, so go to the password section.",
        'The website says it is unable to log you in to your account, or you cannot reach the login page at all. That points to the account status (closure or a lock). Jump to the section on account status.'
      ]
    },
    {
      type: 'p',
      text: "If the website itself will not load or keeps looping, Ubisoft's browser troubleshooting advice is to clear your browser cache and cookies, make sure cookies are enabled, try a private or incognito window, and try a different browser or a mobile device. Do that before you decide the account is broken."
    },
    {
      type: 'tip',
      text: 'Check Ubisoft service status first. Ubisoft says planned maintenance or a degradation of its services can stop you from logging in, and it lists them in the Live Feed Update section of the Ubisoft Help site. If there is an outage, no fix on your end will help, so wait it out.'
    },
    { type: 'h2', text: 'If the problem is the app on PC' },
    {
      type: 'p',
      text: 'Your account works on the web, so the desktop app is what is stuck. Work through these in order. They are the checks Ubisoft lists for login issues in Ubisoft Connect PC.'
    },
    {
      type: 'ol',
      items: [
        'Check your connection. Ubisoft says that without internet access the app launches in offline mode, which can cause login problems. If you are online but still stuck, Ubisoft points to its connectivity troubleshooting guide.',
        'Run Ubisoft Connect as an administrator. Ubisoft says running the desktop app with administrative rights helps make sure it has the permissions it needs to run correctly.',
        'Check your security software. Ubisoft says to make sure Ubisoft Connect PC is not blocked by a firewall or antivirus.',
        'Update the app. Ubisoft notes that an outdated version of the desktop app may cause login issues.',
        'Empty the cache. Log out and fully close Ubisoft Connect, then rename the cache folders (Ubisoft suggests a name like cache_backup) instead of deleting them. The default locations are C:\\Program Files (x86)\\Ubisoft\\Ubisoft Game Launcher\\cache and C:\\Users\\<Username>\\AppData\\Local\\Ubisoft Game Launcher\\cache. New, empty cache folders are created when you restart the app.',
        'Reinstall Ubisoft Connect PC. Ubisoft says reinstalling before logging in again may help resolve the issue.'
      ]
    },
    {
      type: 'p',
      text: "If you play a Ubisoft game through Steam and the login fails there, Ubisoft says to make sure Steam is in online mode. A related error shows up when the game was activated on a different Ubisoft account or Steam account than the one you are using now. That is not a broken login, it is the wrong account, so sign in with the one that owns the game."
    },
    {
      type: 'p',
      text: 'Still stuck after all of that? Ubisoft says to contact its support and include your DxDiag and MSInfo reports plus the Ubisoft Connect PC log files. Gathering those before you open a ticket saves a round of back and forth.'
    },
    { type: 'h2', text: 'If the problem is Ubisoft Connect on console' },
    {
      type: 'p',
      text: "On Xbox and PlayStation your Ubisoft account is linked to your console account, so the fixes look a little different. Ubisoft's console pages both start with the service status check and a connection test, then add these."
    },
    {
      type: 'ul',
      items: [
        'Xbox: do a full power cycle so the console shuts down completely before it starts again, then try again.',
        'PlayStation: rebuild the console database from Safe Mode. Ubisoft warns to back up your data first, because some Safe Mode options can cause data loss. Only pick the rebuild option.',
        'Both: unlink and relink your console account and your Ubisoft account.'
      ]
    },
    {
      type: 'p',
      text: "Read this before you unlink anything. Ubisoft says linking and unlinking platform accounts can have a permanent impact on your games, because of crossplay and cross progression, and on your subscriptions. You can only relink the same platform account that was originally connected, and while unlinked you cannot use content bought through that platform's store. Our post on [how to unlink a Ubisoft account](/blog/how-to-unlink-ubisoft-account) covers exactly what you lose and how to do it safely."
    },
    { type: 'h2', text: 'If the problem is your password' },
    {
      type: 'p',
      text: "The website rejected your password too, so the app was never the issue. Do not keep guessing. Ubisoft lists too many failed login attempts as one reason it temporarily locks an account, so every extra try makes things worse."
    },
    {
      type: 'ol',
      items: [
        "On the Ubisoft login page, select Can't log in?, then I forgot my password.",
        'Complete the captcha. Ubisoft sends the reset link to the email you entered.',
        'If the email does not arrive, check spam, junk and promotional folders. Ubisoft also suggests allowing its sender addresses: AccountSupport@ubi.com, no-reply.account@ubisoft.com and updates@account.ubisoft.com.',
        'Open the link and set a new password that you have never used anywhere else. A [password generator](/password-generator) gives you something long and unique in seconds.'
      ]
    },
    {
      type: 'p',
      text: "Lost access to that inbox? Select Don't have access to your email? on the same screen. Ubisoft lets you verify with the phone number on the account and an SMS code. If you have neither the email nor the phone, choose Visit Ubisoft Help and fill out the Account Recovery Form."
    },
    {
      type: 'p',
      text: "If the password worked yesterday and nothing you changed explains it, someone else may have changed it. Ubisoft says that if you see successful logins you did not make, change your password immediately. Our plan for a [Ubisoft account hacked and email changed](/blog/ubisoft-account-hacked-email-changed) walks through what to do when the attacker also swapped the email."
    },
    { type: 'h2', text: 'If the account itself is closed or locked' },
    {
      type: 'p',
      text: "Two account states block every login, no matter which app or browser you use."
    },
    {
      type: 'ul',
      items: [
        'Pending closure. Ubisoft says the error "We are unable to log you in to your account" means the account is scheduled to close. The fix is to cancel the closure of your Ubisoft account. If you did not ask for it to be closed, treat that as a sign someone else had access.',
        'Locked. Ubisoft says that while an account is locked you cannot reach online games or Ubisoft login pages, and it cannot remove temporary locks itself. Our guide to a [Ubisoft account locked](/blog/ubisoft-account-locked) explains temporary versus permanent locks and what to do while you wait.'
      ]
    },
    {
      type: 'p',
      text: "Be wary of anyone who offers to fix either of these for you. A stranger in your DMs promising to unlock or restore a Ubisoft account is after your password. Use the official Ubisoft Help site, and type the address yourself instead of clicking links in messages."
    },
    { type: 'h2', text: 'If the 2-Step verification code is the wall' },
    {
      type: 'p',
      text: "Sometimes the password goes through and the login dies at the code screen instead. That is a separate problem with its own fixes, like a phone clock that has drifted or a code email stuck in spam. Our post on [Ubisoft 2-Step verification not working](/blog/ubisoft-2-step-verification-not-working) covers email codes, authenticator codes and using a recovery code to get back in."
    },
    { type: 'h2', text: 'Once you are back in' },
    {
      type: 'p',
      text: 'Take five minutes now so the next login problem is a quick fix instead of a lost weekend.'
    },
    {
      type: 'ol',
      items: [
        'Open the Security section of your Ubisoft account and check the login history. Ubisoft lists your recent login attempts. Anything successful that was not you means your password is out there.',
        'Turn on 2-Step verification if it is off, and store the recovery codes somewhere safe and offline. Our guide on [backing up 2FA codes](/guides/back-up-2fa-codes) shows how.',
        'Write down the email you signed up with, your exact username and which platforms are linked. Those are the details you get asked for the moment something breaks.',
        'Make sure the email and phone on the account are ones you still control, so the reset and SMS routes actually work next time.'
      ]
    },
    {
      type: 'p',
      text: 'That list is the part most people never keep. LoginScout stores your gaming logins, 2FA details and recovery notes in one private vault that is encrypted on your device, so your Ubisoft entry sits next to Steam, Epic, Riot and the rest. See how it works on the [gaming password manager](/gaming-password-manager) page.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: "When Ubisoft Connect can't log you in, check service status, then try the Ubisoft website on another device. If the website works, fix the app: connection, admin rights, security software, update, cache, reinstall, or on console a power cycle, database rebuild or relink. If the website fails, fix the account: reset the password, use the SMS or recovery form route if the email is gone, and cancel a closure or wait out a lock. Then save your recovery details somewhere you can find them. You can [create a free vault](/signup) for up to five accounts and keep them all in one place."
    }
  ],
  faqs: [
    {
      question: "Why can't I log in to Ubisoft Connect when my password is right?",
      answer:
        'If your password works on the Ubisoft website, the app is the problem. Ubisoft lists offline mode, missing admin rights, a firewall or antivirus blocking the app, and an outdated version as common causes, and suggests a reinstall if those checks do not help.'
    },
    {
      question: 'Is Ubisoft Connect down right now?',
      answer:
        'Ubisoft lists planned maintenance and ongoing service degradations in the Live Feed Update section of the Ubisoft Help site. Check there first, because an outage can block logins and nothing on your side will fix it.'
    },
    {
      question: 'How do I reset my Ubisoft password?',
      answer:
        "On the login page select Can't log in?, then I forgot my password, complete the captcha and follow the link Ubisoft emails you. If you no longer have that email, choose Don't have access to your email? to verify by SMS or reach the Account Recovery Form."
    },
    {
      question: 'What does "We are unable to log you in to your account" mean on Ubisoft?',
      answer:
        'Ubisoft says this error means your account is scheduled to close. To log in again you need to cancel the closure of your Ubisoft account, and if you never asked for the closure, change your password once you are back in.'
    },
    {
      question: 'Will clearing the Ubisoft Connect cache delete my games or saves?',
      answer:
        'Ubisoft suggests renaming the cache folders instead of deleting them, so you can put them back if needed. The app creates new, empty cache folders the next time it starts.'
    }
  ],
  related: [
    { href: '/blog/ubisoft-account-locked', label: 'Ubisoft account locked? Temporary vs permanent locks' },
    { href: '/blog/ubisoft-2-step-verification-not-working', label: 'Ubisoft 2-Step verification not working' },
    { href: '/blog/ubisoft-account-hacked-email-changed', label: 'Ubisoft account hacked and email changed' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' }
  ]
};
