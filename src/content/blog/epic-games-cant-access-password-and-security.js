/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'epic-games-cant-access-password-and-security',
  title: "Can't access Password and Security settings on Epic Games?",
  excerpt:
    'Stuck on "We need to verify it\'s you" every time you open Epic\'s Password and Security page? Here is the official fix, and what to do if your 2FA is gone.',
  keyword: "can't access password and security settings epic games",
  date: '2026-12-20',
  tag: 'Guides',
  imageAlt: 'An Epic Games account page showing a verify it is you prompt in front of the Password and Security settings',
  body: [
    {
      type: 'p',
      text: 'You want to change your password or fix your 2FA, so you open your Epic Games account and click Password and Security. Instead of the settings, you get "We need to verify it\'s you." You verify. It asks again. And again. If you can\'t access the Password and Security settings on Epic Games, you are not alone, and Epic has an official help page for exactly this loop. The fix is usually simple, and none of it involves a sketchy tool.'
    },
    {
      type: 'p',
      text: 'This guide covers why Epic puts that check in front of the page, the steps Epic lists to get past the loop, what to do if the check asks for a 2FA code you can no longer get, and when it is time to treat the account as compromised. Everything factual here comes from Epic\'s help pages. Where Epic does not give a detail, this guide says so instead of guessing.'
    },
    { type: 'h2', text: 'Why Epic asks you to verify first' },
    {
      type: 'p',
      text: 'Password and Security is the most sensitive page on your Epic account. It is where you change your password and where you turn two-factor authentication (2FA) on, off or switch methods. Epic\'s help pages note that you may be required to pass 2FA verification before you can reach some of these settings, such as the page to disable 2FA.'
    },
    {
      type: 'p',
      text: 'That makes sense when you think about it from the other side. If someone stole your session or your password, this is the first page they would want. A fresh verification step means a stolen login alone is not enough to switch off your protection. So the prompt itself is normal. The problem is only when it keeps coming back after you pass it.'
    },
    {
      type: 'p',
      text: 'Epic supports three 2FA methods: email, SMS and an authenticator app. The verification prompt uses whichever method you set up, so know which one that is before you start. If you are not sure, the prompt usually tells you where it sent the code.'
    },
    { type: 'h2', text: 'The official fix for the "verify it\'s you" loop' },
    {
      type: 'p',
      text: 'Epic\'s help page for this problem covers the case where you cannot get into Password and Security to update your 2FA settings or change your password because of a "We need to verify it\'s you" loop. These are the steps Epic lists, in order.'
    },
    {
      type: 'ol',
      items: [
        'Sign out of your Epic Games account completely, then sign back in. This clears the session that may be stuck.',
        'Open Password and Security again in a different browser, on a different device, or in an incognito or private window.',
        'If it still loops, wait a while and try again later.'
      ]
    },
    {
      type: 'p',
      text: 'That is the whole official list. Epic does not publish a deeper technical reason for the loop on that page, so any site claiming to know the exact cause is guessing. In practice, the private window step is the quickest test. A private window starts with no saved cookies or old session data, so if the page opens there, you know the problem was your normal browser and not your account.'
    },
    {
      type: 'tip',
      text: 'Try a private window first. It takes ten seconds, and if Password and Security opens there, your account is fine and you can make your change right away.'
    },
    { type: 'h2', text: 'If the 2FA code itself keeps failing' },
    {
      type: 'p',
      text: 'Sometimes the loop is not the page at all. The verify step asks for a code, the code gets rejected, and it feels like you are going in circles. That has different fixes.'
    },
    {
      type: 'ul',
      items: [
        'Use a fresh code. Authenticator codes change quickly. Wait for a new one and type it straight away.',
        'Check your phone clock. Epic says an out of sync device clock is the most common cause of rejected authenticator codes. Turn on automatic date and time on the phone that runs your authenticator app.',
        'Check the right inbox. If your method is email, the code goes to the email on your Epic account, which may not be the one you use every day. Check Spam and Promotions too.',
        'Slow down. Lots of quick attempts can get you temporarily blocked, so pause between tries.'
      ]
    },
    {
      type: 'p',
      text: 'If codes are the part that keeps going wrong, our guide to the [Epic Games 2FA loop](/blog/epic-games-2fa-loop) goes deeper on rejected codes at sign in, including the "code couldn\'t be found" error. If you want to see why the clock matters so much, try our [2FA code generator](/2fa-code-generator), which builds codes from a secret and the current time just like your authenticator does.'
    },
    { type: 'h2', text: 'Lost your 2FA method? Use "Try another way"' },
    {
      type: 'p',
      text: 'The verify step is a dead end if the phone with your authenticator is gone or your number changed. You need another way through. Epic gives you a few options on the 2FA prompt.'
    },
    {
      type: 'ol',
      items: [
        'On the 2FA prompt, choose "Try another way".',
        'Pick the backup code option if you saved your backup codes. Epic gives you a list of backup codes when you first turn on authenticator app 2FA. Enter one of those 8 digit codes.',
        'No backup codes? Pick the email option instead, and Epic sends a verification code to the email on your account.',
        'If you have lost every method, go to the sign in page, click "Trouble signing in?" and choose the link for lost access to your authentication methods. Epic says that if it cannot verify your request through 2FA, it will try to help you reset your password.'
      ]
    },
    {
      type: 'p',
      text: 'Once you are back in Password and Security, Epic recommends turning 2FA off and setting it up again with your new phone, rather than leaving the account unprotected. Save the new backup codes somewhere you can find them, not in a screenshot on the same phone. Our guide on how to [back up your 2FA codes](/guides/back-up-2fa-codes) covers the options.'
    },
    { type: 'h2', text: 'When it might not be a glitch' },
    {
      type: 'p',
      text: 'Most of the time this loop is a browser or session hiccup. But pay attention to the details around it. If you got password change emails you did not request, the email on the account looks different, or a 2FA method you never set up shows up on the prompt, treat it as a possible takeover.'
    },
    {
      type: 'ol',
      items: [
        'Secure your email account first. Change its password and turn on its own 2FA. Whoever controls the inbox can reset the Epic password.',
        'Reset your Epic password from the sign in page using "Trouble signing in?" or the forgot password option.',
        'If you still cannot sign in, or you can sign in but cannot change the email back to one you control, submit an account recovery request to Epic. Epic says its team will verify your identity and help you regain access.'
      ]
    },
    {
      type: 'p',
      text: 'Our step by step guide on [how to recover a hacked Epic Games account](/how-to-recover-a-hacked-epic-games-account) walks through that whole process, including what to gather before you contact Epic.'
    },
    { type: 'h2', text: 'Make the next security change easy' },
    {
      type: 'p',
      text: 'The verify prompt is only painful when you are missing a detail. Which email is on the account? Which method does 2FA use? Where are the backup codes? When you know all three, the check takes seconds and the loop fixes are the only thing left to try.'
    },
    {
      type: 'ul',
      items: [
        'Write down the email address your Epic account uses, exactly.',
        'Note which 2FA method is on: email, SMS or authenticator app.',
        'Store your backup codes somewhere safe and separate from your phone.',
        'Turn on automatic date and time on any phone that runs an authenticator.',
        'If you play Fortnite, make sure 2FA is on. Our guide to [enable Fortnite 2FA](/guides/enable-fortnite-2fa) shows where the settings live.'
      ]
    },
    {
      type: 'p',
      text: 'Most of us have that kind of detail spread across five or six gaming accounts, and it is never where you need it. LoginScout keeps it in one place. Each account is a card with the login, password, recovery notes and 2FA details together, encrypted on your device, and its [authenticator codes](/authenticator) can sit right next to the login they protect.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'If Epic keeps asking you to verify before showing Password and Security, sign out and back in, then try another browser, another device or a private window. If it still loops, wait and try later. If the code is rejected, use a fresh one and fix your phone clock. If your 2FA method is gone, use "Try another way" with a backup code or email, or "Trouble signing in?" if every method is lost. If anything looks like someone else changed your account, secure your email and go through Epic account recovery. Then save your details so the next change is easy. You can [create a free vault](/signup) for up to five accounts.'
    }
  ],
  faqs: [
    {
      question: 'Why does Epic keep saying "We need to verify it\'s you"?',
      answer:
        'Epic asks for verification before sensitive settings like your password and 2FA. If it repeats after you pass it, Epic suggests signing out and back in, then trying another browser, device or a private window, and waiting if it continues.'
    },
    {
      question: 'Can I change my Epic password without opening Password and Security?',
      answer:
        'Yes. You can reset it from the sign in page with "Trouble signing in?" or the forgot password option, which sends a code to the email on your account. That route is also what Epic points you to if you are locked out.'
    },
    {
      question: 'What if I lost the phone with my Epic authenticator app?',
      answer:
        'Choose "Try another way" on the 2FA prompt and use one of your 8 digit backup codes or an email code. If you have lost every method, use "Trouble signing in?" and the link for lost access to your authentication methods.'
    },
    {
      question: 'Why are my Epic 2FA codes rejected?',
      answer:
        'Epic says an out of sync device clock is the most common cause of rejected authenticator codes. Turn on automatic date and time on your phone, wait for a fresh code, and enter it right away.'
    },
    {
      question: 'Does the verify loop mean my Epic account was hacked?',
      answer:
        'Usually not, it is most often a browser or session issue. If you also see changes you did not make, like a new email or password reset emails you did not request, secure your email and follow Epic account recovery.'
    }
  ],
  related: [
    { href: '/blog/epic-games-2fa-loop', label: 'Stuck in the Epic Games 2FA loop' },
    { href: '/how-to-recover-a-hacked-epic-games-account', label: 'How to recover a hacked Epic Games account' },
    { href: '/guides/enable-fortnite-2fa', label: 'Enable Fortnite 2FA' },
    { href: '/guides/back-up-2fa-codes', label: 'Back up your 2FA codes' }
  ]
};
