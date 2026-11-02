/** Marketing copy for crawlable keyword landings. Keep claims aligned with the product. */

import { editorialGuideLinks } from './guide-pages.js';
import { gameGuidePages } from './game-guide-pages.js';
import { hubLinksFor } from './hubs/links.js';

export const gameAccountHowTos = [
  { href: '/how-to-make-a-fortnite-account', label: 'How to make a Fortnite account' },
  { href: '/how-to-make-a-gta-5-account', label: 'How to make a GTA 5 account' },
  { href: '/how-to-make-a-gta-6-account', label: 'How to make a GTA 6 account' },
  { href: '/how-to-make-a-minecraft-account', label: 'How to make a Minecraft account' },
  { href: '/how-to-make-a-roblox-account', label: 'How to make a Roblox account' },
  {
    href: '/how-to-make-an-ark-survival-evolved-account',
    label: 'How to make an ARK Survival Evolved account'
  }
];

/** @param {string} path */
export function howToRelated(path) {
  return [
    ...hubLinksFor(path),
    { href: '/', label: 'LoginScout home' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    ...editorialGuideLinks,
    { href: '/temporary-email', label: 'Permanent temp mail' },
    { href: '/account-storage', label: 'Account storage' },
    ...gameAccountHowTos.filter((item) => item.href !== path)
  ];
}

export const keywordPages = {
  'temporary-email': {
    path: '/temporary-email',
    kicker: 'Permanent temp mail',
    title: 'Permanent temp mail that stays in your vault',
    metaTitle: 'Permanent Temp Mail (Not a 10-Minute Dump) | LoginScout',
    description:
      'Premium issues a private temp mail address you can keep and reuse. Public dumps vanish. Free stores a recovery email — they do not issue a LoginScout mailbox.',
    lede:
      'Public temp mail — Guerrilla Mail, Temp-Mail.org, and other 10-minute inboxes — is a shared dump that disappears. LoginScout Premium issues a disposable email bound to your vault. Keep the address, reuse it for a signup you own, and store it next to the password. A brand-new address is short-lived until you keep it. Free vaults still store a recovery email you already have — they do not issue a LoginScout mailbox.',
    primaryCta: 'See Premium',
    primaryHref: '/pricing',
    secondaryCta: 'Try a free inbox',
    secondaryHref: '/free-temp-mail',
    image: '/blog/temp-mail-for-signups.jpg',
    /** Stay a weekly product URL in the sitemap even with HowTo schema. */
    changefreq: 'weekly',
    priority: 0.9,
    howTo: {
      name: 'How to get a reusable temp mail address in LoginScout',
      description:
        'Upgrade to Premium, create a disposable address, keep it in the vault, and save the login you created yourself beside that inbox.'
    },
    stepsHeading: 'How to get a reusable temp mail address',
    benefitsHeading: 'A private inbox, not a public dump',
    closingTitle: 'Issued temp mail is Premium.',
    closingBody:
      'Create a free vault to store logins you already have. Upgrade when you want LoginScout to issue a reusable disposable address. Free does not mint a mailbox.',
    closingPrimaryCta: 'See Premium',
    closingPrimaryHref: '/pricing',
    closingSecondaryCta: 'Create a free vault',
    closingSecondaryHref: '/signup',
    contrastsHeading: 'Vault temp mail vs a public dump',
    contrastsOther: 'Public temp mail',
    contrasts: [
      {
        label: 'Who can read it',
        ours: 'Issued for your vault. Not listed on a public homepage.',
        theirs: 'Often anyone who knows or guesses the address.'
      },
      {
        label: 'How long it lasts',
        ours: 'A new address lasts about a day until you keep it. A kept address stays with the vault and can be reused. It is not an unlimited personal inbox.',
        theirs: 'Built to vanish — many sites are 10-minute or similarly short public dumps.'
      },
      {
        label: 'The login',
        ours: 'The address sits on the same library card as the password.',
        theirs: 'Another tab. Easy to lose which game used it.'
      },
      {
        label: 'Who gets an issued inbox',
        ours: 'Premium only. Free stores a recovery email you type.',
        theirs: 'Usually a free shared site, not a private vault mailbox.'
      }
    ],
    benefits: [
      {
        title: 'Private temp mail',
        body: 'The address is issued for your LoginScout vault. It is not a shared mailbox on a Guerrilla Mail or Temp-Mail.org style homepage.'
      },
      {
        title: 'Reusable after you keep it',
        body: 'Save the address in the vault and open the same inbox later for another code. Delete it when you are done. It is not an unlimited forever email account.'
      },
      {
        title: 'For a gaming signup you own',
        body: 'Use it as a gaming signup email when a launcher wants an address off your real inbox. Some games block disposable domains — if the account matters, use a real one.'
      },
      {
        title: 'Next to the password',
        body: 'The disposable address, the password, and the authenticator secret stay on one library card so you can find them next season.'
      }
    ],
    steps: [
      {
        title: 'Upgrade to Premium',
        body: 'A LoginScout-issued inbox is Premium. A free vault still stores a recovery email you type on the library card. It does not create the address.'
      },
      {
        title: 'Create the address and keep it',
        body: 'Open Temp mail, copy the disposable address, and keep it in the vault. A new address is short-lived (about a day) until you keep it. A kept address stays bound to your vault and can receive mail again.'
      },
      {
        title: 'Save the signup you created',
        body: 'Paste the address into a game or service you are signing up for yourself. Store the platform and password on the same card. LoginScout does not generate or sell that account.'
      }
    ],
    sections: [
      {
        heading: 'What permanent temp mail means here',
        paragraphs: [
          'People search for temporary email, disposable email, and temp mail when a site demands an address they do not want on their real inbox. A public dump solves that for one message, then forgets you.',
          'Permanent temp mail, in this product, means a disposable address that stays tied to your vault after you keep it. You can reuse that inbox for the signup it belongs to. It is still disposable: it is not your identity, and it is not a second Gmail that lasts no matter what.',
          'LoginScout does not create Steam, Epic, Roblox, or any other account for you. You sign up on the official site. The vault only issues the inbox (on Premium) and stores the login you save.'
        ]
      },
      {
        heading: 'Limits, in plain language',
        paragraphs: [
          'A fresh address expires in about a day if you do not keep it. Keeping it binds that inbox to your Premium vault so it can keep receiving mail. That is the difference from a 10-minute public inbox. It is not a promise of unlimited mail, forever, or on every website.',
          'Roblox and some stores block disposable domains. Use a real inbox for purchases, identity, and any login you cannot replace. Third-party mail delivery is not guaranteed — that is already in the Terms.',
          'This page is the product. The side-by-side with Guerrilla Mail and Temp-Mail.org lives on the compare page. The game-signup workflow lives in the guide. They are not extra copies of this URL.'
        ],
        links: [
          { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' },
          { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
          { href: '/pricing', label: 'Premium pricing' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Is LoginScout a free temporary email service?',
        answer:
          'You can create a free vault and store logins, including a recovery email you already have. Issued disposable inboxes are Premium. They do not issue a LoginScout mailbox on the free plan.'
      },
      {
        question: 'Is this permanent temp mail, or a disposable email that doesn’t expire?',
        answer:
          'A kept LoginScout address is vault-tied and reusable, which is what people mean by temp mail that doesn’t expire in ten minutes. A brand-new address is short-lived until you keep it. It is not an unlimited forever personal inbox, and it is not a public dump.'
      },
      {
        question: 'Can other people read my temp mail?',
        answer:
          'Addresses are issued for your vault, not published on a public temp-mail homepage. Do not share the address if you need it to stay private. This is private temp mail relative to a shared dump, not an anonymous inbox LoginScout cannot see.'
      },
      {
        question: 'Is LoginScout an account generator?',
        answer:
          'No. It does not mint, sell, or unlock Steam, Fortnite, or other accounts. You create the account on the official site. Premium can issue the inbox; the vault stores the login you save.'
      },
      {
        question: 'Can I use this for a gaming signup email?',
        answer:
          'Yes, for a launcher account you own, when that site accepts the domain. Catch the code in the vault and save the address with the password. If the game blocks disposable mail, or the account holds purchases, use a real inbox.'
      },
      {
        question: 'How is this different from Guerrilla Mail or Temp-Mail.org?',
        answer:
          'Those are public disposable inboxes. LoginScout Premium issues a mailbox for your vault and keeps it next to the login. The compare page is only that difference — it is not a second product URL.'
      }
    ],
    related: [
      { href: '/pricing', label: 'Premium pricing' },
      { href: '/account-generator', label: 'Account generator (signup kit, not a shop)' },
      { href: '/burner-numbers', label: 'Burner numbers' },
      { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
      { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' },
      { href: '/compare/loginscout-vs-proton-pass', label: 'LoginScout vs Proton Pass' },
      { href: '/blog/temp-mail-for-signups', label: 'Why disposable inboxes belong in a vault' }
    ]
  },
  'burner-numbers': {
    path: '/burner-numbers',
    kicker: 'Burner numbers',
    title: 'Burner numbers for SMS verification, kept beside the login',
    metaTitle: 'Temporary Phone Number for SMS Verification | LoginScout',
    description:
      'Premium burner numbers for SMS verification: catch the text in LoginScout and save it with the account. Not a public receive-SMS dump, and not on Free.',
    lede:
      'When a site wants a phone number you do not want on your real SIM, LoginScout can buy a short-lived burner line, show the SMS in your vault, and keep that trail next to the password.',
    primaryCta: 'Create a free vault',
    primaryHref: '/signup',
    secondaryCta: 'See permanent temp mail',
    secondaryHref: '/temporary-email',
    image: '/demos/burner.mp4',
    ogImage: '/og/loginscout.jpg',
    benefits: [
      {
        title: 'SMS codes in the same app',
        body: 'Order a number, watch for the verification text, and copy the code without a second phone or a sketchy web form.'
      },
      {
        title: 'Paired with the account',
        body: 'The number is useful only if you remember which login it belongs to. The library card is that memory.'
      },
      {
        title: 'For signups you own',
        body: 'Burner numbers are for your accounts, privacy, and testing. They are not for harassing people or bypassing bans you do not own.'
      },
      {
        title: 'Quota, not a mystery SIM farm',
        body: 'Premium includes a monthly burner quota through 5sim. If a provider is out of stock for a country, we say so — numbers are not magic.'
      }
    ],
    steps: [
      {
        title: 'Upgrade if you need SMS',
        body: 'Burner numbers are a Premium tool. Free vaults still store logins; SMS lines are metered because they cost real provider inventory.'
      },
      {
        title: 'Order a disposable line',
        body: 'Pick the service you are verifying, buy a number, and keep the vault open while the SMS arrives.'
      },
      {
        title: 'Save the login',
        body: 'Copy the code, finish signup, and store the account so the phone number is not a screenshot lost in your camera roll.'
      }
    ],
    sections: [
      {
        heading: 'What a burner number is (and is not)',
        paragraphs: [
          'A burner number is a disposable phone number used for one job — usually receiving an SMS code — then retired. People search for burner numbers when a game, marketplace, or app refuses to create an account without a phone, and they do not want that number on their personal SIM.',
          'LoginScout buys short-lived lines through 5sim and shows the inbound SMS in the vault. You are not getting a full mobile plan, iMessage, or a number you can keep for years. You are getting a verification inbox for a signup you control.',
          'Do not use burner numbers to evade law enforcement, spam, steal accounts, or create inventories of accounts to sell. Those uses violate our terms and usually the target site’s terms too.'
        ]
      },
      {
        heading: 'Burner number vs Google Voice vs a second SIM',
        paragraphs: [
          'Google Voice and a cheap prepaid SIM are long-lived identities. They are better when you need to receive password resets for months. A burner line is better when you need one SMS and you do not want that site in your real contacts.',
          'The failure mode with random “receive SMS online” websites is the same as public temp mail: anyone else can open the same number, and you have no record of which Fortnite or Discord alt used it. Putting the SMS next to the vault card is the whole product.',
          'Availability varies by country and by the service you are verifying. If 5sim is out of numbers, wait or use another method — we will not pretend inventory is infinite.'
        ]
      }
    ],
    faqs: [
      {
        question: 'Are burner numbers free?',
        answer:
          'No. They are a Premium feature with a monthly quota because each line is purchased from a provider. You can still use the free vault for passwords and notes without SMS.'
      },
      {
        question: 'Can I keep the same burner number forever?',
        answer:
          'These are short-lived verification lines, not a personal phone number. If a site later wants SMS on the same number and the line is gone, use recovery codes or a number you actually control.'
      },
      {
        question: 'Will every website accept a burner number?',
        answer:
          'No. Some services block virtual numbers. LoginScout shows you the SMS when the provider delivers it; it cannot force a site to accept a disposable line.'
      },
      {
        question: 'Is this a burner phone app?',
        answer:
          'It is an SMS verification tool inside an account vault, not a full calling app. Use it to receive codes and store the matching login.'
      }
    ],
    related: [
      { href: '/temporary-email', label: 'Permanent temp mail' },
      { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
      { href: '/account-generator', label: 'Account generator' },
      { href: '/compare/loginscout-vs-receive-sms', label: 'LoginScout vs public receive-SMS' },
      { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' },
      { href: '/help', label: 'Help Center' }
    ]
  },
  'account-generator': {
    path: '/account-generator',
    kicker: 'Account generator',
    title: 'Account generator: temp email, strong passwords, and burner numbers',
    metaTitle: 'Account generator for signups — email, password, burner number | LoginScout',
    description:
      'Generate a signup identity in one vault: disposable email, a strong password, optional burner number, and MFA. LoginScout stores accounts you create — it does not sell game accounts.',
    lede:
      '“Account generator” searches usually mean one thing: make a fresh signup without mixing it into your real inbox. LoginScout is the kit for that — email, password, optional SMS, then a library card so you can find it again.',
    primaryCta: 'Create a free vault',
    primaryHref: '/signup',
    secondaryCta: 'See permanent temp mail',
    secondaryHref: '/temporary-email',
    image: '/blog/organize-gaming-logins.jpg',
    benefits: [
      {
        title: 'One identity, one card',
        body: 'Username, generated password, disposable inbox, and phone (if you need SMS) sit on a single library card instead of four apps.'
      },
      {
        title: 'Strong passwords on tap',
        body: 'Generate a password in the vault, save it encrypted on this device, and copy it when the launcher asks again in six months.'
      },
      {
        title: 'Email and SMS when the form demands them',
        body: 'Temp mail and burner numbers cover the two fields that leak your real identity. Use them for accounts you own.'
      },
      {
        title: 'Not an account shop',
        body: 'LoginScout does not generate, buy, or sell Steam, Fortnite, or Google accounts. It stores logins you create and are allowed to use.'
      }
    ],
    steps: [
      {
        title: 'Create the vault card',
        body: 'Add the platform, generate a password, and name the account so you can search it later.'
      },
      {
        title: 'Fill the signup form',
        body: 'Use temp mail for the email field and a burner number only if the site requires SMS. Catch codes in the vault.'
      },
      {
        title: 'Attach MFA and notes',
        body: 'If the service offers authenticator setup, save the secret in LoginScout MFA. Put recovery codes in notes — that is how you avoid lockouts.'
      }
    ],
    sections: [
      {
        heading: 'What people mean by “account generator”',
        paragraphs: [
          'The query is messy. Some results are username generators. Some are password generators. Some are shady shops selling stolen or farmed game accounts. LoginScout is none of the last category.',
          'Here, an account generator is a signup kit: a disposable email, a strong password, an optional burner number, and a place to file the result. You still create the account on Steam, Epic, Roblox, Discord, or whatever service — we do not mint those accounts for you, and we do not bypass their rules.',
          'If you need bulk farmed inventories, credential lists, or accounts you do not own, this is the wrong product. If you need a calm way to create and remember alts, launches, and throwaway signups that belong to you, this is the vault.'
        ]
      },
      {
        heading: 'Why a generator without a vault fails',
        paragraphs: [
          'A standalone password generator forgets the password. A standalone temp-mail site forgets the inbox. A random SMS site forgets the number. The account you “generated” is gone the next time the launcher updates.',
          'Collectors lose alts because the identity was scattered. LoginScout’s library is the opposite: platform, credentials, inbox, phone, authenticator, and recovery notes on one card, searchable the way a password manager should have been if it had been designed for gaming libraries.',
          'Start free for a handful of logins. Upgrade when you need temp mail, burner quota, or a larger library. Export a backup before you change devices — there is no PIN backdoor.'
        ]
      }
    ],
    faqs: [
      {
        question: 'Does LoginScout generate Steam, Fortnite, or Google accounts?',
        answer:
          'No. It does not create, farm, or sell third-party accounts. You sign up on the real service. LoginScout generates passwords, issues disposable email, can buy a verification number, and stores the login you created.'
      },
      {
        question: 'Is this an account generator for free premium accounts?',
        answer:
          'No. There are no generated Netflix, Spotify, or game-share accounts here. Those results are usually scams or stolen credentials. Use LoginScout only for accounts you are allowed to create.'
      },
      {
        question: 'Can I generate a username and password?',
        answer:
          'You can generate a strong password in the vault and pick any username the destination site allows. Disposable email covers the email field. That is the generator: identity pieces plus storage, not a pile of premade logins.'
      },
      {
        question: 'Is account generation allowed?',
        answer:
          'Creating accounts you own, for yourself, is normal. Creating accounts to spam, resell, evade bans, or impersonate others is not allowed on LoginScout and is often against the other site’s terms. Read both.'
      }
    ],
    related: [
      { href: '/temporary-email', label: 'Permanent temp mail' },
      { href: '/burner-numbers', label: 'Burner numbers' },
      { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
      { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
      { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' },
      { href: '/account-storage', label: 'Account storage' },
      { href: '/how-to-make-a-fortnite-account', label: 'How to make a Fortnite account' },
      { href: '/blog/organize-gaming-logins', label: 'Organize gaming logins' }
    ]
  },
  'what-is-loginscout': {
    path: '/what-is-loginscout',
    kicker: 'LoginScout',
    title: 'What is LoginScout? An account vault — not Scouts Canada',
    metaTitle: 'What is LoginScout? Account vault software | Login Scout',
    description:
      'LoginScout (often searched as Login Scout) is encrypted software for storing gaming and service logins, temp email, and burner numbers. It is not Scouts Canada, Skout, or Help Scout.',
    lede:
      'If you typed “login scout” looking for a place to keep game accounts, you want LoginScout — a private vault in the browser. If you wanted youth scouting, that is Scouts Canada or Scouting America.',
    primaryCta: 'Create a free vault',
    primaryHref: '/signup',
    secondaryCta: 'How the vault works',
    secondaryHref: '/',
    image: '/og/loginscout.jpg',
    ogImage: '/og/loginscout.jpg',
    benefits: [
      {
        title: 'One word: LoginScout',
        body: 'The product name is LoginScout. People often split it into “login scout,” which Google treats as Scouts Canada, Skout, or a horse named Login Scout.'
      },
      {
        title: 'A library for logins you own',
        body: 'Store Steam, Epic, Discord, and other accounts with notes, MFA, optional Premium temp mail, and burner SMS — encrypted on this device.'
      },
      {
        title: 'Not a scout troop login page',
        body: 'We are not MyScouts, Scoutbook, or learn.scouts.ca. Those are youth-organization portals. LoginScout is account-storage software.'
      },
      {
        title: 'Free to start',
        body: 'Create a vault with a username and PIN. Upgrade later if you need disposable email, burner numbers, or a larger library.'
      }
    ],
    steps: [
      {
        title: 'Open loginscout.com',
        body: 'Bookmark the one-word domain. Searching “login scout” as two words will keep sending you to scouting sites until the brand is better known.'
      },
      {
        title: 'Create a vault',
        body: 'Pick a username and 4-digit PIN, or continue with Google. The library is encrypted in the browser, then synced to your account.'
      },
      {
        title: 'Add the accounts you already have',
        body: 'Save platform, password, recovery notes, and authenticator secrets. Use Premium temp mail or a burner number only for new signups you own.'
      }
    ],
    sections: [
      {
        heading: 'LoginScout vs “login scout” in search',
        paragraphs: [
          'Google, Bing, and DuckDuckGo often rewrite LoginScout to “Login Scout.” That two-word query is dominated by Scouts Canada, Scouting America, Skout, and Help Scout. This page exists so people who meant the vault can confirm they are in the right place.',
          'The official name and logo use LoginScout as one word. Instagram is @login_scout. The site is loginscout.com. If a search result says “Sign up · Login Scout” on a youth-org domain, that is not this product.',
          'If you arrived from a two-word search and you wanted a scout troop portal, use your organization’s official site. If you wanted a private account library, create a vault here.'
        ]
      },
      {
        heading: 'What you can store',
        paragraphs: [
          'Gaming logins, service accounts, recovery codes, linked profiles, and notes. Premium adds a disposable inbox and a monthly burner-number quota for SMS verification.',
          'LoginScout does not sell farmed Steam or Fortnite accounts, and it is not a public temp-mail dump. You bring accounts you are allowed to use; the vault keeps them findable.'
        ]
      }
    ],
    faqs: [
      {
        question: 'Is LoginScout the same as Scouts Canada Login Scout?',
        answer:
          'No. LoginScout is encrypted account-storage software at loginscout.com. Scouts Canada and similar organizations have their own login portals for members. We are not affiliated with them.'
      },
      {
        question: 'Why does Google or DuckDuckGo show scouting sites when I search login scout?',
        answer:
          '“Login” and “scout” are two common words. Google, Bing, and DuckDuckGo often assume you meant a scout-organization login. DuckDuckGo’s web results come from Bing. Search loginscout.com or LoginScout as one word, or open this page directly.'
      },
      {
        question: 'Is LoginScout a dating app like Skout?',
        answer:
          'No. Skout is a social app. LoginScout is a vault for passwords, temp email, burner numbers, and authenticator codes.'
      },
      {
        question: 'How do I get back to my vault later?',
        answer:
          'Go to loginscout.com, sign in with the same username and PIN or Google account, and unlock. Bookmark the one-word domain so search autocorrect does not send you elsewhere.'
      }
    ],
    related: [
      { href: '/account-storage', label: 'Account storage' },
      { href: '/gaming-password-manager', label: 'Gaming password manager' },
      { href: '/temporary-email', label: 'Permanent temp mail' },
      { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' }
    ]
  },
  'account-storage': {
    path: '/account-storage',
    kicker: 'Account storage',
    title: 'Account storage tool for gaming and service logins',
    metaTitle: 'Account storage tool — encrypted login library | LoginScout',
    description:
      'Store game and service accounts in one encrypted library: passwords, recovery notes, temp email, MFA, and burner numbers. LoginScout is an account storage tool, not a cloud folder of stolen logins.',
    lede:
      'An account storage tool should keep every login you actually use — not a spreadsheet, not screenshots, not five password apps. LoginScout is a private library built for that pile of gaming and service accounts.',
    primaryCta: 'Create a free vault',
    primaryHref: '/signup',
    secondaryCta: 'Gaming password manager',
    secondaryHref: '/gaming-password-manager',
    image: '/blog/organize-gaming-logins.jpg',
    ogImage: '/og/loginscout.jpg',
    benefits: [
      {
        title: 'One card per account',
        body: 'Platform, username, password, notes, links, and status stay together so you are not reconstructing the story from Discord DMs.'
      },
      {
        title: 'Encrypted on this device',
        body: 'Your vault is encrypted on your device with AES-256-GCM before it is saved to your account, so sync stores the encrypted vault, not a folder of plain passwords.'
      },
      {
        title: 'Storage plus signup tools',
        body: 'When a new site wants an email or SMS you do not want on your real identity, temp mail and burner numbers live in the same app as the saved login.'
      },
      {
        title: 'Search instead of folders',
        body: 'Find an account by game, email, or note. The library is flat on purpose — collectors already have enough nested folders in their heads.'
      }
    ],
    steps: [
      {
        title: 'Create a vault',
        body: 'Free vaults hold a small library. No card required to start. You can export a backup whenever you want.'
      },
      {
        title: 'Add the accounts you already have',
        body: 'Type them in, or import later if you keep a file. Save recovery context, not just the password field.'
      },
      {
        title: 'Use it when you need to sign in',
        body: 'Search, copy, and go. Keep 2FA backup codes in the card notes, and live codes in the 2FA tab.'
      }
    ],
    sections: [
      {
        heading: 'Account storage vs a generic password manager',
        paragraphs: [
          'Bitwarden and 1Password are excellent at websites and credit cards. Gaming libraries are messier: alts, launchers, linked emails, backup codes, and a throwaway inbox from last season. LoginScout is account storage shaped for that mess.',
          'People searching “account storage tool” usually want a single place that will still make sense in six months. That means notes and recovery next to credentials, not a password field living in one app and the 2FA seed in another.',
          'It is not a file locker for documents, and it is not a marketplace of accounts. You store logins you own.'
        ]
      },
      {
        heading: 'What belongs in the vault',
        paragraphs: [
          'Games, launchers, stores, social logins you use for those games, and the email or phone that still receives their codes. Leave banks and government IDs in a dedicated password manager if you already have one you trust for that.',
          'Start with the five accounts you actually forget. Upgrade when the library grows or when you need disposable mail and SMS for new signups.'
        ]
      }
    ],
    faqs: [
      {
        question: 'Is LoginScout an account storage tool?',
        answer:
          'Yes. It is a private library for logins, recovery notes, authenticator codes, and optional temp email or burner numbers — stored with on-device encryption.'
      },
      {
        question: 'Do you store other people’s accounts?',
        answer:
          'No. You add accounts you own. There is no inventory of Steam or Fortnite logins for sale.'
      },
      {
        question: 'Is this cloud storage for files?',
        answer:
          'No. It stores credentials and the context around them, not photos or documents. Encrypted sync is for the vault, not a Dropbox replacement.'
      },
      {
        question: 'Can I use it with a password manager I already have?',
        answer:
          'Yes. Many people keep banking in their existing manager and keep the gaming library here, where temp mail and SMS codes can sit on the same card.'
      }
    ],
    related: [
      { href: '/gaming-password-manager', label: 'Gaming password manager' },
      { href: '/account-generator', label: 'Account generator' },
      { href: '/what-is-loginscout', label: 'What is LoginScout?' },
      { href: '/how-to-make-a-gta-6-account', label: 'How to make a GTA 6 account' },
      { href: '/compare/loginscout-vs-proton-pass', label: 'LoginScout vs Proton Pass' },
      { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' },
      { href: '/compare/loginscout-vs-receive-sms', label: 'LoginScout vs public receive-SMS' }
    ]
  },
  'gaming-password-manager': {
    path: '/gaming-password-manager',
    kicker: 'Gaming logins',
    title: 'Gaming password manager for Steam, Epic, and the rest of the library',
    metaTitle: 'Gaming Password Manager for Steam, Epic & Roblox | LoginScout',
    description:
      'A gaming password manager for launcher logins, alts, MFA, and recovery notes. LoginScout keeps Steam, Epic, Roblox, and Discord accounts in one encrypted library.',
    lede:
      'A normal password manager treats every site the same. A gaming password manager has to remember alts, launchers, backup codes, and the inbox that still gets the Steam Guard email.',
    primaryCta: 'Create a free vault',
    primaryHref: '/signup',
    secondaryCta: 'Account storage',
    secondaryHref: '/account-storage',
    image: '/blog/organize-gaming-logins.jpg',
    ogImage: '/og/loginscout.jpg',
    benefits: [
      {
        title: 'Built around a game library',
        body: 'Tag platforms, search by title, and keep linked profiles on the same card so “which Discord is this alt?” has an answer.'
      },
      {
        title: 'MFA next to the account',
        body: 'Import authenticator secrets into the 2FA tab, so codes are in the same app as the password (saved on this device).'
      },
      {
        title: 'Temp mail for new launches',
        body: 'When a new game wants an email you will never read again, issue a disposable inbox and save it with the password.'
      },
      {
        title: 'Your accounts only',
        body: 'This is not a generator of farmed Steam inventories. You save logins you created or were given permission to use.'
      }
    ],
    steps: [
      {
        title: 'Start a vault',
        body: 'Free tier is enough to test with a handful of launchers. Export a backup before you switch PCs.'
      },
      {
        title: 'Add launchers first',
        body: 'Steam, Epic, Battle.net, Xbox, PlayStation, Roblox — whatever you actually open. Then add the games that have their own logins.'
      },
      {
        title: 'Attach recovery',
        body: 'Notes for backup codes, the email inbox, and MFA. That is what makes it a manager instead of a list of passwords you will still lose.'
      }
    ],
    sections: [
      {
        heading: 'Why gamers outgrow a notes app',
        paragraphs: [
          'A notes app does not encrypt well, does not generate passwords, and does not catch a verification SMS. A general password manager often has no place for “this alt uses a throwaway inbox from 2024.”',
          'LoginScout is a gaming-oriented library: accounts, context, optional disposable email, optional burner SMS, and authenticators. It still will not log you into Steam automatically — it keeps the details so you can.',
          'If you only need one Steam account and Gmail, you may not need this. If you keep losing alts every season, you do.'
        ],
        links: gameAccountHowTos
      },
      {
        heading: 'LoginScout vs 1Password or Bitwarden for games',
        paragraphs: [
          'Use those for money and identity if they already work for you. Use LoginScout when the library is mostly games and the missing pieces are temp mail, SMS codes, and recovery notes sitting on the same card.',
          'You can run both. Split by risk: banks in the manager you already audit, game alts in the vault built for them.'
        ]
      }
    ],
    faqs: [
      {
        question: 'Is LoginScout a gaming password manager?',
        answer:
          'Yes. It stores launcher and game logins with encryption, search, notes, and optional MFA, temp email, and burner numbers.'
      },
      {
        question: 'Does it auto-fill Steam?',
        answer:
          'No. It is a library you copy from, not a browser extension that types into the Steam client. That is intentional — the vault stays a place you open on purpose.'
      },
      {
        question: 'Can I store more than one account per game?',
        answer:
          'Yes. Each alt is its own card. Name them so search works — “Fortnite competitive” versus “Fortnite junk.”'
      },
      {
        question: 'Do you sell game accounts?',
        answer:
          'No. There is no marketplace. LoginScout only stores credentials you add.'
      }
    ],
    related: [
      { href: '/account-storage', label: 'Account storage' },
      { href: '/account-generator', label: 'Account generator' },
      { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' },
      { href: '/compare/loginscout-vs-bitwarden', label: 'LoginScout vs Bitwarden' },
      { href: '/compare/loginscout-vs-1password', label: 'LoginScout vs 1Password' },
      { href: '/compare/loginscout-vs-proton-pass', label: 'LoginScout vs Proton Pass' },
      { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' },
      { href: '/compare/loginscout-vs-receive-sms', label: 'LoginScout vs public receive-SMS' },
      ...gameAccountHowTos,
      { href: '/blog/organize-gaming-logins', label: 'Organize gaming logins' }
    ]
  },
  'how-to-make-a-fortnite-account': {
    path: '/how-to-make-a-fortnite-account',
    kicker: 'Fortnite account',
    title: 'How to make a Fortnite account on PC, PlayStation, Xbox, and Switch',
    metaTitle: 'How to make a Fortnite account | LoginScout',
    description:
      'Create a Fortnite account through Epic Games: official signup, age rules, console linking, and 2FA. Then store the login in LoginScout — not a farmed or bought account.',
    lede:
      'Fortnite does not have its own separate login. You create an Epic Games account, verify the email, then play on PC or link a console. LoginScout is for saving that login after — not for buying or generating Fortnite accounts.',
    primaryCta: 'Save the login in a vault',
    primaryHref: '/signup',
    secondaryCta: 'Gaming password manager',
    secondaryHref: '/gaming-password-manager',
    image: '/blog/organize-gaming-logins.jpg',
    ogImage: '/og/loginscout.jpg',
    benefitsHeading: 'Keep the Epic login after you sign up',
    howTo: {
      name: 'How to make a Fortnite account',
      description:
        'Create an Epic Games account on the official site or console, verify your email, enable 2FA, then save the login in a private vault.'
    },
    benefits: [
      {
        title: 'The password is only half the story',
        body: 'Epic email, display name, 2FA method, and which console is linked all belong on one library card so you are not reconstructing it from Discord.'
      },
      {
        title: 'Temp mail only if Epic accepts it',
        body: 'A disposable inbox can keep launch spam off Gmail, but Epic often rejects public temp-mail domains. Use a real inbox for the account you cannot afford to lose.'
      },
      {
        title: '2FA next to the account',
        body: 'Epic expects authenticator or email 2FA for many features. Store the secret or recovery codes in the same vault as the password.'
      },
      {
        title: 'Your account, created on Epic',
        body: 'LoginScout does not mint, farm, or sell Fortnite accounts. You sign up on Epic. We store the credentials you are allowed to use.'
      }
    ],
    steps: [
      {
        title: 'Open Epic’s official signup',
        body: 'Go to fortnite.com or epicgames.com and choose Create Account. Skip “free Fortnite account” shops and random generators — those are usually stolen, shared, or against Epic’s terms.'
      },
      {
        title: 'Enter email, display name, password, and date of birth',
        body: 'Use an inbox you can still open next year. Display name is not the same as your in-game cosmetics. Date of birth must match Epic’s age rules — typically 13+, with extra parental controls for teens in some regions.'
      },
      {
        title: 'Verify the email',
        body: 'Open the confirmation message from Epic and finish signup. If you used a disposable inbox, catch the code in LoginScout temp mail, then save that address on the same card as the password.'
      },
      {
        title: 'Turn on two-factor authentication',
        body: 'Epic recommends 2FA and requires it for some account actions. Prefer an authenticator app over SMS. Save backup codes in vault notes so a lost phone is not a lost island.'
      },
      {
        title: 'Download Fortnite or link a console',
        body: 'On PC, install through the Epic Games Store. On PlayStation, Xbox, or Nintendo Switch, start Fortnite with that platform account, then link it to the same Epic ID so progress follows you.'
      },
      {
        title: 'Save the login in LoginScout',
        body: 'Store platform, email, password, 2FA, and a note for which consoles are linked. That is how you still have the account next season instead of a screenshot in a camera roll.'
      }
    ],
    sections: [
      {
        heading: 'PC vs console: it is still one Epic account',
        paragraphs: [
          'On a computer, you create the Epic Games account first, install the Epic Games Launcher (or the Fortnite installer Epic currently offers), and sign in. On a console you usually boot Fortnite with PlayStation Network, Xbox, or a Nintendo account, then Epic asks you to create or link an Epic ID. Linking is what makes skins and Battle Pass progress show up on more than one device.',
          'Do not create a second Epic account just because you bought a new console. Link the one you already have. A duplicate ID is how people split their locker and then lose the password to the “old” one.',
          'If a parent is setting this up, use Epic’s official parental controls and cabined-account flow. LoginScout is not a kids’ signup tool and will not help anyone under the age Epic allows.'
        ],
        links: [
          { href: '/', label: 'LoginScout home' },
          { href: '/gaming-password-manager', label: 'Gaming password manager' },
          { href: '/how-to-make-a-gta-5-account', label: 'How to make a GTA 5 account' }
        ]
      },
      {
        heading: 'Age rules and what this page will not help you do',
        paragraphs: [
          'Fortnite is generally rated Teen. Epic’s account rules typically require you to be 13 or older. Younger players need a parent or guardian on the official Epic parental tools — not a fake birthday and not a bought account.',
          'Do not buy Fortnite accounts, share one Epic login across a group that does not own it, or use an “account generator” that dumps usernames and passwords. Those flows violate Epic’s terms, get the account recovered out from under you, and are not what LoginScout is for.',
          'Create the account on Epic. Keep it. If you only needed a throwaway signup for a limited event, you can still store that login — just do not expect Epic to bless disposable mail or a burner number on every form.'
        ]
      },
      {
        heading: 'Where LoginScout fits after you click Create Account',
        paragraphs: [
          'The hard part is rarely the five-minute signup. It is remembering the email, the 2FA device, and which console was linked when you reinstall in October. A gaming password manager is that memory.',
          'Premium vaults can issue a temporary email for signups you do not want on your real inbox, and a burner number if a form demands SMS. Epic is picky: many disposable domains never receive the verify message. If the account matters, use a real mailbox and keep recovery codes in the vault anyway.',
          'LoginScout will not log into Fortnite for you. It keeps the Epic identity next to your other launcher logins so “which email was this alt?” has an answer.'
        ],
        links: [
          { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
          { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
          { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' }
        ]
      }
    ],
    faqs: [
      {
        question: 'How do I make a Fortnite account?',
        answer:
          'Create an Epic Games account on fortnite.com or epicgames.com (or start Fortnite on a console and link Epic). Verify your email, enable 2FA, then download or launch the game. LoginScout stores the login; it does not create the Epic account for you.'
      },
      {
        question: 'Do I need a new Epic account for every console?',
        answer:
          'No. Use one Epic ID and link PlayStation, Xbox, or Nintendo to it. Extra Epic accounts split your locker and make recovery harder.'
      },
      {
        question: 'Can I use a temporary email for Fortnite?',
        answer:
          'Sometimes, if Epic accepts the domain. Public 10-minute inboxes are often blocked. If this is the account you actually play on, use a real inbox and save it in your vault. Temp mail is better for low-stakes signups you own.'
      },
      {
        question: 'Does LoginScout give out free Fortnite accounts?',
        answer:
          'No. There is no inventory of farmed or shared Epic logins. You create the account on Epic and store it here if you want the password, 2FA, and notes in one place.'
      },
      {
        question: 'How old do I have to be to make a Fortnite account?',
        answer:
          'Follow Epic’s current age gate — typically 13 or older, with parental controls for teens depending on region. Do not fake a birthday. Parents should use Epic’s official tools, not a third-party vault, to create a child’s account.'
      }
    ],
    related: howToRelated('/how-to-make-a-fortnite-account')
  },
  'how-to-make-a-gta-5-account': {
    path: '/how-to-make-a-gta-5-account',
    kicker: 'GTA V account',
    title: 'How to make a GTA 5 account (GTA V / Grand Theft Auto V)',
    metaTitle: 'How to make a GTA 5 account | GTA V / GTA five | LoginScout',
    description:
      'How to make a GTA 5 account for GTA Online: Rockstar Social Club signup, Steam/Epic/console linking, and age notes. Then store the login in LoginScout.',
    lede:
      '“GTA five,” GTA V, and GTA 5 are the same game: Grand Theft Auto V. GTA Online needs a Rockstar Games account (Social Club). You create that on Rockstar’s site or when the game first asks — LoginScout just keeps the login afterwards.',
    primaryCta: 'Save the login in a vault',
    primaryHref: '/signup',
    secondaryCta: 'Gaming password manager',
    secondaryHref: '/gaming-password-manager',
    image: '/blog/organize-gaming-logins.jpg',
    ogImage: '/og/loginscout.jpg',
    benefitsHeading: 'Keep the Rockstar login after you sign up',
    howTo: {
      name: 'How to make a GTA 5 account',
      description:
        'Create a Rockstar Games Social Club account, verify email, link Steam, Epic, or a console, then save the login in a private vault.'
    },
    benefits: [
      {
        title: 'Social Club is the account that matters',
        body: 'Steam, Epic, PlayStation, and Xbox are how you bought the disc or download. Rockstar Social Club is what GTA Online actually signs into.'
      },
      {
        title: 'Email and 2FA live with the password',
        body: 'Rockstar will email verification and, later, security prompts. Put that inbox, the password, and any authenticator secret on one vault card.'
      },
      {
        title: 'Burner numbers are optional, not magic',
        body: 'If a form asks for SMS, a Premium burner line can catch one code. Do not count on a disposable number for years of Rockstar recovery.'
      },
      {
        title: 'Not a GTA account shop',
        body: 'LoginScout does not sell modded, rank-boosted, or shared GTA Online characters. You create the Rockstar account. We store it.'
      }
    ],
    steps: [
      {
        title: 'Decide PC or console',
        body: 'On PC you need the game from Steam, Epic, or the Rockstar Games Launcher, plus a Rockstar account. On PlayStation or Xbox you sign in with that console account, then create or link Social Club when GTA Online asks.'
      },
      {
        title: 'Create a Rockstar Games account',
        body: 'Open the official Social Club signup on rockstargames.com (or the in-game prompt). Choose a username, email, and password. This is the GTA 5 / GTA V account people mean when they search “how to make an account on GTA five.”'
      },
      {
        title: 'Enter a date of birth that is actually yours',
        body: 'Grand Theft Auto V is Mature / 18+ in most ratings. Rockstar will gate the account by age. Do not fake it, and do not use this page to get a child into GTA Online.'
      },
      {
        title: 'Verify the email and enable extra security',
        body: 'Confirm the Rockstar message. Turn on whatever 2FA Rockstar currently offers. Save backup codes in LoginScout notes so a lost phone is not a lost character.'
      },
      {
        title: 'Link the store or console to Social Club',
        body: 'Launch GTA V, sign into Rockstar, and connect Steam, Epic, or your console ID if the game asks. Linking is how GTA Online progress stays on that one Social Club profile.'
      },
      {
        title: 'Store the login in LoginScout',
        body: 'Save Rockstar email, username, password, linked Steam/Epic/console, and recovery notes. Temp mail is only worth it if Rockstar accepts the domain — the character you care about should sit on a real inbox.'
      }
    ],
    sections: [
      {
        heading: 'GTA 5, GTA V, and “GTA five” are the same signup',
        paragraphs: [
          'Search engines treat GTA 5, GTA V, GTA five, and Grand Theft Auto V as the same title. Story mode on a disc can run with just the platform account. GTA Online — the reason most people want “an account” — requires Rockstar Social Club.',
          'GTA 6 (Grand Theft Auto VI) is a different game with its own store pages. A GTA 5 Social Club / Rockstar Games login is still the identity to keep — see how to make a GTA 6 account if that is what you meant. Do not buy a random “GTA account” listing and expect it to work here.',
          'If you already have Social Club from Red Dead or another Rockstar title, use that same login. A second Rockstar ID is how progress gets stranded.'
        ],
        links: [
          { href: '/', label: 'LoginScout home' },
          { href: '/gaming-password-manager', label: 'Gaming password manager' },
          { href: '/how-to-make-a-gta-6-account', label: 'How to make a GTA 6 account' }
        ]
      },
      {
        heading: 'Steam, Epic, and console quirks',
        paragraphs: [
          'Bought on Steam: install through Steam, launch GTA V, create or sign into Social Club, and link the Steam user to Rockstar. Bought on Epic: same idea with an Epic ID plus Social Club. Bought from Rockstar: the launcher and Social Club are already the same family.',
          'On PlayStation and Xbox, the first GTA Online session walks you through Social Club. Use an email you control. If you skip verification, you will fight that later when Rockstar locks a suspicious login.',
          'Rockstar accounts can be picky about disposable email. A public temp-mail dump is a bad recovery story. If you still want a throwaway inbox for a test character you own, generate it in LoginScout and save it on the card — and have a backup plan if the verify message never arrives.'
        ]
      },
      {
        heading: 'What not to do — and where the vault helps',
        paragraphs: [
          'Do not buy GTA Online accounts, share one Social Club login with strangers, or use a “generator” of ranked characters. Those accounts get recovered, banned, or stolen again. LoginScout will not help you farm or resell them.',
          'Do use a private library for the Rockstar login you created, the Steam or console it is tied to, and the 2FA that keeps a mod menu from walking off with your character. That is account storage, not an account shop.',
          'If you keep several Rockstar-linked games, one vault card per Social Club identity is enough — plus a note for which PC store owns GTA V.'
        ],
        links: [
          { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
          { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
          { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' }
        ]
      }
    ],
    faqs: [
      {
        question: 'How do I make an account on GTA 5 / GTA five?',
        answer:
          'Create a Rockstar Games Social Club account on the official site or when GTA Online first launches. Verify email, then link Steam, Epic, PlayStation, or Xbox. LoginScout stores that login; it does not create Rockstar accounts or sell GTA characters.'
      },
      {
        question: 'Is a GTA V account different from a Steam account?',
        answer:
          'Yes. Steam (or Epic, or your console) is the storefront. Social Club is the Rockstar identity GTA Online uses. You usually need both on PC, and you should link them rather than making two Rockstar IDs.'
      },
      {
        question: 'Can I play GTA V story mode without Social Club?',
        answer:
          'On some platforms, story mode can start with just the store or console account. GTA Online still wants Social Club. If you care about Online progress, create and verify the Rockstar account up front.'
      },
      {
        question: 'Does LoginScout sell GTA 5 accounts?',
        answer:
          'No. No modded money, no boosted ranks, no shared logins. You sign up at Rockstar and optionally keep the credentials in the vault.'
      },
      {
        question: 'How old do I have to be for a GTA 5 account?',
        answer:
          'GTA V is rated Mature (17+) / 18+ depending on the region. Follow Rockstar’s age gate. This page is not a workaround for a younger player.'
      }
    ],
    related: howToRelated('/how-to-make-a-gta-5-account')
  },
  'how-to-make-an-ark-survival-evolved-account': {
    path: '/how-to-make-an-ark-survival-evolved-account',
    kicker: 'ARK Survival Evolved',
    title: 'How to make an ARK Survival Evolved account',
    metaTitle: 'How to make an ARK Survival Evolved account | LoginScout',
    description:
      'How to make an ARK Survival Evolved account: Steam, Epic, or console signup, Evolved vs Ascended, then store the login in LoginScout. Official platform account — not a sold tribe login.',
    lede:
      'ARK: Survival Evolved does not ship a separate “ARK username” the way Fortnite uses Epic. You create a Steam, Epic, Xbox, PlayStation, or Nintendo account, install Evolved, then join a server. LoginScout is for keeping that platform login — not for buying tribes.',
    primaryCta: 'Save the login in a vault',
    primaryHref: '/signup',
    secondaryCta: 'Gaming password manager',
    secondaryHref: '/gaming-password-manager',
    image: '/blog/organize-gaming-logins.jpg',
    ogImage: '/og/loginscout.jpg',
    benefitsHeading: 'Keep the platform login after you install ARK',
    howTo: {
      name: 'How to make an ARK Survival Evolved account',
      description:
        'Create a Steam, Epic, or console account, install ARK: Survival Evolved, join a server, then save the login and server notes in a private vault.'
    },
    benefits: [
      {
        title: 'The account is Steam (or Epic, or a console)',
        body: 'Wildcard does not hand you a unique Evolved ID at signup. Lose the store login and you lose the game library, cloud saves where they exist, and server access that was tied to that ID.'
      },
      {
        title: 'Server passwords are not the game account',
        body: 'Unofficial servers often have a join password, Discord whitelist, or cluster rules. Put those notes on the same vault card as Steam so the tribe is still findable.'
      },
      {
        title: 'Temp mail for the store, not for a sold dino',
        body: 'If you are creating a Steam or Epic ID you do not want on your real inbox, a disposable address can receive the verify message. Do not use that as an excuse to trade accounts.'
      },
      {
        title: 'Not an ARK account market',
        body: 'LoginScout does not generate, buy, or sell Evolved or Ascended accounts, bred dinos, or official-server tribes. You play on an account you created.'
      }
    ],
    steps: [
      {
        title: 'Pick the platform you will actually play on',
        body: 'Most PC players use Steam. Evolved also exists on Epic and on consoles. Cross-play and server lists differ by platform — create the account where your friends already are.'
      },
      {
        title: 'Create the store or console account',
        body: 'On PC, register at Steam or Epic with an email, password, and date of birth that meets that store’s rules (typically 13+). On console, use Xbox, PlayStation, or Nintendo. That identity is your ARK Survival Evolved account.'
      },
      {
        title: 'Verify email and lock down the login',
        body: 'Confirm the store email. Turn on Steam Guard, Epic 2FA, or console two-step verification. Save backup codes in LoginScout so a lost phone is not a wiped tribe.'
      },
      {
        title: 'Install ARK: Survival Evolved — not the wrong ARK',
        body: 'Buy or install Survival Evolved (the original). ARK: Survival Ascended is the Unreal 5 remake with its own purchase and servers. Mods, maps, and unofficial lists do not carry over just because the logo looks similar.'
      },
      {
        title: 'Launch, create a survivor, join a server',
        body: 'Your in-game character is not a second website account. Official, official-player, and unofficial servers each have rules. Copy any server password or whitelist note into the vault card for this login.'
      },
      {
        title: 'Save the login in LoginScout',
        body: 'Store Steam/Epic/console email, password, 2FA, and which ARK you installed. Add a line for the cluster name if you play unofficial. Optional temp mail or a burner number only help if the store still accepts them.'
      }
    ],
    sections: [
      {
        heading: 'There is no separate Wildcard “Evolved login”',
        paragraphs: [
          'People search “how to make an account on ark survival evolved” because every other live game trained them to expect a studio website signup. For Evolved, Studio Wildcard ships the game through Steam, Epic, and consoles. You make that platform account, then ARK uses it.',
          'A survivor slot, a tribe name, and a Nitrado or unofficial server password are extra pieces — not a replacement for Steam Guard. If someone is selling you an “ARK account,” they are selling a platform login they probably do not own.',
          'Survival of the Fittest and mobile spin-offs are different products with different stores. This page is the original ARK: Survival Evolved.'
        ],
        links: [
          { href: '/', label: 'LoginScout home' },
          { href: '/gaming-password-manager', label: 'Gaming password manager' },
          { href: '/how-to-make-a-fortnite-account', label: 'How to make a Fortnite account' }
        ]
      },
      {
        heading: 'Evolved vs Ascended, and age notes',
        paragraphs: [
          'ARK: Survival Evolved is the 2017 (and earlier Early Access) game with the huge workshop mod scene. ARK: Survival Ascended is the newer remake. An Evolved account on Steam does not unlock Ascended. Install the title your server list actually runs.',
          'ARK is generally rated Teen. Steam, Epic, and consoles still enforce their own age gates. Do not fake a birthday, and do not use a burner identity to put a child on an M-rated unofficial server.',
          'Unofficial servers can add their own Discord verification. That is still not an excuse to share Steam logins. Share an invite link, not the password.'
        ]
      },
      {
        heading: 'After you can click Join Server',
        paragraphs: [
          'The login you will forget in six months is the Steam email plus whichever 2FA device you used plus the unofficial cluster password someone dropped in Discord. That is why a gaming password manager exists.',
          'LoginScout can sit next to that: encrypted account storage, optional temporary email for a new Steam ID you own, optional burner SMS if the store demands a phone. It will not generate ARK accounts or restore a banned official survivor.',
          'If you play both Evolved and Ascended, two cards (or one card with a clear note) beat a single untitled “ark” row.'
        ],
        links: [
          { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
          { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
          { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' }
        ]
      }
    ],
    faqs: [
      {
        question: 'How do I make an ARK Survival Evolved account?',
        answer:
          'Create a Steam, Epic, or console account, verify the email, enable that platform’s 2FA, then install ARK: Survival Evolved and join a server. There is no separate Wildcard website login for Evolved. LoginScout stores the platform credentials you created.'
      },
      {
        question: 'Is ARK Survival Evolved the same as ARK Survival Ascended?',
        answer:
          'No. Evolved is the original game; Ascended is the remake with its own purchase and servers. Make sure you install the one your friends or server actually run.'
      },
      {
        question: 'Do I need a new account for every unofficial server?',
        answer:
          'No. You use the same Steam/Epic/console ID. Servers may ask for a join password or Discord whitelist — save those in notes, do not create a second store account for each cluster.'
      },
      {
        question: 'Can I use a temporary email for Steam or Epic?',
        answer:
          'Only if that store accepts the domain. Steam Guard and Epic recovery are painful on a public 10-minute inbox. If you still want a throwaway address for an alt you own, generate it in LoginScout and keep the password on the same card.'
      },
      {
        question: 'Does LoginScout sell ARK accounts or dinos?',
        answer:
          'No. No official-server tribes, no bred dinos, no shared Steam logins. You create the platform account and optionally store it here.'
      }
    ],
    related: howToRelated('/how-to-make-an-ark-survival-evolved-account')
  },
  'how-to-make-a-gta-6-account': {
    path: '/how-to-make-a-gta-6-account',
    kicker: 'GTA 6 / GTA VI',
    title: 'How to make a GTA 6 account — Rockstar login, then store it',
    metaTitle: 'How to make a GTA 6 account and store the Rockstar login | LoginScout',
    description:
      'Make a GTA 6 / GTA VI account on Rockstar’s site, link PlayStation or Xbox, then save email, 2FA, and console notes in LoginScout. Not a sold or generated character.',
    lede:
      'There is no separate “GTA 6 username” shop. GTA 6, GTA VI, and Grand Theft Auto VI are the same game. The account you can create today is a Rockstar Games login (the Social Club family from GTA 5) plus the PlayStation or Xbox profile you will play on. LoginScout stores that login. It does not create Rockstar accounts, pre-load VI characters, or sell listings.',
    primaryCta: 'Save the Rockstar login in a vault',
    primaryHref: '/signup',
    secondaryCta: 'Gaming password manager',
    secondaryHref: '/gaming-password-manager',
    image: '/blog/organize-gaming-logins.jpg',
    ogImage: '/og/loginscout.jpg',
    benefitsHeading: 'Why store the Rockstar login before launch',
    howTo: {
      name: 'How to make a GTA 6 account and save it in LoginScout',
      description:
        'Create or reuse a Rockstar Games account, verify email, enable 2-step verification, link PlayStation or Xbox, then store the login, console, and backup codes in a private vault before Grand Theft Auto VI launches.'
    },
    benefits: [
      {
        title: 'Rockstar is the identity GTA 6 will ask for',
        body: 'The storefront account (PlayStation or Xbox) is how you buy and launch the game. Online features still sit on a Rockstar Games ID — the same family of login GTA 5 called Social Club. Two identities, one vault card that names both.'
      },
      {
        title: 'Launch day is a bad time to reset email',
        body: 'Between now and November 19, 2026 people lose the Rockstar nickname, the inbox that got the verify code, and the authenticator on a retired phone. The vault’s job is that card, not a new character creator.'
      },
      {
        title: 'Reuse GTA 5 Social Club if you already have it',
        body: 'An existing Rockstar login is the one to keep. A second Rockstar ID is how GTA Online progress, purchases, and (later) VI links get stranded.'
      },
      {
        title: 'Not a GTA 6 account shop',
        body: 'LoginScout does not pre-sell, generate, or share GTA VI characters. You create the Rockstar account on Rockstar’s site. We store the password and 2FA on a library card you own.'
      }
    ],
    steps: [
      {
        title: 'Use rockstargames.com — not a listing site',
        body: 'Open the official Rockstar Games site and sign in or join. Ignore Discord DMs, “GTA 6 generator” pages, and pre-made character shops. Those listings are GTA 5 logins, stolen Social Club accounts, or fiction.'
      },
      {
        title: 'Create a Rockstar Games account (or use the one you have)',
        body: 'Enter your real date of birth, an email you will still have in 2027, a password, and a nickname, then verify the email code. This is the GTA 6 / GTA VI account people mean. If you already have Social Club from GTA 5 or Red Dead, sign into that instead of making a new one.'
      },
      {
        title: 'Link PlayStation or Xbox',
        body: 'In Rockstar account settings, connect the console ID you will actually play on. GTA VI is console-only at launch. Linking now beats scrambling on November 19, 2026 while the store and Rockstar both want a code.'
      },
      {
        title: 'Turn on 2-step verification and save backup codes',
        body: 'Use Rockstar’s authenticator / 2-step options. Copy backup codes into LoginScout notes. A stolen Rockstar login is how GTA Online characters disappear — the same recovery mess will apply to VI.'
      },
      {
        title: 'Pre-order only from official stores if you want the game',
        body: 'PlayStation Store, Microsoft Store, and the Rockstar Games Store are the official channels Rockstar announced. A vault cannot replace a real purchase, and it will not unlock a PC copy that does not exist at launch.'
      },
      {
        title: 'Store the login in LoginScout',
        body: 'Save Rockstar email, nickname, password, which console is linked, and 2FA notes on one card. Skip a LoginScout-issued temp mailbox for this identity — Free still stores the recovery email you type. Use a real inbox for the account you will play for years.'
      }
    ],
    checklistHeading: 'Launch-day vault checklist (you can do this on Free)',
    checklistIntro:
      'GTA 6 is not playable yet. This checklist is only for the Rockstar login and console link you can set up now, then find again on November 19, 2026. It does not create an in-game character.',
    checklist: [
      {
        title: 'Confirm the Rockstar Games login you will actually use',
        body: 'Sign in at rockstargames.com. If GTA 5 / GTA Online already works on this ID, stop — do not open a second Rockstar account “for VI.”'
      },
      {
        title: 'Use an email you will still control in 2027',
        body: 'School inboxes, shared family Gmail, and 10-minute mail are how people lose Social Club. Type that address onto the LoginScout card even on Free. A LoginScout-issued disposable inbox is Premium and is the wrong tool for this title.'
      },
      {
        title: 'Turn on Rockstar 2-step and file the backup codes',
        body: 'Paste backup codes into notes on the same card as the password. If you import a TOTP secret into LoginScout MFA, verify a code against Rockstar before you delete the old authenticator app.'
      },
      {
        title: 'Name the PlayStation or Xbox profile on the card',
        body: 'Write which console user is linked. Households with two Xbox profiles are how the “wrong” GTA 6 install lands on launch night.'
      },
      {
        title: 'Record the storefront you will buy from',
        body: 'PlayStation Store, Microsoft Store, or Rockstar Games Store — not a Discord listing. A note today is cheaper than arguing with a receipt in November.'
      },
      {
        title: 'Do not buy a “GTA 6 account” or Steam listing',
        body: 'There is no PC edition at launch. Shared, boosted, or generated Rockstar logins get recovered. LoginScout will not help you farm or resell them.'
      }
    ],
    planSplitHeading: 'Free vs Premium for this Rockstar card',
    planSplit: [
      {
        title: 'Free',
        body: 'Five library cards with notes, authenticator codes, and the recovery email you type. Enough to hold one Rockstar identity plus the console it is tied to. No LoginScout-issued temp inbox on Free — and you should not want one for GTA 6 anyway.'
      },
      {
        title: 'Premium',
        body: 'More cards, a private temp mailbox, and burner SMS. Use those tools for low-stakes launchers you own. Keep the GTA 6 Rockstar ID on a real inbox even after you upgrade.'
      }
    ],
    sections: [
      {
        heading: 'GTA 6 is not out yet — the Rockstar account still is',
        paragraphs: [
          'Grand Theft Auto VI launches November 19, 2026 on PS5 and Xbox Series X|S. You cannot make a GTA 6 character in-game until then. You can make (or reuse) the Rockstar Games account today, link a console, and stop losing that password between now and launch.',
          'When the game ships, in-game prompts may still ask you to sign into Rockstar. That is linking, not a second website signup. If the email on that Rockstar ID is gone, launch night becomes a recovery ticket instead of a download.',
          'This page exists because people search “how to make a GTA 6 account” the same way they search GTA 5: they want the official Rockstar flow, then a place to keep the login. LoginScout is only the second half.'
        ],
        links: [
          { href: '/how-to-make-a-gta-5-account', label: 'How to make a GTA 5 account' },
          { href: '/gaming-password-manager', label: 'Gaming password manager' },
          { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' }
        ]
      },
      {
        heading: 'GTA 5 Social Club vs GTA 6 — same family, different game',
        paragraphs: [
          'GTA 5 (GTA V / GTA five) already requires a Rockstar Social Club login for GTA Online. GTA 6 is a different game with its own store pages and a later launch. It is still the same Rockstar identity family. Do not create a second Rockstar account because a listing titled “GTA 6 ready” told you to.',
          'Story-mode discs and console profiles are not a replacement for Rockstar if online features need that ID. Keep one Rockstar login, one console link, and one vault card that says which is which.',
          'If you only needed GTA 5, use the GTA 5 how-to. If you are preparing for VI, stay on this page and treat the vault card as launch insurance, not as a way to play early.'
        ],
        links: [
          { href: '/how-to-make-a-gta-5-account', label: 'GTA 5 / Social Club signup' },
          { href: '/account-storage', label: 'Account storage' }
        ]
      },
      {
        heading: 'What belongs on the LoginScout card',
        paragraphs: [
          'Put the Rockstar email, nickname, password, linked PlayStation or Xbox profile, 2-step backup codes, and a one-line note for which storefront holds the purchase. That is the context a notes app scatters across screenshots.',
          'Leave banks and the Microsoft/PlayStation billing login in the password manager you already trust for money if you have one. LoginScout is the gaming library: launcher identity plus recovery, not a replacement for console storefront billing.',
          'Temporary email and burner SMS stay useful for throwaway launchers you own. They are a weak recovery story for the Rockstar ID you will use on launch night. Premium can still issue those tools for other cards in the same vault.'
        ],
        links: [
          { href: '/authenticator', label: 'Authenticator codes in LoginScout' },
          { href: '/guides/temp-email-for-game-signups', label: 'When temp email is (and is not) a fit' },
          { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' }
        ]
      },
      {
        heading: 'Age, platforms, and what not to buy',
        paragraphs: [
          'GTA VI will be Mature / 18+ in line with the series. Follow Rockstar’s age gate. This page is not a workaround for a younger player.',
          'There is no PC edition at launch. “GTA 6 Steam account” listings are scams or GTA 5 logins with a new label. A vault will not turn a fake Steam user into a PS5 install.',
          'Do not buy boosted, modded, or shared Rockstar accounts. Those get recovered or banned. LoginScout will not help you farm or resell them — only store credentials for accounts you created.'
        ]
      }
    ],
    faqs: [
      {
        question: 'How do I make a GTA 6 / GTA VI account?',
        answer:
          'Create a Rockstar Games account on rockstargames.com (or use your existing Social Club login from GTA 5), verify email, enable 2-step verification, and link PlayStation or Xbox. LoginScout stores that login; it does not create Rockstar accounts or sell GTA 6 characters.'
      },
      {
        question: 'Is GTA 6 out yet?',
        answer:
          'Grand Theft Auto VI launches November 19, 2026 on PlayStation 5 and Xbox Series X|S. You can create the Rockstar account now. You cannot play the full game or make an in-game character until that date.'
      },
      {
        question: 'Can I play GTA 6 on PC at launch?',
        answer:
          'No. Rockstar announced console launch only. A PC date has not been given with the November 19, 2026 release. Do not buy a PC “GTA 6 account.”'
      },
      {
        question: 'Do I need a new account if I already have GTA 5?',
        answer:
          'Usually no. Use the same Rockstar Games / Social Club login and link the console you will play VI on. A second Rockstar ID is how progress gets stranded.'
      },
      {
        question: 'Should I use temporary email for a GTA 6 Rockstar login?',
        answer:
          'No. Use a real inbox you will still have after launch. Free LoginScout still stores whichever recovery email you type on the card. A LoginScout-issued disposable inbox is Premium and is meant for low-stakes signups, not the identity you will play VI on.'
      },
      {
        question: 'What should I save in LoginScout for GTA 6?',
        answer:
          'Rockstar email, nickname, password, which PlayStation or Xbox profile is linked, 2-step backup codes, and the storefront you will buy from. That is a library card, not a generated character.'
      },
      {
        question: 'Does LoginScout sell GTA 6 accounts?',
        answer:
          'No. No pre-made characters, no shared logins, no generators. You sign up at Rockstar and optionally keep the credentials in the vault.'
      }
    ],
    related: howToRelated('/how-to-make-a-gta-6-account')
  },
  'how-to-make-a-minecraft-account': {
    path: '/how-to-make-a-minecraft-account',
    kicker: 'Minecraft account',
    title: 'How to make a Minecraft account (Java and Bedrock)',
    metaTitle: 'How to make a Minecraft account | Microsoft / Java | LoginScout',
    description:
      'How to make a Minecraft account: Microsoft signup for Java and Bedrock, age notes, then store the login in LoginScout. Official Mojang/Microsoft account — not a sold or cracked login.',
    lede:
      'Minecraft no longer uses a separate Mojang website password for new players. You create a Microsoft account, buy or claim the edition you need (Java, Bedrock, or both), then launch the game. LoginScout is for saving that Microsoft login — not for cracked launchers or bought Minecraft accounts.',
    primaryCta: 'Save the login in a vault',
    primaryHref: '/signup',
    secondaryCta: 'Gaming password manager',
    secondaryHref: '/gaming-password-manager',
    image: '/blog/organize-gaming-logins.jpg',
    ogImage: '/og/loginscout.jpg',
    benefitsHeading: 'Keep the Microsoft login after you sign up',
    howTo: {
      name: 'How to make a Minecraft account',
      description:
        'Create a Microsoft account, verify email, get Java or Bedrock Minecraft, then save the login in a private vault.'
    },
    benefits: [
      {
        title: 'Microsoft is the account',
        body: 'Java Edition, Bedrock on PC, Xbox, and most mobile/console editions sign in with a Microsoft / Xbox network identity. Lose that login and you lose Realms, Marketplace, and the library.'
      },
      {
        title: 'Java and Bedrock are licenses, not two websites',
        body: 'You do not make a “Java account” and a “Bedrock account” as two emails unless you want two Microsoft IDs. One Microsoft account can own both editions if you buy them that way.'
      },
      {
        title: 'Kids need a family setup, not a fake birthday',
        body: 'Microsoft Family Safety and Minecraft’s age tools exist for a reason. Do not use this page to invent an adult account for a child.'
      },
      {
        title: 'Not a Minecraft account shop',
        body: 'LoginScout does not sell ranks, Hypixel stats, Realms, or cracked logins. You create the Microsoft account. We store it.'
      }
    ],
    steps: [
      {
        title: 'Create a Microsoft account',
        body: 'Go to account.microsoft.com or the official Minecraft / Xbox sign-in and choose Create account. Use an email you control, a strong password, and a date of birth that is actually yours (Microsoft typically requires 13+ for a standard account).'
      },
      {
        title: 'Verify the email and add extra security',
        body: 'Confirm the Microsoft message. Turn on two-step verification. Save backup codes in LoginScout so a lost phone is not a locked Minecraft library.'
      },
      {
        title: 'Get Minecraft from Microsoft — not a random launcher',
        body: 'Use minecraft.net or the Microsoft Store / Xbox for Bedrock, and the official Minecraft Launcher for Java. Cracked clients and “free Minecraft account” lists are stolen or malware.'
      },
      {
        title: 'Pick Java, Bedrock, or both',
        body: 'Java is the PC edition with most community servers and mods. Bedrock is consoles, mobile, Windows Bedrock, and Realms cross-play with those. Buy the edition your friends actually play.'
      },
      {
        title: 'Set a gamertag / Java username',
        body: 'Xbox gamertag is the Bedrock name. Java profile name is set in the launcher after Microsoft sign-in. Put both on the vault card if you use both editions.'
      },
      {
        title: 'Store the login in LoginScout',
        body: 'Save Microsoft email, password, 2FA, gamertag, and which edition you own. Temp mail is a weak recovery story for a game you will still play in five years — use it only for a throwaway Microsoft ID you own, if Microsoft even accepts the domain.'
      }
    ],
    sections: [
      {
        heading: 'There is no new “Mojang account” for most players',
        paragraphs: [
          'Older players migrated Mojang logins to Microsoft. New signups start as Microsoft accounts. If someone is selling a “Mojang Minecraft account,” treat it as a stolen or unmigrated login.',
          'Education Edition, Minecraft Earth leftovers, and China-edition clients are different products. This page is Java and Bedrock on Microsoft’s consumer stores.',
          'Server passwords (Hypixel is free; others may whitelist) are notes — not a second Minecraft website account.'
        ],
        links: [
          { href: '/', label: 'LoginScout home' },
          { href: '/gaming-password-manager', label: 'Gaming password manager' }
        ]
      },
      {
        heading: 'Age, family accounts, and what not to do',
        paragraphs: [
          'Follow Microsoft’s age gate. Under-13 accounts belong in a Microsoft family with a parent, not a burner email on an adult profile.',
          'Do not buy Minecraft accounts, share one Microsoft login with a whole Discord, or use cracked launchers. Those get locked, and they are how vaults get stuffed with credentials you do not own.',
          'LoginScout will not generate Microsoft accounts or restore a banned Hypixel profile. It keeps the login you created.'
        ]
      },
      {
        heading: 'After you can click Play',
        paragraphs: [
          'The details you will lose later are the Microsoft email, the Xbox gamertag, whether Java is on this PC, and the authenticator device. That belongs on one library card.',
          'Optional disposable email or a burner number only help if you are creating a Microsoft ID you own and the form still accepts them. The account you actually play on should use a real inbox.'
        ],
        links: [
          { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
          { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
          { href: '/account-storage', label: 'Account storage' }
        ]
      }
    ],
    faqs: [
      {
        question: 'How do I make a Minecraft account?',
        answer:
          'Create a Microsoft account, verify email, enable two-step verification, then buy or install Java and/or Bedrock from official Microsoft / Minecraft stores. LoginScout stores that login; it does not sell or generate Minecraft accounts.'
      },
      {
        question: 'Do I need different accounts for Java and Bedrock?',
        answer:
          'No. One Microsoft account can own both licenses. You still choose which edition to launch. Two Microsoft IDs only make sense if you truly want two separate libraries.'
      },
      {
        question: 'Can I still make a Mojang account?',
        answer:
          'New players should not expect a standalone Mojang password. Microsoft sign-in is the current path. Migrate any leftover Mojang login through Mojang/Microsoft’s official tools, not a third-party vault.'
      },
      {
        question: 'Can I use a temporary email?',
        answer:
          'Only if Microsoft accepts the domain. Account recovery on a public 10-minute inbox is how people lose Realms. If this is the account you play on, use a real inbox and save it in the vault.'
      },
      {
        question: 'Does LoginScout give out free Minecraft accounts?',
        answer:
          'No. No cracked logins, no Hypixel ranks, no shared Microsoft IDs. You create the account at Microsoft and optionally store it here.'
      }
    ],
    related: howToRelated('/how-to-make-a-minecraft-account')
  },
  'how-to-make-a-roblox-account': {
    path: '/how-to-make-a-roblox-account',
    kicker: 'Roblox account',
    title: 'How to make a Roblox account on PC, phone, and console',
    metaTitle: 'How to make a Roblox account | LoginScout',
    description:
      'How to make a Roblox account: official roblox.com signup, parent email for under 13, 2-step verification, then store the login in LoginScout — not a bought or botted account.',
    lede:
      'Roblox accounts are created on Roblox’s own site or app — username, password, birthday, then email verification. LoginScout is for saving that login after. It does not generate Roblox users, sell limiteds, or bypass parental controls.',
    primaryCta: 'Save the login in a vault',
    primaryHref: '/signup',
    secondaryCta: 'Gaming password manager',
    secondaryHref: '/gaming-password-manager',
    image: '/blog/organize-gaming-logins.jpg',
    ogImage: '/og/loginscout.jpg',
    benefitsHeading: 'Keep the Roblox login after you sign up',
    howTo: {
      name: 'How to make a Roblox account',
      description:
        'Create a Roblox account on the official site or app, verify email, enable 2-step verification, then save the login in a private vault.'
    },
    benefits: [
      {
        title: 'Roblox.com is the signup',
        body: 'There is no third-party “Roblox ID factory.” Phone, PC, Xbox, PlayStation, and Meta Quest all sign into the same Roblox account once you create it.'
      },
      {
        title: 'Email and 2-step live with the password',
        body: 'Roblox will email verification and later security prompts. Put that inbox, the password, and authenticator backup codes on one vault card.'
      },
      {
        title: 'Under 13 is a parent’s job',
        body: 'Roblox requires a parent email for younger players and has parental controls. Do not fake a birthday. LoginScout is not a way around that.'
      },
      {
        title: 'Not a Roblox account shop',
        body: 'LoginScout does not sell limiteds, Robux, botted users, or aged accounts. You create the account on Roblox. We store it.'
      }
    ],
    steps: [
      {
        title: 'Open the official Roblox signup',
        body: 'Use roblox.com or the official Roblox app from a real app store. Skip “free Roblox account” lists and generator sites — those are stolen or phishing.'
      },
      {
        title: 'Choose a username, password, and birthday',
        body: 'The birthday controls chat and parental settings. Use the player’s real age. Usernames that are already taken need a different one — Roblox will say so.'
      },
      {
        title: 'Add an email you control',
        body: '13+ accounts verify with the player’s email. Under-13 accounts use a parent email. Confirm the message Roblox sends or the account stays weakly recovered.'
      },
      {
        title: 'Turn on 2-step verification',
        body: 'In Roblox settings, enable 2-step verification. Save backup codes in LoginScout. A stolen cookie or password is how inventories disappear.'
      },
      {
        title: 'Link a console later if you need to',
        body: 'Xbox, PlayStation, and other platforms sign into the same Roblox user. Link from the device; do not make a second Roblox account “for Xbox.”'
      },
      {
        title: 'Store the login in LoginScout',
        body: 'Save username, password, email, 2-step method, and which devices are linked. Temp mail is often blocked and is a bad recovery story for an account with Robux. Use a real inbox for the account you keep.'
      }
    ],
    sections: [
      {
        heading: 'One Roblox user, many devices',
        paragraphs: [
          'People search “how to make an account on Roblox” because the app, website, and consoles all look like different products. They are not. Create once on Roblox, then sign in everywhere.',
          'A second account is only useful if you truly want a separate identity you own. Sharing one login with friends is how the account gets locked.',
          'Robux, subscriptions, and limiteds sit on that one user. Roblox Plus replaced Premium for new sign-ups in April 2026, though older Premium memberships still run. A vault card should note which one is billing, so you do not “lose” a paid account.'
        ],
        links: [
          { href: '/', label: 'LoginScout home' },
          { href: '/gaming-password-manager', label: 'Gaming password manager' }
        ]
      },
      {
        heading: 'Parents, age gates, and scams',
        paragraphs: [
          'If the player is under 13, the parent completes email and should use Roblox parental controls — not a third-party password app as a substitute for those tools.',
          'Never send a password, cookie, or backup code to someone who promised free Robux. LoginScout will not ask you to paste a .ROBLOSECURITY cookie.',
          'Bought “aged accounts” get recovered by the original email. Do not store credentials you do not own.'
        ]
      },
      {
        heading: 'Where the vault helps',
        paragraphs: [
          'The details that vanish six months later are the email, the 2-step device, and whether Xbox is linked. That is account storage, not an account generator.',
          'Optional temporary email or a burner number only make sense for a throwaway Roblox user you created yourself, and only if Roblox still accepts them. The main account should stay on a real inbox.'
        ],
        links: [
          { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
          { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
          { href: '/account-storage', label: 'Account storage' }
        ]
      }
    ],
    faqs: [
      {
        question: 'How do I make a Roblox account?',
        answer:
          'Go to roblox.com or the official app, pick a username, password, and birthday, add an email (parent email if under 13), verify it, and enable 2-step verification. LoginScout stores that login; it does not create or sell Roblox accounts.'
      },
      {
        question: 'Do I need a new Roblox account for Xbox or PlayStation?',
        answer:
          'No. Sign into the same Roblox user on the console and link it. A second account splits Robux and friends lists.'
      },
      {
        question: 'Can I use a temporary email for Roblox?',
        answer:
          'Often no — Roblox blocks many disposable domains. If this is the account you keep, use a real inbox. Temp mail is a last resort for a throwaway user you own, not for bypassing parent email.'
      },
      {
        question: 'Does LoginScout give out free Roblox accounts or Robux?',
        answer:
          'No. No aged accounts, no limiteds, no generators. You sign up at Roblox and optionally keep the password here.'
      },
      {
        question: 'How old do I have to be?',
        answer:
          'Follow Roblox’s current age rules. Under 13 requires a parent email and parental controls. Do not fake a birthday.'
      }
    ],
    related: howToRelated('/how-to-make-a-roblox-account')
  },
  ...gameGuidePages
};

export const homeFaqs = [
  {
    question: 'What is LoginScout?',
    answer:
      'LoginScout is a private vault for gaming logins — a gaming password manager that stores Steam, Epic, Roblox, and other accounts you own. Each library card can hold the password, recovery notes, and authenticator codes for that login. Premium can add a larger library, temporary email, and burner numbers.'
  },
  {
    question: 'Is my vault encrypted?',
    answer:
      'Yes. Your vault is encrypted on your device with AES-256-GCM before it is saved to your account. It is not zero-knowledge: Google convenience mode keeps a vault key for that Google session, and a 4-digit PIN is short. 2FA codes and quick notes are saved only on this device.'
  },
  {
    question: 'Can I organize gaming alt accounts in one place?',
    answer:
      'Yes. LoginScout is built to organize gaming alt accounts without a spreadsheet: search by platform, tag the ones you actually play, and keep recovery email beside each login. It works as a Steam, Epic, and Roblox account organizer and for the rest of your library.'
  },
  {
    question: 'Is there a temporary email address I can use for signups?',
    answer:
      'Premium can issue one. It is private temp mail bound to your vault — keep the address and reuse it, unlike a public 10-minute dump. Free stores a recovery email you type; it does not issue a LoginScout mailbox.',
    href: '/temporary-email',
    hrefLabel: 'Permanent temp mail'
  },
  {
    question: 'Can I get a burner number for SMS verification?',
    answer:
      'Premium includes a monthly burner-number quota for SMS codes. Numbers are short-lived verification lines, not a personal phone plan, and they are meant for accounts you own. The burner SMS guide covers when a launcher will reject a virtual number.'
  },
  {
    question: 'Is LoginScout an account generator?',
    answer:
      'It is a signup kit and a vault — passwords, temp email, optional SMS, and storage — not a shop that generates or sells Steam, Fortnite, or streaming accounts.'
  },
  {
    question: 'Is LoginScout the same as Guerrilla Mail or Temp-Mail.org?',
    answer:
      'No. Those sites are public disposable inboxes. LoginScout is a private vault for logins you own. Premium can issue a mailbox next to the password; Free stores the recovery email you type.',
    href: '/compare/loginscout-vs-temp-mail',
    hrefLabel: 'Compare LoginScout vs public temp-mail'
  },
  {
    question: 'Is LoginScout the same as a public receive-SMS website?',
    answer:
      'No. Public receive-SMS pages are shared inboxes anyone can open. LoginScout Premium can order a burner number and show the text next to the login. Free does not include burner SMS.',
    href: '/compare/loginscout-vs-receive-sms',
    hrefLabel: 'Compare LoginScout vs receive-SMS sites'
  },
  {
    question: 'I searched “login scout” — is this Scouts Canada?',
    answer:
      'No. LoginScout is account-storage software at loginscout.com. Scouts Canada, Scoutbook, and Skout are unrelated. Google often splits the name into two words; bookmark the one-word domain.'
  }
];
