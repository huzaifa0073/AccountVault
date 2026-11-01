import { defineSecurityGuide } from '../define.js';

const RIOT_MFA_FAQ = 'https://support.riotgames.com/en-us/riot/account/multi-factor-authentication-how-to-faq';
const RIOT_MFA_REWARDS =
  'https://support.riotgames.com/en-us/riot/rewards/multi-factor-authentication-in-game-rewards';
const RIOT_MFA_NEWS = 'https://www.riotgames.com/en/news/get-rewarded-for-enabling-2fa';
const RIOT_MOBILE = 'https://www.riotgames.com/en/riot-mobile-download';
const RIOT_QR_LOGIN = 'https://support.riotgames.com/en-us/riot/account/logging-into-the-riot-client-with-a-qr-code';
const RIOT_PROTECTING = 'https://support.riotgames.com/en-us/riot/account/protecting-your-account';
const RIOT_ACCOUNTS =
  'https://support.riotgames.com/en-us/riot/account/riot-accounts-social-sign-in-and-player-support-oh-my';
const RIOT_SOCIAL_FAQ = 'https://support.riotgames.com/en-us/riot/account/social-sign-in-faq';
const RIOT_UNLINK =
  'https://support.riotgames.com/en-us/riot/support-tools/unlinking-third-party-console-and-social-accounts-from-riot-account';
const RIOT_CONSOLE = 'https://support.riotgames.com/en-us/riot/support-tools/riot-games-console-access-guide';
const RIOT_NAMES_FAQ = 'https://support.riotgames.com/en-us/league-of-legends/account/riot-account-names-faq';
const VALORANT_RANKED_MFA =
  'https://support.riotgames.com/en-us/valorant/account/riot-mobile-mfa-verification-for-valorant-faq';
const RIOT_TOURNAMENT_SMS = 'https://support.riotgames.com/en-us/riot/events/riot-tournament-modes-sms-verification';
const RIOT_TERMS = 'https://www.riotgames.com/en/terms-of-service';

export default defineSecurityGuide({
  path: '/guides/enable-riot-2fa',
  reviewed: '2026-11-01',
  kicker: 'Riot 2FA',
  title: 'How to enable Riot 2FA (MFA) for Valorant, League of Legends and TFT',
  metaTitle: 'How to Enable Riot 2FA (MFA): Email, Riot Mobile, Apps',
  description:
    'Turn on Riot multi-factor authentication: email codes first, then Riot Mobile or an authenticator app. What sign-in looks like and what to do if you lose access.',
  cardBlurb: 'Riot MFA by email, Riot Mobile or authenticator app, plus the lost-phone plan.',
  lede:
    'Riot calls it multi-factor authentication (MFA), and you switch it on once for your whole Riot Account, not per game. Email comes first, Riot Mobile goes on top, and an authenticator app is optional. Here is the exact order, what changes when you sign in, and how to plan for the day you lose the phone or the inbox.',
  facts: {
    heading: 'Riot multi-factor authentication at a glance',
    intro: 'Each row links to the Riot Games page it comes from.',
    rows: [
      {
        label: 'Methods Riot offers',
        value: 'A six-digit email code, Riot Mobile (approve a notification), or an authenticator app such as Google Authenticator, Microsoft Authenticator or Duo.',
        source: RIOT_MFA_REWARDS
      },
      {
        label: 'Where to switch it on',
        value: 'The Multi-Factor Authentication card on your Riot account page, account.riotgames.com.',
        source: RIOT_MFA_FAQ
      },
      {
        label: 'Setup order',
        value: 'Email MFA first. Riot Mobile can only be activated once email MFA is enabled.',
        source: RIOT_MFA_FAQ
      },
      {
        label: 'At sign-in',
        value: 'A six-digit code from Riot Mobile or your account email. “Remember this app for 30 days” skips it on a trusted device.',
        source: RIOT_MFA_FAQ
      },
      {
        label: 'Backup codes',
        value: 'None described. If the MFA emails go to an inbox you lost, Riot says a Player Support ticket is the only option.',
        source: RIOT_MFA_FAQ
      },
      {
        label: 'One-time rewards',
        value: 'VALORANT “Keep it Safer” gun buddy, League Taliyah “Very Cool” emote, 100 TFT Treasure Tokens and a Rare Prismatic Chest in Legends of Runeterra.',
        source: RIOT_MFA_REWARDS
      },
      {
        label: 'Ranked VALORANT',
        value: 'Ascendant and above, and suspected shared accounts, must verify with Riot Mobile MFA. An authenticator app does not count.',
        source: VALORANT_RANKED_MFA
      },
      {
        label: 'SMS',
        value: 'Not one of Riot’s MFA methods. Riot’s SMS check is for tournament modes like Clash and Premier, one Riot account per number.',
        source: RIOT_TOURNAMENT_SMS
      }
    ]
  },
  stepsHeading: 'How to enable Riot MFA, start to finish',
  steps: [
    {
      title: 'Make sure the account email is one you control',
      body: 'Riot sends the setup link and every email code to your account address, and a verified email stops anyone changing your password or email without approval from that inbox. If it is old or shared, fix that first.'
    },
    {
      title: 'Open the Multi-Factor Authentication card',
      body: 'Sign in at account.riotgames.com in a browser, find the Multi-Factor Authentication card and click its Enable (or Resend) button. Riot shows a hint of the address it is emailing.'
    },
    {
      title: 'Confirm from Riot’s email',
      body: 'Open the Multi-Factor Authentication email from Riot Games (check spam) and press Enable Multi-Factor Authentication. The account page now shows MFA as enabled, and email codes are live.'
    },
    {
      title: 'Add Riot Mobile on your phone',
      body: 'Install Riot Mobile from the App Store or Google Play and sign in; a new phone asks for an email code first. On the account page, click Activate next to Riot Mobile, scan the QR code with the QR button in the app, then tap the red Enable button.'
    },
    {
      title: 'Allow notifications and watch for the confirmation',
      body: 'Riot Mobile approves sign-ins through notifications, so let it send them. Riot confirms the new method on the website and by email. A confirmation like that when you changed nothing is your cue to secure the account.'
    },
    {
      title: 'Add an authenticator app if you want a third option',
      body: 'Riot names Google Authenticator and Microsoft Authenticator, and its rewards page adds Duo. Riot’s FAQ does not show the pairing screens; it sends you to each app’s own help pages instead.'
    }
  ],
  benefitsHeading: 'Why Riot MFA is worth a few minutes',
  benefits: [
    {
      title: 'One switch, every Riot game',
      body: 'MFA protects the Riot Account itself, and that single login opens VALORANT, League of Legends, TFT and the rest.'
    },
    {
      title: 'A cosmetic in four games',
      body: 'Your first Riot Mobile setup drops a reward in four Riot games at once. Had Riot’s email 2FA on before? You already got them.'
    },
    {
      title: 'Ready for high-rank VALORANT',
      body: 'Ascendant and higher accounts must verify with Riot Mobile before queuing Competitive, so setting it up early avoids a surprise Verify Account button.'
    },
    {
      title: 'Riot’s Terms expect it',
      body: 'Riot’s Terms of Service hold you responsible for losses when you did not do everything reasonable to secure your account, and give enabling multi-factor authentication as the example.'
    }
  ],
  sections: [
    {
      id: 'methods',
      heading: 'Email, Riot Mobile or authenticator app: which to use',
      paragraphs: [
        'Riot introduced two-factor authentication in 2022 and widened it to three multi-factor methods in 2025. Think of them as layers rather than alternatives.'
      ],
      items: [
        {
          title: 'Email code',
          body: 'The first method you enable, and required before Riot Mobile. It is only as strong as the inbox, so that mailbox needs a unique password and its own 2FA.'
        },
        {
          title: 'Riot Mobile',
          body: 'Riot’s companion app. It asks you to approve each new sign-in, can log you in to the Riot Client by QR code, and is the only method that clears ranked verification in VALORANT.'
        },
        {
          title: 'Authenticator app',
          body: 'Google Authenticator or Microsoft Authenticator, with Duo also named by Riot. Codes are generated on your phone instead of arriving in your inbox.'
        }
      ]
    },
    {
      id: 'sign-in',
      heading: 'What signing in looks like with MFA on',
      paragraphs: [
        'After your username and password, Riot asks for a six-digit code from Riot Mobile or your account email. Type it in and the client carries on.',
        'Under the code box sits a “Remember this app for 30 days” checkbox, separate from the one that keeps you signed in. Ticked, that device is not asked again for a month, so use it only on your own PC or phone.',
        'Riot Mobile can skip the typing: choose QR Code next to Sign-in on the Riot Client, scan it in the app and confirm. A confirmation request you did not start means somebody may be trying to get in, Riot warns.',
        'Even with MFA off, Riot adds an MFA check to big changes such as a new email, a new password or a different linked social sign-in. Authentication emails you did not trigger are a warning, not spam.'
      ]
    },
    {
      id: 'username',
      heading: 'Riot ID or username: what goes in the sign-in box',
      paragraphs: [
        'A Riot Account has two names. Your username is the private login: only you and Player Support agents can see it, it is unique worldwide, and it cannot be changed outside rare exceptions.',
        'Your Riot ID is the public game name and tagline, like Name#TAG, that friends add. You can change it without affecting how you log in. If the client rejects your details, check you typed the username, not the Riot ID, before resetting anything.'
      ]
    },
    {
      id: 'lost-access',
      heading: 'Lost your phone, or lost the email?',
      paragraphs: [
        'Riot’s MFA pages describe no backup or recovery codes, so plan the fallback yourself. Email MFA must be on before Riot Mobile, and Riot says sign-in codes come from Riot Mobile or the account email, so that inbox is your second way in. Keep it protected.',
        'If the MFA emails go to an address you can no longer open, Riot says your only option is a Player Support ticket. Try your email provider’s recovery first, since a working inbox gets you past the code prompt again.',
        'Phone lost or stolen? Once you are signed in, press Log Out Everywhere on the Login Management card, which also strips every device of its trusted status. Then disable Riot Mobile on the account page and activate it again on the new phone. If someone else switched MFA on or changed your email, treat it as a takeover and go to Riot’s account recovery.'
      ],
      links: [
        { href: '/blog/valorant-account-recovery', label: 'Riot account recovery, step by step' },
        { href: '/how-to-recover-a-hacked-riot-account', label: 'Recover a hacked Riot account' }
      ]
    },
    {
      id: 'social-console',
      heading: 'Google, Apple, Xbox and PlayStation sign-in',
      paragraphs: [
        'Riot accepts Google Sign-In, Sign in with Apple and Facebook Login on desktop; Android offers Google and Facebook, and iOS offers Apple and Facebook. Xbox and PlayStation accounts connect to a Riot Account too, and playing Riot games on console requires one.',
        'Riot documents that changing your linked social sign-in triggers an MFA check, and that one Riot Account can have several social platforms linked. It does not spell out whether a code is requested when you sign in through Google, Apple, Xbox or PlayStation. So give each linked account its own 2FA, because it can open your Riot Account.',
        'Lose the Google, Apple or Facebook account itself and Riot sends you to that company. Review Connected Accounts on the account page, remove strangers with the minus button, and remember a PlayStation account can only be relinked to the Riot Account it was linked to before.'
      ]
    },
    {
      id: 'vault-card',
      heading: 'What to write down once MFA is on',
      paragraphs: [
        'A lost phone is far less stressful when the details are written down. LoginScout keeps them on one encrypted card per Riot Account:'
      ],
      items: [
        'Your sign-in username and your Riot ID with its tagline, labelled so you never mix them up.',
        'The email on the account, and where that inbox’s own 2FA lives.',
        'Which Riot MFA methods are on, and which phone runs Riot Mobile.',
        'Linked Google, Apple, Xbox or PlayStation accounts.',
        'A transaction ID from a Riot receipt, plus roughly when and where you created the account.'
      ],
      links: [{ href: '/guides/back-up-2fa-codes', label: 'How backup codes work on other gaming platforms' }]
    }
  ],
  hubLinksHeading: 'Keep going with your Riot account',
  hubLinks: [
    {
      href: '/games/valorant',
      label: 'Valorant account security',
      body: 'Ranked verification, Vanguard, region rules and VP scams.'
    },
    {
      href: '/games/league-of-legends',
      label: 'League of Legends account security',
      body: 'Region transfers, RP scams and Riot’s sharing rules.'
    },
    {
      href: '/blog/valorant-account-recovery',
      label: 'Valorant account recovery',
      body: 'Forgot the username, lost the email or stuck on a code.'
    },
    {
      href: '/how-to-recover-a-hacked-riot-account',
      label: 'Recover a hacked Riot account',
      body: 'When the password or email was changed without you.'
    },
    {
      href: '/how-to-make-a-valorant-account',
      label: 'How to make a Valorant account',
      body: 'A new Riot Account, with MFA from day one.'
    },
    {
      href: '/authenticator',
      label: 'Authenticator codes in LoginScout',
      body: 'How LoginScout stores authenticator (TOTP) codes.'
    }
  ],
  faqs: [
    {
      question: 'Does Riot have 2FA for Valorant and League?',
      answer: 'Yes. Riot calls it multi-factor authentication (MFA). You enable it once at account.riotgames.com and it covers the whole Riot Account, every Riot game included.'
    },
    {
      question: 'Can I use Google Authenticator for Riot Games?',
      answer: 'Yes. Riot’s MFA FAQ names Google Authenticator and Microsoft Authenticator, and its rewards page also lists Duo. For ranked verification in VALORANT, though, only Riot Mobile counts.'
    },
    {
      question: 'Does Riot MFA send codes by text message?',
      answer: 'No. Riot’s MFA methods are email, Riot Mobile and an authenticator app. The phone number step you may have seen is SMS verification for Clash and Premier, a separate system.'
    },
    {
      question: 'How do I stop Riot asking for a code every time?',
      answer: 'Tick “Remember this app for 30 days” under the code field when you sign in, and only on your own PC or phone. It is a different box from staying signed in.'
    },
    {
      question: 'Does Riot give you backup codes?',
      answer: 'Riot’s MFA pages do not describe any. Keep email MFA working, since Riot Mobile sits on top of it, and if your MFA emails go to an address you lost, open a Player Support ticket.'
    },
    {
      question: 'Can LoginScout turn on Riot MFA for me?',
      answer: 'No. Only you can, from your Riot account page. LoginScout keeps the username, Riot ID, account email and your MFA notes together for the day you change phones or write a ticket.'
    }
  ],
  sources: [
    { label: 'Riot Games Support: Multi-Factor Authentication How-to & FAQ', href: RIOT_MFA_FAQ },
    { label: 'Riot Games Support: Multi-Factor Authentication In-Game Rewards', href: RIOT_MFA_REWARDS },
    { label: 'Riot Games: Get rewarded for enabling MFA', href: RIOT_MFA_NEWS },
    { label: 'Riot Games: Download Riot Mobile', href: RIOT_MOBILE },
    { label: 'Riot Games Support: Logging into the Riot Client with a QR code', href: RIOT_QR_LOGIN },
    { label: 'Riot Games Support: Protecting Your Account', href: RIOT_PROTECTING },
    { label: 'Riot Games Support: Riot Accounts, Social Sign-In, and Player Support', href: RIOT_ACCOUNTS },
    { label: 'Riot Games Support: Social Sign-in FAQ', href: RIOT_SOCIAL_FAQ },
    { label: 'Riot Games Support: Unlinking third party accounts', href: RIOT_UNLINK },
    { label: 'Riot Games Support: Console Access Guide', href: RIOT_CONSOLE },
    { label: 'Riot Games Support: Riot Account Names FAQ', href: RIOT_NAMES_FAQ },
    { label: 'VALORANT Support: Riot Mobile MFA Verification FAQ', href: VALORANT_RANKED_MFA },
    { label: 'Riot Games Support: Tournament Modes SMS Verification', href: RIOT_TOURNAMENT_SMS },
    { label: 'Riot Games: Terms of Service', href: RIOT_TERMS }
  ],
  related: [
    { href: '/guides', label: 'All guides' },
    { href: '/games', label: 'Account security for every game' },
    { href: '/2fa-code-generator', label: '2FA code generator' },
    { href: '/password-generator', label: 'Password generator' }
  ]
});
