import { defineGameHub } from '../define.js';

const RIOT_ACCOUNTS =
  'https://support.riotgames.com/en-us/riot/account/riot-accounts-social-sign-in-and-player-support-oh-my';
const RIOT_ID_FAQ = 'https://support.riotgames.com/en-us/riot/account/riot-id-faq';
const RIOT_MFA_FAQ = 'https://support.riotgames.com/en-us/riot/account/multi-factor-authentication-how-to-faq';
const RIOT_MFA_REWARDS =
  'https://support.riotgames.com/en-us/riot/rewards/multi-factor-authentication-in-game-rewards';
const VALORANT_RANKED_MFA =
  'https://support.riotgames.com/en-us/valorant/account/riot-mobile-mfa-verification-for-valorant-faq';
const VALORANT_MFA_BETA = 'https://playvalorant.com/en-us/news/game-updates/riot-mobile-verification-beta/';
const VALORANT_TRANSFER = 'https://support.riotgames.com/en-us/valorant/account/account-transfer-faq';
const VALORANT_SERVER_SELECT = 'https://support.riotgames.com/en-us/valorant/support-tools/server-select';
const RIOT_VANGUARD = 'https://support.riotgames.com/en-us/riot/performance/what-is-vanguard';
const VANGUARD_ON_DEMAND = 'https://www.riotgames.com/en/news/vanguard-on-demand';
const RIOT_SECURED = 'https://support.riotgames.com/en-us/riot/account/riot-secured-your-account-what-to-do-next';
const RIOT_PROTECTING = 'https://support.riotgames.com/en-us/riot/account/protecting-your-account';
const RIOT_LOCKED_OUT = 'https://support.riotgames.com/en-us/riot/account/help-i-m-locked-out-of-my-account';
const RIOT_TOURNAMENT_SMS = 'https://support.riotgames.com/en-us/riot/events/riot-tournament-modes-sms-verification';
const VALORANT_BEHAVIOR = 'https://support.riotgames.com/en-us/valorant/penalties/be-on-your-best-behavior';
const RIOT_TERMS = 'https://www.riotgames.com/en/terms-of-service';
const RIOT_CHARGEBACKS = 'https://support.riotgames.com/en-us/riot/billing/chargebacks';
const VALORANT_GIFTING = 'https://support.riotgames.com/en-us/valorant/store/gifting-in-valorant';
const RIOT_PREPAID = 'https://support.riotgames.com/en-us/riot/store/prepaid-cards-cash-codes-content-codes';
const RIOT_UNLINK =
  'https://support.riotgames.com/en-us/riot/support-tools/unlinking-third-party-console-and-social-accounts-from-riot-account';
const VALORANT_CONSOLE = 'https://support.riotgames.com/en-us/valorant/gameplay/valorant-console-guide';

export default defineGameHub({
  path: '/games/valorant',
  game: 'Valorant',
  publisher: 'Riot Games',
  reviewed: '2026-11-01',
  kicker: 'Valorant account security',
  title: 'Valorant account security: Riot MFA, ranked verification, region rules and scams',
  metaTitle: 'Valorant Account Security: Riot MFA, Ranked Verify & Scams',
  description:
    'Protect your Valorant account: Riot Mobile MFA for ranked, Vanguard basics, region and shard rules, VP and skin scams, and what “Riot secured your account” means.',
  cardBlurb: 'Ranked Riot Mobile verification, Vanguard, region locks, VP scams and secured-account emails.',
  lede:
    'Your Valorant account is a Riot Account. The same login holds your skins, your VP and your rank, and it also signs you in to League of Legends and Teamfight Tactics. This page collects what Riot’s own support pages say about keeping it yours, from the Verify Account button in ranked to the email that says Riot secured your account.',
  facts: {
    heading: 'Valorant account facts at a glance',
    intro: 'Each row links to the Riot Games page it comes from.',
    rows: [
      {
        label: 'Account you play on',
        value: 'A Riot Account. One username and password sign you in to every Riot game, League of Legends and TFT included.',
        source: RIOT_ACCOUNTS
      },
      {
        label: 'MFA methods',
        value: 'An email code, the Riot Mobile app, or an authenticator app such as Google Authenticator, Microsoft Authenticator or Duo.',
        source: RIOT_MFA_REWARDS
      },
      {
        label: 'Ranked verification',
        value: 'Competitive Queue needs Riot Mobile MFA if you are Ascendant or above, or if Riot suspects the account is shared. Live in every region since February 18, 2026.',
        source: VALORANT_RANKED_MFA
      },
      {
        label: 'MFA reward',
        value: 'The “Keep it Safer” gun buddy, the first time you enable MFA with Riot Mobile.',
        source: RIOT_MFA_REWARDS
      },
      {
        label: 'Region and shard',
        value: 'Set from where you were when you created the account. Changes only match where you really live, with a 90-day cooldown.',
        source: VALORANT_TRANSFER
      },
      {
        label: 'Anti-cheat',
        value: 'Riot Vanguard: a client plus a kernel-mode driver that normally starts with Windows. Vanguard Pre-Check lets secured PCs run it on demand.',
        source: RIOT_VANGUARD
      },
      {
        label: 'Premier',
        value: 'Needs SMS verification on a mobile number, one Riot account per number. Internet numbers such as Google Voice are refused.',
        source: RIOT_TOURNAMENT_SMS
      },
      {
        label: 'Sharing and boosting',
        value: 'Sharing your login is against Riot’s Terms of Service. Boosting, where someone logs in to win ranked games for you, is a bannable offense.',
        source: VALORANT_BEHAVIOR
      },
      {
        label: 'Reversed VP payments',
        value: 'Riot takes the balance back from your VP and from skins bought with VP. Removed content is not returned.',
        source: RIOT_CHARGEBACKS
      }
    ]
  },
  stepsHeading: 'Secure your Valorant account before your next ranked game',
  steps: [
    {
      title: 'Give the account email its own protection',
      body: 'Riot says security begins and ends at your email, because whoever reads that inbox can request a password reset. Give it a password you use nowhere else and turn on the provider’s own 2FA first.'
    },
    {
      title: 'Enable MFA, then link Riot Mobile',
      body: 'On the Multi-Factor Authentication card at account.riotgames.com, switch on email MFA from the link Riot emails you, then press Activate next to Riot Mobile and scan the QR code. Riot Mobile is the method ranked verification accepts.'
    },
    {
      title: 'Type your password only on authenticate.riotgames.com',
      body: 'Riot says never to sign in with your Riot credentials on any other website. Skin giveaways, free VP pages and fake support forms all exist to get you onto a look-alike page.'
    },
    {
      title: 'Review Connected Accounts',
      body: 'Check every Xbox, PlayStation, Google, Apple, Twitch or YouTube connection on your account page and remove anything unfamiliar with the minus button. A PlayStation account can only be relinked to the Riot Account it was linked to before.'
    },
    {
      title: 'Note your shard and keep one receipt',
      body: 'Write down your shard (NA, LATAM, BR, EU, KR or AP) and keep one VP receipt. Support asks for your Region of Residence on transfer tickets, and a transaction ID is one of the details Riot uses to confirm ownership.'
    }
  ],
  benefitsHeading: 'What rides on a Valorant login',
  benefits: [
    {
      title: 'Skins, agents and VP',
      body: 'Weapon skins, recruited agents, your VP balance and Battle Pass progress live on the Riot Account and are shared between PC and console.'
    },
    {
      title: 'Two separate ranks',
      body: 'PC and console keep separate ranks and MMR, yet both sit behind one Riot login. A single stolen password puts both ladders at risk.'
    },
    {
      title: 'League and TFT too',
      body: 'Your Riot ID is universal across Riot games, so whoever takes your Valorant login also gets your League champions and TFT progress.'
    },
    {
      title: 'Your Premier phone number',
      body: 'Premier ties one phone number to one Riot Account. Unlink it and that number cannot go on another account for six months.'
    }
  ],
  sections: [
    {
      id: 'ranked-verification',
      heading: 'Ranked verification and the Riot Mobile requirement',
      paragraphs: [
        'To queue Competitive, Riot requires Riot Mobile MFA on accounts ranked Ascendant or above and on accounts it suspects are shared. If yours is one of them, a Verify Account button replaces Start, and ranked stays locked until you finish.',
        'The rule went live in NA, LATAM, BR and KR on October 28, 2025, in EU on January 21, 2026 and in APAC on February 18, 2026. It never expires, so an account that reached Ascendant once still needs it after a bad streak. An authenticator app does not satisfy it. Only Riot Mobile does.',
        'Riot’s stated targets are smurfing and stolen accounts. Its announcement says 80 to 90 percent of stolen accounts have MFA disabled, and that owning more than one account does not, by itself, trigger the shared-account check as long as none of them is shared.'
      ],
      links: [{ href: '/guides/enable-riot-2fa', label: 'Step-by-step: how to enable Riot MFA' }]
    },
    {
      id: 'riot-secured',
      heading: 'When Riot emails that it secured your account',
      paragraphs: [
        'This message means Riot saw activity that strongly suggested someone else got in, and acted before anyone reported it. Riot may reset your password, reverse certain changes or purchases tied to the compromise, restore details the intruder changed, or require extra recovery before you can sign in.',
        'Start with the Recover & Secure Account option in that email and choose a password you have never used elsewhere. Then check the email address, linked accounts, MFA settings and recent purchases, and report anything unfamiliar to Player Support. Riot also suggests securing your inbox and running a full malware scan.',
        'If that option fails, use the Account Recovery Tool or a recovery request to Player Support, where you may need to prove you are the original owner. An Unusual Login Activity alert is milder: it only asks you to confirm a sign-in from an unfamiliar device or place. And Riot will never ask you to send your password or authentication codes.'
      ],
      links: [
        { href: '/blog/valorant-account-recovery', label: 'Valorant account recovery walkthrough' },
        { href: '/how-to-recover-a-hacked-riot-account', label: 'Recover a hacked Riot account' }
      ]
    },
    {
      id: 'vanguard',
      heading: 'Vanguard, cheats and your PC',
      paragraphs: [
        'Riot Vanguard is Riot’s in-house anti-cheat: a client that runs while you play plus a kernel-mode driver. Riot requires it to stay active while you play, and because it normally starts with Windows, switching it off means a restart before your next match. Remove it and the next VALORANT launch reinstalls it automatically.',
        'Since June 2026, an optional on-demand mode called Vanguard Pre-Check runs Vanguard only while a Riot game is open. It needs Windows 11 25H2, Secure Boot, TPM 2.0, memory integrity (VBS and HVCI) and IOMMU switched on. Riot also notes that VALORANT, unlike League, already requires Secure Boot for Windows 11 players.',
        'The account risk sits in what players install next to the game. Riot warns that malware can feed your login details straight to attackers, and that queuing with a cheater, known as bussing, can get you banned too. Treat any download promising free skins or a way around Vanguard as one of those two problems.'
      ]
    },
    {
      id: 'region',
      heading: 'Region of Residence, shards and VPNs',
      paragraphs: [
        'Your Region of Residence sets payment options, currency, default language and your shard: AP, EU, KR, BR, LATAM or NA. Both come from where you physically were when you created the account, and you can only play with friends on the same shard. Inside it, a party leader or solo player can still pick a server with Server Select.',
        'Riot only changes a Region of Residence to match where you really live, and warns you to be careful when playing through a VPN. After a move you wait 90 days before the next. Unless you move between NA, LATAM and BR, you lose current ranked season progress, match history and purchase history, while your collection, agents, account level and MMR come with you. Requests go through Riot’s Region of Residence page or a ticket with your username, Riot ID and tagline, email, current region and target region.'
      ]
    },
    {
      id: 'scams',
      heading: 'VP and skin scams that target Valorant players',
      paragraphs: [
        'Most Valorant scams sell something the game does not actually do. Riot’s store, gifting and billing rules make them easy to spot.'
      ],
      items: [
        {
          title: 'Cheap VP from a reseller',
          body: 'If a VP payment is reversed later, Riot automatically takes the balance back from your VP and from skins bought with VP. That content stays gone even after you pay off the balance.'
        },
        {
          title: '“I’ll transfer my VP to you”',
          body: 'Riot’s gifting rules say VP cannot be sent from an existing balance. A VP gift is a fresh bundle bought on PC by a friend who has been on your list for at least a week.'
        },
        {
          title: 'A gift that needs your login',
          body: 'A real gift is yours to accept or reject, and an unclaimed one goes back to the sender after 60 days. Nobody needs your password to send you a skin.'
        },
        {
          title: 'Discounted prepaid codes',
          body: 'Riot cash codes only work in the region where they were bought, and each goes to one game in a single use. Redeem codes you bought from a retailer yourself, and keep the card and receipt.'
        },
        {
          title: 'Fake Riot staff',
          body: 'A DM or email asking for your password or a verification code is phishing, whatever logo it carries. Riot will never ask for either.'
        }
      ],
      links: [
        { href: '/gaming-gift-card-scams', label: 'Gift card and free skin scams' },
        { href: '/ai-scams-targeting-gamers', label: 'AI scams targeting gamers' }
      ]
    },
    {
      id: 'sharing',
      heading: 'Riot’s rules on sharing, buying and boosting',
      paragraphs: [
        'Riot’s Terms of Service say you cannot share your account or login with anyone, and cannot sell it, transfer it or let another person access it. VALORANT’s own rules call boosting, where someone logs into your account to win ranked games for you, a bannable form of cheating.',
        'Riot defines a shared account as one whose owner deliberately handed over the login so someone else could play. Its detection looks for signs that different people play the same account, and flagged accounts must complete Riot Mobile verification. Riot also bans accounts it is confident were purchased and used for boosting, and notes that sharing an account can make it much harder to recover.'
      ],
      links: [{ href: '/guides/organize-gaming-alt-accounts', label: 'How to organize gaming alt accounts' }]
    },
    {
      id: 'console',
      heading: 'Valorant on PS5 and Xbox',
      paragraphs: [
        'Console VALORANT needs a Riot Account, so link your main one. Skins, VP, agents and Battle Pass progress are shared with PC, while console rank and MMR stay separate, and crossplay covers Xbox and PlayStation but never PC. Riot says keyboard and mouse are not supported on console, and spoofing them gets you banned.'
      ]
    },
    {
      id: 'vault-card',
      heading: 'What to keep on your Valorant vault card',
      paragraphs: [
        'Riot asks for specific details when something goes wrong, and most players hunt for them only after a lockout. A LoginScout card keeps them together, encrypted:'
      ],
      items: [
        'The private sign-in username and the public Riot ID with tagline, labelled separately.',
        'The account email, which MFA methods are on, and which phone runs Riot Mobile.',
        'Your shard and Region of Residence, plus the date of any region change.',
        'The linked Xbox or PlayStation account, and the phone number used for Premier.',
        'One VP receipt with its transaction ID, and roughly when and where you created the account.'
      ]
    }
  ],
  hubLinksHeading: 'Every Valorant and Riot guide on LoginScout',
  hubLinks: [
    {
      href: '/how-to-make-a-valorant-account',
      label: 'How to make a Valorant account',
      body: 'Create the Riot Account, pick a Riot ID and install Vanguard.'
    },
    {
      href: '/guides/enable-riot-2fa',
      label: 'How to enable Riot 2FA',
      body: 'Email, Riot Mobile and authenticator app MFA, step by step.'
    },
    {
      href: '/blog/valorant-account-recovery',
      label: 'Valorant account recovery',
      body: 'Forgot the username, lost the email, or stuck on a code.'
    },
    {
      href: '/how-to-recover-a-hacked-riot-account',
      label: 'Recover a hacked Riot account',
      body: 'What to do when someone else changed the login.'
    },
    {
      href: '/games/league-of-legends',
      label: 'League of Legends account security',
      body: 'The same Riot Account, seen from the League side.'
    },
    {
      href: '/how-to-make-a-league-of-legends-account',
      label: 'How to make a League of Legends account',
      body: 'Same Riot Account, so sign in to League instead of making a new one.'
    }
  ],
  faqs: [
    {
      question: 'Why does Valorant show Verify Account instead of Start?',
      answer: 'Your account needs Riot Mobile MFA for Competitive Queue, because it reached Ascendant or Riot suspects it is shared. Activate Riot Mobile from your Riot account page; an authenticator app will not clear it.'
    },
    {
      question: 'Is my Valorant account the same as my League account?',
      answer: 'Yes, if you sign in with the same Riot username. One Riot Account covers every Riot game, so the password, account email and MFA settings are shared.'
    },
    {
      question: 'Can I change my Valorant region?',
      answer: 'Only to match where you actually live. Each change starts a 90-day wait, and outside moves between NA, LATAM and BR you lose current-season ranked progress, match history and purchase history.'
    },
    {
      question: 'What does “Riot secured your account” mean?',
      answer: 'Riot saw activity that strongly suggested someone else got in, and acted first, for example by resetting your password or reversing purchases. Use Recover & Secure Account in the email, then check your email address, linked accounts and MFA settings.'
    },
    {
      question: 'Does Vanguard have to run all the time?',
      answer: 'Normally it starts with Windows, and Riot requires it while you play. With Vanguard Pre-Check, PCs that meet Riot’s security settings (Windows 11 25H2, Secure Boot, TPM 2.0 and more) can run it only while a Riot game is open.'
    },
    {
      question: 'Can LoginScout recover a hacked Valorant account?',
      answer: 'No. Only Riot Player Support can return a Riot Account. LoginScout keeps the username, Riot ID, shard and receipts Riot asks about, so your ticket is quicker to write.'
    }
  ],
  sources: [
    { label: 'Riot Games Support: Riot Accounts, Social Sign-In, and Player Support', href: RIOT_ACCOUNTS },
    { label: 'Riot Games Support: Riot ID FAQ', href: RIOT_ID_FAQ },
    { label: 'Riot Games Support: Multi-Factor Authentication How-to & FAQ', href: RIOT_MFA_FAQ },
    { label: 'Riot Games Support: Multi-Factor Authentication In-Game Rewards', href: RIOT_MFA_REWARDS },
    { label: 'VALORANT Support: Riot Mobile MFA Verification FAQ', href: VALORANT_RANKED_MFA },
    { label: 'VALORANT: Riot Mobile Verification Beta', href: VALORANT_MFA_BETA },
    { label: 'VALORANT Support: Account Transfer FAQ', href: VALORANT_TRANSFER },
    { label: 'VALORANT Support: Server Select', href: VALORANT_SERVER_SELECT },
    { label: 'Riot Games Support: What is Vanguard?', href: RIOT_VANGUARD },
    { label: 'Riot Games: Vanguard On-Demand', href: VANGUARD_ON_DEMAND },
    { label: 'Riot Games Support: Riot Secured Your Account', href: RIOT_SECURED },
    { label: 'Riot Games Support: Protecting Your Account', href: RIOT_PROTECTING },
    { label: 'Riot Games Support: Help! I’m Locked Out of My Account', href: RIOT_LOCKED_OUT },
    { label: 'Riot Games Support: Tournament Modes SMS Verification', href: RIOT_TOURNAMENT_SMS },
    { label: 'VALORANT Support: Be on Your Best Behavior', href: VALORANT_BEHAVIOR },
    { label: 'Riot Games: Terms of Service', href: RIOT_TERMS },
    { label: 'Riot Games Support: Chargebacks', href: RIOT_CHARGEBACKS },
    { label: 'VALORANT Support: Gifting in VALORANT', href: VALORANT_GIFTING },
    { label: 'Riot Games Support: Prepaid Cards, Cash Codes and Content Codes', href: RIOT_PREPAID },
    { label: 'Riot Games Support: Unlinking third party accounts', href: RIOT_UNLINK },
    { label: 'VALORANT Support: VALORANT Console Guide', href: VALORANT_CONSOLE }
  ],
  related: [
    { href: '/games', label: 'Account security for every game' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/2fa-code-generator', label: '2FA code generator' },
    { href: '/password-generator', label: 'Password generator' }
  ]
});
