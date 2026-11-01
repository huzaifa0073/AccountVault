import { defineGameHub } from '../define.js';

const RS_SOCIAL_CLUB =
  'https://support.rockstargames.com/articles/1e1wqOrCfdMpDpvrpBsXr9/changes-to-rockstar-games-social-club';
const RS_2SV_SETUP =
  'https://support.rockstargames.com/articles/1c5O1fKIOo0iG9W7y7WtM4/setting-up-2-step-verification-with-rockstar-games';
const RS_2SV_APPS =
  'https://support.rockstargames.com/articles/78CvnQUAGAE9KPRth6bESM/2-step-verification-authenticator-apps-for-use-with-rockstar-games-accounts';
const RS_2SV_WHY =
  'https://support.rockstargames.com/articles/2e0sKwxWM4EOYUKuBzUgVV/why-should-i-add-2-step-verification';
const RS_2SV_LOST_DEVICE =
  'https://support.rockstargames.com/articles/4VUQ2Su7dsuNXlW1cSFTJD/no-longer-have-access-to-phone-or-authenticator-to-complete-2-step-verification';
const RS_2SV_LOST_EMAIL =
  'https://support.rockstargames.com/articles/51I1qnHWbO9MBwN7omB2eS/no-longer-have-access-to-email-to-complete-2-step-verification';
const RS_CODE_ERROR =
  'https://support.rockstargames.com/articles/5Rn25Z0nUGMYP4rjD7NKYJ/incorrect-verification-code-error-0-200-4-on-rockstar-games-sign-in';
const RS_LINK_CONSOLE =
  'https://support.rockstargames.com/articles/wlkOSbA82bXms3ceGlMap/linking-playstation-network-and-xbox-network-accounts-to-2-step-verification-enabled-rockstar-games-accounts';
const RS_QR_SIGN_IN =
  'https://support.rockstargames.com/articles/49QVxAzAcPzUa4QUwhPlEP/rockstar-games-qr-code-sign-in-faq';
const RS_UNLINK =
  'https://support.rockstargames.com/articles/tp2PvsKT8MKjraByTigca/unlinking-an-account-from-your-rockstar-games-account';
const RS_PC_UNLINK_POLICY =
  'https://support.rockstargames.com/articles/2oNIpiDc3LQizEOPSmPUHn/rockstar-games-online-pc-account-unlinking-policy';
const RS_TRANSFERS =
  'https://support.rockstargames.com/articles/6ahGxgqBAXzmfn9EL6IIir/grand-theft-auto-online-character-transfers';
const RS_MIGRATE_CONSOLE =
  'https://support.rockstargames.com/articles/18gGCbIVmslXytEyNj6rCP/migrating-your-gta-online-profile-from-playstation-4-or-xbox-one-to-playstation-5-or-xbox-series-x-s';
const RS_MIGRATE_PC =
  'https://support.rockstargames.com/articles/259ZyI1It8EACcCuOk5u4z/migrating-your-online-profile-from-gtav-legacy-to-gtav-enhanced-on-pc';
const RS_SHARK_CARDS =
  'https://support.rockstargames.com/articles/5y421iubQ2Ka1o1hgA8kRG/how-to-purchase-shark-cards-for-grand-theft-auto-online-on-the-rockstar';
const RS_SHARK_CAP =
  'https://support.rockstargames.com/articles/1jyqUZkjdYf4FUUBiIkCSe/purchased-shark-card-cash-not-arriving-in-grand-theft-auto-online';
const RS_MONEY_SWEEPS =
  'https://support.rockstargames.com/articles/6BB7io7W4AML1eKaMaD2dB/illegitimately-gained-in-game-money-removal-and-rp-adjustments';
const RS_BAN_POLICY =
  'https://support.rockstargames.com/articles/6TQUYFNHlH6HQVqgPtHqmt/rockstar-games-online-suspension-and-ban-policy';
const RS_BAN_IMPACT =
  'https://support.rockstargames.com/articles/43itkOFP7W4y8Kxy0XMLZ9/impact-of-suspensions-and-bans-on-rockstar-games-accounts';
const RS_REPORT_SALES =
  'https://support.rockstargames.com/articles/2XJa22eXIifscgphhXX2nP/how-to-report-grand-theft-auto-online-account-boosting-scams';
const RS_BEST_PRACTICES =
  'https://support.rockstargames.com/articles/77PLWpN7ZfeLpLVLQ4l753/best-practices-for-protecting-your-rockstar-games-account';
const RS_EMAIL_CHANGE =
  'https://support.rockstargames.com/articles/3LQJYIs9AJMwjylupZXB2K/changing-the-email-address-on-your-rockstar-games-account-without-access-to-the-email';
const RS_KEEP_SAFE = 'https://www.rockstargames.com/community-resources/keep-account-safe';
const RS_GUIDELINES = 'https://www.rockstargames.com/community-resources/guidelines';

export default defineGameHub({
  path: '/games/gta-5',
  game: 'Grand Theft Auto V',
  publisher: 'Rockstar Games',
  reviewed: '2026-11-01',
  kicker: 'GTA V account security',
  title: 'GTA 5 account security: Rockstar 2-Step Verification, linked platforms, character transfers and scams',
  metaTitle: 'GTA 5 Account Security: Rockstar 2FA, Links & Transfers',
  description:
    'Protect your GTA Online character: Rockstar 2-Step Verification, linking PlayStation, Xbox, Steam and Epic safely, transfer rules, Shark Cards and modded money.',
  cardBlurb: 'Rockstar 2-Step Verification, platform links, GTA Online transfers and money scams.',
  lede:
    'Your GTA Online character, its properties and its GTA$ hang off a Rockstar Games account, the login many players still call Social Club. Rockstar has strict rules about how that account links to PlayStation, Xbox, Steam and Epic, and a wrong link can cost you a character as surely as a hacker can. This page covers both jobs: locking the login down, and keeping your character where you can reach it.',
  facts: {
    heading: 'Rockstar account facts for GTA V players',
    intro: 'Each row links to the Rockstar Games page it comes from.',
    rows: [
      {
        label: 'Account GTA Online uses',
        value: 'A Rockstar Games account. Social Club was renamed Rockstar Games; your Social Club ID is now your Rockstar Games ID, with the same password.',
        source: RS_SOCIAL_CLUB
      },
      {
        label: '2-Step Verification',
        value: 'An authenticator app on a phone, or a browser-based authenticator. Your Rockstar email has to be verified first.',
        source: RS_2SV_SETUP
      },
      {
        label: 'Authenticator apps Rockstar lists',
        value: 'Twilio Authy, Google Authenticator, Microsoft Authenticator and 1Password. All offer cloud backup, and Rockstar strongly recommends turning it on.',
        source: RS_2SV_APPS
      },
      {
        label: 'Backup codes',
        value: 'Rockstar’s support pages do not describe any. For a lost phone or app, Rockstar points you to that authenticator’s own recovery steps.',
        source: RS_2SV_LOST_DEVICE
      },
      {
        label: 'Remembered devices',
        value: 'Once 2SV is on, you can choose to remember a device so it skips the code on future sign-ins.',
        source: RS_2SV_WHY
      },
      {
        label: 'PlayStation and Xbox links',
        value: 'One account per platform at a time, on the Connections page. Console GTA V progress is tied to your PSN ID or Gamertag, so linking a different one costs you that progress.',
        source: RS_UNLINK
      },
      {
        label: 'Steam, Epic and Xbox app for PC',
        value: 'Only Rockstar Support can unlink them, and every PC link change starts a cooldown that support agents cannot bypass.',
        source: RS_PC_UNLINK_POLICY
      },
      {
        label: 'Character transfers',
        value: 'PS4 and Xbox One profiles can move to PS5 or Xbox Series X|S. Nothing moves between PS5 and Xbox Series X|S, or between console and PC.',
        source: RS_TRANSFERS
      },
      {
        label: 'Shark Cards',
        value: 'Bought through the store of the platform you play on, with no refunds.',
        source: RS_SHARK_CARDS
      },
      {
        label: 'Bought accounts and keys',
        value: 'Against Rockstar’s policy. If anything happens to a bought account, Rockstar says it is unlikely to help recover it.',
        source: RS_KEEP_SAFE
      }
    ]
  },
  stepsHeading: 'Lock down your Rockstar Games account before your next session',
  steps: [
    {
      title: 'Start with the email',
      body: 'Password resets go to this inbox, and so does the rollback link if someone changes your email. Rockstar wants an address from a well-known provider, with its own unique password and 2FA, and warns against school or work addresses you could lose.'
    },
    {
      title: 'Give Rockstar a password of its own',
      body: 'Use a password you use nowhere else. Rockstar recommends 8 to 30 characters, including an uppercase letter and a number, and suggests a password manager to keep track of it.'
    },
    {
      title: 'Set up 2-Step Verification',
      body: 'Sign in at rockstargames.com, select your account icon, then Account, Manage Account and Security. Scan the QR code with your authenticator, or type in the Secret Key, then enter the app’s code and your password and select Verify.'
    },
    {
      title: 'Turn on your authenticator’s cloud backup',
      body: 'Rockstar’s 2SV pages describe no backup codes, so the app is your safety net. Every app Rockstar lists offers cloud backup, and Rockstar strongly recommends switching it on.'
    },
    {
      title: 'Link your console from Connections',
      body: 'With 2SV on, link PlayStation or Xbox from the Connections page of your Rockstar account. Pick the PSN ID or Gamertag that already holds your character. Rockstar emails a confirmation once it is linked.'
    },
    {
      title: 'Check for changes you did not make',
      body: 'Rockstar tells players to watch for email changes, third-party connections and logins from devices they do not recognize. If you spot one, change your password at once and make sure 2FA is on.'
    }
  ],
  benefitsHeading: 'What one Rockstar login holds',
  benefits: [
    {
      title: 'Your GTA Online character',
      body: 'Rank, properties, vehicles and GTA$ all live on it. Rockstar says a suspension may reset your characters with their progress, property and inventory, so never hand the login to anyone selling boosts.'
    },
    {
      title: 'GTA$ you paid for',
      body: 'Shark Card money survives Rockstar’s sweeps for illegitimate GTA$, but it cannot be refunded, and unspent purchased GTA$ does not cross between PlayStation and Xbox when you migrate.'
    },
    {
      title: 'Every Rockstar title',
      body: 'The same login signs you in to Rockstar’s services, Red Dead Online included, and Rockstar says violations such as cheat development can get an account banned from all of its titles at once.'
    }
  ],
  sections: [
    {
      id: 'rockstar-2sv',
      heading: 'How Rockstar 2-Step Verification works',
      paragraphs: [
        'Rockstar’s 2SV runs on an authenticator, on your phone or in your browser, added by scanning a QR code or typing a Secret Key. With it on, anyone signing in needs your password and a current code at the same time.',
        'Two details matter more than they look. You can tell Rockstar to remember a device, which skips the code there later, so only do it on a device you own. And Rockstar’s pages describe no backup codes: if the phone dies, Rockstar sends you to the recovery steps of Authy, Google Authenticator, Microsoft Authenticator or 1Password. Its advice is to switch on cloud backup or code sync now, so you can restore the authenticator to a new device later.',
        'Getting error #0.200.4, “Incorrect verification code”? Rockstar says the code may be wrong or expired, or the authenticator may be out of sync. Check the device clock, date and time zone, and turn on any time sync option in the app. Google Authenticator on Android has Time Correction for Codes in its settings.',
        'Changing phones while you still have the old one is simple: in Security, select Unlink under 2-Step Verification Device, confirm with a code and your password, then set up the new device. Lost the email on the account instead? Rockstar asks for a web ticket through its trouble signing in request page.'
      ],
      links: [
        { href: '/authenticator', label: 'Authenticator codes in LoginScout' },
        { href: '/2fa-code-generator', label: 'How authenticator codes work' }
      ]
    },
    {
      id: 'linked-platforms',
      heading: 'Linking PlayStation, Xbox, Steam and Epic without stranding a character',
      paragraphs: [
        'Console and PC links follow different rules. On PlayStation and Xbox, links live on the Connections page at rockstargames.com/account/connections. You can unlink and relink at any time, but only one account per platform can be linked at once, and a PSN or Microsoft account can only be linked to one Rockstar account at a time. Because console GTA V and Red Dead Redemption 2 progress is tied to your PSN ID or Gamertag, Rockstar warns that linking a new one means losing your Story Mode and Online character progress.',
        'Consoles can also connect through QR Code Sign In, where a PIN code entered on your phone or in a browser ties the console to your account. Rockstar lists your QR code, PIN code and 2SV codes as things never to share with anyone.',
        'On PC, you cannot unlink Steam, Epic Games or the Xbox app yourself. Rockstar Support has to, and whether it will depends on your account’s status. Every PC link change starts a cooldown before the next one, and suspended or banned accounts cannot get links changed while the action stands.',
        'Linked the wrong Steam or Epic account by mistake? Rockstar may make a one-time exception, but only if the Rockstar account has no gameplay time or progress in any Rockstar title. The cheap fix is checking which store account you are signed into before you first launch GTA V.'
      ],
      links: [
        { href: '/guides/enable-psn-2fa', label: 'Turn on PlayStation 2FA' },
        { href: '/guides/enable-xbox-2fa', label: 'Turn on Xbox 2FA' },
        { href: '/guides/enable-steam-guard', label: 'Set up Steam Guard' }
      ]
    },
    {
      id: 'transfers',
      heading: 'GTA Online character transfers: what moves and what doesn’t',
      paragraphs: [
        'Rockstar supports two kinds of move. A PS4 or Xbox One profile can migrate to either a PS5 or an Xbox Series X|S, and on PC a GTA V Legacy profile can migrate to GTA V Enhanced. Profiles cannot move between PS5 and Xbox Series X|S, or between console and PC.',
        'On a new console, sign in to Rockstar Games and use the Migrate Profile screen when you first pick Online, or later the Pause Menu under Online, Migrate Profile. The old profile stays on the PS4 or Xbox One, but the two stop syncing, and unspent GTA$ you paid for does not cross between brands, for example from PS4 to Xbox Series X|S.',
        'Slow down at the Review Character screen: starting a new character there overwrites the existing character slot. On PC the Legacy to Enhanced move works the same way, your Legacy profile is kept, and you cannot play GTA Online on either version while it runs.',
        'Rockstar can also refuse a migration. Suspended or banned accounts, and profiles with illegitimate or too little progress, may not be eligible, so a character pumped up with modded money puts its own transfer at risk.'
      ]
    },
    {
      id: 'money-scams',
      heading: 'Shark Cards, money drops and modded accounts',
      paragraphs: [
        'Shark Cards add GTA$ to your balance when you buy them, through the storefront of the platform you play on, such as the Store in the Rockstar Games Launcher. There are no refunds, and you can hold at most GTA$50,000,000 from Shark Cards at once; the rest is credited after you spend enough to make room.',
        'Money drops and modded lobbies are the other side of that coin. Rockstar says cheaters manipulate GTA$ and RP for themselves and other players, and it routinely sweeps accounts to remove illegitimately gained GTA$ and adjust RP. Shark Card money is left alone. Its Community Guidelines count cheats, hacks and third-party software used for an unfair advantage as cheating, and a suspension may reset your characters.'
      ],
      items: [
        {
          title: 'Modded or “stacked” accounts for sale',
          body: 'Buying accounts or keys from other sellers is against Rockstar’s policy, and it is unlikely to help if anything happens to one. Rockstar Support may also revert an account to an email that was linked before, if asked from that email, which is exactly what a seller can do after you pay.'
        },
        {
          title: 'Boosting and “recovery” services',
          body: 'Rockstar has a support form for reporting sales of accounts, items, boosts and recovery. Anyone who needs your login to raise your rank or get your account back is asking for the keys to it.'
        },
        {
          title: 'Emails that look like Rockstar',
          body: 'Rockstar says its emails only come from rockstargames.com, newsletter.rockstargames.com, store.rockstargames.com and support.rockstargames.com. Check the sender and links before you click.'
        },
        {
          title: 'People pretending to be you',
          body: 'Scammers contact support while impersonating players, which is why Rockstar often asks you to prove who you are by emailing from your registered address. Never post your login on a forum or social media.'
        },
        {
          title: 'Cracked games and shady downloads',
          body: 'Rockstar tells players not to download software from third-party sources, cracked games included.'
        }
      ],
      links: [
        { href: '/gaming-gift-card-scams', label: 'Gift card and free money scams' },
        { href: '/ai-scams-targeting-gamers', label: 'AI scams targeting gamers' }
      ]
    },
    {
      id: 'email-changed',
      heading: 'If your Rockstar email gets changed',
      paragraphs: [
        'Whenever the email on a Rockstar account changes, Rockstar sends an account-specific recovery link to the previous address, from noreply@rockstargames.com. Clicking it rolls the change back, so check spam and other folders.',
        'Lost the inbox itself? Recover it through your email provider first. If that fails, Rockstar Support may revert the account to an email that was linked before, but only if you write in from that previous address. It will not change account details for a request from an email that was never linked.'
      ]
    },
    {
      id: 'gta-6',
      heading: 'GTA V today, GTA VI next',
      paragraphs: [
        'This page is about the Rockstar account you use for GTA V and GTA Online right now. For what Rockstar has confirmed about Grand Theft Auto VI, and how to get your accounts ready for launch, see our GTA 6 page.'
      ],
      links: [
        { href: '/games/upcoming/gta-6', label: 'GTA 6 launch and account prep' },
        { href: '/how-to-make-a-gta-6-account', label: 'How to make a GTA 6 account' },
        { href: '/can-you-get-gta-6-for-free', label: 'Can you get GTA 6 for free?' }
      ]
    },
    {
      id: 'vault-card',
      heading: 'What to keep on your GTA vault card',
      paragraphs: [
        'One LoginScout card per Rockstar account keeps the answers in one encrypted place, for the day you set up a new console or need to show support the account is yours.'
      ],
      items: [
        'Your Rockstar nickname, the email you sign in with, and the password.',
        'Which authenticator app holds the 2SV code, and whether its cloud backup is on.',
        'Every linked PSN ID, Gamertag, Steam and Epic account, and when you linked each one, since PC links have a cooldown.',
        'Where your character lives: PS4, PS5, Xbox One, Xbox Series X|S, or GTA V Legacy or Enhanced on PC.',
        'Any email address that was linked to the account before, since support can only revert to one of those.',
        'Shark Card receipts from your platform store.'
      ]
    }
  ],
  hubLinksHeading: 'GTA and Rockstar guides on LoginScout',
  hubLinks: [
    {
      href: '/how-to-make-a-gta-5-account',
      label: 'How to make a GTA 5 account',
      body: 'Creating the Rockstar account and linking Steam, Epic or a console.'
    },
    {
      href: '/games/upcoming/gta-6',
      label: 'GTA 6 launch hub',
      body: 'What Rockstar has confirmed, and how to get your accounts ready.'
    },
    {
      href: '/how-to-make-a-gta-6-account',
      label: 'How to make a GTA 6 account',
      body: 'Setting up the Rockstar login and console link ahead of launch.'
    },
    {
      href: '/can-you-get-gta-6-for-free',
      label: 'Can you get GTA 6 for free?',
      body: 'Why free GTA 6 offers are scams, and the real ways to pay less.'
    },
    {
      href: '/guides/enable-psn-2fa',
      label: 'PlayStation 2FA guide',
      body: 'Lock down the PSN account your console character is tied to.'
    },
    {
      href: '/guides/enable-xbox-2fa',
      label: 'Xbox 2FA guide',
      body: 'Two-step verification for the Microsoft account behind your Gamertag.'
    },
    {
      href: '/guides/enable-steam-guard',
      label: 'Steam Guard guide',
      body: 'Protect the Steam account linked to GTA V on PC.'
    }
  ],
  faqs: [
    {
      question: 'Is Social Club the same as a Rockstar Games account?',
      answer: 'Yes. Rockstar renamed Social Club to Rockstar Games. Your Social Club ID is now your Rockstar Games ID, and you sign in with the same user ID and password.'
    },
    {
      question: 'Does Rockstar give backup codes for 2-Step Verification?',
      answer: 'Its support pages do not describe any. If you lose the phone or app, Rockstar points you to the authenticator’s own recovery process, which is why it strongly recommends turning on cloud backup.'
    },
    {
      question: 'Why does Rockstar say my verification code is incorrect?',
      answer: 'Error #0.200.4 usually means the code was wrong or expired, or your authenticator is out of sync. Check the clock, date and time zone on the device, and turn on the app’s time sync if it has one.'
    },
    {
      question: 'Can I transfer my GTA Online character from PlayStation to Xbox, or to PC?',
      answer: 'Only from PS4 or Xbox One to PS5 or Xbox Series X|S. Rockstar does not move profiles between PS5 and Xbox Series X|S, or between console and PC.'
    },
    {
      question: 'How do I unlink Steam or Epic from my Rockstar account?',
      answer: 'You cannot do it yourself. Submit a request to Rockstar Support. Eligibility depends on your account’s status, and each PC link change starts a cooldown that support cannot bypass.'
    },
    {
      question: 'Do Rockstar’s money sweeps remove Shark Card cash?',
      answer: 'No. Rockstar says GTA$ bought with Shark Cards stays on the account. The sweeps target illegitimately gained GTA$ and adjusted RP levels.'
    },
    {
      question: 'Can LoginScout recover a hacked Rockstar Games account?',
      answer: 'No. Only Rockstar Support can restore a Rockstar account or a GTA Online character. LoginScout keeps your linked platforms, previous emails and receipts together, which is the kind of detail support asks for.'
    }
  ],
  sources: [
    { label: 'Rockstar Support: Changes to Rockstar Games Social Club', href: RS_SOCIAL_CLUB },
    { label: 'Rockstar Support: Setting up 2-Step Verification', href: RS_2SV_SETUP },
    { label: 'Rockstar Support: 2-Step Verification authenticator apps', href: RS_2SV_APPS },
    { label: 'Rockstar Support: Why should I add 2-Step Verification?', href: RS_2SV_WHY },
    { label: 'Rockstar Support: No longer have access to phone or authenticator', href: RS_2SV_LOST_DEVICE },
    { label: 'Rockstar Support: No longer have access to email for 2-Step Verification', href: RS_2SV_LOST_EMAIL },
    { label: 'Rockstar Support: Incorrect verification code error #0.200.4', href: RS_CODE_ERROR },
    { label: 'Rockstar Support: Linking PlayStation and Xbox to a 2SV account', href: RS_LINK_CONSOLE },
    { label: 'Rockstar Support: QR Code Sign In FAQ', href: RS_QR_SIGN_IN },
    { label: 'Rockstar Support: Unlinking an account', href: RS_UNLINK },
    { label: 'Rockstar Support: PC account unlinking policy', href: RS_PC_UNLINK_POLICY },
    { label: 'Rockstar Support: GTA Online character transfers', href: RS_TRANSFERS },
    { label: 'Rockstar Support: Migrating from PS4 or Xbox One', href: RS_MIGRATE_CONSOLE },
    { label: 'Rockstar Support: Migrating from GTA V Legacy to Enhanced', href: RS_MIGRATE_PC },
    { label: 'Rockstar Support: Purchasing Shark Cards on the Rockstar Games Launcher', href: RS_SHARK_CARDS },
    { label: 'Rockstar Support: Shark Card cash not arriving', href: RS_SHARK_CAP },
    { label: 'Rockstar Support: Illegitimately gained money removal', href: RS_MONEY_SWEEPS },
    { label: 'Rockstar Support: Online suspension and ban policy', href: RS_BAN_POLICY },
    { label: 'Rockstar Support: Impact of suspensions and bans', href: RS_BAN_IMPACT },
    { label: 'Rockstar Support: Reporting account boosting scams', href: RS_REPORT_SALES },
    { label: 'Rockstar Support: Best practices for protecting your account', href: RS_BEST_PRACTICES },
    { label: 'Rockstar Support: Changes to the email linked to your account', href: RS_EMAIL_CHANGE },
    { label: 'Rockstar Games: Keeping your account secure', href: RS_KEEP_SAFE },
    { label: 'Rockstar Games: Community Guidelines', href: RS_GUIDELINES }
  ],
  related: [
    { href: '/games', label: 'Account security for every game' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/guides/back-up-2fa-codes', label: 'Where every platform keeps 2FA backup codes' },
    { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' }
  ]
});
