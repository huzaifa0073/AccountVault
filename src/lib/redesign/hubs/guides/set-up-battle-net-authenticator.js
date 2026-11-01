import { defineSecurityGuide } from '../define.js';

const BNET_AUTH = 'https://us.support.blizzard.com/en/help/article/24520';
const BNET_ATTACH = 'https://us.support.blizzard.com/en/help/article/10363';
const BNET_MULTIPLE = 'https://us.support.blizzard.com/en/help/article/24122';
const BNET_APP_REQS = 'https://us.support.blizzard.com/en/help/article/123974';
const BNET_ONE_TOUCH = 'https://us.support.blizzard.com/en/help/article/208862';
const BNET_OOPS = 'https://us.support.blizzard.com/en/help/article/336366';
const BNET_SETUP_FAILS = 'https://us.support.blizzard.com/en/help/article/21099';
const BNET_PHONE = 'https://us.support.blizzard.com/en/help/article/26824';
const BNET_UPDATE_PHONE = 'https://us.support.blizzard.com/en/help/article/11493';
const BNET_NO_TEXTS = 'https://us.support.blizzard.com/en/help/article/15887';
const BNET_CANT_RESTORE = 'https://us.support.blizzard.com/en/help/article/274576';
const BNET_REMOVED = 'https://us.support.blizzard.com/en/help/article/384783';
const BNET_MIGRATE_NEWS =
  'https://news.blizzard.com/en-us/article/24038513/migrate-your-authenticator-to-the-battle-net-mobile-app';
const BNET_PHYSICAL = 'https://us.support.blizzard.com/en/help/article/10626';
const BNET_INVALID_SERIAL = 'https://us.support.blizzard.com/en/help/article/303863';
const BNET_BAD_CODE = 'https://us.support.blizzard.com/en/help/article/319066';
const BNET_RESYNC = 'https://us.support.blizzard.com/en/help/article/21105';
const BNET_PASSKEY = 'https://us.support.blizzard.com/en/help/article/380924';
const BNET_PASSKEY_SETUP = 'https://us.support.blizzard.com/en/help/article/380922';
const BNET_PASSKEY_LOST = 'https://us.support.blizzard.com/en/help/article/380925';
const BNET_HACKED = 'https://us.support.blizzard.com/en/help/article/9852';
const BNET_LOCKED = 'https://us.support.blizzard.com/en/help/article/7086';
const BNET_SECURING = 'https://us.support.blizzard.com/en/help/article/14319';
const BNET_ATVI_2FA = 'https://us.support.blizzard.com/en/help/article/289136';

export default defineSecurityGuide({
  path: '/guides/set-up-battle-net-authenticator',
  reviewed: '2026-11-01',
  kicker: 'Battle.net Authenticator',
  title: 'How to set up the Battle.net Authenticator and save your restore code',
  metaTitle: 'How to Set Up the Battle.net Authenticator (Blizzard 2FA)',
  description:
    'Set up the Blizzard Battle.net Authenticator in the Battle.net Mobile App, save your serial number and restore code, and move or remove it without a lockout.',
  cardBlurb: 'Attach Blizzard’s authenticator, save the restore code, move it to a new phone.',
  lede:
    'The Battle.net Authenticator is Blizzard’s two-step login check, and it guards the one account behind World of Warcraft, Overwatch, Diablo and everything else you launch from Battle.net. There is no separate authenticator app anymore. It lives inside the Battle.net Mobile App and needs a text-capable phone number on your account. Below is the current setup, the restore code almost nobody writes down, and the right way to move or remove it.',
  facts: {
    heading: 'Battle.net Authenticator facts at a glance',
    intro: 'Every row links to the Blizzard Support article it comes from.',
    rows: [
      {
        label: 'Where it lives',
        value: 'Inside the Battle.net Mobile App. The standalone Battle.net Authenticator app is no longer supported.',
        source: BNET_SETUP_FAILS
      },
      {
        label: 'Phone software',
        value: 'Android 6.0 or later, or iOS 26.0 or later.',
        source: BNET_APP_REQS
      },
      {
        label: 'Phone number',
        value: 'Required. VoIP numbers are not eligible, and messaging apps such as iMessage or WhatsApp are not supported.',
        source: BNET_AUTH
      },
      {
        label: 'Accounts per authenticator',
        value: 'One. An authenticator can only be attached to a single Battle.net account.',
        source: BNET_MULTIPLE
      },
      {
        label: 'When it asks',
        value: 'By default only for sign-ins from a new device or location. You can require approval on every login instead.',
        source: BNET_AUTH
      },
      {
        label: 'How you approve',
        value: 'Check that the 4-character request code matches and tap Approve, or type the security code instead.',
        source: BNET_ONE_TOUCH
      },
      {
        label: 'Restore code location',
        value: 'Battle.net Mobile App: your profile, Authenticator, the cogwheel icon, then Serial and Restore Codes.',
        source: BNET_OOPS
      },
      {
        label: 'Removing it',
        value: 'Account Security page: Update, Detach Authenticator, Detach, then a security check by text or authenticator code.',
        source: BNET_AUTH
      },
      {
        label: 'World of Warcraft rewards',
        value: 'The Core Hound Pup pet, plus a bigger backpack and custom Group Finder text when phone notifications are also on.',
        source: BNET_AUTH
      }
    ]
  },
  stepsHeading: 'How to set up the Battle.net Authenticator, step by step',
  steps: [
    {
      title: 'Add a mobile number to your Battle.net account',
      body: 'Attaching an authenticator requires Battle.net Phone Notifications, so start with a number that receives texts. Add it on Account Details, or let the app prompt you in step 3. VoIP numbers will not work.'
    },
    {
      title: 'Install the Battle.net Mobile App',
      body: 'Get it from your phone’s app store; it needs Android 6.0 or iOS 26.0 or later. Any guide that sends you to a separate authenticator app is out of date.'
    },
    {
      title: 'Sign in and accept the Authenticator prompt',
      body: 'Log in with your Battle.net email and password. The app offers to enable the Authenticator, texting a code to verify your number if needed. No prompt? Open the slide-out menu at the top left and tap Authenticator.'
    },
    {
      title: 'Expect to be signed out once',
      body: 'If the account never had an authenticator, Blizzard kicks it out of the desktop app, any running game and other mobile apps while it attaches. Finish your match or raid first.'
    },
    {
      title: 'Copy the serial number and restore code',
      body: 'Tap the cogwheel in Authenticator and choose Serial and Restore Codes. Blizzard recommends a screenshot of both; keep a second copy off this phone, since the phone is what you might lose.'
    },
    {
      title: 'Test it, then choose how often it asks',
      body: 'Sign out of the desktop app and back in, check that the request code matches, and tap Approve. To be asked on every login, not just new devices and locations, change it on the Account Security page.'
    }
  ],
  benefitsHeading: 'Why Blizzard keeps pushing the authenticator',
  benefits: [
    {
      title: 'One check for every Blizzard game',
      body: 'It sits on the Battle.net login itself, so every game on the account waits behind the same approval.'
    },
    {
      title: 'Fewer surprise account locks',
      body: 'Blizzard puts a security check on accounts after unusual logins, and says an authenticator can prevent future checks.'
    },
    {
      title: 'What support asks for after a hack',
      body: 'When Blizzard restores a hacked account, support asks the owner to add one and calls it the best security feature against hackers.'
    },
    {
      title: 'Real rewards in World of Warcraft',
      body: 'WoW players get the Core Hound Pup and, with phone notifications on, a bigger backpack. Both go away if you remove the authenticator.'
    }
  ],
  sections: [
    {
      id: 'sms-protect',
      heading: 'SMS Protect and phone notifications explained',
      paragraphs: [
        'Blizzard’s articles use two names for one thing: the same setup step says Battle.net Phone Notifications in one article and SMS Protect in another. Both mean a verified mobile number on your account, and the authenticator will not attach without it.',
        'When you cannot log in, a text to that number can unlock the account, remove a lost authenticator, recover your account name or approve a password reset. It also alerts you to password changes, security feature changes and logins that lock the account.',
        'The number belongs to you, not the handset, so a replacement phone with the same number keeps working. If you change numbers, update it first on Account Details, verifying with an authenticator, SMS or email code. Support staff cannot add a number for you.'
      ]
    },
    {
      id: 'legacy',
      heading: 'What changed: the old app, keychain fobs and dashed serials',
      paragraphs: [
        'Older videos show a standalone Battle.net Authenticator app. Blizzard moved it into the Battle.net Mobile App with a migration deadline of January 5, 2024, and said it would then remove authenticators from accounts that had not moved, reset their passwords and notify them. If yours vanished in early 2024, that is why.',
        'Physical keychain authenticators are legacy too. Blizzard says a fob giving invalid codes may have a dead battery that knocked its timing out of sync, and points owners to the mobile app. Remove the physical one before attaching the mobile one.',
        'One setup trap: if a serial number gets “Invalid Serial Number”, Blizzard’s first fix is to leave out the dashes.'
      ]
    },
    {
      id: 'third-party-apps',
      heading: 'Can you use Google Authenticator or Authy for Battle.net?',
      paragraphs: [
        'Blizzard’s help pages only describe its own authenticator inside the Battle.net Mobile App. None of them list Google Authenticator, Authy or another app for Battle.net, and Blizzard does not support the same serial number on more than one device. Tricks that copy the secret into another app are outside anything Blizzard documents.',
        'Call of Duty players can mix the two up. The Activision account behind Call of Duty has its own 2FA that does use third-party apps, and Blizzard Support says it cannot help with Activision accounts.'
      ],
      links: [{ href: '/games/call-of-duty', label: 'Call of Duty and Activision account security' }]
    },
    {
      id: 'passkeys',
      heading: 'Passkeys: the extra login option on Battle.net',
      paragraphs: [
        'Battle.net also supports passkeys, which replace the password at sign-in and live on your phone or PC. Open the Security section of your account, select +Create a passkey and follow the prompts on the device that will hold it. Blizzard frames it as an addition to the authenticator, not a replacement. Lose the passkey device and you can still sign in with your password or an emailed one-time code, then remove it.'
      ]
    },
    {
      id: 'new-phone',
      heading: 'Moving the authenticator to a new phone',
      paragraphs: [
        'With the serial number and restore code in hand, it takes a minute. Install the Battle.net Mobile App on the new phone, open Authenticator, choose Restore my Authenticator and enter both codes. Each authenticator is tied to one device and Blizzard does not support the same serial on two phones, so a restore is a move, not a copy.',
        'Never saved the codes but still have the old phone? Copy them from its cogwheel menu first. Or detach the authenticator on the website and attach a fresh one on the new phone.',
        'If the old phone is already gone, the fix depends on whether your number still works. Our lost-phone guide covers it in order.'
      ],
      links: [{ href: '/blog/battle-net-authenticator-lost-phone', label: 'Battle.net Authenticator on a lost phone' }]
    },
    {
      id: 'detach',
      heading: 'How to remove (detach) a Battle.net Authenticator',
      paragraphs: [
        'Sign in to the Account Security page at account.battle.net, click Update, then Detach Authenticator and Detach. Pass the security check with a text to your phone or a code from the authenticator, submit, and the serial number is unlinked.',
        'Disabling the authenticator inside the mobile app is not the same. Blizzard notes that it does not detach the authenticator from your account; detaching only happens in your account settings on the website.',
        'Locked out? Start with Can’t Log In on the login screen. With SMS on the account, a text verification removes the old authenticator; without it, Blizzard says to try account recovery, then contact support.'
      ]
    },
    {
      id: 'troubleshooting',
      heading: 'Fixes for “Something went wrong” and rejected codes',
      paragraphs: ['Blizzard has a short fix for most authenticator errors.'],
      items: [
        {
          title: '“Oops, Something Went Wrong”',
          body: 'Update and restart the phone, check storage and connection, reinstall the app and clear its data. Still failing? Note both codes, disable the authenticator in the app, and restore it with them.'
        },
        {
          title: 'Codes keep getting rejected',
          body: 'Codes expire on a timer, so wait for a fresh one. If the serial in your app differs from the account’s, the app holds an old authenticator.'
        },
        {
          title: 'Codes drifted out of sync',
          body: 'Tap Authenticator, then Enter Code Manually, and look for Resync.'
        },
        {
          title: 'Setup fails after removing an old one',
          body: 'Clear the app’s storage, or uninstall and reinstall the app, then try again.'
        },
        {
          title: 'The setup text never arrives',
          body: 'Too many SMS requests can block texts for a while; Blizzard says to wait 24 hours before adding the phone again. Some carriers are unsupported, and texts to some regions are paused at times to fight fraud.'
        }
      ]
    },
    {
      id: 'vault-card',
      heading: 'What to keep on your Battle.net vault card',
      paragraphs: [
        'A screenshot of your restore code only helps until you lose the phone holding it. Blizzard’s security checklist says a password manager can help generate and store stronger passwords, and a LoginScout card keeps the login and these notes together, encrypted on your device.'
      ],
      items: [
        'Your login email. You sign in with the email or phone number, not your BattleTag.',
        'The serial number and restore code, and the date you set the authenticator up.',
        'The phone number on the account, so you know which SIM gets the rescue texts.',
        'Whether a passkey is set up, and on which device.'
      ]
    }
  ],
  hubLinksHeading: 'More Battle.net and Blizzard help',
  hubLinks: [
    {
      href: '/blog/battle-net-authenticator-lost-phone',
      label: 'Lost the phone with your authenticator?',
      body: 'SMS removal, restore codes, then Blizzard Support, in that order.'
    },
    {
      href: '/how-to-recover-a-hacked-battle-net-account',
      label: 'Recover a hacked Battle.net account',
      body: 'When someone else changed your password or added an authenticator you never set up.'
    },
    {
      href: '/games/overwatch-2',
      label: 'Overwatch account security',
      body: 'Phone number rules, console merges and scams aimed at Overwatch players.'
    },
    {
      href: '/games/call-of-duty',
      label: 'Call of Duty account security',
      body: 'The Activision side: its own 2FA, ten backup codes and platform links.'
    },
    {
      href: '/how-to-make-an-overwatch-2-account',
      label: 'How to make an Overwatch account',
      body: 'Create the Battle.net account first, then come back here.'
    },
    {
      href: '/guides/back-up-2fa-codes',
      label: 'Backup codes on every platform',
      body: 'Where Blizzard’s restore code fits next to everyone else’s backup codes.'
    }
  ],
  faqs: [
    {
      question: 'Is the Battle.net Authenticator app still available?',
      answer: 'Not as its own app. The authenticator is part of the Battle.net Mobile App now. Blizzard migrated the old app in January 2024 and says the standalone version is no longer supported.'
    },
    {
      question: 'Where do I find my Battle.net restore code?',
      answer: 'In the Battle.net Mobile App, tap your profile at the top left, then Authenticator, the cogwheel icon, and Serial and Restore Codes. Copy both while you still have the phone.'
    },
    {
      question: 'Can one authenticator protect two Battle.net accounts?',
      answer: 'No. An authenticator attaches to one account, and since it needs a phone number that can only be on one account, a second account needs its own number and authenticator.'
    },
    {
      question: 'Does Battle.net work with Google Authenticator or Authy?',
      answer: 'Blizzard’s help pages do not offer that; they only cover the authenticator in the Battle.net Mobile App. It is the Activision account for Call of Duty that uses third-party authenticator apps.'
    },
    {
      question: 'Can LoginScout recover my Battle.net account if I lose the authenticator?',
      answer: 'No. Only Blizzard can remove an authenticator you can no longer reach, through Can’t Log In or a support ticket. LoginScout keeps your serial number and restore code safe so you can restore the authenticator yourself.'
    }
  ],
  sources: [
    { label: 'Blizzard Support: Battle.net Authenticator', href: BNET_AUTH },
    { label: 'Blizzard Support: Attaching a Battle.net Authenticator', href: BNET_ATTACH },
    { label: 'Blizzard Support: Adding a Battle.net Authenticator to multiple accounts', href: BNET_MULTIPLE },
    { label: 'Blizzard Support: Battle.net Mobile App system requirements', href: BNET_APP_REQS },
    { label: 'Blizzard Support: Using the security code instead of one-touch', href: BNET_ONE_TOUCH },
    { label: 'Blizzard Support: Battle.net Mobile App error, Oops, Something Went Wrong', href: BNET_OOPS },
    { label: 'Blizzard Support: Can’t complete authenticator setup', href: BNET_SETUP_FAILS },
    { label: 'Blizzard Support: Battle.net Phone Notifications', href: BNET_PHONE },
    { label: 'Blizzard Support: Update Battle.net account phone number', href: BNET_UPDATE_PHONE },
    { label: 'Blizzard Support: I don’t receive phone messages', href: BNET_NO_TEXTS },
    { label: 'Blizzard Support: Unable to restore authenticator with serial and restore code or SMS', href: BNET_CANT_RESTORE },
    { label: 'Blizzard Support: My authenticator was removed', href: BNET_REMOVED },
    { label: 'Blizzard News: Migrate your authenticator to the Battle.net Mobile App', href: BNET_MIGRATE_NEWS },
    { label: 'Blizzard Support: Physical authenticator, invalid security code', href: BNET_PHYSICAL },
    { label: 'Blizzard Support: “Invalid Serial Number” when setting up authenticator', href: BNET_INVALID_SERIAL },
    { label: 'Blizzard Support: Unable to verify with authenticator code', href: BNET_BAD_CODE },
    { label: 'Blizzard Support: Mobile authenticator resync failed', href: BNET_RESYNC },
    { label: 'Blizzard Support: Using a passkey with Battle.net', href: BNET_PASSKEY },
    { label: 'Blizzard Support: How do I set up a passkey', href: BNET_PASSKEY_SETUP },
    { label: 'Blizzard Support: Lost device with passkey', href: BNET_PASSKEY_LOST },
    { label: 'Blizzard Support: Account hacked', href: BNET_HACKED },
    { label: 'Blizzard Support: Recovering a locked Battle.net account', href: BNET_LOCKED },
    { label: 'Blizzard Support: Securing a Battle.net account', href: BNET_SECURING },
    { label: 'Blizzard Support: Removing Google Authenticator from an Activision account', href: BNET_ATVI_2FA }
  ],
  related: [
    { href: '/guides', label: 'All guides' },
    { href: '/games', label: 'Account security for every game' },
    { href: '/password-generator', label: 'Password generator' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' }
  ]
});
