import { defineGameHub } from '../define.js';

const STORE = 'https://store.steampowered.com/app/730/CounterStrike_2/';
const PRIME = 'https://help.steampowered.com/en/faqs/view/4D81-BB44-4F5C-9B6B';
const TRADE_PROTECTED = 'https://help.steampowered.com/en/faqs/view/365F-4BEE-2AE2-7BDD';
const RESTRICTIONS = 'https://help.steampowered.com/en/faqs/view/451E-96B3-D194-50FC';
const RESTORATION = 'https://help.steampowered.com/en/faqs/view/3B6E-B322-2400-8D24';
const TRADE_REDIRECTION = 'https://help.steampowered.com/en/faqs/view/7F4E-1D40-43D0-73FD';
const SCAM_FAQ = 'https://help.steampowered.com/en/faqs/view/70E6-991B-233B-A37B';
const SCAM_REPORTED = 'https://help.steampowered.com/en/faqs/view/3195-9FFB-BA06-F25B';
const SECURITY_TIPS = 'https://help.steampowered.com/en/faqs/view/6639-EB3C-EC79-FF60';
const TRADING_PRACTICES = 'https://help.steampowered.com/en/faqs/view/18A5-167F-C27B-64A0';
const VAC = 'https://help.steampowered.com/en/faqs/view/571A-97DA-70E9-FF74';
const VAC_BANNED = 'https://help.steampowered.com/en/faqs/view/647C-5CC1-7EA9-3C29';
const TRUST = 'https://help.steampowered.com/en/faqs/view/00EF-D679-C76A-C185';
const MOBILE_AUTH = 'https://help.steampowered.com/en/faqs/view/7EFD-3CAE-64D3-1C31';
const PROOF = 'https://help.steampowered.com/en/faqs/view/40A0-8B4B-B54B-C51A';

export default defineGameHub({
  path: '/games/counter-strike-2',
  game: 'Counter-Strike 2',
  publisher: 'Valve',
  reviewed: '2026-11-01',
  kicker: 'Counter-Strike 2 account security',
  title: 'Counter-Strike 2 account security: Steam Guard, Trade Protection, scams and VAC',
  metaTitle: 'CS2 Account Security: Steam Guard, Trade Protection & Scams',
  description:
    'Keep your CS2 inventory yours: Steam Guard, how Trade Protection and trade reversals work, the API key trade redirection scam, fake trade bots, VAC and Prime.',
  cardBlurb: 'Steam Guard, Trade Protection, the API key scam and VAC rules for CS2 inventories.',
  lede:
    'Counter-Strike 2 has no login of its own. It runs on your Steam account, and so does everything you care about in it: your skins and cases, your Prime Status, your rank and your Steam Wallet. Steam’s help pages are blunt about it: accounts with items are valuable, and that makes them appealing to thieves. Here is what Steam Support says about keeping a CS2 account yours, from Steam Guard to the 7-day Trade Protection window and the scams built around trading.',
  facts: {
    heading: 'CS2 account facts at a glance',
    intro: 'Every row comes from Steam Support or the Steam Store, linked per row.',
    rows: [
      {
        label: 'Account you play on',
        value: 'Your Steam account. CS2 is listed on Steam as free to play, and Prime Status is a package added to that same account.',
        source: STORE
      },
      {
        label: 'Prime Status',
        value: 'Prime-only matchmaking, XP, Skill Groups, a CS Rating, weekly care packages and Premier. Steam says it cannot be removed from an account.',
        source: PRIME
      },
      {
        label: 'Trade Protection',
        value: 'Traded CS2 items are usable at once but cannot be consumed, modified, traded on or stored for 7 days.',
        source: TRADE_PROTECTED
      },
      {
        label: 'Reversing trades',
        value: 'From Trade History. All trades with Trade Protected items from the last 7 days reverse together, followed by a 30-day trade and Market cooldown.',
        source: TRADE_PROTECTED
      },
      {
        label: 'Trade holds',
        value: 'None for CS2 items, at any account security level.',
        source: TRADE_PROTECTED
      },
      {
        label: 'Items that leave the account',
        value: 'Not restored by Steam Support, whether traded, sold, deleted or gifted.',
        source: RESTORATION
      },
      {
        label: 'Steam Web API key',
        value: 'Never share it. Revoke one you did not create at steamcommunity.com/dev/apikey.',
        source: TRADE_REDIRECTION
      },
      {
        label: 'VAC ban and your inventory',
        value: 'A VAC ban, cooldown or Overwatch ban ends CS2 store access, CS2 item trading and item drops.',
        source: RESTRICTIONS
      },
      {
        label: 'Bans on a stolen account',
        value: 'They stay regardless of who was using the account at the time.',
        source: VAC_BANNED
      },
      {
        label: 'Where Steam sign-ins happen',
        value: 'www.steampowered.com, store.steampowered.com, steamcommunity.com and help.steampowered.com.',
        source: SECURITY_TIPS
      }
    ]
  },
  stepsHeading: 'Lock down a CS2 account before your next trade',
  steps: [
    {
      title: 'Add the Steam Guard Mobile Authenticator well before you trade',
      body: 'Every trade and Market listing then needs your phone, and several Steam restrictions only ease once it has been on for 7 days. Do it this week, not on trade day.'
    },
    {
      title: 'Save the R-code and print backup codes',
      body: 'The recovery code that begins with R takes the authenticator off if the phone dies. Backup codes sign you in without it. Keep both away from the phone.'
    },
    {
      title: 'Give Steam and its email different passwords',
      body: 'Steam asks for a different password on your account and on its contact email, plus two-factor on the email, since whoever holds that inbox can reset Steam.'
    },
    {
      title: 'Open your Steam Web API key page',
      body: 'Visit steamcommunity.com/dev/apikey. A key you did not create is a sign someone else has had access: revoke it and change your password.'
    },
    {
      title: 'Check Authorized Devices',
      body: 'If anything looks off, Steam says to use Sign out everywhere, change your password, and scan your PC for malware and suspicious browser extensions.'
    },
    {
      title: 'Read the whole trade confirmation',
      body: 'A trade offer shows how long you have been friends, the other account’s Steam level and its age, and the Steam Mobile App confirmation shows who really receives your items. Check both before you confirm.'
    }
  ],
  benefitsHeading: 'What rides on your Steam login in CS2',
  benefits: [
    {
      title: 'Every skin and case',
      body: 'Your CS2 items sit in your Steam inventory. Steam Support does not restore lost items, and Trade Protection only reaches back 7 days.'
    },
    {
      title: 'Prime Status',
      body: 'Prime is bought for one account and cannot be removed from it. Lose the account and the Prime matchmaking goes with it.'
    },
    {
      title: 'Rank and progress',
      body: 'XP, Service Medals, Skill Groups and your CS Rating are earned on that account. Premier needs Prime plus Profile Level 10.'
    },
    {
      title: 'Your standing',
      body: 'Trust Factor looks at your history in CS2 and on Steam, and a VAC ban stays on the account whoever caused it.'
    }
  ],
  sections: [
    {
      id: 'trade-protection',
      heading: 'How CS2 Trade Protection works',
      paragraphs: [
        'Steam says Counter-Strike 2 is currently the only game with Trade Protected items. Traded CS2 items arrive immediately and you can equip them, but for 7 days they cannot be consumed, modified, traded on or moved into a Storage Unit. A yellow shield marks them in your inventory and the trade window. CS2 items are never put on trade holds, and they cannot share a trade with items from games without Trade Protection.',
        'The point is a way back after a hijack. If someone takes over your account and trades your skins away, you can reverse trades with Trade Protected items from the last 7 days from your Trade History page. Steam asks you to make sure you control the account first.',
        'Know the cost before you press it. Reversal is all or nothing, fair trades included. Your Market listings come back to your inventory, pending offers are cancelled, and your account cannot trade or use the Community Market for 30 days. Only the account that reverses gets that cooldown, and Steam Support cannot shorten it.'
      ],
      links: [{ href: '/how-to-recover-a-hacked-steam-account', label: 'Get a hijacked Steam account back first' }]
    },
    {
      id: 'api-scam',
      heading: 'The API key scam, or trade redirection',
      paragraphs: [
        'Steam Support calls it trade redirection; players call it the API scam. It only works once your account security is already broken, usually by a phishing page or malware. You set up a trade with someone you trust, the scammer cancels it, and a near-identical offer appears from an impersonation account they control. Confirm without reading and the skins are theirs.',
        'A Steam Web API key lets scripts automate actions on its account, so Steam says never to share yours and to revoke it at steamcommunity.com/dev/apikey if a hijacker may have made one. Steam also notes a scammer with access to your account or PC can automate the switch without a key, so change your password and secure your email and PC as well.',
        'Two habits beat it. Never send items for little or nothing in return: Steam says an unbalanced trade you never confirm cannot be redirected. And read the full confirmation in the Steam Mobile App every time. If your Steam profile suddenly shows a ban threat you did not write, a scammer has access; Steam Support never edits profiles to threaten bans.'
      ],
      links: [{ href: '/guides/enable-steam-guard', label: 'Set up the Steam Mobile Authenticator' }]
    },
    {
      id: 'scams',
      heading: 'Fake trade bots, fake Valve staff and phishing sites',
      paragraphs: [
        'Steam’s scam pages describe the patterns CS2 traders run into. Nearly all of them push you to move items or to sign in somewhere new.'
      ],
      items: [
        {
          title: 'Fake sign-in pages',
          body: 'Steam says hijackers collect logins through fake Steam pages and fake third-party trading sites. Check the address bar before you type anything.'
        },
        {
          title: 'Users acting as trade bots',
          body: 'Someone poses as a trade bot and says you must send items first, then blocks you and keeps them.'
        },
        {
          title: '“Verification” trades',
          body: 'A user wants an item traded over to check it is not duplicated or bugged. The excuse is made up.'
        },
        {
          title: '“I accidentally reported you”',
          body: 'Steam says this claim is always the start of a scam. False reports are disregarded, and Valve staff never contact you through Steam Chat or Discord.'
        },
        {
          title: 'Tournament software',
          body: 'Being asked to install voice, anti-cheat or tournament software before a match is on Steam’s list of malware tricks.'
        },
        {
          title: 'Middlemen and cash deals',
          body: 'Trades inside Steam need no middleman, and money, gift cards, Wallet credit and CD keys cannot go in a trade window.'
        }
      ],
      links: [
        { href: '/gaming-gift-card-scams', label: 'Gift card and free skin scams' },
        { href: '/ai-scams-targeting-gamers', label: 'AI scams aimed at gamers' }
      ]
    },
    {
      id: 'vac-prime',
      heading: 'VAC bans and Prime on a CS2 account',
      paragraphs: [
        'Steam treats bans as part of the account, not the person. VAC bans are permanent and cannot be appealed, and any ban stays on an account regardless of who was playing at the time. If someone steals your account and cheats on it, the ban is yours, along with the loss of CS2 trading, store access and item drops.',
        'Steam also warns that cheats can be disguised as harmless downloads to get other players banned, so be careful with scripts or custom skins and only download custom content from trusted sources. And since Prime can never be removed from an account, buy it on the account you plan to keep.'
      ]
    },
    {
      id: 'shared-accounts',
      heading: 'More than one Steam account in the house',
      paragraphs: [
        'Siblings sharing a PC often share a phone number too. Steam allows that, but says accounts on one number may be treated as the same identity under the Steam Subscriber Agreement, and a VAC ban reaches every account on the number in games where the developer enables it. Valve also counts phone numbers among its Trust Factor signals. Give each player their own number where you can, and always their own email and password.',
        'One Steam Mobile App can protect several accounts through Add an account in the blue drop-down on the Steam Guard page. Keep each account with the person who made it: Steam’s VAC FAQ says never to give out your password or share your account.'
      ],
      links: [{ href: '/guides/organize-gaming-alt-accounts', label: 'How to organize gaming alt accounts' }]
    },
    {
      id: 'vault-card',
      heading: 'What to keep on your CS2 vault card',
      paragraphs: [
        'Collect this while the account is healthy; it is what Steam Support will ask about on a bad day. LoginScout keeps it on one encrypted card per Steam account, while the Steam Guard codes stay in the Steam Mobile App.'
      ],
      items: [
        'Your Steam account name, the email on it, the password, and which phone runs the authenticator.',
        'The recovery code that begins with R, and where your printed backup codes are.',
        'Whether the account has Prime, and when you bought it.',
        'Payment details Steam accepts as proof of ownership, such as card type and last four digits. Never store or send a full card number.',
        'Whether you ever created a Steam Web API key, so one you did not make stands out.'
      ]
    }
  ],
  hubLinksHeading: 'Every CS2 and Steam guide on LoginScout',
  hubLinks: [
    {
      href: '/how-to-make-a-counter-strike-2-account',
      label: 'How to make a CS2 account',
      body: 'Create the Steam account CS2 runs on and set it up right.'
    },
    {
      href: '/guides/enable-steam-guard',
      label: 'How to enable Steam Guard',
      body: 'The mobile authenticator, phone numbers and trade holds.'
    },
    {
      href: '/guides/steam-guard-backup-codes',
      label: 'Steam Guard backup codes',
      body: 'Get them, print them, and tell them apart from the R-code.'
    },
    {
      href: '/lost-steam-guard-authenticator',
      label: 'Lost your Steam Guard phone?',
      body: 'Remove the authenticator with the R-code or through Steam Support.'
    },
    {
      href: '/how-to-recover-a-hacked-steam-account',
      label: 'Recover a hacked Steam account',
      body: 'The Steam Support steps after someone else gets in.'
    },
    {
      href: '/blog/steam-guard-not-sending-code',
      label: 'Steam Guard not sending a code',
      body: 'Email and app checks, in order.'
    },
    {
      href: '/blog/steam-account-locked-out',
      label: 'Steam account locked out',
      body: 'Cooldowns, locks and takeovers, and the fix for each.'
    },
    {
      href: '/blog/recover-steam-account-without-email',
      label: 'Recover Steam without the email',
      body: 'The proof of ownership Steam Support asks for.'
    },
    {
      href: '/password-generator',
      label: 'Password generator',
      body: 'A unique password for Steam and another for its email.'
    }
  ],
  faqs: [
    {
      question: 'Can I get my CS2 skins back after a scam?',
      answer: 'Only through Trade Protection, within 7 days. Steam Support does not restore lost items, but you can reverse trades with Trade Protected CS2 items from your Trade History page. That reverses all of them and blocks trading and the Market for 30 days.'
    },
    {
      question: 'What is the CS2 API scam?',
      answer: 'Steam calls it trade redirection. A scammer with access to your account cancels a real trade and swaps in a look-alike offer from an account they control. Check every confirmation, revoke any API key you did not create, and change your password.'
    },
    {
      question: 'Are CS2 trades held without the mobile authenticator?',
      answer: 'No. Steam says CS2 items are not subject to trade holds or escrow at any security level; they are Trade Protected for 7 days instead. Restrictions still apply, such as 15 days without trading after removing the authenticator.'
    },
    {
      question: 'Will a VAC ban be removed if a hacker caused it?',
      answer: 'No. Steam says bans stay on an account regardless of who was using it at the time, and VAC bans cannot be appealed.'
    },
    {
      question: 'Should I add a phone number to my CS2 account?',
      answer: 'Valve encourages Prime players to link one, and phone numbers count toward Trust Factor. A number also lets you reset your password or move Steam Guard by text. Use your own, not a shared one.'
    },
    {
      question: 'Can LoginScout recover a stolen CS2 account?',
      answer: 'No. Only Steam Support can recover a Steam account. LoginScout keeps your account name, email, R-code and backup codes in one encrypted place, so you can act fast and answer Steam Support’s questions.'
    }
  ],
  sources: [
    { label: 'Steam Store: Counter-Strike 2', href: STORE },
    { label: 'Steam Support: CS2 Prime Status and Free to Play', href: PRIME },
    { label: 'Steam Support: Trade Protected Items', href: TRADE_PROTECTED },
    { label: 'Steam Support: Trading and Market Restrictions', href: RESTRICTIONS },
    { label: 'Steam Support: Steam Item Restoration Policy', href: RESTORATION },
    { label: 'Steam Support: Scam: Trade Redirection', href: TRADE_REDIRECTION },
    { label: 'Steam Support: Scam FAQ (Confidence Scams and Trade Scams)', href: SCAM_FAQ },
    { label: 'Steam Support: Scam: I Have Been Reported and Will Be Banned', href: SCAM_REPORTED },
    { label: 'Steam Support: Account Security Recommendations', href: SECURITY_TIPS },
    { label: 'Steam Support: Recommended Trading Practices', href: TRADING_PRACTICES },
    { label: 'Steam Support: Valve Anti-Cheat (VAC) System', href: VAC },
    { label: 'Steam Support: I’ve been VAC banned', href: VAC_BANNED },
    { label: 'Steam Support: CS2 Trust Factor Matchmaking', href: TRUST },
    { label: 'Steam Support: Steam Guard Mobile Authenticator FAQ', href: MOBILE_AUTH },
    { label: 'Steam Support: Providing Proof of Ownership', href: PROOF }
  ],
  related: [
    { href: '/games', label: 'Account security for every game' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/security', label: 'How LoginScout protects your vault' },
    { href: '/guides/back-up-2fa-codes', label: 'Where every platform keeps 2FA backup codes' }
  ]
});
