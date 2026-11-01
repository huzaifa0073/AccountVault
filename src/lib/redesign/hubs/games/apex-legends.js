import { defineGameHub } from '../define.js';

const EA_2FA = 'https://help.ea.com/en/articles/security-and-rules/two-factor-authentication/';
const EA_LINKING = 'https://help.ea.com/en/articles/ea-account/ea-account-linking/';
const EA_SECURE = 'https://help.ea.com/en/articles/security-and-rules/secure-your-ea-account/';
const EA_LOCKED_OUT = 'https://help.ea.com/en/articles/ea-account/locked-out-of-ea-account/';
const EA_PHISHING = 'https://help.ea.com/en/articles/security-and-rules/avoid-phishing/';
const APEX_CROSS_PROGRESSION = 'https://help.ea.com/en/articles/apex-legends/cross-progression/';
const APEX_RULES = 'https://help.ea.com/en/articles/apex-legends/play-by-the-rules/';

export default defineGameHub({
  path: '/games/apex-legends',
  game: 'Apex Legends',
  publisher: 'Electronic Arts',
  reviewed: '2026-11-01',
  kicker: 'Apex Legends account security',
  title: 'Apex Legends account security: EA 2FA, passkeys, linked platforms and scams',
  metaTitle: 'Apex Legends Account Security: EA 2FA, Passkeys & Linking',
  description:
    'Your Apex progress lives on your EA Account. Set up EA 2FA, backup codes and passkeys, link Steam, PlayStation, Xbox or Switch safely, and spot boosting scams.',
  cardBlurb: 'EA 2FA and passkeys, platform links, one profile per EA Account, boosting scams.',
  lede:
    'Apex Legends has no login of its own. Your legends, cosmetics and Battle Pass progress follow your EA Account from platform to platform, and EA says that progress is tied to it for good. This page pulls together what EA Help says about keeping that account in your hands, from 2FA and passkeys to the platform links that make Cross Progression work.',
  facts: {
    heading: 'Apex Legends account facts at a glance',
    intro: 'Every row links to the EA Help article it comes from.',
    rows: [
      {
        label: 'Account you play with',
        value: 'An EA Account, on every platform. EA says your Apex progress is permanently tied to it and can’t be moved to a different EA Account.',
        source: APEX_CROSS_PROGRESSION
      },
      {
        label: 'Cross Progression',
        value: 'Automatic for every player across PC, PlayStation, Xbox and Nintendo Switch 2, as long as each platform account is linked to the same EA Account.',
        source: APEX_CROSS_PROGRESSION
      },
      {
        label: 'Apex profiles per EA Account',
        value: 'One. EA allows no separate profiles or sub-accounts, and it can’t merge Apex progress from two EA Accounts.',
        source: APEX_CROSS_PROGRESSION
      },
      {
        label: '2FA methods',
        value: 'Email, an authenticator app or text message, turned on under Two-factor authentication on your EA Account’s Security and Privacy page.',
        source: EA_2FA
      },
      {
        label: 'Backup codes',
        value: 'Shown when you select View backup codes after setup. EA calls them the only way to sign in from a new device if your verification method is out of reach.',
        source: EA_2FA
      },
      {
        label: 'Passkeys',
        value: 'EA suggests setting one up if passkeys are available for your account, and still recommends keeping 2FA switched on alongside it.',
        source: EA_2FA
      },
      {
        label: 'Changing linked platforms',
        value: 'You can switch linked accounts up to 3 times in a rolling year. Nintendo Accounts don’t show on the Connected Accounts tab.',
        source: EA_LINKING
      },
      {
        label: 'Buying accounts or boosts',
        value: 'Against EA’s rules and User Agreement, including Battle Pass levels and tiers and badge boosting.',
        source: APEX_RULES
      },
      {
        label: 'Sharing your login',
        value: 'Against the rules. If a shared account gets stolen, EA says it may decline to restore it.',
        source: APEX_RULES
      }
    ]
  },
  stepsHeading: 'Secure the EA Account behind Apex, in order',
  steps: [
    {
      title: 'Lock the email inbox first',
      body: 'Your EA email gets 2FA codes, password reset links and the one-time code EA sends when you link a console. Give that inbox its own strong password and 2FA. EA also lets you add a secondary email under Security and Privacy as a fallback.'
    },
    {
      title: 'Pick an EA password nobody can guess from your profile',
      body: 'EA’s own tips: 8 to 16 characters, upper and lower case letters, numbers and symbols, and nothing public like your gamertag, PSN Online ID, squad name or date of birth. Use it only for EA, never for your console login or your email.'
    },
    {
      title: 'Turn on 2FA with an authenticator app',
      body: 'Open Security and Privacy, select Two-factor authentication, then Turn On, and pick the Authenticator app tab. EA notes that app codes are made on your device instead of arriving by email or text. Keep email on as a second method in case the phone is gone.'
    },
    {
      title: 'Copy every backup code',
      body: 'Select View backup codes as soon as 2FA is on and save the whole list. Before you reset or replace your phone, EA says to save these codes and move your authenticator data over if your app supports it.'
    },
    {
      title: 'Confirm every platform link',
      body: 'Check the Connected Accounts tab and make sure each Steam, PlayStation and Xbox account listed is yours and points at this one EA Account. Nintendo Accounts don’t appear on that tab, so note which Switch account you linked yourself.'
    },
    {
      title: 'Prune your trusted devices',
      body: 'Ticking Remember this device after a 2FA code makes that device trusted. EA suggests checking the list regularly and removing any device you don’t use or don’t recognize.'
    }
  ],
  benefitsHeading: 'What rides on your EA login in Apex',
  benefits: [
    {
      title: 'Progress that can’t be moved',
      body: 'EA can’t transfer Apex progress to another EA Account or merge two of them together. Lose this account and a fresh EA Account starts with none of it.'
    },
    {
      title: 'A side door through linked logins',
      body: 'EA’s sign-in page accepts a linked PlayStation, Xbox, Steam, Apple, Facebook or Google account. A weak password on any of those is a weak spot for your Apex account too.'
    },
    {
      title: 'Coins that stay on their platform',
      body: 'EA notes that some content, including certain items and Coins, is exclusive to each platform, so not everything you bought appears on every device. Know where you spent before you switch.'
    },
    {
      title: 'Your whole EA Account',
      body: 'EA’s Apex rules warn that players who keep breaking the rules may have their EA Account closed, and that account is the same login you use for your other EA games.'
    }
  ],
  sections: [
    {
      id: 'ea-2fa',
      heading: 'EA 2FA, backup codes and passkeys for Apex players',
      paragraphs: [
        'Apex has no security menu of its own. Everything happens on your EA Account, and it covers every platform you play on. Once 2FA is on, EA sends a code any time a new device tries to sign in, which is what stops someone holding a leaked password.',
        'EA offers three methods: email, an authenticator app and text message. You can turn on more than one, set a preferred method, and choose another enabled method if you can’t reach your first choice. EA may also ask you to verify before changes to your email, phone number, password, payment methods or backup codes.',
        'Backup codes are the safety net for a lost phone or a dead inbox, so keep the list somewhere other than the phone that generates your codes.',
        'Passkeys are the newer option. EA suggests one if passkeys are available for your account, because a passkey uses your device’s built-in security instead of a password, and it still recommends keeping 2FA on. If you lose the device that holds your passkey, EA says to sign in with your email or EA ID and password, a linked account, or another 2FA method.'
      ],
      links: [
        { href: '/guides/back-up-2fa-codes', label: 'Where every platform keeps 2FA backup codes' },
        { href: '/2fa-code-generator', label: 'How six-digit authenticator codes work' }
      ]
    },
    {
      id: 'linked-platforms',
      heading: 'Steam, PlayStation, Xbox and Switch: link once, link right',
      paragraphs: [
        'Cross Progression only works when every platform account points at the same EA Account. On PlayStation, Xbox or Switch, EA says your accounts should connect automatically if your EA Account and console account share an email. If not, you sign in with your EA Account on the console and confirm with a one-time code sent to your EA email. On Steam you link once through Connected Accounts, with the EA app installed first.',
        'Unlinking is where Apex players lose things. EA says that if you unlink from your EA Account, you lose access to your progress and content, and you can hit Battle Pass leveling and item unlock errors. Relink the same EA Account and it all comes back. Link a different EA Account and the old progress stays out of reach. EA caps link switches at 3 in a rolling year, so treat each one as limited.',
        'Child and other sub-accounts that share an Xbox or PlayStation subscription can’t connect to an EA Account to play online, so check what kind of account a younger player has before you set up Apex for them.'
      ],
      links: [
        { href: '/guides/enable-steam-guard', label: 'Turn on Steam Guard' },
        { href: '/guides/enable-psn-2fa', label: 'Enable 2FA on PlayStation' },
        { href: '/guides/enable-xbox-2fa', label: 'Enable 2FA on Xbox' }
      ]
    },
    {
      id: 'apex-scams',
      heading: 'Scams aimed at Apex players',
      paragraphs: [
        'EA is blunt about this one: every Apex account deal with a third-party seller is unsafe and unauthorized. That covers buying or selling accounts, buying Battle Pass levels and tiers, and paying someone to level your account or collect items, which EA calls badge boosting. EA also never asks for your password, verification codes or login details by email, social media, forum message or console message.'
      ],
      items: [
        {
          title: 'Boost and badge services',
          body: 'They need your login, and EA says dealing with them always puts the account and everything on it at risk. EA lists “verified sellers”, “secure marketplace”, “safe” and “fast” as the language sellers use.'
        },
        {
          title: 'Free Apex Coins and level-up sites',
          body: 'EA warns that sites promising level-ups, XP or in-game currency may plant malware or ask you to sign in, and that getting those things without earning them counts as cheating.'
        },
        {
          title: '“EA Admin” messages',
          body: 'Forum DMs from names like “EA Admin” or “EA Developer” asking for account details are not EA. EA also never contacts players through console messaging, for any reason.'
        },
        {
          title: 'Paid account recovery',
          body: 'Replies under your post offering to recover your EA Account for a fee are a scam. EA says the only place to get help with your account is EA Help.'
        },
        {
          title: 'Carries with cheaters',
          body: 'EA counts partying up with confirmed cheaters to boost your rank or finish challenges as cheating, even if you never run a cheat yourself.'
        }
      ],
      links: [
        { href: '/gaming-gift-card-scams', label: 'Gift card and free currency scams' },
        { href: '/ai-scams-targeting-gamers', label: 'AI scams targeting gamers' }
      ]
    },
    {
      id: 'one-profile',
      heading: 'One Apex profile per EA Account',
      paragraphs: [
        'Apex gives each EA Account exactly one profile. You can’t create extra profiles or sub-accounts under it, and EA lists smurfing (experienced players making extra accounts to disrupt beginners) as a rule break. A sibling or partner who shares your console should play on an EA Account of their own.',
        'If you played before October 2023, it helps to know what happened when Cross Progression arrived. Several Apex accounts on one EA Account were merged into the profile with the highest account level. Progress spread across several EA Accounts was not merged, and EA can’t combine it now or restore content that was lost in the merge.'
      ],
      links: [{ href: '/guides/organize-gaming-alt-accounts', label: 'Keep separate gaming accounts organized' }]
    },
    {
      id: 'locked-out',
      heading: 'Locked out of the EA Account you play Apex on',
      paragraphs: [
        'Try the self-service routes first: reset the password from EA’s sign-in page, sign in through a linked PlayStation, Xbox, Steam, Apple, Facebook or Google account, or verify your identity on a device you use often, which EA offers to some players. If none of that works, EA can try to recover the account. Have the original email, your EA ID, Xbox Gamertag or PlayStation Network Online ID, and invoice numbers for EA app purchases ready.'
      ],
      links: [
        { href: '/how-to-recover-a-hacked-ea-account', label: 'Recover a hacked EA account' },
        { href: '/blog/ea-account-hacked-email-changed', label: 'EA account email changed by a hacker?' }
      ]
    },
    {
      id: 'vault-card',
      heading: 'What to keep on your Apex vault card',
      paragraphs: [
        'Store what EA asks for when something goes wrong, plus what you need on a new console or PC.'
      ],
      items: [
        'The EA Account email and your EA ID, plus the secondary email if you added one.',
        'Your EA password, which 2FA methods are on and which is preferred, and which device holds your passkey if you made one.',
        'Every backup code EA showed you, with the date you saved them.',
        'Each linked platform: Steam name, PlayStation Network Online ID, Xbox Gamertag and Nintendo Account, which won’t show in Connected Accounts.',
        'The dates you switched linked accounts, since EA allows 3 switches in a rolling year.',
        'Invoice numbers for anything bought through the EA app, ready for a recovery request.'
      ]
    }
  ],
  hubLinksHeading: 'Every Apex and EA guide on LoginScout',
  hubLinks: [
    {
      href: '/how-to-make-an-apex-legends-account',
      label: 'How to make an Apex Legends account',
      body: 'Create the EA login and link your first platform.'
    },
    {
      href: '/how-to-recover-a-hacked-ea-account',
      label: 'Recover a hacked EA account',
      body: 'EA Help’s steps when someone else got in.'
    },
    {
      href: '/blog/ea-account-hacked-email-changed',
      label: 'EA account hacked and email changed',
      body: 'What to do when the reset email goes to the attacker.'
    },
    {
      href: '/games/ea-sports-fc',
      label: 'EA Sports FC account security',
      body: 'The same EA Account, seen from Ultimate Team.'
    },
    {
      href: '/guides/back-up-2fa-codes',
      label: 'Back up your 2FA codes',
      body: 'Where each platform keeps its backup and recovery codes.'
    },
    {
      href: '/password-generator',
      label: 'Password generator',
      body: 'Make a unique EA password in your browser.'
    }
  ],
  faqs: [
    {
      question: 'Does Apex Legends have its own 2FA?',
      answer: 'No. Apex signs in with your EA Account, so you turn on 2FA from the Security and Privacy page at EA. It then protects your Apex progress on every platform you play on.'
    },
    {
      question: 'Can I move my Apex progress to another EA Account?',
      answer: 'No. EA says Apex progress is permanently tied to the EA Account it was earned on. It can’t be moved, and EA can’t merge Apex progress from two EA Accounts.'
    },
    {
      question: 'What happens if I unlink Steam or my console from my EA Account?',
      answer: 'You lose access to your Apex progress and content on that platform until you relink the same EA Account. Linking a different EA Account won’t bring any of it with you.'
    },
    {
      question: 'Is buying an Apex account or a badge boost safe?',
      answer: 'No. EA calls every Apex account deal with a third-party seller unsafe and unauthorized, and you risk losing the account and everything on it.'
    },
    {
      question: 'Do I still need 2FA if I use a passkey on EA?',
      answer: 'Yes. EA says passkeys and 2FA are different security features and recommends 2FA whenever possible.'
    },
    {
      question: 'Can LoginScout recover a hacked Apex account?',
      answer: 'No. Only EA can recover an EA Account. LoginScout keeps your original email, linked platform names and invoice numbers in one place, so you have them ready when EA asks.'
    }
  ],
  sources: [
    { label: 'EA Help: Enable two-factor authentication on your EA Account', href: EA_2FA },
    { label: 'EA Help: Link your EA Account to your console, Steam and more', href: EA_LINKING },
    { label: 'EA Help: Does Apex Legends have Cross Progression?', href: APEX_CROSS_PROGRESSION },
    { label: 'EA Help: How to play by the rules in Apex Legends', href: APEX_RULES },
    { label: 'EA Help: How to keep your EA Account secure', href: EA_SECURE },
    { label: 'EA Help: How to get back into your EA Account', href: EA_LOCKED_OUT },
    { label: 'EA Help: How to avoid phishing', href: EA_PHISHING }
  ],
  related: [
    { href: '/games', label: 'Account security for every game' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/authenticator', label: 'Authenticator codes in LoginScout' },
    { href: '/guides/back-up-2fa-codes', label: 'Where every platform keeps 2FA backup codes' }
  ]
});
