import { defineSecurityGuide } from '../define.js';

const STEAM_GUARD = 'https://help.steampowered.com/en/faqs/view/06B0-26E6-2CF8-254C';
const MOBILE_AUTH = 'https://help.steampowered.com/en/faqs/view/7EFD-3CAE-64D3-1C31';
const SETUP = 'https://help.steampowered.com/en/faqs/view/6891-E071-C9D9-0134';
const REMOVE = 'https://help.steampowered.com/en/faqs/view/348C-AB68-0C94-5442';
const HOLDS = 'https://help.steampowered.com/en/faqs/view/34A1-EA3F-83ED-54AB';
const RESTRICTIONS = 'https://help.steampowered.com/en/faqs/view/451E-96B3-D194-50FC';
const TRADE_PROTECTED = 'https://help.steampowered.com/en/faqs/view/365F-4BEE-2AE2-7BDD';
const SECURITY_TIPS = 'https://help.steampowered.com/en/faqs/view/6639-EB3C-EC79-FF60';
const SIGN_IN = 'https://steamcommunity.com/login/home/';

export default defineSecurityGuide({
  path: '/guides/enable-steam-guard',
  reviewed: '2026-11-01',
  kicker: 'Steam Guard setup',
  title: 'How to enable Steam Guard and set up the Steam Mobile Authenticator',
  metaTitle: 'How to Enable Steam Guard: Steam 2FA Mobile Authenticator',
  description:
    'Turn on Steam 2FA properly: email Steam Guard vs the mobile authenticator, setup in the Steam Mobile App, your R-code, trade holds and moving to a new phone.',
  cardBlurb: 'Email codes vs the mobile authenticator, the R-code, trade holds and new phones.',
  lede:
    'Steam Guard is Steam’s two-factor sign-in, and your account probably has the basic version already: email codes, on by default once your email address is verified. The upgrade worth making is the Steam Guard Mobile Authenticator in the Steam Mobile App. Steam rates phone-based codes as its best level of account security, and the authenticator decides how fast your trades and Market listings move. Here is how to set it up, what the R-code is for, and what changes for trading.',
  facts: {
    heading: 'Steam Guard at a glance',
    intro: 'Checked against Steam’s own pages. Each row links to the one it comes from.',
    rows: [
      {
        label: 'Two versions',
        value: 'Email codes, or the Steam Guard Mobile Authenticator in the Steam Mobile App. Email codes are on by default once your email is verified and Steam has restarted twice.',
        source: STEAM_GUARD
      },
      {
        label: 'Authenticator codes',
        value: 'A new code every 30 seconds, each usable only once. The phone needs the correct time, not an internet connection.',
        source: MOBILE_AUTH
      },
      {
        label: 'Phone number',
        value: 'Asked for during setup. The “I don’t have access to a phone number” link under Next skips it.',
        source: SETUP
      },
      {
        label: 'Smartphone needed?',
        value: 'Yes. In Steam’s words: “A supported phone is required.”',
        source: MOBILE_AUTH
      },
      {
        label: 'Third-party authenticator apps',
        value: 'None described by Steam Support. An account can be on one authenticator, the Steam Mobile App, at a time.',
        source: MOBILE_AUTH
      },
      {
        label: 'Recovery code',
        value: 'Begins with the letter R. You write it down when adding the authenticator, and Steam asks for it to remove the authenticator without a text message.',
        source: SIGN_IN
      },
      {
        label: 'Items leaving a new or unprotected account',
        value: 'Held for up to 15 days until the authenticator has protected the account for 7 days.',
        source: HOLDS
      },
      {
        label: 'New phone',
        value: 'Move it with the current authenticator or an SMS code, then wait out a 2-day trade and Market restriction.',
        source: MOBILE_AUTH
      },
      {
        label: 'Removing it',
        value: 'Remove Authenticator in the app. You are back on email codes, with no trading or Market selling for 15 days.',
        source: REMOVE
      }
    ]
  },
  stepsHeading: 'Set up the Steam Guard Mobile Authenticator, step by step',
  steps: [
    {
      title: 'Lock down the email on your Steam account',
      body: 'Steam’s FAQ warns that whoever controls your verified email and knows your account name can reset the Steam password. Give that inbox its own strong password and its own two-factor sign-in first.'
    },
    {
      title: 'Install the Steam Mobile App and tap Add authenticator',
      body: 'Get it from store.steampowered.com/mobile and sign in with your Steam account name and password; it opens on the Steam Guard tab. Running several accounts? Check the blue drop-down first so you protect the right one.'
    },
    {
      title: 'Confirm a phone number, or skip it',
      body: 'Pick your country prefix, enter a mobile number and type in the code Steam texts you. Steam says to contact Steam Support if the text has not arrived after a few hours. Skipping the number works, but you give up text-message recovery.'
    },
    {
      title: 'Write down the recovery code right away',
      body: 'Steam now shows a recovery code starting with R, and its walkthrough says not to skip this: the code lets you recover the account yourself if the phone is lost. Keep it on paper or in a vault that is not on this phone.'
    },
    {
      title: 'Test a sign-in on another device',
      body: 'Sign in to Steam in a browser, then scan the QR code, approve the notification, or tap Show Steam Guard code and type it in. If a code is rejected, set the phone’s date and time to automatic.'
    },
    {
      title: 'Print a set of backup codes',
      body: 'Signed in to Steam, go to Account Details, Manage Steam Guard, then Get Backup Codes, and enter the SMS code Steam sends. Steam recommends a printed set for emergencies.'
    }
  ],
  benefitsHeading: 'What the mobile authenticator changes',
  benefits: [
    {
      title: 'No more 15-day item holds',
      body: 'Once the authenticator has been on for 7 days, Steam stops holding your trades and Community Market listings.'
    },
    {
      title: 'Your phone signs off on every item',
      body: 'Trades and listings are confirmed in the app, so a stolen password alone cannot move your inventory.'
    },
    {
      title: 'Sign in without typing a code',
      body: 'Scan a QR code or approve a request. After a QR scan, the app shows a map with the rough location of the device before you approve.'
    },
    {
      title: 'One app, several accounts',
      body: 'One Steam Mobile App can confirm sign-ins for all your Steam accounts, whichever one it is signed in to.'
    }
  ],
  sections: [
    {
      id: 'email-or-app',
      heading: 'Email Steam Guard or the mobile authenticator?',
      paragraphs: [
        'Email Steam Guard is what most accounts start with: a sign-in from an unrecognized device needs a code from your inbox. If it was switched off, the Steam client brings it back under Settings, the Security tab, Manage Steam Guard.',
        'The catch is where that code goes. Steam lists a compromised email as the first way Steam Guard accounts get stolen, and rates smartphone codes as its best level of account security. Whichever you pick, never run with no Steam Guard at all: Steam blocks trading and the Community Market until it has been on for 15 days.'
      ],
      links: [{ href: '/blog/steam-guard-not-sending-code', label: 'Email code not arriving? Check these first' }]
    },
    {
      id: 'google-authenticator',
      heading: 'Does Steam 2FA work with Google Authenticator?',
      paragraphs: [
        'Not according to anything Steam publishes. Steam Support’s FAQ says an account can only be on one authenticator, the Steam Mobile App, at a time, and none of its help pages describe adding Steam Guard to Google Authenticator, Microsoft Authenticator, Authy or another code app. For Steam, the codes stay in the Steam Mobile App, which is also where you confirm trades.',
        'Be wary of tools that promise to copy Steam Guard into another app or onto your PC. Steam warns that malware aimed at Steam can be disguised as gaming utilities such as mod and inventory managers, and says Steam Support will never ask for any of your codes.'
      ],
      links: [{ href: '/authenticator', label: 'Authenticator codes for your other game accounts' }]
    },
    {
      id: 'holds',
      heading: 'Trade and Market holds while the authenticator is new',
      paragraphs: [
        'Until the authenticator has protected the account for at least 7 days, Steam holds outgoing items for up to 15 days, including trades and listings made in the first week after you add it. So set it up well before a trade that matters. The hold gives you time to change your password and cancel a trade you did not make; cancelling one adds a 7-day trading cooldown that Steam Support cannot remove.',
        'Counter-Strike 2 items are the exception: Steam never holds them and makes them Trade Protected for 7 days instead. Restrictions are a separate thing. They stop trading or Market use outright, and Steam Support cannot lift them:'
      ],
      items: [
        'A device Steam has not seen before: 7 days on that device, unless the authenticator has been on the account for at least 7 days.',
        'Adding the authenticator to an account that had no Steam Guard at all: 15 days.',
        'Resetting a forgotten password: 5 days, or 30 if the account sat unused for more than two months.',
        'Moving the authenticator to a new phone: 2 days. Removing it: 15 days.'
      ],
      links: [{ href: '/games/counter-strike-2', label: 'How CS2 Trade Protection works' }]
    },
    {
      id: 'new-phone',
      heading: 'New phone, new number, or turning it off',
      paragraphs: [
        'Keeping your number? Install the Steam Mobile App on the new phone, sign in, and choose Move Authenticator on the Steam Guard tab, confirming with the current authenticator. If the old phone is already gone, pick “I no longer have access to my authenticator” when asked to confirm the sign-in, and Steam moves it with a text to your number.',
        'Changing numbers too? Steam’s advice is to remove the authenticator on the old phone first (Steam Guard page, gear icon, Remove Authenticator), sign out, and factory reset the phone before it leaves your hands. Removal costs 15 days of trading against 2 for a transfer, so transfer whenever you can.',
        'Without the phone, removal can start from Account Details, under Security & Devices, in a browser. If there is no number on the account either, the R-code is what takes the authenticator off.'
      ],
      links: [{ href: '/lost-steam-guard-authenticator', label: 'What to do after losing the phone' }]
    },
    {
      id: 'vault-card',
      heading: 'What to write down once Steam Guard is on',
      paragraphs: [
        'Do this while everything works. These are the details people end up hunting for on the day the phone breaks or the email stops arriving. LoginScout keeps them on one encrypted card per Steam account, with the R-code and backup codes in its notes, while the Steam Guard codes themselves stay in the Steam Mobile App.'
      ],
      items: [
        'Your Steam account name, the one you sign in with, and the email registered to it.',
        'Which phone runs the authenticator, and the number on the account.',
        'The recovery code that begins with R, and where your printed backup codes are.',
        'The date you added the authenticator, so you know when the 7-day window closes.'
      ]
    }
  ],
  hubLinksHeading: 'More Steam account help on LoginScout',
  hubLinks: [
    {
      href: '/guides/steam-guard-backup-codes',
      label: 'Steam Guard backup codes',
      body: 'Where to get them, how they differ from the R-code, and what to do when they run out.'
    },
    {
      href: '/lost-steam-guard-authenticator',
      label: 'Lost your Steam Guard phone?',
      body: 'Use the R-code, or go through Steam Support without it.'
    },
    {
      href: '/blog/steam-guard-not-sending-code',
      label: 'Steam Guard code not arriving',
      body: 'Inbox, spam folder and app checks, in order.'
    },
    {
      href: '/blog/steam-account-locked-out',
      label: 'Steam account locked out',
      body: 'Cooldowns, deliberate locks and takeovers, told apart.'
    },
    {
      href: '/how-to-recover-a-hacked-steam-account',
      label: 'Recover a hacked Steam account',
      body: 'When someone else changed the password or the email.'
    },
    {
      href: '/games/counter-strike-2',
      label: 'Counter-Strike 2 account security',
      body: 'Trade Protection, API key scams and VAC rules for CS2 players.'
    }
  ],
  faqs: [
    {
      question: 'How do I enable Steam Guard?',
      answer: 'Email Steam Guard is on by default once your email is verified. For the mobile authenticator, sign in to the Steam Mobile App, open the Steam Guard tab, tap Add authenticator, confirm a phone number if you have one, and write down the recovery code.'
    },
    {
      question: 'Can I use Google Authenticator for Steam 2FA?',
      answer: 'Steam’s help pages describe no way to do it. Steam Support says an account can only be on one authenticator, the Steam Mobile App, at a time.'
    },
    {
      question: 'Do I need a phone number for the Steam mobile authenticator?',
      answer: 'No, but you need a supported smartphone. Valve strongly recommends adding a number, because it lets you reset your password or move the authenticator by text. VoIP numbers are not accepted.'
    },
    {
      question: 'How long does Steam hold trades without the mobile authenticator?',
      answer: 'Up to 15 days, until the authenticator has protected the account for at least 7 days. Counter-Strike 2 items are never held; they are Trade Protected for 7 days instead.'
    },
    {
      question: 'Where do I find my Steam Guard recovery code?',
      answer: 'Steam shows it right after setup. If you missed it, open the Steam Mobile App, go to the Steam Guard page, tap the gear icon and choose Recovery Code.'
    },
    {
      question: 'Can LoginScout turn on Steam Guard for me?',
      answer: 'No. Only you can, in the Steam Mobile App or the Steam client. LoginScout stores your account name, email, recovery code and backup codes next to the login, so they are there when the phone is not.'
    }
  ],
  sources: [
    { label: 'Steam Support: Steam Guard', href: STEAM_GUARD },
    { label: 'Steam Support: Steam Guard Mobile Authenticator FAQ', href: MOBILE_AUTH },
    { label: 'Steam Support: How to set up my mobile authenticator', href: SETUP },
    { label: 'Steam Support: How to remove my mobile authenticator', href: REMOVE },
    { label: 'Steam Support: Steam Trade and Market Holds', href: HOLDS },
    { label: 'Steam Support: Trading and Market Restrictions', href: RESTRICTIONS },
    { label: 'Steam Support: Trade Protected Items', href: TRADE_PROTECTED },
    { label: 'Steam Support: Account Security Recommendations', href: SECURITY_TIPS },
    { label: 'Steam Community sign-in: recovery code prompt', href: SIGN_IN }
  ],
  related: [
    { href: '/guides', label: 'All guides' },
    { href: '/games', label: 'Account security for every game' },
    { href: '/guides/back-up-2fa-codes', label: 'Backup codes on every gaming platform' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' }
  ]
});
