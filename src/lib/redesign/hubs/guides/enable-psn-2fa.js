import { defineSecurityGuide } from '../define.js';

const PS_2SV = 'https://www.playstation.com/en-us/support/account/2sv-login/';
const PS_2SV_ISSUES = 'https://www.playstation.com/en-us/support/account/2sv-issues/';
const PS_2SV_OVERVIEW = 'https://www.playstation.com/en-us/your-account-for-playstation/two-step-verification/';
const PS_PASSKEY = 'https://www.playstation.com/en-us/support/account/set-up-passkey/';
const PS_SECURITY_SETTINGS = 'https://www.playstation.com/en-us/support/account/security-settings/';
const PS_BEST_PRACTICE = 'https://www.playstation.com/en-us/support/account/security-best-practice/';
const PS_DEVICE_PASSWORD = 'https://www.playstation.com/en-us/support/account/ps3-ps-vita-device-setup-password/';
const PS_COMPROMISED = 'https://www.playstation.com/en-us/support/store/unauthorised-payment-compromised-account/';

export default defineSecurityGuide({
  path: '/guides/enable-psn-2fa',
  reviewed: '2026-11-01',
  kicker: 'PlayStation 2FA',
  title: 'How to enable 2FA on PS5, PS4 and PSN: 2-step verification setup',
  metaTitle: 'How to Enable 2FA on PS5 and PSN (2-Step Verification)',
  description:
    'Turn on PSN 2-step verification from a PS5, PS4 or browser, pick an authenticator app or SMS, save all 10 backup codes, and know what to do if your phone goes.',
  cardBlurb: 'PS5, PS4 and browser setup, authenticator app or SMS, and your 10 backup codes.',
  lede:
    'PlayStation calls it 2-step verification, or 2SV, and it guards the account behind your PS5, your PS4 and PlayStation Store. You can switch it on from a console or a browser, with an authenticator app or text messages. The step people rush is the list of 10 backup codes, which is what gets you back in when the phone breaks. Here is every route PlayStation documents, plus the one people expect that isn’t there.',
  facts: {
    heading: 'PSN 2-step verification at a glance',
    intro: 'Each row links to the PlayStation support page it comes from.',
    rows: [
      {
        label: 'Methods',
        value: 'An authenticator app or a text message (SMS). PlayStation gives Authy, Google Authenticator and Microsoft Authenticator as example apps.',
        source: PS_2SV
      },
      {
        label: 'Where to set it up',
        value: 'Account Management in a web browser, Settings on a PS5, or Settings on a PS4. The 2SV guide does not list the PlayStation App.',
        source: PS_2SV
      },
      {
        label: 'Backup codes',
        value: '10 codes, and each one works once. Turning 2SV off and on again gives you a new set.',
        source: PS_2SV_ISSUES
      },
      {
        label: 'Code lifetime',
        value: 'A verification code is valid for 10 minutes. Select Resend Code if it runs out.',
        source: PS_2SV
      },
      {
        label: 'When PlayStation asks for a code',
        value: 'Your first sign-in after turning 2SV on, any sign-in after you sign out manually, password resets, and changes to your sign-in ID or online ID.',
        source: PS_2SV
      },
      {
        label: 'Lost phone, no backup codes',
        value: 'Contact PlayStation through the Online Assistant to restore access.',
        source: PS_2SV_ISSUES
      },
      {
        label: 'PS3 and PS Vita',
        value: 'Sign in with a Device Setup Password generated in Account Management, not your account password.',
        source: PS_DEVICE_PASSWORD
      }
    ]
  },
  stepsHeading: 'How to turn on 2-step verification for PSN',
  steps: [
    {
      title: 'Get your second factor ready',
      body: 'Install an authenticator app such as Authy, Google Authenticator or Microsoft Authenticator, or have the mobile number you want to use for texts.'
    },
    {
      title: 'Open Security on the device in front of you',
      body: 'In a browser, sign in to Account Management, select Security, then Edit next to 2-step Verification Status. On PS5: Settings > Users and Accounts > Security > 2-Step Verification. On PS4: Settings > Account Management > Account Information > Security > 2-Step Verification.'
    },
    {
      title: 'Choose Authenticator App or Text Message',
      body: 'For an app, scan the QR code; if it fails, enter the alphanumeric code in the app instead. For texts, type your mobile number or pick one already on the account.'
    },
    {
      title: 'Enter the code and select Activate',
      body: 'Type the code from the app or the text. PlayStation’s codes last 10 minutes, so use Resend Code if you get interrupted.'
    },
    {
      title: 'Record all 10 backup codes',
      body: 'Setup ends by showing your backup codes. Save them somewhere that isn’t the phone with your authenticator. You can view them again under Security > Backup Codes in Account Management, but only while you can still sign in.'
    },
    {
      title: 'Close the other doors',
      body: 'PlayStation also recommends a login passcode on your console and Require Password at Checkout for PlayStation Store. Note that Password at Checkout doesn’t work on accounts with passkeys set up.'
    }
  ],
  benefitsHeading: 'What 2SV protects on PlayStation',
  benefits: [
    {
      title: 'Store purchases and your wallet',
      body: 'PlayStation points out that your sign-in controls PlayStation Store and wallet top-ups, not only your games. A second step stands between a leaked password and those purchases.'
    },
    {
      title: 'Your sign-in ID and online ID',
      body: 'Changing the sign-in email or online ID needs a 2SV code, and those are exactly the details someone would change to lock you out.'
    },
    {
      title: 'Password resets and shared consoles',
      body: 'A reset needs the code too, so someone who gets into your inbox can’t simply reset your PSN password. Sign out of a friend’s PS5 when you leave, and the next sign-in there needs your code as well.'
    }
  ],
  sections: [
    {
      id: 'authenticator-or-sms',
      heading: 'Authenticator app or text message?',
      paragraphs: [
        'People search for a “PlayStation authenticator app”, but PlayStation’s guide doesn’t mention one of its own. Any standard authenticator works, and it makes the code on the phone itself, so a dead zone or a new SIM card doesn’t stop you signing in.',
        'Texts are easier to set up but depend on your signal. When one doesn’t arrive, PlayStation says to select Resend Code and wait a few minutes, restart the phone, check airplane mode is off and check your signal.',
        'You pick one method. To change it, deactivate 2SV and reactivate it with the other one, then save the fresh backup codes it shows you.'
      ]
    },
    {
      id: 'where',
      heading: 'PS5, PS4, browser or PlayStation App: where the setting lives',
      paragraphs: [
        'PlayStation documents three ways in: Account Management on the web, a PS5 and a PS4. Whichever you use, the setting lands on the account and applies on every console.',
        'One small mismatch on PS5: the 2SV guide gives Settings > Users and Accounts > Security, while PlayStation’s security settings guide puts Account in between (Users and Accounts > Account > Security). If Security isn’t on the first screen, open Account.',
        'The PlayStation App isn’t on PlayStation’s list of places to set up 2SV, though it is one of the places you can sign in with a passkey. If your phone is all you have, open Account Management in the phone’s browser and follow the web steps.'
      ]
    },
    {
      id: 'backup-codes',
      heading: 'Your 10 backup codes, and how each console uses them',
      paragraphs: [
        'Each of the 10 codes works once and stands in for the app or text code. If you never wrote them down, they are under Security > Backup Codes in Account Management, readable only while you can sign in.',
        'Running low? Turn 2SV off and back on to get a new set. Here is where each device asks for one:'
      ],
      items: [
        {
          title: 'Browser',
          body: 'At the code screen, choose Trouble Receiving Code?, then Sign In Using a Backup Code.'
        },
        {
          title: 'PS5',
          body: 'Sign in under Settings > Users and Accounts > Account > Sign In, then type a backup code on the 2SV screen.'
        },
        {
          title: 'PS4',
          body: 'On the 2SV screen, press the triangle button for Trouble Receiving Code?, pick a reason, then Sign In Using Backup Code.'
        }
      ],
      links: [{ href: '/blog/psn-account-locked', label: 'PSN account locked? Match the message to the cause' }]
    },
    {
      id: 'lost-phone',
      heading: 'Lost your phone? What to do next',
      paragraphs: [
        'With backup codes, sign in with one, then deactivate 2SV and set it up again on the new phone. That is PlayStation’s own order of steps.',
        'With a passkey, another device that shares the same passkey or password manager, such as an iPad on the same Apple Account, can still sign you in. Can’t Sign In with Passkey on the sign-in screen offers email or a QR code instead.',
        'With neither, contact PlayStation through the Online Assistant. Do the same if 2SV messages arrive that you didn’t ask for and you can’t change your sign-in method: someone is trying to get in.',
        'If a console went missing too, PlayStation says to sign out of PlayStation on all devices, deactivate your consoles and consider removing payment methods.'
      ],
      links: [{ href: '/how-to-recover-a-hacked-playstation-account', label: 'Recover a hacked PlayStation account' }]
    },
    {
      id: 'passkeys',
      heading: 'Passkeys: PlayStation’s newer sign-in',
      paragraphs: [
        'PlayStation now promotes passkeys at the top of its 2SV pages. A passkey replaces your password with your device’s own unlock, like a fingerprint, face scan or screen lock PIN.',
        'In a browser, go to Security in Account Management, turn on Sign in with Passkey and select Create a Passkey. On PS5, open Settings > Users & Accounts > Account > Security > Sign in with Passkey and scan the QR code with your phone. PlayStation says most phones on iOS 16 or Android 9 and later support passkeys, and you can switch back to a password from the same Security page.'
      ]
    },
    {
      id: 'scams',
      heading: 'Scams aimed at PSN logins and codes',
      paragraphs: [
        'PlayStation’s security best practices page names the tricks it sees. Each one ends with someone else holding your sign-in details.'
      ],
      items: [
        {
          title: 'QR codes from other players',
          body: 'Never scan a QR code someone sends you, even one promising free vouchers, gift cards or in-game items. It can give them access to your account.'
        },
        {
          title: 'DMs about tournaments, betas or reports',
          body: 'Messages claiming your account was “accidentally reported”, inviting you to a beta or tournament, or asking you to sign in through a link are often built to get your sign-in details.'
        },
        {
          title: 'Free virtual currency sites',
          body: 'They exist to collect account, payment and personal details. If you ever entered yours on one, change your sign-in method.'
        },
        {
          title: 'Sharing your login',
          body: 'It breaches PlayStation’s Terms of Service, and whoever has your details can change your sign-in information and lock you out.'
        }
      ],
      links: [
        { href: '/gaming-gift-card-scams', label: 'Gift card and free credit scams' },
        { href: '/ai-scams-targeting-gamers', label: 'AI scams targeting gamers' }
      ]
    },
    {
      id: 'vault-card',
      heading: 'What to keep on your PlayStation vault card',
      paragraphs: [
        'PlayStation itself suggests a different password for every account and a password manager to keep track of them. In LoginScout, a PlayStation card holds the login and notes, encrypted on your device. Worth keeping on it:'
      ],
      items: [
        'Your sign-in ID (the email you sign in with) and your online ID.',
        'Which 2SV method is on, the authenticator app’s name, and which phone it lives on.',
        'All 10 backup codes, crossed off as you use them, and the date of your last 2SV reactivation so you know which list is newest.',
        'Any Device Setup Password for a PS3 or PS Vita, and where your passkey is saved if you use one.'
      ],
      links: [{ href: '/authenticator', label: 'Authenticator codes in LoginScout' }]
    }
  ],
  hubLinksHeading: 'More PlayStation account help',
  hubLinks: [
    {
      href: '/how-to-recover-a-hacked-playstation-account',
      label: 'Recover a hacked PlayStation account',
      body: 'If the password, sign-in ID or online ID was changed.'
    },
    {
      href: '/blog/psn-account-locked',
      label: 'PSN account locked?',
      body: 'Too many attempts, suspensions and 2SV lockouts, sorted by cause.'
    },
    {
      href: '/games/minecraft',
      label: 'Minecraft on PlayStation',
      body: 'Linking a Microsoft account to PSN for Realms and cross-play.'
    },
    {
      href: '/guides/enable-xbox-2fa',
      label: 'How to enable 2FA on Xbox',
      body: 'Microsoft two-step verification for your gamertag.'
    },
    {
      href: '/guides/back-up-2fa-codes',
      label: 'Backup codes on every platform',
      body: 'How each gaming platform handles its recovery codes.'
    },
    {
      href: '/gamertag-generator',
      label: 'Gamertag generator',
      body: 'Name ideas for a new online ID or gamertag.'
    }
  ],
  faqs: [
    {
      question: 'How do I turn on 2-step verification on my PS5?',
      answer: 'Go to Settings > Users and Accounts > Security > 2-Step Verification (open Account first if Security isn’t listed). Pick a method, scan the QR code or enter your number, type the code, select Activate and record your backup codes.'
    },
    {
      question: 'Is there an official PlayStation authenticator app?',
      answer: 'PlayStation’s 2SV guide doesn’t mention one. It asks for a standard authenticator app and gives Authy, Google Authenticator and Microsoft Authenticator as examples.'
    },
    {
      question: 'Can I set up PSN 2FA in the PlayStation App?',
      answer: 'PlayStation’s 2SV guide only lists Account Management on the web, the PS5 and the PS4. On a phone, open Account Management in your browser instead. The PlayStation App does support signing in with a passkey.'
    },
    {
      question: 'How many PSN backup codes do I get?',
      answer: 'Ten, and each one works once. To get a new set, turn 2SV off and reactivate it.'
    },
    {
      question: 'I lost my phone and have no backup codes. What now?',
      answer: 'Contact PlayStation through the Online Assistant on its support site. PlayStation says that is the route when you have no backup codes and no access to your phone or number.'
    },
    {
      question: 'Why can’t I sign in to PlayStation on Google TV?',
      answer: 'PlayStation says you can’t sign in on Google TV while 2SV is on. Its workaround is to turn 2SV off, sign in, and turn it back on when you’re done.'
    },
    {
      question: 'Can LoginScout recover my PlayStation account?',
      answer: 'No. Only PlayStation Support can restore a PSN account. LoginScout keeps your sign-in ID, online ID and backup codes together, so the details are ready if you ever have to contact PlayStation.'
    }
  ],
  sources: [
    { label: 'PlayStation: How to set up 2-step verification', href: PS_2SV },
    { label: 'PlayStation: Help with 2-step verification issues', href: PS_2SV_ISSUES },
    { label: 'PlayStation: 2-step verification overview', href: PS_2SV_OVERVIEW },
    { label: 'PlayStation: How to sign in with a passkey', href: PS_PASSKEY },
    { label: 'PlayStation: How to change your security settings', href: PS_SECURITY_SETTINGS },
    { label: 'PlayStation: Security best practices', href: PS_BEST_PRACTICE },
    { label: 'PlayStation: Device Setup Password for PS3 and PS Vita', href: PS_DEVICE_PASSWORD },
    { label: 'PlayStation: Phished accounts and unauthorized charges', href: PS_COMPROMISED }
  ],
  related: [
    { href: '/games', label: 'Account security for every game' },
    { href: '/guides', label: 'All guides' },
    { href: '/2fa-code-generator', label: '2FA code generator' },
    { href: '/password-generator', label: 'Password generator' }
  ]
});
