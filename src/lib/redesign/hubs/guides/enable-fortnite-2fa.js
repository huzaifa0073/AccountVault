import { defineSecurityGuide } from '../define.js';

const EPIC_2FA =
  'https://www.epicgames.com/help/account-c-45487929/account-security-c-38978022/two-factor-authentication-2fa-and-how-to-enable-it-a10075388';
const EPIC_2FA_METHODS =
  'https://www.epicgames.com/help/account-c-45487929/account-security-c-38978022/what-two-factor-authentication-2fa-methods-are-available-to-use-with-my-epic-games-account-a11272697';
const EPIC_LOCKED_OUT =
  'https://www.epicgames.com/help/account-c-45487929/account-security-c-38978022/my-authenticator-app-or-sms-two-factor-authentication-2fa-has-locked-me-out-of-my-account-a22922707';
const EPIC_SAFETY = 'https://safety.epicgames.com/policies/account-security';
const FORTNITE_2FA_NEWS = 'https://www.fortnite.com/news/2fa';
const EPIC_CABINED = 'https://www.epicgames.com/site/cabinedaccounts';

export default defineSecurityGuide({
  path: '/guides/enable-fortnite-2fa',
  reviewed: '2026-11-01',
  kicker: 'Fortnite 2FA',
  title: 'How to enable 2FA on Fortnite on PC, PS5, Xbox, Switch and mobile',
  metaTitle: 'How to Enable 2FA on Fortnite (Epic Games): Every Method',
  description:
    'Turn on Fortnite 2FA in five minutes: set up an Epic method from any device, claim the Boogie Down emote, save your 8-digit backup codes and fix setup errors.',
  cardBlurb: 'Turn on Epic 2FA from any device, claim Boogie Down, keep the backup codes.',
  lede:
    'Fortnite 2FA is really Epic Games 2FA: you switch it on once, on your Epic account, and it covers you whichever platform you play on. It takes about five minutes, unlocks gifting and competitive play, and gets you the Boogie Down emote. Here is the exact path, method by method, plus what to do when the code never shows up.',
  facts: {
    heading: 'Fortnite 2FA in one table',
    intro: 'Taken from Epic’s help articles and safety pages, linked per row.',
    rows: [
      {
        label: 'Setting to open',
        value: 'Password and security in your Epic Games account, under the Two-Factor Authentication heading.',
        source: EPIC_2FA
      },
      {
        label: 'Methods you can choose',
        value: 'Epic Authenticator, an authenticator app, SMS text message, or email.',
        source: EPIC_2FA_METHODS
      },
      {
        label: 'Authenticator apps Epic names',
        value: 'Google Authenticator, LastPass Authenticator, Microsoft Authenticator and Authy.',
        source: EPIC_2FA_METHODS
      },
      {
        label: 'Needed for',
        value: 'Gifting in Fortnite, Fortnite competitive events, and claiming some free games on the Epic Games Store.',
        source: EPIC_2FA
      },
      {
        label: 'Also needed for',
        value: 'Fortnite tournaments, the Support-A-Creator program and the EOS Developer Portal.',
        source: EPIC_SAFETY
      },
      {
        label: 'Reward',
        value: 'The Boogie Down emote, granted right after you enable 2FA.',
        source: EPIC_SAFETY
      },
      {
        label: 'Save the World extras',
        value: '50 Armory slots, 10 Backpack slots and a Legendary Troll Stash Llama, per Epic’s 2FA announcement.',
        source: FORTNITE_2FA_NEWS
      },
      {
        label: 'Backup codes',
        value: '8-digit codes, provided when you first enable 2FA with an authenticator app.',
        source: EPIC_LOCKED_OUT
      },
      {
        label: 'SMS limits',
        value: 'Some regional numbers get “SMS to this region is not supported”. Cabined Accounts cannot use SMS 2FA until a parent consents.',
        source: EPIC_CABINED
      }
    ]
  },
  stepsHeading: 'How to turn on 2FA for Fortnite, step by step',
  steps: [
    {
      title: 'Sign in at epicgames.com on a phone or computer',
      body: 'Use a browser, not the game. Sign in with the same Epic account your Fortnite progress is on. On a console, that is the Epic account your PlayStation, Xbox or Nintendo account is linked to.'
    },
    {
      title: 'Open Password and security',
      body: 'Go to your account settings and choose Password and security. Scroll to the Two-Factor Authentication section, which lists every method with a Set up button next to it.'
    },
    {
      title: 'Click Set up next to the method you want',
      body: 'For the strongest everyday option, pick Epic Authenticator or Authenticator App. SMS and email work too, and you can add them later as backups.'
    },
    {
      title: 'Enter the code Epic sends you',
      body: 'Type in the code from your email, your text messages or your authenticator app. Epic switches the method on and sends a confirmation email to your account address.'
    },
    {
      title: 'Copy the backup codes before you leave the page',
      body: 'If you set up an authenticator app, Epic shows a list of 8-digit backup codes. Save them somewhere off the phone right now; this is the step people skip and regret.'
    },
    {
      title: 'Choose your primary method and check your locker',
      body: 'With more than one method on, open the three-dot menu next to your favorite and pick Make my primary 2FA method. Then open Fortnite and look for the Boogie Down emote.'
    }
  ],
  benefitsHeading: 'What switching on 2FA gets you in Fortnite',
  benefits: [
    {
      title: 'Gifting',
      body: 'You cannot send gifts from the Item Shop without 2FA on the account. Turn it on before a friend’s birthday, not during it.'
    },
    {
      title: 'Competitive and tournaments',
      body: 'Fortnite competitive events and tournaments require 2FA, so it has to be on before you try to register.'
    },
    {
      title: 'Support-A-Creator',
      body: 'Creators in the Support-A-Creator program need 2FA on their Epic account too.'
    },
    {
      title: 'Boogie Down, free',
      body: 'Epic hands over the Boogie Down emote as a thank-you. Save the World players also get extra Armory and Backpack slots and a Legendary Troll Stash Llama.'
    }
  ],
  sections: [
    {
      id: 'console',
      heading: 'Playing on PS5, Xbox, Switch or mobile?',
      paragraphs: [
        'People search for “how to enable 2FA on Fortnite on PS5” or “on Switch” because they expect a switch in the console menus. Epic’s instructions point to the Password and security page of your Epic account, which you open in a web browser. A phone is perfect for this, even if you only ever play on a console.',
        'Because 2FA belongs to the Epic account and not to the console, setting it up once protects the account wherever you play. When you next sign in to Epic on a new device, a browser you have cleared, or after more than 30 days away, Epic asks for a code.',
        'If you are not sure which Epic account your console uses, check Linked accounts in your Epic settings before you start. Turning on 2FA on the wrong account is an easy way to miss the emote.'
      ],
      links: [{ href: '/blog/how-to-unlink-epic-account-from-console', label: 'Which Epic account is my console linked to?' }]
    },
    {
      id: 'methods',
      heading: 'Setting up each Epic 2FA method',
      paragraphs: [
        'Each method has its own small quirks. Here is what to expect from each one during setup and at sign-in.'
      ],
      items: [
        {
          title: 'Epic Authenticator',
          body: 'Built into the Epic Games App and the Epic Games Store App. At sign-in you get a number-match prompt in the app and tap the number shown on your screen.'
        },
        {
          title: 'Authenticator app',
          body: 'Add Epic to an app such as Google Authenticator or Microsoft Authenticator, then type the code it shows. This is the method that comes with backup codes.'
        },
        {
          title: 'SMS',
          body: 'Epic texts a code to your phone. If you see “SMS to this region is not supported”, use another number or another method.'
        },
        {
          title: 'Email',
          body: 'Epic sends the code to the email address on your Epic account. Easy, but only as safe as that inbox.'
        }
      ]
    },
    {
      id: 'troubleshooting',
      heading: 'When the 2FA setup code does not arrive',
      paragraphs: [
        'Epic has separate help articles for email codes that never arrive, SMS codes that never arrive, and an “An error occurred in our internal service” message during setup. That error message itself tells you to try again in a few minutes, and waiting is the first fix to try.',
        'For email codes, check spam and promotions folders and make sure you are reading the inbox that is actually on your Epic account. Our walkthrough covers filters, typos and the console sign-in codes that are not from Epic at all.',
        'If your account is a Cabined Account, the SMS option will not work until a parent finishes the account setup. Use an authenticator app or email instead.'
      ],
      links: [
        { href: '/blog/epic-games-2fa-email-not-sending', label: 'Epic 2FA email not sending: what to check' },
        { href: '/blog/epic-games-2fa-loop', label: 'Stuck in an Epic 2FA loop' }
      ]
    },
    {
      id: 'change-or-remove',
      heading: 'New phone, new number, or turning 2FA off',
      paragraphs: [
        'To move SMS codes to a new number, sign in, open Password and security, click the three dots next to SMS, choose Remove Method and confirm. Then click Set up again, enter the new number, and confirm it with the code Epic texts you.',
        'Moving an authenticator app works the same way: remove the old method while you can still sign in, then set it up on the new phone. If the old phone is already gone, use Try another way at the 2FA prompt to get an email code or enter a backup code, then fix the method once you are in.',
        'You can switch 2FA off from the same page, but you lose gifting and competitive access, and Epic recommends turning it back on.'
      ],
      links: [{ href: '/games/fortnite', label: 'Fortnite account security hub' }]
    },
    {
      id: 'backup-codes',
      heading: 'Where to keep Epic backup codes',
      paragraphs: [
        'A backup code is your spare key. At the 2FA prompt, Try another way leads to an option for entering one of your 8-digit codes. Any one of them signs you in.',
        'Keep them off the phone that runs your authenticator, because losing that phone is exactly when you need them. A printed copy at home works. So does a password vault: LoginScout can hold the codes in the notes on your Epic card, where you cross each one off as you use it. If you would rather keep your second factor completely separate from your passwords, a paper copy is the cleaner choice.'
      ],
      links: [{ href: '/guides/back-up-2fa-codes', label: 'Backup codes on every gaming platform' }]
    }
  ],
  hubLinksHeading: 'More Fortnite and Epic account help',
  hubLinks: [
    { href: '/games/fortnite', label: 'Fortnite account security', body: 'Linked consoles, scams and what to keep on your vault card.' },
    { href: '/blog/epic-games-2fa-loop', label: 'Epic 2FA loop fixes', body: 'When Epic keeps asking for a code on the same device.' },
    { href: '/blog/epic-games-2fa-email-not-sending', label: 'Epic 2FA email not sending', body: 'Folders, filters and the wrong-inbox problem.' },
    { href: '/how-to-recover-a-hacked-epic-games-account', label: 'Hacked Epic account recovery', body: 'If someone else changed the password or email.' },
    { href: '/how-to-make-a-fortnite-account', label: 'How to make a Fortnite account', body: 'Official Epic signup, then turn 2FA on.' },
    { href: '/authenticator', label: 'Authenticator codes in LoginScout', body: 'Keep TOTP codes next to the login they belong to.' }
  ],
  faqs: [
    {
      question: 'How do I enable 2FA on Fortnite on PS5, Xbox or Switch?',
      answer: 'Use a phone or computer browser. Sign in at epicgames.com with the Epic account your console is linked to, open Password and security, and set up a method. It protects that Epic account on every platform.'
    },
    {
      question: 'How long does it take to get the Boogie Down emote?',
      answer: 'Epic says the emote is granted right away when you enable 2FA. If you do not see it, check that you turned on 2FA on the same Epic account your console uses.'
    },
    {
      question: 'Can I use Google Authenticator for Fortnite?',
      answer: 'Yes. Epic lists Google Authenticator, LastPass Authenticator, Microsoft Authenticator and Authy as authenticator apps you can use. Choose Authenticator App in Password and security.'
    },
    {
      question: 'Why can’t I turn on SMS 2FA for Epic?',
      answer: 'Either your phone number’s region is not supported for SMS, or the account is a Cabined Account, which blocks SMS 2FA until a parent consents. Use an authenticator app or email instead.'
    },
    {
      question: 'Do I need 2FA to gift skins in Fortnite?',
      answer: 'Yes. Epic requires two-factor authentication on the account before you can send gifts in Fortnite.'
    },
    {
      question: 'Can LoginScout turn on Fortnite 2FA for me?',
      answer: 'No. Only you can enable 2FA, in your Epic account settings. LoginScout stores the login, your 2FA notes and your backup codes, so they are in one place when you need them.'
    }
  ],
  sources: [
    { label: 'Epic Games: Two-factor authentication (2FA) and how to enable it', href: EPIC_2FA },
    { label: 'Epic Games: Which 2FA methods are available', href: EPIC_2FA_METHODS },
    { label: 'Epic Games: Authenticator app or SMS 2FA has locked me out', href: EPIC_LOCKED_OUT },
    { label: 'Epic Games Safety: Account security', href: EPIC_SAFETY },
    { label: 'Fortnite: 2FA and the Boogie Down emote', href: FORTNITE_2FA_NEWS },
    { label: 'Epic Games: Cabined Accounts FAQ', href: EPIC_CABINED }
  ],
  related: [
    { href: '/guides', label: 'All guides' },
    { href: '/games', label: 'Account security for every game' },
    { href: '/2fa-code-generator', label: '2FA code generator' }
  ]
});
