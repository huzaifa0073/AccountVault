/** Long-form /guides pages. Distinct from product landings and blog posts. */

export const guidePages = {
  'organize-gaming-alt-accounts': {
    path: '/guides/organize-gaming-alt-accounts',
    date: '2026-09-15',
    updated: '2026-09-15',
    kicker: 'Gaming alts',
    title: 'How to organize gaming alt accounts without a messy notes app',
    metaTitle: 'How to Organize Gaming Alt Accounts (Without Sticky Notes) | LoginScout',
    description:
      'Tired of tracking Steam, Epic, and Roblox alts in screenshots and notes? Keep logins, recovery, and MFA together with one card per account.',
    lede:
      'If you run more than one account on Steam, Epic, Roblox, or whatever launcher you live in, the hard part usually is not the password. It is everything around it: recovery email, which phone got the SMS, whether that alt got locked, and the note that says “this one is for the second Xbox profile.”',
    primaryCta: 'Create a free vault',
    primaryHref: '/signup',
    secondaryCta: 'LoginScout vs Bitwarden',
    secondaryHref: '/compare/loginscout-vs-bitwarden',
    image: '/blog/organize-gaming-logins.jpg',
    ogImage: '/og/loginscout.jpg',
    howTo: {
      name: 'How to organize gaming alt accounts without sticky notes',
      description:
        'Give each Steam, Epic, or Roblox alt its own record with login, recovery, MFA, and status — then stop hunting through screenshots.'
    },
    stepsHeading: 'A simple system that actually works',
    benefitsHeading: 'What to keep on every alt',
    benefits: [
      {
        title: 'Platform and role',
        body: 'Steam, Epic, Roblox, Discord, Xbox profile — plus a short label you will still understand in six months (“ranked alt”, “family Switch”, “old Fortnite”).'
      },
      {
        title: 'Username and password',
        body: 'One pair per account. Do not reuse the same password across alts. A notes app dump titled “games” is how one leak burns the whole library.'
      },
      {
        title: 'Recovery path',
        body: 'Which inbox still gets the Steam Guard or Epic reset. If you used temp mail, that inbox is part of the account, not a side quest.'
      },
      {
        title: 'MFA and status',
        body: 'Authenticator secret or backup codes, plus whether the alt is active, locked, or a household share you are allowed to use.'
      }
    ],
    steps: [
      {
        title: 'One entry per account',
        body: 'Not one giant “Steam” blob. Each alt gets its own card so search, tags, and status can work. If two people in the house share a console profile you own, still keep that login on one card — not five copies in Messages.'
      },
      {
        title: 'Same fields every time',
        body: 'Platform, username, password, recovery email, MFA, status, one note. Screenshots skip fields. A notes app invents a new layout every night. Identical fields are what make “which Roblox was the SMS one?” searchable later.'
      },
      {
        title: 'Keep recovery next to the login',
        body: 'The inbox, the backup codes, and the password belong together. If the recovery lives in another app, you will lose the alt the first time the launcher challenges you.'
      },
      {
        title: 'Do not reuse passwords across alts',
        body: 'Alts exist so a banned or leaked account does not take the rest with it. Shared passwords undo that. Generate a unique password and store it on that card.'
      },
      {
        title: 'Back up authenticator recovery codes',
        body: 'Steam Guard, Epic 2FA, and Roblox 2-step all have a spare-key moment. Photographing the code in your camera roll is how it disappears. Put the recovery codes on the same record as the login.'
      }
    ],
    checklistHeading: 'Practical checklist: one card per alt',
    checklistIntro:
      'Copy this into a note if you want, then tick it on each library card. It is the same system as the steps above — fields, not a new URL or a gated PDF.',
    checklist: [
      {
        title: 'Platform name',
        body: 'Steam, Epic, Roblox, Discord, Xbox, PlayStation — not one blob labeled “PC games.”'
      },
      {
        title: 'Short label you will still understand',
        body: '“Ranked alt”, “family Switch”, “old Fortnite.” Not “asdf” or last week’s joke.'
      },
      {
        title: 'Username',
        body: 'The one the launcher actually shows, including discriminators if Discord still uses them.'
      },
      {
        title: 'Unique password',
        body: 'Do not reuse it across alts. A notes dump titled “games” is how one leak burns the pile.'
      },
      {
        title: 'Recovery email on this card',
        body: 'The inbox the launcher will actually use. Free stores the address you type. A LoginScout-issued disposable inbox is Premium — not a Free mailbox claim.'
      },
      {
        title: 'Authenticator secret or backup codes',
        body: 'Steam Guard, Epic 2FA, Roblox 2-step. Camera-roll screenshots disappear. Keep them on the same record.'
      },
      {
        title: 'Status',
        body: 'Active, locked, or a household share you are allowed to use. Bought or borrowed logins do not belong here.'
      },
      {
        title: 'SMS / phone used at signup (if any)',
        body: 'Write the number on the card. Ordering a burner line is Premium. Free can still store a number you already used.'
      },
      {
        title: 'Linked profiles',
        body: 'Discord, tracker, console profile tied to this alt — so you do not open the wrong identity in a party.'
      },
      {
        title: 'One note: why this alt exists',
        body: 'A sentence. Future-you will not remember “the one from April.”'
      }
    ],
    planSplitHeading: 'Free vs Premium for this checklist',
    planSplit: [
      {
        title: 'Free vault',
        body: 'Up to five accounts, local encryption, notes, authenticator codes, encrypted backups, and the recovery email you store on each card. Soft next step: create the vault and fill five cards. No LoginScout-issued temp inbox on Free.'
      },
      {
        title: 'Premium',
        body: 'Room for a larger library, optional encrypted sync, a private disposable inbox bound to the vault, and burner SMS. Upgrade only if you need an issued mailbox or a line — not to “unlock” notes or MFA.'
      }
    ],
    sections: [
      {
        heading: 'Why notes apps fail for gaming alts',
        paragraphs: [
          'A notes app is a blank page. That is the problem. The first alt gets a tidy list. The fifth alt is a screenshot of a QR code, a Discord DM, and a sentence you will not understand later. Nothing forces you to record the recovery inbox or the authenticator backup.',
          'Spreadsheets fail the same way, with extra columns you never fill in. A general password manager stores the login well and then leaves Steam Guard, the Epic reset inbox, and “this is the Xbox profile” in another tool.',
          'LoginScout is a private vault for gaming and service logins with that surrounding context on the same library card. It is for accounts you own — not a marketplace, not a shared dump of other people’s credentials.'
        ],
        links: [
          { href: '/blog/organize-gaming-logins', label: 'Blog: organize logins without a spreadsheet' },
          { href: '/gaming-password-manager', label: 'Gaming password manager' }
        ]
      },
      {
        heading: 'Steam, Epic, and Roblox without mixing the pile',
        paragraphs: [
          'Treat launchers as platforms, not as one “PC games” bucket. A Steam alt, an Epic alt used for Fortnite, and a Roblox user are different recovery stories. Steam Guard mail is not the same as Epic’s inbox, and Roblox often rejects disposable domains for an account you intend to keep.',
          'If you also keep Discord, tracker sites, or a console profile linked to that alt, put those links on the same card. The failure mode is opening the wrong Discord when a trade or party needs the other identity.',
          'Household sharing is allowed only when the account is yours to share. A vault will not make a bought or borrowed login legitimate, and those accounts get recovered out from under you.'
        ],
        links: [
          { href: '/how-to-make-a-roblox-account', label: 'How to make a Roblox account' },
          { href: '/how-to-make-a-fortnite-account', label: 'How to make a Fortnite account' },
          { href: '/how-to-make-a-gta-6-account', label: 'How to make a GTA 6 account' },
          { href: '/glossary', label: 'Glossary: gaming alt, Steam Guard, recovery email' }
        ]
      },
      {
        heading: 'Where LoginScout fits',
        paragraphs: [
          'Free vaults hold a small library with on-device encryption. Premium adds room, optional encrypted sync, temp mail, and burner SMS when a signup needs them. Copy credentials out of the vault — it does not auto-fill the Steam client.',
          'If you already use Bitwarden or 1Password for banks, keep doing that. Use LoginScout for the gaming library and the messy context those managers usually leave in a notes app.'
        ],
        links: [
          { href: '/compare/loginscout-vs-bitwarden', label: 'LoginScout vs Bitwarden for gamers' },
          { href: '/compare/loginscout-vs-proton-pass', label: 'LoginScout vs Proton Pass' },
          { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' },
          { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
          { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
          { href: '/pricing', label: 'Pricing' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Is a notes app enough for a couple of alts?',
        answer:
          'For two logins, maybe. The break appears when recovery email, MFA, and status scatter into screenshots. One card per account with the same fields scales; a notes dump does not.'
      },
      {
        question: 'Should every alt be on a temporary email?',
        answer:
          'No. Use a real inbox for accounts you cannot afford to lose. Temp mail is for launches and throwaways you created yourself — and you still have to save which inbox it was. See the temp-email guide.'
      },
      {
        question: 'Does LoginScout replace Bitwarden?',
        answer:
          'No. Bitwarden is a general password manager with browser autofill. LoginScout is a web vault for gaming logins plus optional signup tools. Many people use both.'
      },
      {
        question: 'Can I store accounts I bought or found online?',
        answer:
          'No. Only logins you own. Bought “aged” accounts get pulled back by the original email. LoginScout is not a marketplace.'
      },
      {
        question: 'Can I run this checklist on the free plan?',
        answer:
          'Yes. Free holds five library cards with notes, authenticator codes, and the recovery email you store on each card. A LoginScout-issued disposable inbox and burner SMS are Premium. Create a free vault and fill the cards — upgrade only if you need the issued mailbox or a line.'
      }
    ],
    related: [
      { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
      { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
      { href: '/gaming-password-manager', label: 'Gaming password manager' },
      { href: '/compare/loginscout-vs-bitwarden', label: 'LoginScout vs Bitwarden' },
      { href: '/compare/loginscout-vs-proton-pass', label: 'LoginScout vs Proton Pass' },
      { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' },
      { href: '/authenticator', label: 'Authenticator codes' },
      { href: '/blog/organize-gaming-logins', label: 'Blog: messy spreadsheets' },
      { href: '/glossary', label: 'Glossary' }
    ]
  },
  'temp-email-for-game-signups': {
    path: '/guides/temp-email-for-game-signups',
    date: '2026-09-15',
    kicker: 'Temp email',
    title: 'Temp email for game signups without losing the account later',
    metaTitle: 'Temp Email for Game Signups (Without Losing the Account) | LoginScout',
    description:
      'Use a disposable inbox for launcher signups, then keep that inbox next to the saved login so you can verify and recover later.',
    lede:
      'A lot of people use throwaway emails for game launchers and free trials. That part is easy. The part that bites later is forgetting which inbox got the verify link, or losing access when you need a password reset.',
    primaryCta: 'Create a free vault',
    primaryHref: '/signup',
    secondaryCta: 'Permanent temp mail',
    secondaryHref: '/temporary-email',
    image: '/blog/temp-mail-for-signups.jpg',
    ogImage: '/og/loginscout.jpg',
    howTo: {
      name: 'How to use temp email for game signups without losing the account',
      description:
        'Create the launcher account, save the login with the disposable inbox you used, and keep verification notes on the same record.'
    },
    stepsHeading: 'Do this when the signup matters',
    benefitsHeading: 'Treat the inbox as part of the account',
    benefits: [
      {
        title: 'The address is a credential',
        body: 'If the launcher emails a verify link or a password reset, that inbox is as important as the password. Write it down with the account, not in a separate tab farm.'
      },
      {
        title: 'Public temp-mail sites forget you',
        body: 'Ten-minute inboxes and shared dumps disappear. Anyone else can open the same address. That is a bad recovery plan for a game you might reopen next season.'
      },
      {
        title: 'Not every launcher accepts disposable mail',
        body: 'Roblox and some stores block throwaway domains. If this is the account you keep, use a real inbox. Temp mail is for curiosity launches and alts you own, not for banks.'
      },
      {
        title: 'LoginScout keeps the pair together',
        body: 'Premium temp mail sits next to the vault workflow so the inbox is not floating on another site. Free vaults can still store which address you used even if the mailbox itself is Premium.'
      }
    ],
    steps: [
      {
        title: 'Create the account on the real launcher',
        body: 'Sign up at Steam, Epic, Roblox, or the official store — not a generator. LoginScout does not create or sell game accounts.'
      },
      {
        title: 'Save the login and which inbox you used',
        body: 'Platform, username, password, and the exact temp address belong on one library card before you close the tab. “I’ll remember” is how alts die.'
      },
      {
        title: 'Keep verification and recovery notes there',
        body: 'Did the confirm link land? Is this inbox the only reset path? If you might need the account again, do not delete the only recovery path.'
      },
      {
        title: 'Promote or retire the inbox on purpose',
        body: 'If the game is a keeper, move recovery to a real email the launcher allows. If it was a trial, mark the alt expired instead of mixing five logins into one note titled “games.”'
      }
    ],
    sections: [
      {
        heading: 'Temp mail is easy. Recovery is the product.',
        paragraphs: [
          'Disposable email solves spam. It does not solve memory. People search “temp email for game signups” after a launcher ate the verify message, or months later when they cannot reset a password.',
          'A public temp-mail homepage is a shared bucket. Fine for a one-time download you will never see again. A poor fit for an Epic, Steam, or console-linked user you might want next year.',
          'If you are going to use temp mail for a signup you care about, treat the inbox like part of the account record from minute one.'
        ],
        links: [
          { href: '/temporary-email', label: 'Permanent temp mail' },
          { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' },
          { href: '/blog/temp-mail-for-signups', label: 'Why disposable inboxes belong in a vault' }
        ]
      },
      {
        heading: 'What not to do',
        paragraphs: [
          'Do not use a random temp-mail site and never write down which one. Do not assume you will remember. Do not mix five alts into one notes dump. Do not use throwaway mail for money, identity, or the one Roblox user with Robux.',
          'Do not use disposable inboxes to attack other people, bypass bans on accounts you do not own, or stuff generated accounts. LoginScout is for accounts you own.'
        ],
        links: [
      { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' },
      { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
      { href: '/account-generator', label: 'Account generator (signup kit, not a shop)' },
          { href: '/how-to-make-a-minecraft-account', label: 'How to make a Minecraft account' }
        ]
      },
      {
        heading: 'When to skip temp mail entirely',
        paragraphs: [
          'Use a real inbox when the launcher is picky (Roblox often is), when the account holds purchases, or when you need password resets for years. Temp mail is a spam shield, not a forever identity.',
          'LoginScout’s Premium inbox is issued for your vault, not published on a public dump. Still: if you share the address, it is no longer private. Usage limits apply, and providers can be unavailable — Terms already says third-party mail is not guaranteed.'
        ],
        links: [
          { href: '/pricing', label: 'Pricing' },
          { href: '/faq', label: 'FAQ' },
          { href: '/help', label: 'Help Center' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Can I use temp email for every game signup?',
        answer:
          'No. Keep a real inbox for purchases, identity, and accounts you cannot replace. Use disposable mail for launches you do not trust yet, and save which inbox it was.'
      },
      {
        question: 'What if the temp inbox is gone when I need a reset?',
        answer:
          'Then you do not have a recovery path. That is why the inbox has to live next to the saved login, and why keepers should move to a real email while the launcher still lets you.'
      },
      {
        question: 'Is LoginScout a public 10-minute mail site?',
        answer:
          'No. Disposable inboxes are a Premium vault tool with limits. They are tied to your account, not a shared mailbox on a homepage.'
      },
      {
        question: 'Do you sell game accounts that already have email access?',
        answer:
          'No. You create the account on the official launcher. LoginScout stores the login and, on Premium, can catch the verify message.'
      }
    ],
    related: [
      { href: '/temporary-email', label: 'Permanent temp mail' },
      { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' },
      { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' },
      { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
      { href: '/burner-numbers', label: 'Burner numbers for SMS' },
      { href: '/blog/temp-mail-for-signups', label: 'Blog: disposable inboxes in a vault' },
      { href: '/gaming-password-manager', label: 'Gaming password manager' }
    ]
  },
  'burner-sms-for-game-signups': {
    path: '/guides/burner-sms-for-game-signups',
    date: '2026-09-15',
    kicker: 'Burner SMS',
    title: 'Burner SMS for game signups without losing the login later',
    metaTitle: 'Burner SMS for Game Signups (Without Losing the Login) | LoginScout',
    description:
      'Use a disposable SMS number for Steam, Epic, or Discord verification, then store that number next to the saved login so you can finish signup and recover later.',
    lede:
      'Launchers and Discord-style apps often want a phone number before they will create or unlock an account. A burner SMS line can keep that off your personal SIM. The part that fails later is forgetting which number got the code, or needing a second SMS after the line is gone.',
    primaryCta: 'Create a free vault',
    primaryHref: '/signup',
    secondaryCta: 'Burner numbers product',
    secondaryHref: '/burner-numbers',
    image: '/product-previews/burner.webp',
    ogImage: '/og/loginscout.jpg',
    howTo: {
      name: 'How to use burner SMS for game signups without losing the login',
      description:
        'Create the launcher account you own, catch one SMS on a disposable line, and save the number with the login before the line expires.'
    },
    stepsHeading: 'Do this when a game wants a phone',
    benefitsHeading: 'Treat the SMS line as part of the account',
    benefits: [
      {
        title: 'The number is a credential',
        body: 'If Steam, Epic, Xbox, or Discord texts a code, that line is as important as the password until you change the phone on the account. Write it on the same library card.'
      },
      {
        title: 'Public “receive SMS” sites leak the code',
        body: 'Shared web inboxes for texts are readable by strangers. Fine for a throwaway you will never reopen. A poor recovery plan for a Fortnite or Steam user you might want next season.'
      },
      {
        title: 'Not every launcher accepts virtual numbers',
        body: 'Stores block VoIP ranges. If this is the account with purchases, use a number you actually control. Burner SMS is for signups you own and can afford to retry — not for banks or the main Steam wallet.'
      },
      {
        title: 'LoginScout keeps the pair together',
        body: 'Premium burner lines arrive next to the vault so the SMS is not a screenshot in camera roll. Free vaults can still store which number you used even if ordering a line is Premium.'
      }
    ],
    steps: [
      {
        title: 'Create the account on the real launcher',
        body: 'Sign up at Steam, Epic, Roblox, Discord, or the official store — not a generator. LoginScout does not create or sell game accounts, and a burner number will not make a bought login yours.'
      },
      {
        title: 'Order SMS only if the form requires a phone',
        body: 'Skip the number if email is enough. Burner quota is limited. Use temp mail first when the launcher accepts it; add SMS only for the field that actually demands a phone.'
      },
      {
        title: 'Save the login and which number got the code',
        body: 'Platform, username, password, and the exact line belong on one card before you close the tab. If the line is short-lived, the note is the only record of what you used.'
      },
      {
        title: 'Promote or retire the phone on purpose',
        body: 'If the game is a keeper, move the phone to a number you control while the launcher still lets you. If it was a trial, mark the alt retired instead of mixing five Discord numbers into one note titled “phones.”'
      }
    ],
    sections: [
      {
        heading: 'A code is easy. The second SMS is the product.',
        paragraphs: [
          'People search “burner number for Steam” or “SMS verification for Epic” after a launcher blocked their real SIM, or after a public receive-SMS site ate the only code. The first text is the easy part.',
          'The failure mode is the same as public temp mail: the line disappears, the store wants another code, and you cannot prove which Fortnite user used which number. If you are going to use burner SMS for a signup you care about, treat the number like part of the account record from minute one.',
          'LoginScout’s Premium lines are purchased through 5sim for your vault, with a monthly quota. They are not a personal phone plan, iMessage, or a number you keep for years. Terms already says third-party numbers are not guaranteed.'
        ],
        links: [
          { href: '/burner-numbers', label: 'LoginScout burner numbers' },
          { href: '/compare/loginscout-vs-receive-sms', label: 'LoginScout vs public receive-SMS' },
          { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' }
        ]
      },
      {
        heading: 'Steam, Epic, Discord — and when to skip SMS',
        paragraphs: [
          'Steam Guard and account recovery are built around an email and authenticator you control. A disposable SMS line can get you through a one-time phone check; it is a weak forever recovery path. If the Steam wallet matters, do not make a burner the only phone on the account.',
          'Epic and Discord are picky about virtual numbers. If the form rejects the line, stop retrying with random countries — that looks like abuse and burns quota. Use a real number or skip the signup.',
          'Roblox and stores with parental controls are worse: do not use burner SMS to fake an age or to put a child on an adult profile. Follow the official family tools.'
        ],
        links: [
          { href: '/how-to-make-a-fortnite-account', label: 'How to make a Fortnite account' },
          { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' },
          { href: '/glossary', label: 'Glossary: burner number, recovery email' }
        ]
      },
      {
        heading: 'What not to do',
        paragraphs: [
          'Do not use a public SMS dump and never write down the number. Do not use burner lines to attack other people, bypass bans on accounts you do not own, or stuff generated accounts. Do not use them for banks, payroll, or the one login that holds real money.',
          'Do not expect the same 5sim number to still receive password resets next year. If you might need the account again, change the phone to something you control while the launcher still allows it.'
        ],
        links: [
          { href: '/account-generator', label: 'Account generator (signup kit, not a shop)' },
          { href: '/pricing', label: 'Pricing' },
          { href: '/faq', label: 'FAQ' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Can I use a burner number for every game signup?',
        answer:
          'No. Keep a real phone for purchases, identity, and accounts you cannot replace. Use disposable SMS for launches you do not trust yet, and save which number it was.'
      },
      {
        question: 'What if the line is gone when the launcher texts again?',
        answer:
          'Then you do not have that recovery path. That is why the number has to live next to the saved login, and why keepers should move to a phone they control while the store still lets them.'
      },
      {
        question: 'Is LoginScout a public receive-SMS website?',
        answer:
          'No. Burner numbers are a Premium vault tool with a monthly quota via 5sim. They are tied to your account, not a shared inbox on a homepage.'
      },
      {
        question: 'Will Steam or Epic always accept a virtual number?',
        answer:
          'No. Many stores block VoIP ranges. LoginScout can show the SMS when the provider delivers it; it cannot force a launcher to accept the line.'
      }
    ],
    related: [
      { href: '/burner-numbers', label: 'Burner numbers product' },
      { href: '/compare/loginscout-vs-receive-sms', label: 'LoginScout vs public receive-SMS' },
      { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
      { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' },
      { href: '/authenticator', label: 'Authenticator codes' },
      { href: '/gaming-password-manager', label: 'Gaming password manager' }
    ]
  }
};

/** Hub links for editorial /guides pages (also included in guideLinks). */
export const editorialGuideLinks = Object.values(guidePages).map((page) => ({
  href: page.path,
  label: page.title
}));
