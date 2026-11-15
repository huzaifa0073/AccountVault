/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'ubisoft-account-hacked-email-changed',
  title: 'Ubisoft account hacked and email changed: a recovery plan',
  excerpt:
    'Someone took your Ubisoft account and swapped the email. Here is the official recovery path, what to try first, and how to lock it down after.',
  keyword: 'ubisoft account hacked email changed',
  date: '2026-11-15',
  tag: 'Security',
  imageAlt: 'A Ubisoft account recovery checklist next to a locked email inbox',
  body: [
    {
      type: 'p',
      text: 'You go to launch Rainbow Six or Assassin\'s Creed, the password fails, and the reset email never shows up. That is the classic sign that your Ubisoft account was hacked and the email changed to one the attacker controls. Every reset you request now goes to their inbox, not yours.'
    },
    {
      type: 'p',
      text: 'It feels like a dead end. It is not. Ubisoft has a recovery route built for exactly this case, and there are a couple of shortcuts worth trying before you fill in a form. This guide walks through them in order, using what Ubisoft\'s own help pages say, then covers how to make sure it does not happen twice.'
    },
    { type: 'h2', text: 'First, secure the email you actually own' },
    {
      type: 'p',
      text: 'Before you touch Ubisoft, check the email account that used to be on your Ubisoft login. Attackers who get into a game account often got in through the email, or through a password you reused on both. If they still have your inbox, they can undo anything you fix on the Ubisoft side.'
    },
    {
      type: 'ol',
      items: [
        'Sign in to your email and change its password to something new and unique. A [password generator](/password-generator) makes this quick.',
        'Turn on two factor authentication for the email if it is not on already.',
        'Look for forwarding rules or filters you did not create. A hidden rule that forwards or deletes Ubisoft mail is a common trick.',
        'If you cannot get into the email at all, Ubisoft\'s help pages point you to your email provider for that part. Ubisoft cannot recover a Gmail or Outlook inbox for you.'
      ]
    },
    {
      type: 'p',
      text: 'Also search that inbox for messages from Ubisoft around the time things went wrong. Ubisoft says it may email you to verify it is you when it detects unusual activity, and a security email can tell you when the change happened.'
    },
    { type: 'h2', text: 'Try the quick routes before the recovery form' },
    {
      type: 'p',
      text: 'Ubisoft lists a few ways back in when the email no longer works. Try them in this order, because the first two can get you in within minutes.'
    },
    { type: 'h3', text: 'Sign in with a linked platform account' },
    {
      type: 'p',
      text: 'If you ever linked your Ubisoft account to another platform (a console account or Steam, for example), Ubisoft says you may be able to log in to the Account Management website using that other platform account. The attacker changing your email does not automatically remove that link. If it works, go straight to the security section and fix the email and password.'
    },
    { type: 'h3', text: 'Reset by text message' },
    {
      type: 'p',
      text: 'On the login page, choose "Can\'t log in?", then "I forgot my password", and enter the email you believe is on the account. Select "Don\'t have access to your email?" and, if a phone number is on the account, enter it. Ubisoft sends a code by SMS to that number so you can reset the password without the email.'
    },
    { type: 'h3', text: 'Fill in the Account Recovery Form' },
    {
      type: 'p',
      text: 'If there is no linked platform and no phone number, follow the same "Don\'t have access to your email?" step, then select "Visit Ubisoft Help" and fill out the Account Recovery Form. This is the official route when an attacker has changed the email, and it is the one that puts a real person on your case.'
    },
    {
      type: 'tip',
      text: 'Use the original email address you signed up with when the form asks for one, not the attacker\'s. The whole point of the form is to show the account was yours before the change.'
    },
    { type: 'h2', text: 'How to give the recovery form its best shot' },
    {
      type: 'p',
      text: 'Ubisoft\'s help pages do not publish a full list of what the form asks for, so go in with as much as you can find. Anything that ties you to the account before the hack helps the agent reviewing it.'
    },
    {
      type: 'ul',
      items: [
        'Every email address you might have used on the account, starting with the original one.',
        'Your Ubisoft username, plus the console or Steam accounts you linked.',
        'Receipts or order emails for games, DLC or a subscription you bought on the account.',
        'Roughly when you created the account and the country you played from.',
        'When you last signed in successfully and when you noticed something was wrong.'
      ]
    },
    {
      type: 'p',
      text: 'Be accurate rather than fast. A wrong guess can slow things down more than a blank field. And only submit once with full details instead of spamming several half filled requests.'
    },
    {
      type: 'p',
      text: 'One honest warning from Ubisoft\'s own pages: if an account has been closed, Ubisoft says it cannot restore the data or recover the account. Do not close a hacked account in a panic thinking it stops the attacker. Recover it instead.'
    },
    { type: 'h2', text: 'If your account gets locked during all this' },
    {
      type: 'p',
      text: 'Ubisoft can put a temporary lock on an account when it detects suspicious activity. That can happen right in the middle of a hack. You cannot remove a temporary lock yourself, and Ubisoft\'s pages say support cannot lift it on request either, so the lock has to run its course.'
    },
    {
      type: 'p',
      text: 'It is annoying, but it is also working in your favor, because it slows the attacker down too. Once the account is unlocked, Ubisoft strongly recommends changing the password and turning on 2-Step verification straight away. Do both before you launch a single game.'
    },
    { type: 'h2', text: 'Once you are back in, lock it down' },
    {
      type: 'p',
      text: 'Getting the account back is half the job. Here is what to do in the first ten minutes, based on Ubisoft\'s own security advice.'
    },
    {
      type: 'ol',
      items: [
        'Change the email back to one you control. Ubisoft does not let you change the email again if it was changed recently, and it will not accept an address that is, or recently was, on another Ubisoft account. If the change is blocked, wait, or ask support while your recovery case is open.',
        'Set a new password. Ubisoft asks for at least eight characters with upper and lower case letters, a number and a special character. Make it unique to Ubisoft and check it with a [password strength checker](/password-strength-checker) if you like.',
        'Turn on 2-Step verification. After that, every login from an untrusted device needs a code. You can use an authenticator app or email codes, and Ubisoft may ask you to add a recovery phone number first.',
        'Save your recovery codes. Ubisoft gives you a set of single use recovery codes when you turn on 2-Step verification, and its support FAQ says they only show during setup and support cannot look them up for you. See our guide to [backing up 2FA codes](/guides/back-up-2fa-codes).',
        'Check the login history in the Security section of the Account Management website for sign ins you do not recognize.',
        'Review your linked accounts on the Account Information page and make sure every console and Steam account listed is yours.'
      ]
    },
    {
      type: 'p',
      text: 'Be careful with that last step. Ubisoft warns that linking and unlinking can permanently affect your games through crossplay and cross progression, and your subscriptions. While a platform is unlinked you cannot access content bought from that platform\'s store, and you can only relink the same platform account you originally connected. So only unlink something you are sure is not yours, and contact Ubisoft if a stranger\'s account is linked.'
    },
    { type: 'h2', text: 'How Ubisoft accounts usually get taken' },
    {
      type: 'p',
      text: 'Most hijacks are not clever. They come from a few boring mistakes that are easy to fix.'
    },
    {
      type: 'ul',
      items: [
        'A reused password. One leak from some other site, and attackers try that email and password everywhere, including Ubisoft.',
        'A fake login page or fake support message. Ubisoft says its representatives will never ask you for your password. Anyone who does is not Ubisoft.',
        'Sharing the login with a friend or a "booster". Ubisoft tells players never to share account credentials, and once someone else has them you lose control of where they end up.',
        'No 2-Step verification. Without it, a correct password is all anyone needs.'
      ]
    },
    {
      type: 'p',
      text: 'If you get an email saying Ubisoft spotted suspicious activity, do not click through from the message. Open the Ubisoft site yourself, sign in, and follow the advice Ubisoft gives for those emails: change your password, enable 2-Step verification and update your email if needed.'
    },
    { type: 'h2', text: 'Keep the details that make recovery easy' },
    {
      type: 'p',
      text: 'Look back at the recovery form list. Original email, username, linked accounts, purchase dates, recovery codes. Most people cannot find half of that on a bad day, which is why recovery drags on. Writing it down once, somewhere safe, turns the next lockout into a five minute fix.'
    },
    {
      type: 'p',
      text: 'That is what LoginScout is for. It keeps your gaming logins, 2FA details and recovery notes together in a private vault that is encrypted on your device, so the Ubisoft entry can sit right next to Steam, Epic and the rest. Read more about how it works on the [gaming password manager](/gaming-password-manager) page.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'Secure the email you own first. Then try signing in through a linked platform, then the SMS reset, and if neither works, use "Don\'t have access to your email?" and the Account Recovery Form with as much proof as you can gather. Never close the account in a panic. Once you are back in, fix the email, set a unique password, turn on 2-Step verification and save the recovery codes. If you want one place to keep all of that, you can [create a free vault](/signup) for up to five accounts.'
    }
  ],
  faqs: [
    {
      question: 'Can I recover my Ubisoft account if the hacker changed the email?',
      answer:
        'Yes, in most cases. If you cannot sign in through a linked platform or reset by SMS, choose "Don\'t have access to your email?" on the login page and fill out the Account Recovery Form from Ubisoft Help with proof the account was yours.'
    },
    {
      question: 'Why can\'t I change my Ubisoft email back right away?',
      answer:
        'Ubisoft blocks a new email change for security reasons if the email was changed recently. It also refuses addresses that are, or recently were, linked to another Ubisoft account. Wait it out, or raise it with support if you have an open recovery case.'
    },
    {
      question: 'Can Ubisoft support remove a temporary lock on my account?',
      answer:
        'No. Ubisoft says temporary locks placed after suspicious activity cannot be removed on request, so you have to wait for them to end. Once the account unlocks, change your password and turn on 2-Step verification.'
    },
    {
      question: 'I lost my Ubisoft 2-Step verification recovery codes. What now?',
      answer:
        'If you can still sign in, Ubisoft says you can deactivate 2-Step verification and turn it back on to get a new set of codes. If you are locked out with no codes and no authenticator, contact Ubisoft support, since support cannot look up old codes for you.'
    },
    {
      question: 'Should I delete my Ubisoft account after it was hacked?',
      answer:
        'No. Ubisoft says it cannot restore data or recover an account once it has been closed, so deleting it means losing your games and progress for good. Recover the account and secure it instead.'
    }
  ],
  related: [
    { href: '/guides/back-up-2fa-codes', label: 'How to back up your 2FA codes' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/how-to-recover-a-hacked-ea-account', label: 'How to recover a hacked EA account' },
    { href: '/password-generator', label: 'Free password generator' }
  ]
};
