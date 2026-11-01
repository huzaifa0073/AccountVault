import { defineGameHub } from '../define.js';

const OW_RENAME = 'https://overwatch.blizzard.com/en-us/news/24259070/';
const OW_DEFENSE_MATRIX = 'https://overwatch.blizzard.com/en-us/news/23857517/';
const OW_SMS = 'https://us.support.blizzard.com/en/help/article/312781';
const OW_CONSOLE_BNET = 'https://us.support.blizzard.com/en/help/article/298696';
const BNET_NUMBER_IN_USE = 'https://us.support.blizzard.com/en/help/article/202793';
const BNET_PHONE = 'https://us.support.blizzard.com/en/help/article/26824';
const BNET_UPDATE_PHONE = 'https://us.support.blizzard.com/en/help/article/11493';
const OW_UNABLE_TO_AUTH = 'https://us.support.blizzard.com/en/help/article/319185';
const OW_MERGE = 'https://us.support.blizzard.com/en/help/article/34849';
const OW_MISSING_PROGRESS = 'https://us.support.blizzard.com/en/help/article/319332';
const BNET_WRONG_LINK = 'https://us.support.blizzard.com/en/help/article/14014';
const BNET_CANNOT_LINK = 'https://us.support.blizzard.com/en/help/article/35744';
const OW_COMP_LOCKED = 'https://us.support.blizzard.com/en/help/article/320074';
const OW_COMP_GROUPS = 'https://us.support.blizzard.com/en/help/article/157995';
const OW_COMP_BANS = 'https://us.support.blizzard.com/en/help/article/125759';
const BLIZZ_CODE_OF_CONDUCT = 'https://us.support.blizzard.com/en/help/article/42673';
const BLIZZ_THIRD_PARTY = 'https://us.support.blizzard.com/en/help/article/13078';
const OW_APPEAL = 'https://us.support.blizzard.com/en/help/article/117938';
const BLIZZ_PHISHING = 'https://us.support.blizzard.com/en/help/article/269000';
const BNET_HACKED = 'https://us.support.blizzard.com/en/help/article/9852';
const BNET_SECURING = 'https://us.support.blizzard.com/en/help/article/14319';
const BNET_SUSPICIOUS_LOGIN = 'https://us.support.blizzard.com/en/help/article/143407';

export default defineGameHub({
  path: '/games/overwatch-2',
  game: 'Overwatch 2',
  publisher: 'Blizzard Entertainment',
  // Blizzard dropped the "2" in February 2026; players still search for both names.
  about: {
    '@type': 'VideoGame',
    name: 'Overwatch',
    alternateName: 'Overwatch 2',
    publisher: { '@type': 'Organization', name: 'Blizzard Entertainment' }
  },
  reviewed: '2026-11-01',
  kicker: 'Overwatch 2 account security',
  title: 'Overwatch 2 account security: Battle.net login, phone rules, console merges and ranked rules',
  metaTitle: 'Overwatch 2 Account Security: Phone Rules, Merges & Scams',
  description:
    'Overwatch 2, now just Overwatch, runs on a Battle.net account. Who needs a phone number, why console merges are final, ranked unlock rules and scams to skip.',
  cardBlurb: 'Battle.net login, SMS rules, final console merges, ranked unlocks and scams.',
  lede:
    'First, the name: Blizzard dropped the “2” in February 2026, so Overwatch 2 is simply Overwatch again. The account underneath did not change. Your cosmetics and competitive points sit on a Battle.net account whether you play on PC, PlayStation, Xbox or Switch. This page collects what Blizzard’s own support pages say about keeping that account yours, playable and in good standing.',
  facts: {
    heading: 'Overwatch account facts at a glance',
    intro: 'Each row links to the Blizzard page it comes from.',
    rows: [
      {
        label: 'Name',
        value: 'Overwatch 2 is now called Overwatch. Blizzard announced it had dropped the “2” in February 2026.',
        source: OW_RENAME
      },
      {
        label: 'Account you need',
        value: 'A Battle.net account on every platform. Console versions have to be linked to one before you can play.',
        source: OW_CONSOLE_BNET
      },
      {
        label: 'Phone number (SMS)',
        value: 'New Battle.net accounts need a linked mobile number to play on Battle.net or Steam. Players who linked Overwatch to Battle.net before Overwatch 2 launched are exempt.',
        source: OW_SMS
      },
      {
        label: 'One number, one account',
        value: 'A phone number fits one Battle.net account. Moving it to a new account does not let you start a second free Overwatch account with it.',
        source: BNET_NUMBER_IN_USE
      },
      {
        label: 'Where progress lives',
        value: 'On the Battle.net account. A console account stops showing cosmetics and competitive points once it is no longer linked.',
        source: OW_MERGE
      },
      {
        label: 'Shared currency',
        value: 'Battle.net, Xbox and PlayStation share one in-game wallet. Currency bought or redeemed on Nintendo Switch only works on Switch.',
        source: OW_MERGE
      },
      {
        label: 'Fixing a wrong link',
        value: 'You get one retry before a cooldown applies, and Customer Support cannot bypass cooldowns.',
        source: BNET_WRONG_LINK
      },
      {
        label: 'Competitive unlock',
        value: 'Win 50 games in Quick Play or Stadium. Stadium games grant double progress.',
        source: OW_COMP_LOCKED
      },
      {
        label: 'Account sharing',
        value: 'Listed with scamming and win-trading in Blizzard’s In-Game Code of Conduct as an offense that draws harsh penalties.',
        source: BLIZZ_CODE_OF_CONDUCT
      },
      {
        label: 'Who gets penalized',
        value: 'The account holder. Blizzard applies penalties no matter who was playing at the time.',
        source: OW_APPEAL
      }
    ]
  },
  stepsHeading: 'Secure your Overwatch account before your next ranked session',
  steps: [
    {
      title: 'Confirm which Battle.net account your console uses',
      body: 'On battle.net, open Account Settings and choose Connections. Every PlayStation, Xbox, Switch or Steam account listed should be yours and the one holding your progress. Catch mistakes now: you get one retry before a cooldown kicks in.'
    },
    {
      title: 'Lock down the email behind your Battle.net login',
      body: 'Blizzard calls securing your email the first line of defense for a Battle.net account. Turn on that inbox’s own 2FA, then give Battle.net a password you use nowhere else.'
    },
    {
      title: 'Attach the Battle.net Authenticator',
      body: 'It runs inside the Battle.net Mobile App and asks you to approve sign-ins from new devices or locations. Save the serial number and restore code during setup.'
    },
    {
      title: 'Keep the account’s phone number current',
      body: 'Blizzard’s fix list for the “Unable to authenticate” login error includes checking the SMS number on the account. If you need SMS to play, update it on Account Details before you switch numbers.'
    },
    {
      title: 'Deny login requests you did not start',
      body: 'An approval request you did not trigger means someone has your password. Deny it, change the password and secure your email, which is Blizzard’s own advice.'
    },
    {
      title: 'Note what proves the account is yours',
      body: 'Write down your BattleTag, the login email, each linked console account and a few purchase receipts. If you ever need a hacked-account ticket, that is the evidence you want ready.'
    }
  ],
  benefitsHeading: 'What rides on your Overwatch login',
  benefits: [
    {
      title: 'Every cosmetic you own',
      body: 'Blizzard stores cosmetics, competitive points, golden weapons and old Overwatch 1 credits on the Battle.net account. A console account only shows them while it stays linked.'
    },
    {
      title: 'Currency across platforms',
      body: 'Battle.net, Xbox and PlayStation share one in-game wallet, so a stolen login can spend currency you bought on any of them. Currency bought on Switch stays on Switch.'
    },
    {
      title: 'Your ranked access',
      body: 'Competitive Play takes 50 wins to unlock, and penalties for leaving matches carry across seasons. Whoever plays on your account earns those penalties in your name.'
    },
    {
      title: 'The rest of your Blizzard library',
      body: 'The same Battle.net login opens World of Warcraft, Diablo and every other Blizzard game on the account, so losing it costs more than Overwatch.'
    }
  ],
  sections: [
    {
      id: 'phone-number',
      heading: 'Do you need a phone number to play Overwatch?',
      paragraphs: [
        'It depends on when you joined. Blizzard’s current support article says players who played Overwatch and linked to a Battle.net account before Overwatch 2 came out are not required to have SMS Protect. New Battle.net accounts need a mobile number linked to play Overwatch on Battle.net or Steam, and Customer Support cannot bypass that. The article does not mention consoles either way.',
        'It was stricter at launch. From October 4, 2022, Blizzard required a number from every player on every platform under its Defense Matrix push against cheating and disruptive behavior. Within days it exempted existing players with a connected Battle.net account, which included everyone who had played since June 9, 2021, and in November 2022 it opened SMS Protect to prepaid phones.',
        'A number can sit on only one Battle.net account, and VoIP numbers are not accepted. You can move your number to a new Battle.net account, but not to start a second free Overwatch account there; that takes a different, unused number. Remove the number and you can lose access to games that need it until you add another.'
      ],
      links: [{ href: '/guides/set-up-battle-net-authenticator', label: 'Set up the Battle.net Authenticator' }]
    },
    {
      id: 'console-merge',
      heading: 'Console links and merges: the choices you cannot undo',
      paragraphs: [
        'Overwatch keeps your progress on the Battle.net account, not on the Xbox, PlayStation or Switch account. To bring console progress across, open Account Settings on battle.net, choose Connections, click Connect next to the platform and approve it on that platform’s sign-in page. Then confirm the merge by signing in to Overwatch on that console and visiting the Shop tab.',
        'Treat that confirmation as final. Blizzard says that once a console account’s progress is saved to a Battle.net account, it cannot be moved to a different Battle.net account, and Customer Support cannot recover progress lost that way.',
        'Each Battle.net account takes one account of each platform type, so one Steam, one PSN, one Xbox and one Switch account at most, and a platform account cannot be linked to two Battle.net accounts. Changing links can trigger cooldowns that vary by platform. You see the length when you disconnect, and support cannot lift them.'
      ]
    },
    {
      id: 'competitive',
      heading: 'Ranked rules: unlocks, skill ranges and account sharing',
      paragraphs: [
        'A fresh account cannot go straight into ranked. Competitive Play unlocks after the Competitive Play Qualification Challenge, which means 50 wins in Quick Play or Stadium, with Stadium games counting double. Groups queuing for competitive also have to be within a reasonable skill range of each other.',
        'Leaving or disconnecting from competitive matches adds restrictions that escalate up to a ban from Competitive Play for the rest of the season. A new season no longer fully resets that severity, and bans in three separate seasons can make the ban permanent. Blizzard says it does not overturn those.',
        'Blizzard’s In-Game Code of Conduct files account sharing and win-trading under exploiting other players, next to scamming, with harsh penalties. Third-party programs that automate any part of the game count as cheating, and support will not confirm whether a specific program is allowed. And the account holder is responsible: penalties apply no matter who was playing.'
      ]
    },
    {
      id: 'scams',
      heading: 'Scams aimed at Overwatch players',
      paragraphs: [
        'Nearly every attack on an Overwatch account is really an attack on the Battle.net login. These are the patterns Blizzard warns about.'
      ],
      items: [
        {
          title: '“Blizzard staff” messaging you in game',
          body: 'Blizzard says it cannot contact players inside Overwatch at all. Anyone claiming to be Blizzard in Overwatch chat is phishing.'
        },
        {
          title: 'Free rewards that need a login',
          body: 'Blizzard describes phishing emails dressed up as promotions that give you something free once you log in to claim it. Only sign in on blizzard.com or battle.net addresses.'
        },
        {
          title: 'Emails from unfamiliar domains',
          body: 'Blizzard lists its sending domains, including @blizzard.com, @battle.net and @overwatchleague.com. It also warns that a real-looking sender can be faked, so check where a link goes before you click.'
        },
        {
          title: 'Recovery and unban “experts” on social media',
          body: 'Blizzard warns about posts from players claiming a service got their hacked or banned account back. Recovery and appeals only happen through Blizzard’s own site, by the account’s registered owner.'
        },
        {
          title: 'Boosting and leveling services',
          body: 'They need your login, which is account sharing under Blizzard’s rules. Blizzard also warns that leveling services often steal the accounts and credit cards of the people who pay them.'
        }
      ],
      links: [
        { href: '/gaming-gift-card-scams', label: 'Gift card and free skin scams' },
        { href: '/ai-scams-targeting-gamers', label: 'AI scams targeting gamers' }
      ]
    },
    {
      id: 'hacked',
      heading: 'If someone else got into your Overwatch account',
      paragraphs: [
        'Blizzard’s order is: recover access through Account Recovery, secure your computer, then submit a ticket. Once support has reviewed the case, it asks you to add a Battle.net Authenticator.',
        'Check Connections as soon as you are back in. You can disconnect a console account an attacker linked, but cooldowns still apply, and merged progress never moves to another Battle.net account.'
      ],
      links: [
        { href: '/how-to-recover-a-hacked-battle-net-account', label: 'Recover a hacked Battle.net account' },
        { href: '/blog/battle-net-authenticator-lost-phone', label: 'Locked out by a lost authenticator phone' }
      ]
    },
    {
      id: 'alts',
      heading: 'Running a second Overwatch account',
      paragraphs: [
        'A second account for a sibling or a shared family PC needs its own Battle.net account and email. If it is new and plays on Battle.net or Steam, it also needs its own unused mobile number, because one number cannot create two free accounts for the same game.',
        'Give each account one owner and keep each login private. Blizzard holds the account holder responsible for everything done on the account, and its parental controls let a parent limit purchases and play time on a child’s account.'
      ],
      links: [{ href: '/guides/organize-gaming-alt-accounts', label: 'How to organize gaming alt accounts' }]
    },
    {
      id: 'vault-card',
      heading: 'What to keep on your Overwatch vault card',
      paragraphs: [
        'If the account is ever taken, Blizzard will want proof that it is yours. A good vault card has that proof ready, plus everything you need on a new phone or console. Blizzard’s security checklist says password managers help with generating and storing complex passwords; LoginScout does that and keeps the notes below on the same encrypted card.'
      ],
      items: [
        'Your login email and your BattleTag, which are not the same thing.',
        'The phone number on the account, and whether you were exempt from SMS as a pre-Overwatch 2 player.',
        'The Battle.net Authenticator serial number and restore code.',
        'Each linked console or Steam account, and the date you confirmed the merge.',
        'Receipts for currency and bundles, with the platform you bought them on.',
        'For family accounts: who owns which login.'
      ]
    }
  ],
  hubLinksHeading: 'Every Overwatch and Battle.net guide on LoginScout',
  hubLinks: [
    {
      href: '/how-to-make-an-overwatch-2-account',
      label: 'How to make an Overwatch account',
      body: 'Create the Battle.net account and choose a BattleTag.'
    },
    {
      href: '/guides/set-up-battle-net-authenticator',
      label: 'Set up the Battle.net Authenticator',
      body: 'Attach it in the Battle.net Mobile App and save the restore code.'
    },
    {
      href: '/how-to-recover-a-hacked-battle-net-account',
      label: 'Recover a hacked Battle.net account',
      body: 'The recovery and ticket route when someone else is in.'
    },
    {
      href: '/blog/battle-net-authenticator-lost-phone',
      label: 'Battle.net Authenticator on a lost phone',
      body: 'SMS removal, restore codes or Blizzard Support.'
    },
    {
      href: '/username-generator',
      label: 'Username generator',
      body: 'Fresh name ideas for a new BattleTag.'
    }
  ],
  faqs: [
    {
      question: 'Is Overwatch 2 still called Overwatch 2?',
      answer: 'No. Blizzard dropped the “2” from the title in February 2026 and calls the game Overwatch. It is a rename of the game you already play, not a new game, and it still runs on your Battle.net account.'
    },
    {
      question: 'Do I need a phone number to play Overwatch?',
      answer: 'If your Battle.net account is new, yes, to play on Battle.net or Steam. If you played Overwatch and linked it to Battle.net before Overwatch 2 launched, no. Customer Support cannot waive the requirement.'
    },
    {
      question: 'Can I use the same phone number on two Overwatch accounts?',
      answer: 'No. A number can only be on one Battle.net account, and moving it to another account still will not let you make a second free account for the same game.'
    },
    {
      question: 'Can I move my console progress to a different Battle.net account?',
      answer: 'No. Once a console account’s progress has been saved to a Battle.net account, it stays there. Double-check the Battle.net account before you confirm the merge.'
    },
    {
      question: 'How do I unlock Competitive in Overwatch?',
      answer: 'Win 50 games in Quick Play or Stadium to finish the Competitive Play Qualification Challenge. Stadium games count double.'
    },
    {
      question: 'Can LoginScout recover a hacked Overwatch account?',
      answer: 'No. Only Blizzard can restore a Battle.net account, through Account Recovery and a support ticket. LoginScout keeps the details that prove ownership, like your login email, linked consoles and receipts, in one encrypted place.'
    }
  ],
  sources: [
    { label: 'Overwatch: Director’s Take, Sunrise in Gibraltar (the “2” is dropped)', href: OW_RENAME },
    { label: 'Overwatch: Defense Matrix activated (SMS Protect updates)', href: OW_DEFENSE_MATRIX },
    { label: 'Blizzard Support: Is SMS required to play Overwatch?', href: OW_SMS },
    { label: 'Blizzard Support: A Battle.net account is required to play (console)', href: OW_CONSOLE_BNET },
    { label: 'Blizzard Support: This phone number is already in use on another account', href: BNET_NUMBER_IN_USE },
    { label: 'Blizzard Support: Battle.net Phone Notifications', href: BNET_PHONE },
    { label: 'Blizzard Support: Update Battle.net account phone number', href: BNET_UPDATE_PHONE },
    { label: 'Blizzard Support: Unable to authenticate when logging into Overwatch', href: OW_UNABLE_TO_AUTH },
    { label: 'Blizzard Support: Merging Overwatch progress between Battle.net and console', href: OW_MERGE },
    { label: 'Blizzard Support: Missing progress in Overwatch after linking a console', href: OW_MISSING_PROGRESS },
    { label: 'Blizzard Support: Linked the wrong third-party platform account', href: BNET_WRONG_LINK },
    { label: 'Blizzard Support: Cannot link my third-party platform and Battle.net accounts', href: BNET_CANNOT_LINK },
    { label: 'Blizzard Support: Overwatch Competitive Play is locked', href: OW_COMP_LOCKED },
    { label: 'Blizzard Support: Cannot play competitive with my friends', href: OW_COMP_GROUPS },
    { label: 'Blizzard Support: Overwatch Competitive Play suspension or ban', href: OW_COMP_BANS },
    { label: 'Blizzard Support: Blizzard’s In-Game Code of Conduct', href: BLIZZ_CODE_OF_CONDUCT },
    { label: 'Blizzard Support: Is third-party software allowed?', href: BLIZZ_THIRD_PARTY },
    { label: 'Blizzard Support: Appeal a suspension or ban in Overwatch', href: OW_APPEAL },
    { label: 'Blizzard Support: Report phishing', href: BLIZZ_PHISHING },
    { label: 'Blizzard Support: Account hacked', href: BNET_HACKED },
    { label: 'Blizzard Support: Securing a Battle.net account', href: BNET_SECURING },
    { label: 'Blizzard Support: Suspicious login verification request on my authenticator', href: BNET_SUSPICIOUS_LOGIN }
  ],
  related: [
    { href: '/games', label: 'Account security for every game' },
    { href: '/games/call-of-duty', label: 'Call of Duty account security' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/guides/back-up-2fa-codes', label: 'Where every platform keeps 2FA backup codes' }
  ]
});
