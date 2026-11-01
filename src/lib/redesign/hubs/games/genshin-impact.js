import { defineGameHub } from '../define.js';

const HOYO_ACCOUNT =
  'https://support.hoyoverse.com/hc/en-us/articles/48105495878425-What-is-a-HoYoverse-Account';
const HOYO_2FA =
  'https://support.hoyoverse.com/hc/en-us/articles/49686152602393-How-to-enable-two-factor-authentication-2FA';
const HOYO_STRENGTHEN =
  'https://support.hoyoverse.com/hc/en-us/articles/48106011715097-How-can-I-strengthen-the-security-of-my-account';
const HOYO_HACKED =
  'https://support.hoyoverse.com/hc/en-us/articles/49686152401817-My-account-has-been-hacked-or-lost-what-should-I-do';
const HOYO_EMAIL =
  'https://support.hoyoverse.com/hc/en-us/articles/48105542916121-How-do-I-link-or-change-the-email-for-my-HoYoverse-Account';
const HOYO_NEW_DEVICE =
  'https://support.hoyoverse.com/hc/en-us/articles/48105880128793-What-should-I-do-if-I-cannot-log-in-to-my-HoYoverse-Account-on-a-new-device-using-Google-Apple-account';
const HOYO_UNLINK =
  'https://support.hoyoverse.com/hc/en-us/articles/49686176739737-How-to-unlink-my-linked-accounts-from-my-HoYoverse-Account';
const HOYO_SYNC =
  'https://support.hoyoverse.com/hc/en-us/articles/49686152994457-How-to-synchronize-game-data-across-platforms';
const HOYO_PSN =
  'https://support.hoyoverse.com/hc/en-us/articles/48105927061529-Can-I-link-my-PlayStation-Network-account-to-my-HoYoverse-Account';
const HOYO_PS_PURCHASES =
  'https://support.hoyoverse.com/hc/en-us/articles/50333832983577-How-can-I-make-purchases-for-my-PlayStation-account-on-other-platforms';
const HOYO_PURCHASE_PROBLEM =
  'https://support.hoyoverse.com/hc/en-us/articles/50333855778841-What-should-I-do-if-I-have-a-problem-with-my-in-game-purchase';
const GENSHIN_PSN_CROSS_SAVE = 'https://www.hoyolab.com/article/533197';
const GENSHIN_TERMS = 'https://genshin.hoyoverse.com/en/company/terms';
const GENSHIN_PHISHING_2026 = 'https://genshin.hoyoverse.com/en/news/detail/167109';
const GENSHIN_SECURITY_2023 = 'https://genshin.hoyoverse.com/en/news/detail/28606';

export default defineGameHub({
  path: '/games/genshin-impact',
  game: 'Genshin Impact',
  publisher: 'HoYoverse',
  reviewed: '2026-11-01',
  kicker: 'Genshin Impact account security',
  title: 'Genshin Impact account security: HoYoverse 2FA, PlayStation links, account trading and phishing',
  metaTitle: 'Genshin Impact Account Security: HoYoverse 2FA & PSN Links',
  description:
    'What HoYoverse 2FA really is, why your linked email matters most, PlayStation links you can’t undo, account selling under the terms, and the latest phishing.',
  cardBlurb: 'Email-based HoYoverse 2FA, permanent PSN links, account trading rules and phishing.',
  lede:
    'Your Genshin progress, characters and purchases sit on a HoYoverse Account, the same login HoYoverse uses across its games. Its help center describes no authenticator app option, so the email linked to that account does most of the security work. Here is what HoYoverse’s own pages say, and what to do about it before something goes wrong.',
  facts: {
    heading: 'Genshin Impact account facts at a glance',
    intro: 'Each row links to the HoYoverse or Genshin Impact page it is based on.',
    rows: [
      {
        label: 'Account you sign in with',
        value: 'A HoYoverse Account: one set of credentials for every HoYoverse game and service, Genshin Impact included.',
        source: HOYO_ACCOUNT
      },
      {
        label: 'What HoYoverse calls 2FA',
        value: 'Linking an email address or phone number. After that, signing in takes your password plus a code sent to that email or phone.',
        source: HOYO_2FA
      },
      {
        label: 'Authenticator app or backup codes',
        value: 'Not described anywhere in HoYoverse’s help center as of November 2026. Codes go to your linked email or phone.',
        source: HOYO_2FA
      },
      {
        label: 'New-device checks',
        value: 'Logging in, changing your password or changing your linked mobile number on a new device sends a verification code to your linked email.',
        source: HOYO_STRENGTHEN
      },
      {
        label: 'Linked email',
        value: 'Once linked, it can’t be unlinked, only switched to a different address.',
        source: HOYO_EMAIL
      },
      {
        label: 'Cross-save platforms',
        value: 'PC, iOS, Android, PlayStation and Xbox, signing in with the same HoYoverse Account on each.',
        source: HOYO_SYNC
      },
      {
        label: 'PlayStation link',
        value: 'Offered by a pop-up the first time a PSN account opens Genshin. Skip it and a new HoYoverse Account is created instead. The cross-save notice says the link can’t be undone.',
        source: GENSHIN_PSN_CROSS_SAVE
      },
      {
        label: 'Selling or sharing accounts',
        value: 'Not allowed. Genshin’s Terms of Service allow an account that is sold or transferred to be terminated immediately, with no refund.',
        source: GENSHIN_TERMS
      },
      {
        label: 'Top-ups',
        value: 'Use the in-game store or the official top-up page. HoYoverse says non-official top-up channels put your account at risk.',
        source: HOYO_PURCHASE_PROBLEM
      },
      {
        label: 'If you can’t get back in',
        value: 'Submit the HoYoverse Account Issues Application Form. HoYoverse reviews every case but says recovery is not certain.',
        source: HOYO_HACKED
      }
    ]
  },
  stepsHeading: 'Make your HoYoverse account harder to steal',
  steps: [
    {
      title: 'Link an email you plan to keep for years',
      body: 'HoYoverse sends new-device codes to your linked email, and losing that inbox can block both your login and account retrieval. A linked email can only be switched, never removed, so choose an address you will still use long after this patch.'
    },
    {
      title: 'Secure that inbox before anything else',
      body: 'Whoever controls your email can receive your Genshin codes, so turn on the email provider’s own 2FA and give the inbox a unique password. HoYoverse’s October 2026 phishing notice also asks players to strengthen their email security.'
    },
    {
      title: 'Add a phone number as well',
      body: 'Link a mobile number under Personal Information in the HoYoverse Account Center so codes can reach your phone too. Check now and then that you still control both the number and the email, as HoYoverse asks.'
    },
    {
      title: 'Give Genshin a password of its own',
      body: 'HoYoverse asks for a unique password of at least 12 characters with upper and lower case letters, numbers and symbols, and suggests a password manager to keep track of it. Skip simple patterns like 123456.'
    },
    {
      title: 'Review your Trusted Devices',
      body: 'Unfamiliar trusted devices are one of the signs of a compromised account that HoYoverse lists. Check the list regularly and remove anything you don’t recognize.'
    },
    {
      title: 'Record your UID and server',
      body: 'HoYoverse support asks for your UID and server when a purchase goes missing, and for character details and past purchases during account recovery. Note them down while you can still log in.'
    }
  ],
  benefitsHeading: 'What one HoYoverse login holds',
  benefits: [
    {
      title: 'Every HoYoverse game you play',
      body: 'The same credentials sign you in to all of HoYoverse’s games and services, so one stolen password can cost you more than one save.'
    },
    {
      title: 'One shared Genesis Crystal balance',
      body: 'Since version 5.8, Genesis Crystals bought on PlayStation and on other platforms are merged into one balance you can spend anywhere. That also means anyone who gets in can spend all of it.'
    },
    {
      title: 'Progress on five platforms',
      body: 'Cross-save loads the same progress on PC, iOS, Android, PlayStation and Xbox, so a stolen login works from any of them.'
    },
    {
      title: 'Event rewards and collectibles',
      body: 'HoYoverse names protecting event rewards and collectibles as one of the reasons to turn on its two-factor authentication.'
    }
  ],
  sections: [
    {
      id: 'hoyoverse-2fa',
      heading: 'Does Genshin Impact have 2FA?',
      paragraphs: [
        'Yes, in HoYoverse’s sense of the word. HoYoverse’s help center calls it two-factor authentication: you link an email address or phone number under Personal Information, confirm it with a code, and from then on a sign-in needs your password plus a code sent to that email or phone.',
        'What it does not offer, in any help article we checked, is an authenticator app option or a list of backup codes. That changes your priorities. On platforms with backup codes, a lost phone is a short detour. On HoYoverse, your linked email is the lifeline, so the inbox’s own password and 2FA matter as much as your Genshin password.'
      ],
      links: [{ href: '/how-to-make-a-genshin-impact-account', label: 'How to make a Genshin Impact account' }]
    },
    {
      id: 'linked-logins',
      heading: 'PlayStation, Google and Apple sign-ins',
      paragraphs: [
        'PlayStation is the link to plan. The first time a PSN account opens Genshin, after you accept the Terms of Service, a pop-up offers to link an existing HoYoverse Account, and it does not come back. Skip it and the PSN account registers a new HoYoverse Account, which can no longer be linked to an email that already belongs to another HoYoverse Account. Genshin’s cross-save notice, which HoYoverse’s help center still points to, also says the link does not support unlinking.',
        'The same notice says progress only syncs on the same server, and that only the America, Europe and Asia servers have PlayStation counterparts, so TW, HK, MO progress can’t be shared with a PSN account. One PSN account links to one email, and one email to one PSN account.',
        'If you started on PlayStation, HoYoverse created your account automatically. To play that save on PC or mobile, link an email and set a password under Settings, Account, User Center on the console first.',
        'Phone sign-ins have limits of their own. Google login works on Android and PC but not iOS, and Apple login works on iOS and PC but not Android. An account linked only to Google or Apple can be hard to open on a new device, which is why HoYoverse tells those players to link an email. Before you unlink any sign-in method, keep at least one active login such as email or phone.'
      ],
      links: [{ href: '/guides/enable-psn-2fa', label: 'Enable 2FA on PlayStation' }]
    },
    {
      id: 'account-trading',
      heading: 'Buying, selling and sharing Genshin accounts',
      paragraphs: [
        'Genshin’s Terms of Service are direct. You may not transfer or share your account or use anyone else’s, and selling it or otherwise handing over control can get it terminated immediately with no refund. HoYoverse’s help center sums it up in one line: do not buy, sell, or share accounts.',
        'The same terms say virtual currency and virtual goods are licensed to you, not sold, and can’t be transferred, sold, gifted or traded except as the terms allow. Paying through channels HoYoverse hasn’t approved is listed as prohibited conduct as well.',
        'For buyers, a “starter account” with rare characters has a catch: someone else created it, linked its first email and knows its purchase history, which are exactly the details HoYoverse’s recovery form asks for.'
      ],
      links: [{ href: '/guides/organize-gaming-alt-accounts', label: 'Keep separate gaming accounts organized' }]
    },
    {
      id: 'phishing',
      heading: 'Phishing that targets Genshin players',
      paragraphs: [
        'On October 30, 2026, Genshin Impact posted a fresh warning: accounts in certain regions are being stolen through phishing websites. HoYoverse says these sites lure players with free rewards, prize draws, cashback offers or warnings of unusual account activity.'
      ],
      items: [
        {
          title: 'Sign in only through official channels',
          body: 'Use the official Genshin client and website to sign in, view or change account details. HoYoverse’s earlier security notice lists its official domains as hoyoverse.com, hoyolab.com, genshinimpact.com and hoyo.link.'
        },
        {
          title: 'Never type codes into an unofficial page',
          body: 'HoYoverse asks players not to enter login details, passwords or verification codes on unofficial pages. The code in your inbox is the second factor, so giving it away hands over the account.'
        },
        {
          title: 'Primogem top-up and account-sale pages',
          body: 'HoYoverse names pages for topping up Primogems and selling accounts as common phishing sources. If you are unsure whether a payment service is an authorized partner, send its link to Customer Support to check.'
        },
        {
          title: 'Third-party plug-ins',
          body: 'HoYoverse found that many at-risk accounts had signed in to third-party websites and apps, and asks players not to use external plug-ins at all.'
        },
        {
          title: 'A linked email you don’t recognize',
          body: 'If the email on your account changes to one you don’t know, or you get login or link-change notices you didn’t trigger, change your password through official channels or contact Customer Service right away.'
        }
      ],
      links: [
        { href: '/gaming-gift-card-scams', label: 'Gift card and free currency scams' },
        { href: '/ai-scams-targeting-gamers', label: 'AI scams targeting gamers' }
      ]
    },
    {
      id: 'recovery',
      heading: 'If your HoYoverse account is taken',
      paragraphs: [
        'HoYoverse lists the warning signs: login notifications you didn’t expect, trusted devices you don’t recognize, a password that suddenly stops working, and missing items, currency or account changes you didn’t make.',
        'Reset your password first. If you can’t, submit the HoYoverse Account Issues Application Form, report the unauthorized access, and give as much accurate detail as you can: account email, username, character details, previous purchases and recent security changes. Watch the email you gave for updates. Customer Support may ask for more to confirm it’s you, and HoYoverse says it reviews every case carefully but cannot promise recovery.'
      ]
    },
    {
      id: 'vault-card',
      heading: 'What to keep on your Genshin vault card',
      paragraphs: ['Write down what HoYoverse’s forms ask for, long before you need them.'],
      items: [
        'The email linked to your HoYoverse Account, with a note that it can be switched but never removed.',
        'Your HoYoverse password, plus the login for that email inbox on a card of its own.',
        'The linked phone number and every third-party sign-in (Google, Apple, Game Center, PSN, X), with the devices each one works on.',
        'Your UID and server for each HoYoverse game you play.',
        'Order IDs and receipts for top-ups, which support asks for along with your UID and server.',
        'A few character details and your earliest purchases, for the recovery form.',
        'For PlayStation players: the PSN account you linked, and a reminder that the link is permanent.'
      ]
    }
  ],
  hubLinksHeading: 'Genshin and HoYoverse guides on LoginScout',
  hubLinks: [
    {
      href: '/how-to-make-a-genshin-impact-account',
      label: 'How to make a Genshin Impact account',
      body: 'Register the HoYoverse login and choose your server.'
    },
    {
      href: '/guides/enable-psn-2fa',
      label: 'Enable 2FA on PlayStation',
      body: 'Protect the PSN account your console save is tied to.'
    },
    {
      href: '/guides/back-up-2fa-codes',
      label: 'Back up your 2FA codes',
      body: 'How each platform handles backup and recovery codes.'
    },
    {
      href: '/password-generator',
      label: 'Password generator',
      body: 'Make the 12-plus character password HoYoverse asks for.'
    }
  ],
  faqs: [
    {
      question: 'Does Genshin Impact have two-factor authentication?',
      answer: 'HoYoverse calls linking an email or phone number two-factor authentication. Once linked, signing in needs your password plus a code sent there. Its help center describes no authenticator app or backup codes.'
    },
    {
      question: 'Can I unlink my PlayStation account from my HoYoverse account?',
      answer: 'Genshin’s cross-save notice says the PSN link does not support unlinking, so think before you link. If you skip the first-launch pop-up, the PSN account gets its own new HoYoverse Account instead.'
    },
    {
      question: 'Can I remove the email from my HoYoverse account?',
      answer: 'No. HoYoverse lets you switch the linked email to a different address but not unlink it. If you can’t reach the current email, submit a case through the HoYoverse Account Issues Application Form.'
    },
    {
      question: 'Can I get banned for buying a Genshin account?',
      answer: 'Yes. Genshin’s Terms of Service allow an account that is sold or transferred to be terminated without a refund, and HoYoverse’s help center says not to buy, sell or share accounts.'
    },
    {
      question: 'Are third-party top-up sites safe for Genesis Crystals?',
      answer: 'HoYoverse says non-official top-up channels put your account at risk, its terms prohibit unapproved payment methods, and it sends problems with unauthorized purchases back to that seller. Use the in-game store or the official top-up page.'
    },
    {
      question: 'Can LoginScout recover a hacked Genshin account?',
      answer: 'No. Only HoYoverse can, through its Account Issues Application Form. LoginScout keeps your UID, server, linked email and top-up order IDs together, so you can fill that form in accurately.'
    }
  ],
  sources: [
    { label: 'HoYoverse Help Center: How to enable two-factor authentication (2FA)', href: HOYO_2FA },
    { label: 'HoYoverse Help Center: How can I strengthen the security of my account?', href: HOYO_STRENGTHEN },
    { label: 'HoYoverse Help Center: My account has been hacked or lost', href: HOYO_HACKED },
    { label: 'HoYoverse Help Center: Link or change the email on your HoYoverse Account', href: HOYO_EMAIL },
    { label: 'HoYoverse Help Center: What is a HoYoverse Account?', href: HOYO_ACCOUNT },
    { label: 'HoYoverse Help Center: Logging in on a new device with Google or Apple', href: HOYO_NEW_DEVICE },
    { label: 'HoYoverse Help Center: How to unlink linked accounts', href: HOYO_UNLINK },
    { label: 'HoYoverse Help Center: How to synchronize game data across platforms', href: HOYO_SYNC },
    { label: 'HoYoverse Help Center: Link a PlayStation Network account', href: HOYO_PSN },
    { label: 'HoYoverse Help Center: PlayStation purchases on other platforms', href: HOYO_PS_PURCHASES },
    { label: 'HoYoverse Help Center: Problems with an in-game purchase', href: HOYO_PURCHASE_PROBLEM },
    { label: 'Genshin Impact on HoYoLAB: Cross-save between PSN and HoYoverse accounts', href: GENSHIN_PSN_CROSS_SAVE },
    { label: 'Genshin Impact: Terms of Service', href: GENSHIN_TERMS },
    { label: 'Genshin Impact: Beware of Phishing Websites (October 30, 2026)', href: GENSHIN_PHISHING_2026 },
    { label: 'Genshin Impact: Account Security Information (January 2023)', href: GENSHIN_SECURITY_2023 }
  ],
  related: [
    { href: '/games', label: 'Account security for every game' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/password-strength-checker', label: 'Password strength checker' },
    { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' }
  ]
});
