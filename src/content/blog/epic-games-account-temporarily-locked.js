/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'epic-games-account-temporarily-locked',
  title: 'Epic Games account temporarily locked? How to unlock it',
  excerpt:
    'Seeing "your account is temporarily locked" on Epic? Waiting will not fix it. Here is the official unlock, plus what to check if the reset email never shows up.',
  keyword: 'epic games account temporarily locked',
  date: '2026-11-24',
  tag: 'Guides',
  imageAlt: 'An Epic Games sign in screen showing a temporarily locked message next to a password reset checklist',
  body: [
    {
      type: 'p',
      text: 'You type your password, hit sign in, and Epic Games throws this at you: "Sorry, your account is temporarily locked. Please try again later." So you wait. An hour later you try again and get the exact same message. Here is the thing most people miss about an Epic Games account temporarily locked like this: the word "later" is misleading. Epic\'s own help page says the fix is not time. It is a new password.'
    },
    {
      type: 'p',
      text: 'This guide walks through what the lock means, the official way to clear it, what to do when the reset email does not arrive, and how to tell this lock apart from the other Epic errors that look similar. Everything here comes from Epic\'s help pages. Where Epic does not give a detail, this guide says so instead of guessing.'
    },
    { type: 'h2', text: 'What "temporarily locked" actually means' },
    {
      type: 'p',
      text: 'Epic says that if you see this message, your account may be locked as a security measure in order to protect it. In other words, something about recent activity on the account made Epic step in before anyone could get further. Epic does not publish the exact triggers, so nobody outside Epic can tell you precisely why your account was flagged.'
    },
    {
      type: 'p',
      text: 'What matters is the next line on the same page: to unlock your account, update your password. That is the whole official fix. It is also why waiting does not help. The lock is tied to the current password, so it stays until that password changes.'
    },
    {
      type: 'p',
      text: 'It is also worth knowing what this lock is not. It is not a ban. Epic says it has no option for players to temporarily ban or disable their own account, and real sanctions come with their own notice and appeal process. If the message says "temporarily locked", treat it as a security lock and move on to the reset.'
    },
    {
      type: 'tip',
      text: 'Before you reset, open your email inbox and make sure you can still sign in to it. The reset code goes to the email on your Epic account, so if that inbox is gone, skip ahead to the section on lost email access.'
    },
    { type: 'h2', text: 'How to unlock it: reset your password' },
    {
      type: 'p',
      text: 'Epic\'s steps for resetting a password when you cannot log in are short. Use the "Forgot password?" or "Trouble signing in?" option on the Epic sign in page, then:'
    },
    {
      type: 'ol',
      items: [
        'Enter the email address associated with your Epic Games account.',
        'Check that inbox for the security code Epic sends you, enter it and click continue.',
        'Enter a new password that meets all the listed security requirements and click Reset Password.',
        'Watch for the confirmation email about your password change. After that you should be able to sign in.'
      ]
    },
    {
      type: 'p',
      text: 'Epic lists the password rules on the reset screen. The new password needs at least 10 characters, at least one number and at least one letter, no spaces, and it cannot match any of your last 5 passwords. That last rule catches a lot of people who try to "reset" to the same password they had. If you need something strong and new, our [password generator](/password-generator) makes one in your browser.'
    },
    {
      type: 'p',
      text: 'Once the reset goes through, sign in with the new password. If you use the Epic Games Launcher, sign in there with the new password as well.'
    },
    { type: 'h3', text: 'Signed up with Google, Facebook or Apple?' },
    {
      type: 'p',
      text: 'If you created your Epic account by linking a Google, Facebook or Apple account, you may never have set an Epic password at all. Epic says you can create one: on the sign in page choose Sign in with email, enter your email address, then click the Forgot password? link. Epic sends a password reset to that address so you can set a password.'
    },
    { type: 'h2', text: 'When the reset email does not arrive' },
    {
      type: 'p',
      text: 'This is where most people get stuck. The fix needs an email, and the email is not showing up. Epic\'s own checklist for missing emails is worth going through in order:'
    },
    {
      type: 'ul',
      items: [
        'Look in Spam and Promotions. Epic says that is usually where missing emails end up, or a filter is blocking them.',
        'Search your inbox for "Epic Games" using the search bar. Emails sometimes land in a folder you never open.',
        'Double check the address on your account for typos, including the domain part after the @.',
        'Check your mailbox storage. Epic notes that a full inbox can stop new emails from arriving.',
        'If none of that works, contact your email provider and ask whether it is blocking emails from help@support.epicgames.com.'
      ]
    },
    {
      type: 'p',
      text: 'Do not spam the resend button while you check. Epic rate limits sign ins and requests, and hammering it can swap one error for another. Our post on the [Epic 2FA email not sending](/blog/epic-games-2fa-email-not-sending) goes deeper on inbox filters, and the same checks apply to password reset emails.'
    },
    { type: 'h2', text: 'If you lost access to the email on the account' },
    {
      type: 'p',
      text: 'If the email on your Epic account is an old address you can no longer open, the password reset cannot reach you. Epic recommends contacting your email service provider first to try to recover access to that inbox. Getting the inbox back is the fastest path, because every Epic fix runs through it.'
    },
    {
      type: 'p',
      text: 'If the email cannot be recovered, the next step is Epic\'s account recovery request, which starts from the "Trouble signing in?" link. Epic\'s team verifies your identity before helping you regain access. Our [Epic Games hacked account recovery guide](/how-to-recover-a-hacked-epic-games-account) covers what to prepare. If you can still sign in through another method but the old inbox is gone, read [lost access to the email on your Epic account](/blog/epic-games-lost-access-to-email) instead.'
    },
    { type: 'h2', text: 'Other Epic sign in errors that look similar' },
    {
      type: 'p',
      text: 'Epic shows several errors that feel like a lock but need a different fix. Read the message closely before you act:'
    },
    {
      type: 'ul',
      items: [
        '"Visiting our service too frequently" or "Rate Limit Exceeded": a temporary block from too many attempts in a short time. Epic says to wait a few minutes, and if it persists, wait 24 hours. Support cannot speed it up. Our [too many requests guide](/blog/epic-games-too-many-requests-error) explains why.',
        '"Invalid Credentials": Epic suggests turning off browser autofill and making sure your keyboard is set to your default language, then typing the password by hand.',
        'Stuck on the 2FA prompt because the authenticator app or phone number is gone: select Try another way on the 2FA screen to use email verification or a backup code. If you keep getting bounced back to the code screen, see our [Epic Games 2FA loop](/blog/epic-games-2fa-loop) fix.',
        '"Sorry, your account is inactive and may not log in": Epic says this needs account recovery before you can sign in again.'
      ]
    },
    { type: 'h2', text: 'If you think someone else was in your account' },
    {
      type: 'p',
      text: 'A security lock is a hint that something looked off. Even if it turns out to be nothing, it costs five minutes to make sure. Epic\'s advice for a compromised account starts with your email, because your email is the key to your Epic account.'
    },
    {
      type: 'ol',
      items: [
        'Secure your email first. Change its password and turn on 2FA for it.',
        'Reset your Epic password if you have not already, using a password you have never used anywhere else.',
        'Check the email on your Epic account. If it was changed to one you do not control, signing in is not enough to keep the account. Submit an account recovery request.',
        'Sign out everywhere. In your Epic account settings, open Password and security, find Sign out everywhere, and enter the security code Epic sends to your registered email.',
        'Turn on two factor authentication. Epic says an authenticator app gives the strongest protection. Our guide to [enabling Fortnite 2FA](/guides/enable-fortnite-2fa) walks through it.'
      ]
    },
    { type: 'h2', text: 'Make the next lock a five minute fix' },
    {
      type: 'p',
      text: 'Every fix in this post depends on the same few details: which email is on the account, whether you can still open it, your current password, and how your 2FA is set up. People who lose days to an Epic lock usually lost one of those first.'
    },
    {
      type: 'ul',
      items: [
        'Write down the exact email on your Epic account, not just "my Gmail". Plenty of players have two.',
        'Save your Epic backup codes the moment you turn on 2FA. Our guide to [backing up 2FA codes](/guides/back-up-2fa-codes) shows where to keep them.',
        'Note which phone has your authenticator app, and move it before you trade in that phone.',
        'Keep a short note on linked accounts (PlayStation, Xbox, Nintendo, Discord) so you know what is connected.'
      ]
    },
    {
      type: 'p',
      text: 'LoginScout is built for exactly this. It keeps your gaming logins, 2FA codes and recovery notes in one vault that is encrypted on your device, so the details you need on a locked out day are in one place instead of five.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'When your Epic Games account is temporarily locked, do not wait it out. Epic says the lock is a security measure and the fix is updating your password. Use Forgot password on the sign in page, enter the code from your email, and choose a new password that meets the rules. If the email does not arrive, check spam, typos and storage, then ask your email provider. If the inbox is gone, recover it or submit an Epic account recovery request. Then save your recovery details so the next lock is quick. You can [create a free vault](/signup) for up to five accounts.'
    }
  ],
  faqs: [
    {
      question: 'How long does an Epic Games temporary lock last?',
      answer:
        'Epic does not give a time limit for this lock. Its help page says the account is locked as a security measure and that updating your password is how you unlock it, so waiting on its own is not the fix.'
    },
    {
      question: 'Why is my Epic Games account temporarily locked?',
      answer:
        'Epic says the account may be locked as a security measure to protect it. Epic does not publish the exact triggers, so treat it as a sign to reset your password and check your account security.'
    },
    {
      question: 'Is a temporarily locked Epic account the same as a ban?',
      answer:
        'No. The temporarily locked message is a security lock that a password reset clears. Bans are sanctions with their own notice, and Epic has a separate process to review and appeal them.'
    },
    {
      question: 'What if I never get the Epic password reset email?',
      answer:
        'Check Spam and Promotions, search your inbox for "Epic Games", confirm the address has no typos and that your mailbox is not full. If it still does not arrive, ask your email provider whether it blocks help@support.epicgames.com.'
    },
    {
      question: 'Can I use my old password again after the reset?',
      answer:
        'No. Epic says a new password cannot match any of your last 5 passwords. It also needs at least 10 characters, at least one number and one letter, and no spaces.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-epic-games-account', label: 'How to recover a hacked Epic Games account' },
    { href: '/blog/epic-games-too-many-requests-error', label: 'Epic Games "too many requests" error' },
    { href: '/blog/epic-games-2fa-loop', label: 'Stuck in the Epic Games 2FA loop' },
    { href: '/guides/enable-fortnite-2fa', label: 'Enable Fortnite 2FA' }
  ]
};
