/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'epic-games-sms-2fa-not-available',
  title: 'Epic Games SMS 2FA not available? What it means and what to use',
  excerpt:
    'Epic says SMS 2FA is not available for your number or region? Here is why Epic blocks some numbers and how to switch to an authenticator app or email codes.',
  keyword: 'epic games sms 2fa not available',
  date: '2026-12-21',
  tag: 'Guides',
  imageAlt: 'An Epic Games two-factor setup screen showing that SMS is not available for the phone number entered',
  body: [
    {
      type: 'p',
      text: 'You go to turn on SMS 2FA for your Epic Games account, type in your number, and Epic tells you SMS is not available. Or worse, the sign in screen wants a text code that never comes. It feels like your phone is the problem. Usually it is not. Epic simply does not send 2FA texts to every number or every country, and when that happens the fix is to stop relying on SMS and move to a method that works everywhere.'
    },
    {
      type: 'p',
      text: 'This guide covers what Epic Games Support says about the error, why some regions lose SMS entirely, how to sign in when the text never arrives, and which method to switch to. Everything here comes from Epic\'s own help articles. No workarounds that dodge Epic\'s rules, because you do not need any.'
    },
    { type: 'h2', text: 'What "SMS is not available" actually means' },
    {
      type: 'p',
      text: 'Epic Support says this error means SMS 2FA cannot be delivered to your phone number. It gives two reasons: your number is not supported, or SMS 2FA is not available in your region. You may also see the wording "SMS to this region is not supported." Same root cause, slightly different message.'
    },
    {
      type: 'p',
      text: 'Notice what is missing from that list: your account being banned, locked or hacked. This message is about where the text would go, not about the account itself. Your password still works and your other 2FA methods are still there.'
    },
    {
      type: 'ul',
      items: [
        'You see it while setting up 2FA: Epic will not accept the number for SMS. Pick another method instead (covered below).',
        'You see it while signing in: SMS was already your method, but Epic can no longer deliver to it. Use "Try another way" to get in, then change methods.',
        'No error, but the text never arrives: jump to the section on codes that do not show up.'
      ]
    },
    { type: 'h2', text: 'Why Epic turns off SMS in some countries' },
    {
      type: 'p',
      text: 'Epic has a help article titled "Why is SMS 2FA Not Available in My Country?" In it, Epic says it disables SMS in regions where it sees high rates of SMS abuse. The countries it lists are Sri Lanka, Malaysia, Mexico, Azerbaijan, Senegal, Niger and Russia.'
    },
    {
      type: 'p',
      text: 'For accounts in those regions, Epic says that if you do not switch methods yourself, it will automatically start sending your future 2FA requests to the email address on your account. That is a safety net, not a recommendation. Epic\'s own suggestion is to set up an authenticator app instead. Exact cutoff dates are in that article and can change, so check it if you are in one of those countries.'
    },
    {
      type: 'p',
      text: 'Epic also has a separate article about players in Türkiye not receiving SMS 2FA codes. It says Epic is investigating those reports, and until then it points players to email verification or another 2FA method. If you are in Türkiye and your texts stopped, that is the reason, and switching methods is the fix.'
    },
    {
      type: 'tip',
      text: 'If you are in one of the listed countries, do not wait for Epic to flip you to email. Set up an authenticator app today while you can still sign in easily.'
    },
    { type: 'h2', text: 'How to sign in when the SMS code will not come' },
    {
      type: 'p',
      text: 'If SMS is your current 2FA method and Epic cannot deliver to it, you are not stuck. Epic Support says to use "Try another way" on the 2FA screen.'
    },
    {
      type: 'ol',
      items: [
        'Enter your email and password as normal.',
        'When Epic asks for the SMS code, select "Try another way" instead of waiting.',
        'Pick email verification or your authenticator app, whichever you have set up.',
        'Enter the code from that method. For email, check spam and give it a few minutes before resending.',
        'Once you are in, go straight to the Password and security section of your account settings to change your 2FA setup.'
      ]
    },
    {
      type: 'p',
      text: 'Email codes not showing up either? We wrote a whole guide on [Epic 2FA emails that do not arrive](/blog/epic-games-2fa-email-not-sending). And if the code is accepted but you keep landing back on the sign in page, that is a different problem: the [Epic Games 2FA loop](/blog/epic-games-2fa-loop).'
    },
    { type: 'h2', text: 'Switch to an authenticator app (the better option anyway)' },
    {
      type: 'p',
      text: 'Epic lists three 2FA methods: an authenticator app, SMS and email. Its security guidance says an authenticator app gives the strongest protection. It also does not care which country you are in or what your carrier does, because the codes are generated on your phone, not sent to it. That makes it the obvious replacement when SMS is not available.'
    },
    {
      type: 'ol',
      items: [
        'Sign in on the Epic Games website and open Password and security.',
        'Under Two-Factor Authentication, find the authenticator app option and select Set up.',
        'Follow the on-screen steps to add your Epic account to your authenticator app.',
        'Type the code the app shows to confirm it. Epic updates the account and sends you a confirmation email.',
        'Save the backup codes Epic gives you when you first turn on the app. They are your way back in if you lose the phone.',
        'If you now have more than one method, use the menu next to the one you want to make it your primary method.'
      ]
    },
    {
      type: 'p',
      text: 'Once the app works, you can remove SMS from the same Password and security page so Epic stops trying to text a number it cannot reach. Want the clicks with screenshots? Our guide to [enable Fortnite 2FA](/guides/enable-fortnite-2fa) walks through the same settings, since Fortnite uses your Epic account.'
    },
    {
      type: 'p',
      text: 'If you do not want an app at all, email 2FA is the other option Epic offers. It works anywhere you can get mail, but it is only as safe as your inbox, so make sure that email account has its own strong password and 2FA.'
    },
    { type: 'h2', text: 'Other reasons SMS might not be an option' },
    {
      type: 'p',
      text: 'Not every "no SMS" situation is about the region. Two more cases come up.'
    },
    {
      type: 'ul',
      items: [
        'Cabined accounts. Epic says cabined accounts (accounts for younger players) cannot use SMS for two-factor authentication until a parent or guardian gives permission. Those accounts can still use email or an authenticator app.',
        'Your specific number. Epic says some regional numbers are not supported even where SMS works in general. If Epic rejects one number, its advice is to use a different number or set up another method, such as an authenticator app.'
      ]
    },
    {
      type: 'p',
      text: 'Whatever the reason, the answer ends up the same: an authenticator app or email. There is no setting or trick that forces Epic to send texts to a number it has decided not to support, and sites that claim otherwise are not worth your login.'
    },
    { type: 'h2', text: 'If you have lost every 2FA method' },
    {
      type: 'p',
      text: 'The tricky case is when SMS was your only method, the texts stopped, and you never set up email or an app. "Try another way" still gives you options like backup codes and an email code. If none of those work, use "Trouble signing in?" on the Epic sign in page and follow the route for lost access to your authentication methods.'
    },
    {
      type: 'p',
      text: 'If anything else looks off, like a changed email, password reset messages you did not ask for, or purchases you did not make, treat it as a possible takeover rather than a delivery problem. Our guide on [how to recover a hacked Epic Games account](/how-to-recover-a-hacked-epic-games-account) covers that path.'
    },
    { type: 'h2', text: 'Keep your 2FA setup where you can find it' },
    {
      type: 'p',
      text: 'Most 2FA lockouts are not hacks. They are "which method was it again?" and "where did I put the backup codes?" moments. A little prep fixes that.'
    },
    {
      type: 'ul',
      items: [
        'Write down which 2FA method each gaming account uses, and which phone the app lives on.',
        'Store backup codes away from your phone. Our guide to [back up your 2FA codes](/guides/back-up-2fa-codes) shows a few good ways.',
        'Keep automatic date and time on, so authenticator codes do not drift and get rejected.',
        'Check the email on your Epic account is one you can still open.'
      ]
    },
    {
      type: 'p',
      text: 'LoginScout was built for exactly this. Each gaming account gets a card with the login, password, recovery notes and 2FA details together, encrypted on your device, and the built in [authenticator](/authenticator) can keep codes right next to the account they protect. When Epic switches you away from SMS, you update one card and you are done.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'Epic Games SMS 2FA is not available when your number is not supported or your region has SMS turned off. Epic disables SMS in places with high SMS abuse and moves those accounts to email if you do nothing. If you cannot get a text, use "Try another way" to sign in with email or an authenticator app, then set up an authenticator in Password and security and save the backup codes. Then put all of it somewhere you will actually find it. You can [create a free vault](/signup) for up to five accounts.'
    }
  ],
  faqs: [
    {
      question: 'Why does Epic Games say SMS 2FA is not available?',
      answer:
        'Epic says it means SMS 2FA cannot be delivered to your number, either because the number is not supported or because SMS 2FA is not available in your region. Use an authenticator app or email 2FA instead.'
    },
    {
      question: 'Which countries can not use Epic SMS 2FA?',
      answer:
        'Epic\'s help article lists Sri Lanka, Malaysia, Mexico, Azerbaijan, Senegal, Niger and Russia as regions where it disables SMS because of high SMS abuse. It has a separate article about players in Türkiye not receiving SMS codes while it investigates.'
    },
    {
      question: 'How do I log into Epic if the SMS code never arrives?',
      answer:
        'Select "Try another way" on the 2FA screen and choose email verification or your authenticator app. Once you are in, change or remove SMS in the Password and security section of your account settings.'
    },
    {
      question: 'What is the best replacement for Epic SMS 2FA?',
      answer:
        'An authenticator app. Epic says it gives the strongest protection, and because codes are generated on your phone it works in every region. Save the backup codes Epic shows when you set it up.'
    },
    {
      question: 'Why can my child\'s Epic account not use SMS 2FA?',
      answer:
        'Epic says cabined accounts for younger players cannot use SMS two-factor authentication until a parent or guardian gives permission. They can still use email or an authenticator app for 2FA.'
    }
  ],
  related: [
    { href: '/guides/enable-fortnite-2fa', label: 'Enable Fortnite 2FA' },
    { href: '/blog/epic-games-2fa-email-not-sending', label: 'Epic Games 2FA email not sending' },
    { href: '/blog/epic-games-2fa-loop', label: 'Stuck in the Epic Games 2FA loop' },
    { href: '/how-to-recover-a-hacked-epic-games-account', label: 'How to recover a hacked Epic Games account' }
  ]
};
