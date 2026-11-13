/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'activision-2fa-code-not-working',
  title: 'Activision 2FA code not working? Fix it in this order',
  excerpt:
    'Your Activision 2FA code keeps getting rejected and Call of Duty is waiting. Check the clock, the right app entry, then backup codes, before you contact support.',
  keyword: 'activision 2fa code not working',
  date: '2026-11-13',
  tag: 'Security',
  imageAlt: 'An Activision two-factor sign-in screen with a rejected six digit code and a checklist of fixes',
  body: [
    {
      type: 'p',
      text: 'You type the six digits from your authenticator, hit continue, and Activision says no. Again. Your Activision 2FA code not working is one of the most annoying ways to get stuck outside Call of Duty, because your password is fine and you are holding the phone that is supposed to fix this. The good news: most rejected codes come down to a few boring causes, and you can check all of them in about five minutes.'
    },
    {
      type: 'p',
      text: 'This guide goes through them in the order that saves the most time, using what Activision Support says about two-factor authentication. Menu names can shift a little between regions and updates, so match the wording to what you see on screen.'
    },
    { type: 'h2', text: 'First, know which kind of 2FA you have' },
    {
      type: 'p',
      text: 'Activision supports two methods, and they fail in different ways. Knowing which one is on your account decides which fixes even apply.'
    },
    {
      type: 'ul',
      items: [
        'Authenticator app: a six digit code from an app on your phone. Activision lists Authy, Duo Mobile, Google Authenticator and Microsoft Authenticator. This method comes with backup codes.',
        'SMS: a code texted to your mobile number. Activision says SMS does not have backup codes.'
      ]
    },
    {
      type: 'p',
      text: 'You can see what is set up under the Privacy & Security tab of your Activision account, in the Two-Factor Authentication section. If you cannot sign in to look, think back to setup: did you scan a QR code into an app, or type in a phone number? That answer is enough to pick the right section below.'
    },
    {
      type: 'tip',
      text: 'Do not hammer the sign-in button with guess after guess. Read the code fresh each time, type it once, and if it fails twice in a row, stop and work through the checks below.'
    },
    { type: 'h2', text: 'Authenticator app codes rejected: the quick checks' },
    {
      type: 'p',
      text: 'Activision says authenticator app codes expire, and the fix it gives is simple: let the app generate a new code and try again. Most rejections happen because the code rolled over while you were typing it. Here is the full list to go through, fastest first:'
    },
    {
      type: 'ol',
      items: [
        'Wait for a fresh code. When the timer in the app is about to run out, let it reset and type the new code right away.',
        'Check you are reading the right entry. If your app holds several accounts, it is easy to copy the code for Battle.net, Steam or an old Activision entry by mistake. Look for the one labeled Activision and confirm it matches the email you sign in with.',
        'Fix the phone clock. Authenticator apps make codes from the current time. If your phone clock is set manually and has drifted, every code it shows can be wrong. Set the date and time to automatic in your phone settings, then try a new code.',
        'Make sure you are on the 2FA screen, not an email check. Activision also has email verification for some actions. A code from your inbox and a code from your app are not interchangeable.',
        'Look for a duplicate entry. If you ever turned 2FA off and on again, your app may still hold the old entry next to the new one. Only the newest setup works. Once you are back in, delete the stale one so it cannot trip you up again.'
      ]
    },
    {
      type: 'p',
      text: 'Curious why the clock matters so much? Our [2FA code generator](/2fa-code-generator) shows how a six digit code is built from a secret and the current time, right in your browser. It makes it obvious why a phone that is a couple of minutes off produces codes the server refuses.'
    },
    { type: 'h2', text: 'Still rejected? Sign in with a backup code' },
    {
      type: 'p',
      text: 'If you set up the authenticator app method, you got a set of backup codes. This is exactly the moment they exist for. Activision describes the flow like this:'
    },
    {
      type: 'ol',
      items: [
        'Sign in to your Activision account with your email and password as usual.',
        'On the page that says ENTER TWO-FACTOR AUTHENTICATION CODE, select Sign-in with a Backup Code.',
        'Enter one of your backup codes. Each code works only once, so cross it off after you use it.'
      ]
    },
    {
      type: 'p',
      text: 'Cannot find them? Activision points players to the email sent when 2FA was turned on, with the subject Two-Factor Authentication Enabled. Search your inbox, spam and any archive folders for that subject line before you give up on them.'
    },
    {
      type: 'p',
      text: 'One catch for mobile players. Activision says backup codes will not work when logging in to Call of Duty: Warzone Mobile itself. Instead, sign in on the Activision website with a backup code, fix your 2FA there (next section), and then go back to the game with a working authenticator.'
    },
    { type: 'h2', text: 'After a backup code: reset 2FA so it works again' },
    {
      type: 'p',
      text: 'Getting in with a backup code is not the end of the job. If your app was producing bad codes, it will keep doing that next time. Activision recommends that after using a backup code you disable and re-enable two-factor authentication using an authenticator app you can access. That gives you a fresh link between the app and your account, and a new set of backup codes.'
    },
    {
      type: 'ol',
      items: [
        'Go to the Privacy & Security tab and open the Two-Factor Authentication section.',
        'Turn off the old authenticator setup, then select Enable on the Authenticator App row.',
        'Add the account in your app, enter the six digit code it shows plus your password, and select Activate.',
        'Save the new backup codes right away, and delete the old Activision entry from your app so you never read the wrong one again.'
      ]
    },
    {
      type: 'p',
      text: 'Activision is clear that backup codes should not be your main way to sign in, and that you should store them separately from your phone. That second part is the one people skip. Codes saved as a screenshot on the same phone as the authenticator vanish together the day the phone dies or gets reset. Our guide on how to [back up 2FA codes](/guides/back-up-2fa-codes) walks through better places to keep them.'
    },
    { type: 'h2', text: 'If you use SMS codes instead' },
    {
      type: 'p',
      text: 'SMS 2FA has its own rules on Activision accounts, and a couple of them surprise people:'
    },
    {
      type: 'ul',
      items: [
        'There are no backup codes for SMS. If a text never arrives, there is no code list to fall back on.',
        'Once SMS 2FA is turned on, Activision says you cannot disable it yourself from your account profile. You can still add an authenticator app and set it as your primary method.',
        'Some free-to-play PC accounts need SMS. Activision says this applies on any PC platform where you do not own a Call of Duty title released within the last two years.'
      ]
    },
    {
      type: 'p',
      text: 'If SMS is your only method and you cannot use it, for example because the number changed, Activision says to reach out to its support team for help. When you do get back in, add an authenticator app as your primary method. It gives you backup codes, which SMS never will.'
    },
    { type: 'h2', text: 'Out of options? Contact Activision Support' },
    {
      type: 'p',
      text: 'Sometimes none of the above works: the app is gone, the codes are used up or lost, and the SMS number is dead. Activision says to reach out to its support team when you have run out of backup codes or cannot access your authenticator app. One detail worth knowing before you ask: Activision has said its system cannot resend backup codes, so asking for the old ones again will not get you anywhere.'
    },
    {
      type: 'p',
      text: 'Use the official Activision Support site and choose the Activision Account topic with the two-factor authentication issue. It is worth having your account email, your Activision ID and the platforms you have linked on hand before you start. Never give your password or a code to anyone who messages you first claiming to be support.'
    },
    {
      type: 'p',
      text: 'If the code stopped working because someone else changed your security settings, treat it as a takeover, not a 2FA glitch. Our guide on how to [recover a hacked Activision account](/how-to-recover-a-hacked-activision-account) covers that path, and the [Call of Duty account security](/games/call-of-duty) page explains how linked platforms tie into your Activision ID.'
    },
    { type: 'h2', text: 'Make the next lockout a two minute fix' },
    {
      type: 'p',
      text: 'Every one of these problems is easier when you already know three things: which 2FA method the account uses, where the backup codes are, and which email the account is on. Most players only find out they do not know them when they are already locked out.'
    },
    {
      type: 'ul',
      items: [
        'Write down which method is active (authenticator app or SMS) and which app holds it.',
        'Store the current backup codes somewhere other than the phone, and update them every time you reset 2FA.',
        'Note your Activision ID, the account email and every platform linked to it.',
        'Use a unique password for Activision. Our [password generator](/password-generator) makes one in your browser.'
      ]
    },
    {
      type: 'p',
      text: 'That is the kind of thing LoginScout is built to hold. Each account is one card with the login, password, recovery email, 2FA details and recovery notes, encrypted on your device. Your Activision card can keep the backup codes and linked platforms right next to the login, alongside your Steam, Battle.net and console accounts. It works as a [gaming password manager](/gaming-password-manager) for every launcher you play on.'
    },
    {
      type: 'p',
      text: 'The free plan holds 5 accounts, which covers Activision and the platforms linked to it. [Create a free vault](/signup) and put your Activision backup codes in it today, before you need them.'
    }
  ],
  faqs: [
    {
      question: 'Why does my Activision authenticator code say it is invalid?',
      answer:
        'Authenticator codes expire quickly, so the most common cause is a code that rolled over while you typed it. Wait for a fresh code, make sure you are reading the Activision entry in your app, and set your phone clock to automatic time.'
    },
    {
      question: 'Where do I find my Activision backup codes?',
      answer:
        'You get them when you turn on authenticator app 2FA. Activision points players to the email sent at that time with the subject Two-Factor Authentication Enabled, so search your inbox, spam and archive folders for it.'
    },
    {
      question: 'Can I use an Activision backup code in Warzone Mobile?',
      answer:
        'No. Activision says backup codes will not work when logging in to Warzone Mobile itself. Sign in on the Activision website with a backup code, reset your 2FA there, then sign in to the game with your authenticator.'
    },
    {
      question: 'Can I turn off SMS two-factor on my Activision account?',
      answer:
        'Activision says that once SMS 2FA is enabled, you cannot disable it through your account profile. You can add an authenticator app and set it as your primary method, which also gives you backup codes.'
    },
    {
      question: 'What if I lost my phone and my Activision backup codes?',
      answer:
        'Contact Activision Support through the Activision Account topic and choose the two-factor authentication issue. Activision has said its system cannot resend backup codes, so have your account email, Activision ID and linked platforms on hand when you ask.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-activision-account', label: 'Recover a hacked Activision account' },
    { href: '/games/call-of-duty', label: 'Call of Duty account security' },
    { href: '/guides/back-up-2fa-codes', label: 'Back up your 2FA codes' },
    { href: '/2fa-code-generator', label: '2FA code generator' }
  ]
};
