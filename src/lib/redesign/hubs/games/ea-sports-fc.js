import { defineGameHub } from '../define.js';

const FC_RULES = 'https://help.ea.com/en/articles/ea-sports-fc/fc-rules/';
const FC_COINS_POINTS_SAFETY = 'https://help.ea.com/en/articles/ea-sports-fc/coins-and-points-safety/';
const FC_WEB_APP = 'https://help.ea.com/en/articles/ea-sports-fc/early-web-and-companion-app-start/';
const FC_MARKET_ACCESS = 'https://help.ea.com/en/articles/ea-sports-fc/transfer-market-web-and-companion-apps/';
const FC_BUY_POINTS = 'https://help.ea.com/en/articles/ea-sports-fc/buy-fc-points/';
const FC_POINTS_TRANSFER = 'https://help.ea.com/en/articles/ea-sports-fc/transfer-and-convert-fc-points/';
const FC_MISSING_POINTS = 'https://help.ea.com/en/articles/ea-sports-fc/missing-fc-points/';
const EA_2FA = 'https://help.ea.com/en/articles/security-and-rules/two-factor-authentication/';
const EA_PHISHING = 'https://help.ea.com/en/articles/security-and-rules/avoid-phishing/';

export default defineGameHub({
  path: '/games/ea-sports-fc',
  game: 'EA Sports FC',
  publisher: 'Electronic Arts',
  reviewed: '2026-11-01',
  kicker: 'EA Sports FC account security',
  title: 'EA Sports FC account security: Ultimate Team clubs, Coin rules, FC Points and phishing',
  metaTitle: 'EA Sports FC Account Security: FUT Club, Coins & FC Points',
  description:
    'Protect your Ultimate Team club: EA’s rules on buying and selling Coins, Web App access, safe FC Points purchases, 2FA for your EA Account, and FUT phishing.',
  cardBlurb: 'Coin rules and bans, Web App access, FC Points receipts and FUT phishing tricks.',
  lede:
    'Your Ultimate Team club is only as safe as the EA Account behind it. Every Coin, Item and FC Point in the club sits on that login, and EA’s rules can take the club away as surely as a thief can. This page collects what EA Help says about both risks, so the squad you built stays yours.',
  facts: {
    heading: 'EA Sports FC account facts at a glance',
    intro: 'Each row links to the EA Help article behind it.',
    rows: [
      {
        label: 'Login for your club',
        value: 'Your EA Account. You sign in to the FC 27 Web App and Companion App with the same EA Account you use to play FC 27.',
        source: FC_WEB_APP
      },
      {
        label: 'App dates this season',
        value: 'The FC 27 Web App opened on September 16, 2026 and the Companion App on September 17, 2026. After November 7, 2026, 11:59:50 PM UTC, both need at least one Ultimate Team login in FC 27 on PC or console.',
        source: FC_WEB_APP
      },
      {
        label: 'Buying Coins',
        value: 'Not allowed. You earn Coins by playing and selling Items on the Transfer Market, and buying them from a third party breaks EA’s rules.',
        source: FC_COINS_POINTS_SAFETY
      },
      {
        label: 'Possible penalties',
        value: 'Removing your Coins, deleting your Ultimate Team Club, restricting the Transfer Market, FC online bans, and bans from some or all EA games.',
        source: FC_RULES
      },
      {
        label: 'Account sharing',
        value: 'Against the FC rules, which treat it as accessing another player’s account.',
        source: FC_RULES
      },
      {
        label: 'Where FC Points are sold',
        value: 'The Ultimate Team Store, your platform’s store, physical cards from retailers, and trusted retailers.',
        source: FC_COINS_POINTS_SAFETY
      },
      {
        label: 'Transfer Market on the apps',
        value: 'Depends on good standing, past rule breaks, active days played and how many Ultimate Team accounts use the same device. EA advisors can’t grant it.',
        source: FC_MARKET_ACCESS
      },
      {
        label: 'Securing the EA login',
        value: 'Two-factor authentication by email, authenticator app or text message, plus backup codes, all set from the Security and Privacy page.',
        source: EA_2FA
      },
      {
        label: 'Unofficial tools',
        value: 'Only the official game and the official Web and Companion Apps are allowed. EA warns that some browser extensions capture passwords.',
        source: FC_RULES
      }
    ]
  },
  stepsHeading: 'Protect your Ultimate Team club in six steps',
  steps: [
    {
      title: 'Put an authenticator on the EA Account',
      body: 'Turn on two-factor authentication from Security and Privacy and choose the authenticator app tab. Enable a second method as well, so a lost or broken phone doesn’t cut you off from your club.'
    },
    {
      title: 'Keep the backup codes off your phone',
      body: 'Select View backup codes and store the list away from the device that makes your codes. EA says they are the only way in from a new device when your 2FA method is unavailable.'
    },
    {
      title: 'Open the Web App from ea.com yourself',
      body: 'Reach the Web App from EA’s own site, not from a link in a Discord server, a comment or a search ad. The phishing checks further down show how to tell a real EA address from a copy.'
    },
    {
      title: 'Clear unofficial extensions out of that browser',
      body: 'EA allows only the official Web and Companion Apps, and warns that certain browser extensions can capture passwords and track your browsing. Auto-buyers, bots and other automation are against the rules too.'
    },
    {
      title: 'Never hand your login to a trader or a friend',
      body: 'EA’s FC rules treat account sharing as accessing another player’s account, so lending your login puts the club at risk twice: from a ban, and from whoever now holds the password.'
    },
    {
      title: 'Play once on console or PC before the deadline',
      body: 'For FC 27, EA requires at least one Ultimate Team login on PC or console by November 7, 2026, 11:59:50 PM UTC to keep using the Web and Companion Apps.'
    }
  ],
  benefitsHeading: 'What is on the line in an FC account',
  benefits: [
    {
      title: 'The club itself',
      body: 'EA can remove Coins or delete an Ultimate Team Club over Coin buying or distribution, and EA says coin sellers often profit from the Items they steal.'
    },
    {
      title: 'Transfer Market access',
      body: 'Rule breaks can block the Transfer Market on the Web and Companion Apps. A Transfer Market ban from FC 26 doesn’t carry into FC 27, but a ban from the whole FC franchise does.'
    },
    {
      title: 'FC Points you paid for',
      body: 'If Points go missing, EA asks for proof of purchase, your persona name, your platform, the time, date and time zone of the purchase, and the amount. PlayStation buyers go to PlayStation support instead.'
    },
    {
      title: 'Your other EA games',
      body: 'EA warns that breaking FC rules can affect your experience across platforms and games on the same EA Account, up to a ban from some or all EA games.'
    }
  ],
  sections: [
    {
      id: 'coin-rules',
      heading: 'EA’s rules on buying and selling Coins',
      paragraphs: [
        'EA’s position is simple: you earn Coins, you don’t buy them. Ultimate Team matches, rewards in modes like Rivals and Squad Battles, quick-selling tradeable Items and fair-price Transfer Market sales are the legitimate routes. Buying Coins from a third party, or promoting Coin buying and selling anywhere in EA’s games or forums, breaks the rules.',
        'EA also names “mule” accounts and comfort trades as harmful to the game economy. And there is a security angle: coin sellers often ask for your login details, which EA says can end with stolen Coins, Items, players or the entire account.',
        'Coin distribution covers more than most players expect. EA counts all of these as breaking the rules:'
      ],
      items: [
        'Sending Coins to another player, even a friend.',
        'Buying or selling Items well above or below their average price to move Coins between accounts.',
        'Coin giveaways offered in exchange for promotions or favors outside the game.',
        'Using several accounts to funnel Coins and Items into a single club.',
        'Farming Coins with bots or disconnection tricks.'
      ],
      links: [{ href: '/how-to-recover-a-hacked-ea-account', label: 'Recover a hacked EA account' }]
    },
    {
      id: 'web-app',
      heading: 'Web App and Companion App: who gets access',
      paragraphs: [
        'Early access to the FC 27 apps went to players who had logged in to Ultimate Team and created a club in FC 26, FC 25 or FC 24 on their platform before August 1, 2026, with an account that still exists and is in good standing. EA says that if you don’t have access, you have either broken its rules in the past or not played long enough.',
        'Transfer Market access inside the apps is a separate gate, based on good standing, past rule breaks, active days played, and how many Ultimate Team accounts are used on the same device. An active day means three full Ultimate Team matches plus a Web or Companion App login in the same UTC calendar day. With one account on a device, access normally comes after two active days; with other Ultimate Team accounts on that device, it normally takes at least four.',
        'EA advisors can’t grant Transfer Market access or tell you when it will arrive, so treat anyone offering to unlock it in exchange for your login as a scammer.'
      ],
      links: [{ href: '/how-to-make-an-ea-sports-fc-account', label: 'Set up the EA login for FC' }]
    },
    {
      id: 'fc-points',
      heading: 'FC Points: buy from the right places and keep receipts',
      paragraphs: [
        'FC Points are the paid currency for packs, Ultimate Draft entries, Evolution slots, the Season Pass and Clubs cosmetics. EA lists four places to buy them: the Ultimate Team Store, your platform’s store, physical cards from retailers, and trusted retailers. On PlayStation and Xbox, buying FC Points inside the Companion App is only available in the United States.',
        'Points also belong to a console family. When FC 26 launched, EA let players carry leftover FC 25 Points over only by logging in to FC 26 on console or PC, not through the Web or Companion Apps, and only within the same console family, such as Xbox One to Xbox Series X|S. Moving from Xbox to PlayStation was not possible, and the transfer could not be undone.',
        'Pre-ordered an FC 27 Ultimate or Ultimate Plus Edition? EA says the FC Points included with those editions arrive in monthly drops, not all at once, so a smaller balance on day one is not by itself a sign of a hack.'
      ]
    },
    {
      id: 'fut-phishing',
      heading: 'Phishing aimed at Ultimate Team players',
      paragraphs: [
        'FUT clubs are worth stealing because Items can be sold, so the bait is nearly always Coins, packs or cheap FC Points. EA says it never needs your login to give you packs, players or Coins. Anything EA gives out is added to your account automatically, and it won’t ask for account details to hand out prizes.'
      ],
      items: [
        {
          title: 'Cheap Coins and Points sites',
          body: 'EA doesn’t sell in-game currency you can earn by playing, and it says buying that currency or EA Accounts from third parties is against its User Agreement. Players who use those sites can end up banned.'
        },
        {
          title: 'Redirect links',
          body: 'A link can start on ea.com and bounce you to a copy. Look for the word “redirect” in the address. EA says it never redirects you from ea.com to another site.'
        },
        {
          title: 'Look-alike domains',
          body: 'Real EA sites and emails use ea.com with the subdomain in front, like help.ea.com. An address like ea.help.com is not EA. Mail from an address ending in e.ea.com is genuine.'
        },
        {
          title: 'Codes you never asked for',
          body: 'A verification code or password reset you didn’t request doesn’t always mean your inbox was hacked. Don’t open the links, don’t share the code with anyone, and change your email password if you think it was exposed.'
        }
      ],
      links: [
        { href: '/gaming-gift-card-scams', label: 'Gift card and free currency scams' },
        { href: '/blog/ea-account-hacked-email-changed', label: 'EA account email changed by a hacker?' }
      ]
    },
    {
      id: 'second-accounts',
      heading: 'Second accounts, shared consoles and the Transfer Market',
      paragraphs: [
        'A second Ultimate Team account on the same console has a cost. EA says every extra account used on a device can slow Transfer Market access on the apps for each of them, and moving Coins or Items between your own accounts still counts as Coin distribution.',
        'If someone else in the house plays FC, they need their own EA Account and their own club. Sharing one login breaks the account sharing rule, and any penalty lands on the one club you both depend on.'
      ],
      links: [
        { href: '/guides/organize-gaming-alt-accounts', label: 'Keep separate gaming accounts organized' },
        { href: '/games/apex-legends', label: 'Apex Legends account security' }
      ]
    },
    {
      id: 'vault-card',
      heading: 'What to keep on your FC vault card',
      paragraphs: ['Keep what EA support asks for, and what you need on launch day of the next FC.'],
      items: [
        'The EA Account email, your EA ID, and the persona name your club uses on each platform.',
        'Which console family the club lives on, plus your PlayStation Network Online ID or Xbox Gamertag.',
        'Your EA password, the 2FA methods you turned on, and the backup codes.',
        'FC Points receipts: proof of purchase, the date, time and time zone, the amount, and any redemption code.',
        'The season you first created an Ultimate Team club, since EA bases early app access on past clubs.',
        'Invoice numbers for anything you bought through the EA app.'
      ]
    }
  ],
  hubLinksHeading: 'Every EA Sports FC and EA guide on LoginScout',
  hubLinks: [
    {
      href: '/how-to-make-an-ea-sports-fc-account',
      label: 'How to make an EA Sports FC account',
      body: 'Set up the EA login your club runs on.'
    },
    {
      href: '/how-to-recover-a-hacked-ea-account',
      label: 'Recover a hacked EA account',
      body: 'EA Help’s steps when someone else signed in.'
    },
    {
      href: '/blog/ea-account-hacked-email-changed',
      label: 'EA account hacked and email changed',
      body: 'Getting back in when the reset email goes elsewhere.'
    },
    {
      href: '/games/apex-legends',
      label: 'Apex Legends account security',
      body: 'EA 2FA, passkeys and platform links in more depth.'
    },
    {
      href: '/guides/back-up-2fa-codes',
      label: 'Back up your 2FA codes',
      body: 'Where each platform keeps its backup and recovery codes.'
    },
    {
      href: '/2fa-code-generator',
      label: '2FA code generator',
      body: 'See how authenticator app codes are made.'
    }
  ],
  faqs: [
    {
      question: 'Can I buy FC Coins without getting banned?',
      answer: 'No. EA says you can’t purchase Coins. Buying them from a third party breaks the FC rules, and EA can remove your Coins, delete your club, restrict the Transfer Market or ban the account.'
    },
    {
      question: 'Can a friend play my Ultimate Team matches for me?',
      answer: 'Not by signing in as you. EA’s FC rules count account sharing as accessing another player’s account, and handing over the login also hands over every Item in your club.'
    },
    {
      question: 'Why can’t I use the Transfer Market on the Web App?',
      answer: 'EA bases app access on good standing, past rule breaks, active days played and how many Ultimate Team accounts use your device. EA advisors can’t grant it or tell you when it will unlock.'
    },
    {
      question: 'Do I have to play FC 27 on console or PC to keep using the Web App?',
      answer: 'Yes. After November 7, 2026, 11:59:50 PM UTC, EA requires at least one Ultimate Team login in FC 27 on PC or console to keep using both apps.'
    },
    {
      question: 'Do FC Points carry over to the next FC?',
      answer: 'For FC 25 to FC 26, EA allowed a one-way transfer on console or PC within the same console family. Check EA’s FC Points articles for the current year before you buy more.'
    },
    {
      question: 'Can LoginScout recover a hacked Ultimate Team club?',
      answer: 'No. Only EA can look into a hacked EA Account or missing Items. LoginScout keeps your EA email, linked console IDs and FC Points receipts in one place for when EA asks.'
    }
  ],
  sources: [
    { label: 'EA Help: How to play EA SPORTS FC by the rules', href: FC_RULES },
    { label: 'EA Help: Use Ultimate Team Coins and FC Points safely', href: FC_COINS_POINTS_SAFETY },
    { label: 'EA Help: How to use the FC 27 Web and Companion Apps', href: FC_WEB_APP },
    { label: 'EA Help: Transfer Market access on the Web and Companion Apps', href: FC_MARKET_ACCESS },
    { label: 'EA Help: How to buy EA SPORTS FC Points', href: FC_BUY_POINTS },
    { label: 'EA Help: Transfer FC Points from FC 25 to FC 26', href: FC_POINTS_TRANSFER },
    { label: 'EA Help: How to find missing FC Points', href: FC_MISSING_POINTS },
    { label: 'EA Help: Enable two-factor authentication on your EA Account', href: EA_2FA },
    { label: 'EA Help: How to avoid phishing', href: EA_PHISHING }
  ],
  related: [
    { href: '/games', label: 'Account security for every game' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/password-strength-checker', label: 'Password strength checker' },
    { href: '/guides/back-up-2fa-codes', label: 'Where every platform keeps 2FA backup codes' }
  ]
});
