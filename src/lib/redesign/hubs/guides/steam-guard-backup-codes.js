import { defineSecurityGuide } from '../define.js';

const MOBILE_AUTH = 'https://help.steampowered.com/en/faqs/view/7EFD-3CAE-64D3-1C31';
const SETUP = 'https://help.steampowered.com/en/faqs/view/6891-E071-C9D9-0134';
const SIGN_IN = 'https://steamcommunity.com/login/home/';
const RESTRICTIONS = 'https://help.steampowered.com/en/faqs/view/451E-96B3-D194-50FC';
const SECURITY_TIPS = 'https://help.steampowered.com/en/faqs/view/6639-EB3C-EC79-FF60';
const SCAM_REPORTED = 'https://help.steampowered.com/en/faqs/view/3195-9FFB-BA06-F25B';
const SCAM_FAQ = 'https://help.steampowered.com/en/faqs/view/70E6-991B-233B-A37B';
const PROOF = 'https://help.steampowered.com/en/faqs/view/40A0-8B4B-B54B-C51A';

export default defineSecurityGuide({
  path: '/guides/steam-guard-backup-codes',
  reviewed: '2026-11-01',
  kicker: 'Steam Guard backup codes',
  title: 'Steam Guard backup codes: how to get them, use them and replace them',
  metaTitle: 'Steam Guard Backup Codes: How to Get, Use and Replace Them',
  description:
    'Where Steam Guard backup codes come from, how they differ from the R recovery code, how to sign in with one, and what to do when the codes run out.',
  cardBlurb: 'Get, print and use Steam Guard backup codes, and tell them apart from the R-code.',
  lede:
    'Steam has two kinds of emergency code, and mixing them up is a question that keeps coming up on the Steam Community forums. Backup codes are a list you generate yourself on the Steam website, and each one stands in for the code your phone would show. The recovery code is a single code beginning with R that Steam hands you when you add the mobile authenticator. Here is where each one comes from, how to use it, and what to do when you run out.',
  facts: {
    heading: 'Steam Guard backup codes in one table',
    intro: 'From Steam Support’s authenticator FAQ and Steam’s own sign-in page, linked per row.',
    rows: [
      {
        label: 'What they are',
        value: 'Codes you can enter instead of the one your phone generates. They belong to the Steam Guard Mobile Authenticator.',
        source: MOBILE_AUTH
      },
      {
        label: 'Where to get them',
        value: 'Signed in to Steam: the drop-down under your profile name, Account Details, Manage Steam Guard, Get Backup Codes.',
        source: MOBILE_AUTH
      },
      {
        label: 'What generating them needs',
        value: 'The SMS code Steam sends to the phone number on your account.',
        source: MOBILE_AUTH
      },
      {
        label: 'How many you get',
        value: 'Not stated. Steam’s FAQ only says you will see a page with a number of codes.',
        source: MOBILE_AUTH
      },
      {
        label: 'Alerts',
        value: 'Steam emails the account every time new codes are generated and every time one is used.',
        source: MOBILE_AUTH
      },
      {
        label: 'How Steam says to keep them',
        value: 'Print them. Do not save them on your computer, and do not take a screenshot.',
        source: MOBILE_AUTH
      },
      {
        label: 'Recovery code (R-code)',
        value: 'A separate, single code that begins with R. Steam asks for it to remove the mobile authenticator when it cannot check it is you by text.',
        source: SIGN_IN
      },
      {
        label: 'Seeing the R-code again',
        value: 'Steam Mobile App, Steam Guard page, gear icon, Recovery Code.',
        source: MOBILE_AUTH
      },
      {
        label: 'Cost of removing the authenticator',
        value: 'No trading or Community Market for 15 days afterward.',
        source: RESTRICTIONS
      }
    ]
  },
  stepsHeading: 'How to get and use Steam Guard backup codes',
  steps: [
    {
      title: 'Make sure the authenticator and a phone number are on the account',
      body: 'Backup codes replace the code from the Steam Mobile App, and Steam’s steps for making them include a text to the number on your account. No number yet? Add one from Account Details, under Contact Info.'
    },
    {
      title: 'Open Manage Steam Guard',
      body: 'Sign in to Steam in a browser or the client, open the drop-down under your profile name at the top right, choose Account Details, then select Manage Steam Guard.'
    },
    {
      title: 'Select Get Backup Codes and enter the text code',
      body: 'Steam texts a code to your phone number. Type it in and Steam shows a page of backup codes, then emails the account to say new codes were generated.'
    },
    {
      title: 'Print the list and file it away from the phone',
      body: 'Steam’s own advice is to print the codes rather than save them on your computer, and not to screenshot them. Store the printout somewhere other than wherever your phone usually lives.'
    },
    {
      title: 'Use one when the phone is not there',
      body: 'At the Steam Guard prompt, enter a backup code in place of the code from the app. Cross it off your list right away, so you always know how many are left.'
    },
    {
      title: 'Make a fresh set before you run low',
      body: 'Go back to Manage Steam Guard while you are signed in and the number still works, and generate a new list. Replace every old copy with it.'
    }
  ],
  benefitsHeading: 'Which code helps in which situation',
  benefits: [
    {
      title: 'Phone flat, broken or at home',
      body: 'A backup code gets you past the Steam Guard prompt without the phone. The authenticator stays where it is.'
    },
    {
      title: 'Phone gone, number kept',
      body: 'Steam can move the authenticator to a new phone with a text to your number, followed by a 2-day trade and Market restriction.'
    },
    {
      title: 'Phone and number both gone',
      body: 'The R-code removes the authenticator so you can add it again on a new phone. Removal means 15 days without trading or the Market.'
    },
    {
      title: 'No phone, no number, no codes',
      body: 'Steam Support can help remove the authenticator. If the email on the account is gone too, include proof of ownership in your ticket.'
    }
  ],
  sections: [
    {
      id: 'backup-vs-recovery',
      heading: 'Backup codes vs the recovery code (R-code)',
      paragraphs: [
        'Both get filed as “the code I saved for emergencies”, which is how people end up typing an R-code into a sign-in box. They do different jobs.',
        'Backup codes are a list you create on the Steam website under Manage Steam Guard. Each one can be entered where Steam wants the code from your phone, so they get you signed in.',
        'The recovery code is one code that begins with R. Steam shows it when you finish adding the mobile authenticator, and it exists to take the authenticator off your account when you cannot use it, for example after losing a phone on an account with no number. Missed it? The Steam Mobile App shows it again under the gear icon on the Steam Guard page, but only while you still have that phone.'
      ],
      items: [
        { title: 'Backup codes', body: 'A list. Made on the Steam website. Typed in at sign-in instead of the app’s code.' },
        { title: 'Recovery code', body: 'One code starting with R. Shown when the authenticator is added. Used to remove the authenticator.' },
        {
          title: 'Email Steam Guard codes',
          body: 'Sent to your inbox when you sign in from a device Steam does not recognize. Steam describes backup codes and the R-code as mobile authenticator features.'
        }
      ],
      links: [{ href: '/guides/enable-steam-guard', label: 'Set up the Steam mobile authenticator' }]
    },
    {
      id: 'running-out',
      heading: 'What to do when the backup codes run out',
      paragraphs: [
        'Steam’s FAQ does not say how many codes come in a set, whether each one works only once, or what happens to an old list when you make a new one. So treat every code as single-use, cross it off when you use it, and generate a new set while a few are left.',
        'A new list needs the same two things as the first: a signed-in session and a text to the number on the account. Down to your last code and signed out? Use it to get in, then make the new set first thing.',
        'If texts are not arriving, check the number under Contact Info in Account Details. Steam refuses VoIP numbers and pauses texts after too many have been sent, so waiting a few minutes to an hour can help.'
      ]
    },
    {
      id: 'keep-safe',
      heading: 'Keeping Steam backup codes safe',
      paragraphs: [
        'Steam is direct about this: print the codes instead of saving them on your computer, and do not take a screenshot. A file on a PC is only as safe as that PC, and Steam’s security recommendations tell you to scan regularly for keyloggers, spyware and other malware.',
        'Never type a backup code into a page you reached from a link, and never read one out in a chat. Steam Support says it will never ask for your codes, and Steam’s scam pages treat a request for a code sent by email, SMS or the mobile app as a sign you are dealing with a scammer.',
        'Want a digital copy too? Keep it in an encrypted vault, not a notes app. LoginScout can hold the list in the notes on your Steam card, next to the R-code, with used codes crossed off. Keep at least one copy away from the phone that runs the authenticator, and if Steam emails you about a code you did not use, change your password and generate a new set straight away.'
      ]
    },
    {
      id: 'steam-support',
      heading: 'When you need Steam Support instead',
      paragraphs: [
        'Backup codes only help while your password still works. If someone else changed the password or the email, that is a stolen account, and it goes through Steam Support’s recovery path rather than the Steam Guard prompt.',
        'If the phone is gone and no backup codes are left, work down Steam’s own order: a replacement phone with the same number lets Steam text you, and the R-code removes the authenticator without a number. With neither, Steam’s FAQ points you to the Help me with my issue button to get the authenticator removed. If you can no longer reach the email on the account, add proof of ownership, which Steam bases on payment details used on the account or retail product codes activated on it.',
        'Do not pay anyone who offers to strip Steam Guard off for you. Steam’s scam FAQ says you can always recover your account through Steam Support, even when a scammer has changed all of its details.'
      ],
      links: [
        { href: '/lost-steam-guard-authenticator', label: 'Lost the phone: getting back in' },
        { href: '/how-to-recover-a-hacked-steam-account', label: 'Steam account hacked?' },
        { href: '/blog/recover-steam-account-without-email', label: 'No access to the email on the account' }
      ]
    }
  ],
  hubLinksHeading: 'More Steam Guard help on LoginScout',
  hubLinks: [
    {
      href: '/guides/enable-steam-guard',
      label: 'How to enable Steam Guard',
      body: 'Set up the mobile authenticator and save the R-code before anything else.'
    },
    {
      href: '/lost-steam-guard-authenticator',
      label: 'Lost Steam Guard phone',
      body: 'Remove the authenticator with the R-code, or get Steam Support to help.'
    },
    {
      href: '/blog/steam-guard-not-sending-code',
      label: 'Steam Guard code not arriving',
      body: 'Email and app checks, in the order that fixes them fastest.'
    },
    {
      href: '/blog/steam-account-locked-out',
      label: 'Steam account locked out',
      body: 'A cooldown, a deliberate lock or a takeover? How to tell.'
    },
    {
      href: '/games/counter-strike-2',
      label: 'Counter-Strike 2 account security',
      body: 'Skins, Trade Protection and the API key scam.'
    },
    {
      href: '/guides/back-up-2fa-codes',
      label: 'Backup codes on every platform',
      body: 'Where other gaming platforms keep their emergency codes.'
    }
  ],
  faqs: [
    {
      question: 'How do I get Steam Guard backup codes?',
      answer: 'Sign in to Steam, open Account Details from the drop-down under your profile name, select Manage Steam Guard, then Get Backup Codes. Enter the code Steam texts to your phone number and the list appears.'
    },
    {
      question: 'Is a Steam backup code the same as the recovery code?',
      answer: 'No. Backup codes are a list you make on the Steam website and use to sign in. The recovery code is one code beginning with R, shown when you add the mobile authenticator, and used to remove it.'
    },
    {
      question: 'How many Steam Guard backup codes do you get?',
      answer: 'Steam’s help pages do not give a number. The FAQ only says you will see a page with a number of codes, so count your own list when you print it.'
    },
    {
      question: 'Can a Steam backup code be used twice?',
      answer: 'Steam’s FAQ does not say. Cross each code off after one use and make a new set before you run low. Steam emails you every time a code is used.'
    },
    {
      question: 'Why can’t I generate Steam backup codes?',
      answer: 'Generating them needs a text to the phone number on your account. Add or update the number under Contact Info in Account Details first. Steam does not accept VoIP numbers.'
    },
    {
      question: 'Can LoginScout recover my Steam account if I lose my codes?',
      answer: 'No. Only Steam Support can restore access to a Steam account. LoginScout keeps your backup codes and R-code in an encrypted vault so you are less likely to need that.'
    }
  ],
  sources: [
    { label: 'Steam Support: Steam Guard Mobile Authenticator FAQ', href: MOBILE_AUTH },
    { label: 'Steam Support: How to set up my mobile authenticator', href: SETUP },
    { label: 'Steam Community sign-in: recovery code prompt', href: SIGN_IN },
    { label: 'Steam Support: Trading and Market Restrictions', href: RESTRICTIONS },
    { label: 'Steam Support: Account Security Recommendations', href: SECURITY_TIPS },
    { label: 'Steam Support: Scam: I Have Been Reported and Will Be Banned', href: SCAM_REPORTED },
    { label: 'Steam Support: Scam FAQ (Confidence Scams and Trade Scams)', href: SCAM_FAQ },
    { label: 'Steam Support: Providing Proof of Ownership', href: PROOF }
  ],
  related: [
    { href: '/guides', label: 'All guides' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/password-generator', label: 'Make a unique Steam password' }
  ]
});
