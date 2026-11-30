/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'epic-games-invalid-credentials-error',
  title: 'Epic Games invalid credentials error: why it happens and the fix',
  excerpt:
    'Epic keeps saying Invalid Credentials even though your password is right? Here are the real causes, from autofill to Google sign in, and the fix for each.',
  keyword: 'epic games invalid credentials error',
  date: '2026-11-30',
  tag: 'Guides',
  imageAlt: 'An Epic Games sign in form showing an invalid credentials error',
  body: [
    {
      type: 'p',
      text: 'You type your password, hit Sign In, and Epic Games throws back "Invalid Credentials". You try again, slower this time. Same error. The annoying part is that this error is usually not about a hacked account or a broken server. It almost always means the exact email and password pair Epic received does not match an account, and there are a handful of sneaky reasons that can happen even when you are sure you typed it right.'
    },
    {
      type: 'p',
      text: 'This guide walks through every cause Epic itself lists, in the order worth checking, plus the one that catches a lot of Fortnite players: an account that was created with Google, Facebook or Apple and never had a password at all.'
    },
    { type: 'h2', text: 'What the Invalid Credentials error actually means' },
    {
      type: 'p',
      text: 'Epic\'s own help page on sign in errors says it plainly: Invalid Credentials points to a wrong email address or a wrong password. That is it. It is not a ban message, and it is not the same thing as the "too many attempts" rate limit or a locked account. Those have their own messages.'
    },
    {
      type: 'p',
      text: 'So the question is never "is Epic broken?" It is "what is getting sent that is different from what I think I typed?" The usual suspects are below.'
    },
    {
      type: 'ul',
      items: [
        'You are using a different email from the one on the Epic account. Very common if you have an old school email and a newer one.',
        'Your browser or password manager is autofilling an old saved password for epicgames.com.',
        'Your keyboard is set to a different language or layout, so special characters and some letters come out wrong.',
        'The account was made by signing in with Google, Facebook or Apple, so there is no Epic password to type.',
        'The account was made through a console, and you are trying the console password instead of an Epic one.'
      ]
    },
    { type: 'h2', text: 'Fix it in this order' },
    {
      type: 'p',
      text: 'Work down this list. Most people are back in by step three.'
    },
    {
      type: 'ol',
      items: [
        'Check the email. Epic says to confirm you are using the email address that belongs to the Epic account. If you have two or three emails, try each one you might have used, carefully, rather than hammering the same one.',
        'Turn off autofill and type it by hand. Epic specifically suggests disabling browser autofill. A saved password from two resets ago will fail every time, and you will never see it because it shows up as dots.',
        'Check your keyboard language. Epic also says to make sure your keyboard is set to your default language. A switched layout can turn symbols and some letters into different characters without you noticing. Typing the password into a plain text box first, then looking at it, is a quick way to spot this.',
        'Reset the password. If the first three do not work, use Forgot Password on the sign in page. It is the official fix for a password you are not sure of, and it also proves the email you are using is the right one, because the reset email only goes to the address on the account.',
        'Still stuck with details you know are correct? Epic\'s guidance for errors that will not clear is to contact Player Support through the Contact Us option on its help site.'
      ]
    },
    {
      type: 'tip',
      text: 'Do not keep retrying the same password over and over. Repeated failed sign ins can trigger Epic\'s temporary rate limit, which adds a wait on top of the original problem. Our [too many requests guide](/blog/epic-games-too-many-requests-error) covers that one.'
    },
    { type: 'h2', text: 'The Google, Facebook or Apple trap' },
    {
      type: 'p',
      text: 'This one deserves its own section because it confuses a lot of people. If you first made your Epic account by clicking Sign in with Google, Facebook or Apple, Epic never asked you to create a password. Epic has a help article for exactly this situation. The account works fine through the social button, but if you ever try the email and password form, there is nothing for your password to match.'
    },
    {
      type: 'p',
      text: 'Epic\'s fix is simple. Go to the Epic sign in page, choose to sign in with email, enter the email address of your Google, Facebook or Apple account, and click Forgot password. Epic sends a reset link to that inbox. Once you set a password, you can sign in with email and password, and Epic says you can still keep using the social login too.'
    },
    {
      type: 'p',
      text: 'If you do not remember which button you used back then, try signing in with each linked option first before resetting anything. And once you are in, write down which method the account uses. Future you will thank you.'
    },
    { type: 'h2', text: 'Console accounts and linking errors' },
    {
      type: 'p',
      text: 'Lots of Fortnite players started on PlayStation, Xbox or Switch, and their console account was linked to Epic automatically. Two things trip people up here.'
    },
    {
      type: 'ul',
      items: [
        'Your PlayStation, Xbox or Nintendo password is not your Epic password. Those are separate accounts. If you only ever signed in on console, use the console icon on the Epic sign in page, or reset the Epic password through the email on the Epic account.',
        'If you get an error while linking a console to an existing Epic account, Epic says that means the password you entered for the Epic account was wrong. Reset the Epic password first, then try the link again.',
        'If you are not sure which Epic account your console is tied to, Epic suggests opening the Epic sign in page in an incognito window, picking your console icon, and signing in with your console login to see which account comes up.'
      ]
    },
    {
      type: 'p',
      text: 'If the link itself is the mess, our guide on [how to unlink an Epic account from a console](/blog/how-to-unlink-epic-account-from-console) explains how unlinking works and what to save before you do it.'
    },
    { type: 'h2', text: 'When you do not remember the email at all' },
    {
      type: 'p',
      text: 'Sometimes the real problem is that you have no idea which email the account is on. Epic has a self service "Search for your email" tool on its help site. You give it your Epic display name, Account ID, or the display name of a linked console or social account. If it finds a match, Epic sends a message to the email on that account, so you still need access to that inbox to see it.'
    },
    {
      type: 'p',
      text: 'Epic also suggests two quick checks first: look in your browser\'s saved passwords for anything on epicgames.com, and try signing in through a linked PlayStation, Xbox, Nintendo, Facebook or Google account. If you know the email but can no longer open it, that is a different problem. Our guide on [losing access to the email on your Epic account](/blog/epic-games-lost-access-to-email) covers that route.'
    },
    { type: 'h2', text: 'What if it is not you at all?' },
    {
      type: 'p',
      text: 'Most Invalid Credentials errors are a typo, autofill or a forgotten sign in method. But if your password suddenly stopped working on an account you use every day, and a reset email does not arrive at the address you have always used, take it seriously. Someone may have changed the password or the email.'
    },
    {
      type: 'ul',
      items: [
        'Check every inbox you own for Epic emails about a password or email change you did not make.',
        'Secure your email account first, since whoever controls it can reset the Epic password.',
        'Follow the steps in our guide to [recovering a hacked Epic Games account](/how-to-recover-a-hacked-epic-games-account), which covers Epic\'s official recovery request.'
      ]
    },
    { type: 'h2', text: 'Stop this happening again' },
    {
      type: 'p',
      text: 'The Invalid Credentials error is really a record keeping problem. You lose track of which email, which password, or which sign in button a particular account uses. A few habits fix that for good:'
    },
    {
      type: 'ol',
      items: [
        'Save the exact sign in email for every Epic account, including alts and anything made on console.',
        'Note the sign in method: email and password, Google, Facebook, Apple, or a console.',
        'Use one strong, unique password per account. Our free [password generator](/password-generator) makes one in your browser.',
        'Turn on two factor authentication, and keep backup codes with the account. The [Fortnite 2FA guide](/guides/enable-fortnite-2fa) walks through it.',
        'Update your record the moment you change a password, so autofill and your notes never fall out of sync.'
      ]
    },
    {
      type: 'p',
      text: 'LoginScout is built for exactly this. It keeps each gaming login with its email, password, 2FA codes and recovery notes in one vault that is encrypted on your device, so you know which email and which method every account uses before you ever hit an error. You can [start a free vault](/signup) for up to five accounts, and Premium holds up to 100.'
    }
  ],
  faqs: [
    {
      question: 'Why does Epic Games say invalid credentials when my password is correct?',
      answer:
        'Epic says the error means the email or password it received does not match. If you are sure of both, turn off browser autofill and check that your keyboard is set to your default language, then type the password by hand.'
    },
    {
      question: 'I made my Epic account with Google. Why can I not sign in with a password?',
      answer:
        'Accounts created through Google, Facebook or Apple do not get a password by default. Use Forgot password on the email sign in page with that same email, set a password from the reset link, and you can then use either method.'
    },
    {
      question: 'Is my console password the same as my Epic Games password?',
      answer:
        'No. PlayStation, Xbox and Nintendo accounts are separate from your Epic account. Sign in with the console icon on the Epic page, or reset the Epic password through the email on the Epic account.'
    },
    {
      question: 'What should I do if a password reset does not fix the error?',
      answer:
        'Make sure the reset email went to the address you are signing in with and that you are not hitting a rate limit. If the error still will not clear with correct details, Epic recommends opening a ticket with Player Support.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-epic-games-account', label: 'Recover a hacked Epic Games account' },
    { href: '/blog/epic-games-account-temporarily-locked', label: 'Epic Games account temporarily locked' },
    { href: '/blog/epic-games-2fa-loop', label: 'Stuck in an Epic Games 2FA loop' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' }
  ]
};
