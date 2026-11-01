import { defineGameHub } from '../define.js';

const EPIC_2FA =
  'https://www.epicgames.com/help/account-c-45487929/account-security-c-38978022/two-factor-authentication-2fa-and-how-to-enable-it-a10075388';
const EPIC_2FA_METHODS =
  'https://www.epicgames.com/help/account-c-45487929/account-security-c-38978022/what-two-factor-authentication-2fa-methods-are-available-to-use-with-my-epic-games-account-a11272697';
const EPIC_LOCKED_OUT =
  'https://www.epicgames.com/help/account-c-45487929/account-security-c-38978022/my-authenticator-app-or-sms-two-factor-authentication-2fa-has-locked-me-out-of-my-account-a22922707';
const EPIC_SAFETY = 'https://safety.epicgames.com/policies/account-security';
const FORTNITE_2FA_NEWS = 'https://www.fortnite.com/news/2fa';
const EPIC_UNLINK =
  'https://www.epicgames.com/help/account-c-45487929/linked-accounts-c-38854402/how-do-i-unlink-my-console-account-from-my-epic-games-account-a17347934';
const EPIC_LINKED_ELSEWHERE =
  'https://www.epicgames.com/help/account-c-45487929/linked-accounts-c-38854402/why-does-my-external-account-say-it-was-linked-with-another-epic-games-account-a16858527';
const EPIC_CABINED = 'https://www.epicgames.com/site/cabinedaccounts';

export default defineGameHub({
  path: '/games/fortnite',
  game: 'Fortnite',
  publisher: 'Epic Games',
  reviewed: '2026-11-01',
  kicker: 'Fortnite account security',
  title: 'Fortnite account security: 2FA, backup codes, linked consoles and recovery',
  metaTitle: 'Fortnite Account Security: 2FA, Backup Codes & Recovery',
  description:
    'Keep your Fortnite locker safe: which Epic 2FA method to use, where the 8-digit backup codes come from, linked console traps, V-Bucks scams and recovery.',
  cardBlurb: 'Epic 2FA methods, 8-digit backup codes, console links and V-Bucks scams.',
  lede:
    'Your Fortnite locker does not live on your console. It lives on your Epic Games account, together with your V-Bucks, your Rocket League and Fall Guys progress, and your Epic Games Store library. This page collects what Epic’s own help pages say about keeping that account yours, in the order you should act on it.',
  facts: {
    heading: 'Fortnite account facts at a glance',
    intro: 'Each row links to the Epic Games page it comes from.',
    rows: [
      {
        label: 'Account you sign in with',
        value: 'An Epic Games account. Fortnite, Fall Guys and Rocket League progress and purchases are stored on it, not on the console.',
        source: EPIC_UNLINK
      },
      {
        label: '2FA methods',
        value: 'Epic Authenticator (tap the matching number in the Epic Games App or Epic Games Store App), a third-party authenticator app, email codes, or SMS. SMS is not available for every region’s phone numbers.',
        source: EPIC_2FA_METHODS
      },
      {
        label: 'Where to turn it on',
        value: 'Password and security in your Epic account settings, opened in a web browser.',
        source: EPIC_2FA
      },
      {
        label: 'Backup codes',
        value: '8-digit codes Epic gives you when you first set up 2FA with an authenticator app. Any one of them gets you past the 2FA prompt.',
        source: EPIC_LOCKED_OUT
      },
      {
        label: 'What needs 2FA',
        value: 'Sending gifts in Fortnite, Fortnite competitive events, the Support-A-Creator program, and claiming some free Epic Games Store games.',
        source: EPIC_2FA
      },
      {
        label: 'Reward for turning it on',
        value: 'The Boogie Down emote. Epic says it is granted right away.',
        source: EPIC_SAFETY
      },
      {
        label: 'When Epic asks for a code',
        value: 'The first sign-in after you turn 2FA on, on a new device, after more than 30 days without signing in, or after you clear your browser cookies.',
        source: FORTNITE_2FA_NEWS
      },
      {
        label: 'Players under 13',
        value: 'Under 13, or under the local age of digital consent if that is higher, the account is a Cabined Account until a parent consents. Chat, real-money purchases and SMS 2FA are switched off.',
        source: EPIC_CABINED
      },
      {
        label: 'Buying, selling or sharing accounts',
        value: 'Against Epic’s Terms of Service and results in an account ban.',
        source: EPIC_SAFETY
      }
    ]
  },
  stepsHeading: 'Lock down your Fortnite account in 10 minutes',
  steps: [
    {
      title: 'Secure the email address first',
      body: 'Epic sends password reset links, account change notices and 2FA codes to the email on your account, so whoever controls that inbox can take the Epic account too. Give the email its own strong password and turn on its 2FA before you touch Epic’s settings.'
    },
    {
      title: 'Use a password you use nowhere else',
      body: 'Epic asks for a password that is unique to your Epic account, because passwords leaked from other sites are reused against it. Epic already rejects common passwords and ones found in public breaches, but only a unique one keeps you off credential-stuffing lists.'
    },
    {
      title: 'Turn on an app-based 2FA method',
      body: 'Open Password and security, click Set up next to Epic Authenticator or Authenticator App, and confirm with the code. Email codes are better than nothing, but they only protect you as long as the email is safe.'
    },
    {
      title: 'Save the 8-digit backup codes the moment they appear',
      body: 'Epic shows backup codes when you set up an authenticator app. They are your way back in if the phone breaks or gets lost. Keep them somewhere other than that phone, such as a password vault or a printed copy at home.'
    },
    {
      title: 'Check every linked console',
      body: 'Open Linked accounts in your Epic settings and make sure every PlayStation, Xbox, Nintendo and Steam account listed is yours. If someone linked an account you do not own, unlink it, then open an Epic support ticket and secure the account.'
    },
    {
      title: 'Write down how you would prove the account is yours',
      body: 'If the account is ever stolen, you will need to show Epic it belongs to you. Note the original email, your display name, every linked console username and a few purchase receipts now, while you still have access.'
    }
  ],
  benefitsHeading: 'What is riding on one Epic login',
  benefits: [
    {
      title: 'Your whole locker',
      body: 'Skins, emotes, Battle Pass progress and V-Bucks are all on the Epic account. Someone who gets in can spend the V-Bucks, and if they turn on their own 2FA you are locked out until you prove ownership.'
    },
    {
      title: 'Three games, not one',
      body: 'Rocket League and Fall Guys progress and purchases sit on the same Epic account as Fortnite, along with any games you claimed on the Epic Games Store.'
    },
    {
      title: 'Every console you play on',
      body: 'PlayStation, Xbox, Nintendo and Steam accounts all link to this one Epic login. Unlink the wrong one and that console starts over on a brand-new, empty account.'
    },
    {
      title: 'A younger player’s settings',
      body: 'On a Cabined Account, SMS 2FA is off until a parent finishes the account setup, so pick an authenticator app or email method for a child’s account instead.'
    }
  ],
  sections: [
    {
      id: 'which-2fa',
      heading: 'Which Epic 2FA method should you pick?',
      paragraphs: [
        'Epic offers four methods. Epic Authenticator is built into the Epic Games App and the Epic Games Store App: when you sign in, you tap the number that matches the one on screen. A regular authenticator app such as Google Authenticator or Microsoft Authenticator shows a code you type in instead. Email and SMS send a code to your inbox or phone.',
        'Email is the easiest to set up and the weakest, because it is only as safe as the inbox. SMS is not supported for some regional phone numbers, and it is switched off on Cabined Accounts. For most players an app-based method is the strongest option.',
        'You can turn on more than one method. Pick your primary one from the three-dot menu next to it. Keeping email switched on as a second method gives you a fallback through Try another way if your phone is gone.'
      ],
      links: [{ href: '/guides/enable-fortnite-2fa', label: 'Step-by-step: how to enable 2FA on Fortnite' }]
    },
    {
      id: 'lost-phone',
      heading: 'Lost the phone with your authenticator?',
      paragraphs: [
        'Epic lists three reasons people get locked out by 2FA: they lost the authenticator app, they changed phone numbers, or someone else turned on 2FA on their account. The first two have a self-service way back in.',
        'At the 2FA prompt, click Try another way. You can have a code sent to your email instead, or choose the backup code option and enter one of your 8-digit backup codes. Once you are in, go to Password and security to remove the old method and set up the new phone. Epic recommends switching 2FA back on straight away.',
        'If 2FA is enabled on your account and you did not do it, treat it as a takeover: change your password, check the email on the account, and follow the hacked account steps.'
      ],
      links: [
        { href: '/blog/epic-games-2fa-loop', label: 'Stuck in an Epic 2FA loop?' },
        { href: '/blog/epic-games-2fa-email-not-sending', label: 'Epic 2FA email not arriving' },
        { href: '/how-to-recover-a-hacked-epic-games-account', label: 'Recover a hacked Epic or Fortnite account' }
      ]
    },
    {
      id: 'scams',
      heading: 'Scams that go after Fortnite players',
      paragraphs: [
        'Epic’s advice is simple: do not trust offers of free V-Bucks or free games, especially ones that ask you to sign in on an outside site. Real offers only show up in the game, on the Epic Games Store, or on Epic’s own websites and social channels, and Epic staff will never ask for your password.'
      ],
      items: [
        {
          title: 'Free V-Bucks generators',
          body: 'There is no generator. The site exists to collect your Epic email and password, or to push you through “verification” surveys.'
        },
        {
          title: 'Look-alike sign-in pages',
          body: 'A link in a DM, comment or video description that asks for your Epic login is a phishing page until proven otherwise. Type epicgames.com yourself instead.'
        },
        {
          title: 'Accounts for sale',
          body: 'Buying, selling or sharing an Epic account breaks Epic’s Terms of Service and gets accounts banned, so a bought “stacked” account can disappear with your money.'
        },
        {
          title: 'A 2FA email you did not trigger',
          body: 'A confirmation that 2FA was turned on, or a security code you did not request, means someone has your password. Change it now and review Password and security.'
        }
      ],
      links: [
        { href: '/gaming-gift-card-scams', label: 'Gift card and free skin scams' },
        { href: '/ai-scams-targeting-gamers', label: 'AI scams targeting gamers' }
      ]
    },
    {
      id: 'linked-consoles',
      heading: 'Linked consoles: the mistake that empties lockers',
      paragraphs: [
        'Epic strongly discourages unlinking a console account. Your progress and purchases stay safe on the Epic account, but that console can no longer reach them. If you then launch Fortnite on the unlinked console, Epic automatically creates a new, empty Epic account for it, which is why people think their skins vanished.',
        'After an unlink, your Epic account can stay restricted to the old platform account, which stops you linking a different one until you follow Epic’s steps to change the linked platform. A console account that is already linked to another Epic account has to be unlinked from that one first.'
      ],
      links: [{ href: '/blog/how-to-unlink-epic-account-from-console', label: 'How to unlink your Epic account from a console' }]
    },
    {
      id: 'alts',
      heading: 'Running more than one Fortnite account',
      paragraphs: [
        'Lots of households run a second account for a sibling, a Creative project or a fresh start. Every one of them needs its own email address, its own password and its own 2FA. Decide which Epic account each console belongs to before you link anything, because switching later runs into the linking restriction above.',
        'Keep every account one you made yourself. Epic bans accounts that are bought, sold or shared, and that includes handing your login to someone to level the Battle Pass for you.'
      ],
      links: [
        { href: '/guides/organize-gaming-alt-accounts', label: 'How to organize gaming alt accounts' },
        { href: '/fortnite-new-season-account-checklist', label: 'Fortnite new season account checklist' }
      ]
    },
    {
      id: 'vault-card',
      heading: 'What to keep on your Fortnite vault card',
      paragraphs: [
        'A good card answers every question you will have on a new console and every question Epic support might ask if the account is ever taken.'
      ],
      items: [
        'The Epic email you sign in with, and your display name (friends see the display name; you sign in with the email).',
        'The password, plus which 2FA methods are on and which one is primary.',
        'The 8-digit backup codes, crossed off as you use them.',
        'Every linked PlayStation, Xbox, Nintendo and Steam username.',
        'When you created the account, and receipts for V-Bucks, Battle Passes or Fortnite Crew.',
        'For a child’s account: that it is a Cabined Account, and the parent email that gave consent.'
      ]
    }
  ],
  hubLinksHeading: 'Every Fortnite and Epic guide on LoginScout',
  hubLinks: [
    {
      href: '/how-to-make-a-fortnite-account',
      label: 'How to make a Fortnite account',
      body: 'Official Epic signup on PC, PlayStation, Xbox and Switch.'
    },
    {
      href: '/guides/enable-fortnite-2fa',
      label: 'How to enable 2FA on Fortnite',
      body: 'Every Epic 2FA method, set up step by step, plus the Boogie Down emote.'
    },
    {
      href: '/how-to-recover-a-hacked-epic-games-account',
      label: 'Recover a hacked Epic Games account',
      body: 'What to do when the password or email was changed.'
    },
    {
      href: '/blog/fortnite-account-hacked-skins-gone',
      label: 'Fortnite account hacked and skins gone',
      body: 'What Epic can and cannot put back in your locker.'
    },
    {
      href: '/blog/fortnite-email-changed-to-rambler-ru',
      label: 'Email changed to rambler.ru?',
      body: 'What that change means and the recovery steps that follow.'
    },
    {
      href: '/blog/how-to-unlink-epic-account-from-console',
      label: 'Unlink an Epic account from a console',
      body: 'Read this before you press Unlink.'
    },
    {
      href: '/fortnite-new-season-account-checklist',
      label: 'New season account checklist',
      body: 'Five checks before a new Fortnite season drops.'
    },
    {
      href: '/fortnite-name-generator',
      label: 'Fortnite name generator',
      body: 'Display name ideas that fit Epic’s rules.'
    }
  ],
  faqs: [
    {
      question: 'How do I turn on 2FA for Fortnite?',
      answer: 'Sign in at epicgames.com, open Password and security, and click Set up next to Epic Authenticator, Authenticator App, SMS or email. Enter the code, and Epic emails you a confirmation. It protects the Epic account you play Fortnite with on every platform.'
    },
    {
      question: 'What do I get for enabling 2FA in Fortnite?',
      answer: 'The Boogie Down emote, which Epic says is granted right away. Epic’s 2FA announcement also lists 50 Armory slots, 10 Backpack slots and a Legendary Troll Stash Llama for Save the World players.'
    },
    {
      question: 'What are Epic backup codes and how do I use one?',
      answer: 'They are 8-digit codes Epic gives you when you set up 2FA with an authenticator app. At the 2FA prompt, click Try another way, choose the backup code option, and type one in. Treat each code as single-use and cross it off once you have used it.'
    },
    {
      question: 'Why does Fortnite keep asking for my 2FA code?',
      answer: 'Epic asks again on a new device, after more than 30 days without signing in, and after you clear your browser cookies. If it keeps asking on the same device, our Epic 2FA loop guide walks through the fixes.'
    },
    {
      question: 'Can a child’s Cabined Account use 2FA?',
      answer: 'Yes, with an authenticator app or email. SMS 2FA stays switched off on a Cabined Account until a parent completes the account setup from the email Epic sends them.'
    },
    {
      question: 'Can LoginScout recover a hacked Fortnite account?',
      answer: 'No. Only Epic Games can restore an Epic account. LoginScout keeps the details Epic will want, like your original email, linked consoles and receipts, so the request is easier to make.'
    }
  ],
  sources: [
    { label: 'Epic Games: Two-factor authentication (2FA) and how to enable it', href: EPIC_2FA },
    { label: 'Epic Games: Which 2FA methods are available', href: EPIC_2FA_METHODS },
    { label: 'Epic Games: Authenticator app or SMS 2FA has locked me out', href: EPIC_LOCKED_OUT },
    { label: 'Epic Games Safety: Account security', href: EPIC_SAFETY },
    { label: 'Fortnite: 2FA and the Boogie Down emote', href: FORTNITE_2FA_NEWS },
    { label: 'Epic Games: Unlinking a console account', href: EPIC_UNLINK },
    { label: 'Epic Games: External account linked to another Epic account', href: EPIC_LINKED_ELSEWHERE },
    { label: 'Epic Games: Cabined Accounts FAQ', href: EPIC_CABINED }
  ],
  related: [
    { href: '/games', label: 'Account security for every game' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/2fa-code-generator', label: '2FA code generator' },
    { href: '/guides/back-up-2fa-codes', label: 'Where every platform keeps 2FA backup codes' }
  ]
});
