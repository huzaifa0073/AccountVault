/**
 * Comparison copy. Competitor pricing is not copied here — it changes.
 * Feature claims about LoginScout match Help, Pricing, and Security.
 */

export const compareHub = {
  title: 'Compare LoginScout to password managers and temp-mail',
  metaTitle: 'Compare LoginScout vs password managers and temp-mail | LoginScout',
  description:
    'Compare LoginScout with 1Password, Bitwarden, Proton Pass, and public temp-mail. No invented competitor prices. Premium issues the vault inbox; Free does not.',
  intro:
    'These pages compare LoginScout to tools people already know: general password managers, hide-my-email aliases, and public disposable inboxes. They are not “we win every row” scorecards. Check the other product’s site for its current price and plans.',
  whoThisIsFor:
    'Use a compare page when you already trust another tool and you are trying to decide whether a gaming login library — with an optional Premium vault-tied inbox — is a second tool, not a replacement for banks, family sharing, browser autofill, or a public 10-minute mailbox.',
  howToRead:
    'LoginScout’s job is a private web vault for Steam, Epic, Roblox, and other logins you own. Free stores notes, authenticator codes, and the recovery email you put on each card. Premium can add a private disposable inbox and burner SMS. 1Password, Bitwarden, and Proton Pass are general password managers. Guerrilla Mail and Temp-Mail.org are public dumps. Many people should keep the manager they already audit, and only add LoginScout for the gaming pile.',
  links: [
    {
      href: '/compare/loginscout-vs-1password',
      title: 'LoginScout vs 1Password',
      body: 'Consumer password manager with autofill vs a gaming login library with Premium temp mail and burner SMS.'
    },
    {
      href: '/compare/loginscout-vs-bitwarden',
      title: 'LoginScout vs Bitwarden',
      body: 'Open-source password manager vs LoginScout’s vault-plus-signup-tools model for alts you own.'
    },
    {
      href: '/compare/loginscout-vs-proton-pass',
      title: 'LoginScout vs Proton Pass',
      body: 'Hide-my-email aliases that forward to your Proton inbox vs a Premium vault-tied disposable inbox for game signups.'
    },
    {
      href: '/compare/loginscout-vs-temp-mail',
      title: 'LoginScout vs public temp-mail',
      body: 'Guerrilla Mail / Temp-Mail.org public dumps vs a private inbox bound to the same library card as the login.'
    }
  ],
  related: [
    { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' },
    { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
    { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/temporary-email', label: 'Permanent temp mail' },
    { href: '/use-cases', label: 'Who LoginScout is for' },
    { href: '/pricing', label: 'LoginScout pricing' }
  ],
  faqs: [
    {
      question: 'Do these pages invent competitor prices?',
      answer:
        'No. Open the other product’s official site for current plans. LoginScout prices are only the ones published on /pricing: Free at five accounts, Premium $4.99/month or $49/year.'
    },
    {
      question: 'Does Free include a LoginScout-issued temp inbox?',
      answer:
        'No. Free stores notes, authenticator codes, and the recovery email you put on each library card. A LoginScout-issued disposable inbox and burner SMS are Premium.'
    }
  ]
};

export const comparePages = {
  'loginscout-vs-1password': {
    path: '/compare/loginscout-vs-1password',
    competitor: '1Password',
    competitorUrl: 'https://1password.com',
    title: 'LoginScout vs 1Password',
    metaTitle: 'LoginScout vs 1Password: who each tool is for | LoginScout',
    description:
      'LoginScout is a gaming login library with optional temp email and SMS. 1Password is a general password manager. Check 1Password.com for pricing.',
    lede:
      'If you need autofill in the browser and a mature family or business vault, look at 1Password. If you need a library for game logins plus disposable mail and SMS checks, look at LoginScout. Many people can use both.',
    sections: [
      {
        heading: 'When a gaming library is the missing piece',
        paragraphs: [
          '1Password is a general password manager. LoginScout is a web vault for launcher alts, recovery notes, TOTP, and — on Premium — a disposable inbox or SMS line for a signup you own.',
          'People who already like 1Password still lose Steam Guard backups, Epic reset inboxes, and “this Roblox is the SMS one” in a notes app. That messy context is the job LoginScout is built for — not a claim that it autofills Chrome the way 1Password does.',
          'Do not migrate payroll or banking here to “replace” 1Password. Check 1password.com for their current plans. We do not invent their prices.'
        ]
      },
      {
        heading: 'LoginScout vs 1Password for gamers',
        paragraphs: [
          'If your problem is “Steam, Epic, and Roblox alts plus the recovery inbox and authenticator for each,” 1Password can store the passwords and TOTP. The surrounding story — which temp mail got the verify link, which burner line got the SMS, whether that alt is locked — usually still lives somewhere else.',
          'LoginScout keeps that gaming library on one card per account you own, with optional Premium temp mail and burner SMS next to it. You copy credentials out of the vault. It does not replace 1Password’s browser extensions, desktop apps, or family/business sharing.',
          'Household sharing of a console profile you own is fine to record. Bought or borrowed logins are not. A vault will not make those legitimate, and 1Password would not either.'
        ]
      },
      {
        heading: 'Keep 1Password for money. Use LoginScout for the pile of launchers.',
        paragraphs: [
          'A practical split: 1Password (or another manager you already audit) for banks, email, and identity. LoginScout for the gaming library and the signup tools a general manager does not try to be.',
          'If you only need one tool and you live in the browser all day, 1Password is the closer fit. If the pain is alts, recovery mail, and SMS checks for games you created yourself, start with the gaming alt guide and LoginScout’s free five-account vault.'
        ]
      }
    ]
  },
  'loginscout-vs-bitwarden': {
    path: '/compare/loginscout-vs-bitwarden',
    competitor: 'Bitwarden',
    competitorUrl: 'https://bitwarden.com',
    title: 'LoginScout vs Bitwarden',
    metaTitle: 'LoginScout vs Bitwarden: who each tool is for | LoginScout',
    description:
      'Bitwarden is an open-source password manager. LoginScout is a web vault for gaming logins and Premium temp mail — not a drop-in Bitwarden replacement.',
    lede:
      'Bitwarden is a strong default for general passwords and browser autofill. LoginScout does not try to be that. It stores the gaming library and signup tools that a general manager often leaves in another tab.',
    sections: [
      {
        heading: 'LoginScout vs Bitwarden for gamers',
        paragraphs: [
          'If your problem is “Steam, Epic, and Roblox alts plus the recovery inbox and authenticator for each,” Bitwarden can store the passwords. The messy context — which temp mail got the verify link, which phone got the SMS, whether that alt is locked — usually still lives in a notes app.',
          'LoginScout is built as a library for those gaming logins you own, with optional Premium temp mail and burner SMS next to the card. It does not auto-fill the browser the way Bitwarden does. Keep Bitwarden (or another manager you already audit) for banks and identity.',
          'This is not a marketplace and not a claim that LoginScout is “Bitwarden but better.” Different jobs. Check bitwarden.com for their current features and prices — we do not copy them here.'
        ]
      },
      {
        heading: 'Open-source manager vs a gaming signup kit',
        paragraphs: [
          'Bitwarden is a strong default if you want an audited, general password manager with official apps. LoginScout is a web vault for the gaming pile: launcher alts you own, recovery notes, TOTP next to the card, and — on Premium — a disposable inbox or SMS line.',
          'If you already self-host or pay for Bitwarden Families, keep it. Add LoginScout only if the missing piece is organizing alts and signup tools, not replacing autofill.'
        ]
      }
    ]
  },
  'loginscout-vs-proton-pass': {
    path: '/compare/loginscout-vs-proton-pass',
    competitor: 'Proton Pass',
    competitorUrl: 'https://proton.me/pass',
    title: 'LoginScout vs Proton Pass',
    metaTitle: 'LoginScout vs Proton Pass: hide-my-email vs a vault inbox | LoginScout',
    description:
      'Proton Pass aliases forward to your Proton inbox. LoginScout Premium issues a vault-tied inbox for game signups. Check proton.me/pass for Proton’s prices.',
    lede:
      'If you already live in Proton and want aliases that forward to your Proton inbox, that is Hide my email. If you need a library for Steam / Epic / Roblox alts plus a disposable inbox that sits on the same card as the login, that is LoginScout Premium. They are adjacent, not the same product.',
    rows: [
      {
        label: 'Primary job',
        loginscout: 'Library of game/service logins you own, with notes and optional signup tools',
        other: 'General password manager (see proton.me/pass for current apps and autofill)'
      },
      {
        label: 'Hide-my-email / disposable inbox',
        loginscout:
          'Premium issues a private vault-tied mailbox for signups you own. Free can store a recovery email on the card — it does not issue a LoginScout inbox.',
        other:
          'Proton documents Hide my email aliases that typically forward to your Proton address. Confirm current behavior on their site — we do not copy their feature list.'
      },
      {
        label: 'Where verification mail lands',
        loginscout: 'In the vault inbox, next to that library card (Premium)',
        other: 'Usually in the Proton account that owns the alias — not inside LoginScout'
      },
      {
        label: 'Browser autofill',
        loginscout: 'No. You copy from the vault.',
        other: 'See Proton Pass official apps and extensions'
      },
      {
        label: 'Burner SMS',
        loginscout: 'Premium, via 5sim, monthly quota',
        other: 'Not LoginScout’s 5sim flow; do not assume Proton sells numbers'
      },
      {
        label: 'Account limit (LoginScout)',
        loginscout: 'Free: 5. Premium: 100.',
        other: 'See their current plans'
      },
      {
        label: 'Pricing',
        loginscout: 'Free forever at 5 accounts; Premium $4.99/mo or $49/year as shown on /pricing',
        other: 'Not listed here — prices change. Open proton.me/pass.'
      }
    ],
    faqs: [
      {
        question: 'Is LoginScout a replacement for Proton Pass?',
        answer:
          'No. Proton Pass is a general password manager with hide-my-email aliases. LoginScout is a web vault for gaming logins. Keep Proton Pass (or another manager) for banks and identity if that is what you already trust.'
      },
      {
        question: 'Is Hide my email the same as LoginScout temp mail?',
        answer:
          'No. Hide my email is an alias that typically forwards into your Proton inbox. LoginScout Premium issues a disposable mailbox tied to your vault so the verify message sits next to the saved login. Free does not get that issued inbox.'
      },
      {
        question: 'Who publishes Proton Pass pricing?',
        answer: 'Proton does. We do not copy their prices here because they change. Open proton.me/pass.'
      }
    ],
    choiceHeading: 'How to choose',
    choiceParagraphs: [
      'Keep Proton Pass if you want Proton’s password manager, apps, and hide-my-email aliases that feed your Proton inbox. Use LoginScout when the missing piece is a gaming alt library plus — on Premium — a disposable inbox that lives in the same vault as the password.',
      'Do not migrate payroll or banking into LoginScout to “replace” Proton Pass. Check proton.me/pass for their current plans. We do not invent their prices. A LoginScout-issued mailbox is Premium; storing a recovery address you already have is available on Free.'
    ],
    sections: [
      {
        heading: 'Hide-my-email adjacency, different inboxes',
        paragraphs: [
          'People compare these products because both can keep a game signup off a personal Gmail. Proton’s Hide my email (documented on proton.me/pass) is an alias in the Proton account. LoginScout’s Premium temp mail is a mailbox issued for the vault, so the verification message is next to the Steam or Epic card.',
          'If the alias forwards into Proton Mail, you still have to remember which Fortnite user used which alias. LoginScout’s bet is that the inbox belongs on the library card. That only happens if you are on Premium and you actually save the login.',
          'Free LoginScout still stores notes, authenticator codes, and a recovery email you type in. It will not mint a LoginScout address. That split matches Pricing and Features.'
        ]
      },
      {
        heading: 'Password manager vs gaming library',
        paragraphs: [
          'Proton Pass is a general password manager. LoginScout does not autofill the browser and does not try to replace Proton’s apps. Copy credentials out of the vault.',
          'If your pain is Steam Guard backups, Epic reset inboxes, and “this Roblox is the SMS one,” a Proton vault can store the password and still leave that story in a notes app. That messy context is the job LoginScout is built for.',
          'Household sharing of a console profile you own is fine to record. Bought or borrowed logins are not.'
        ]
      },
      {
        heading: 'When to skip LoginScout temp mail',
        paragraphs: [
          'Use a real inbox — Proton Mail included — for purchases, identity, and accounts you cannot replace. A vault-tied disposable address is for launches and alts you own, not for banks.',
          'If you already like Hide my email and you do not need a gaming library, you do not need LoginScout. If you need the library and you already have Proton aliases, you can still store those aliases on Free cards without upgrading.'
        ]
      }
    ]
  },
  'loginscout-vs-temp-mail': {
    path: '/compare/loginscout-vs-temp-mail',
    competitor: 'public temp-mail',
    competitorUrl: 'https://www.guerrillamail.com',
    competitorLinks: [
      { label: 'Guerrilla Mail', href: 'https://www.guerrillamail.com' },
      { label: 'Temp-Mail.org', href: 'https://www.temp-mail.org' }
    ],
    title: 'LoginScout vs public temp-mail (Guerrilla Mail, Temp-Mail.org)',
    metaTitle: 'LoginScout vs Guerrilla Mail & Temp-Mail.org | LoginScout',
    description:
      'Guerrilla Mail and Temp-Mail.org are public dumps. LoginScout Premium issues a private vault inbox; Free does not. Distinct from the temporary-email product page.',
    lede:
      'Guerrilla Mail and Temp-Mail.org are useful when you need a throwaway address for one download you will never see again. They are a weak recovery plan for a Steam, Epic, or Discord user you might reopen next season. LoginScout Premium keeps a private inbox on the same library card as the password.',
    rows: [
      {
        label: 'Primary job',
        loginscout: 'Private vault for logins you own; Premium can issue a disposable inbox beside the card',
        other: 'Public disposable inbox for one-off messages (confirm current behavior on their sites)'
      },
      {
        label: 'Who can open the inbox',
        loginscout: 'Tied to your LoginScout vault, not listed on a public homepage',
        other: 'Public dumps are typically guessable or listed. Anyone with the address can often read it.'
      },
      {
        label: 'Longevity / recovery',
        loginscout:
          'A kept address stays with your Premium vault and can be reused. It is not a 10-minute public inbox, and it is not an unlimited forever mailbox.',
        other:
          'Short-lived public inboxes forget you. Fine for a one-time file; a poor Steam Guard reset plan months later.'
      },
      {
        label: 'Issued mailbox on Free',
        loginscout: 'No. Free stores the recovery email you type on the card. Issued LoginScout inboxes are Premium.',
        other: 'Public sites are usually free in the sense of a shared dump — not a private vault mailbox.'
      },
      {
        label: 'Burner SMS',
        loginscout: 'Premium, via 5sim, monthly quota',
        other: 'Not LoginScout’s 5sim flow. Public receive-SMS sites have the same “anyone can read it” problem.'
      },
      {
        label: 'Pricing',
        loginscout: 'Free forever at 5 accounts; Premium $4.99/mo or $49/year as shown on /pricing',
        other: 'Not listed here. Open their official sites. We do not invent their ads, limits, or paid tiers.'
      }
    ],
    faqs: [
      {
        question: 'Is LoginScout a public 10-minute mail site?',
        answer:
          'No. A LoginScout-issued disposable inbox is a Premium vault tool with limits. It is tied to your account, not a shared mailbox on a homepage. Free can still store which address you used.'
      },
      {
        question: 'Can I keep using Guerrilla Mail or Temp-Mail.org with LoginScout?',
        answer:
          'Yes. Create the launcher account yourself, then store that public address on the library card so you remember it. Premium is only required if you want LoginScout to issue and host the inbox.'
      },
      {
        question: 'Who publishes Guerrilla Mail or Temp-Mail.org pricing?',
        answer:
          'They do. We do not copy their prices, ads, or retention times here because they change. Open their official sites.'
      }
    ],
    choiceHeading: 'How to choose',
    choiceParagraphs: [
      'Use a public dump when the message does not matter and you will never need a password reset. Use LoginScout Premium when the inbox is part of an account you own and you want it sitting next to the password instead of in another tab.',
      'Free LoginScout is still useful with public temp-mail: save the address on the card so you do not lose it. Upgrading is what issues a LoginScout mailbox. Do not use either tool to attack other people, bypass bans on accounts you do not own, or stuff generated accounts.'
    ],
    sections: [
      {
        heading: 'Public dumps vs a vault-bound inbox',
        paragraphs: [
          'Guerrilla Mail and Temp-Mail.org (and similar 10-minute inboxes) solve spam by giving anyone an address. That is the feature and the bug: the inbox is not yours in the way a vault is yours. Confirm how those sites work today on their homepages — we will not invent their retention timers.',
          'LoginScout Premium issues an address for your vault so the verify link for a game you created is next to that login. It is not anonymous to LoginScout, it is not unlimited, and Terms already says third-party mail is not guaranteed.',
          'This page is not a second “disposable email” product URL. The product landing is /temporary-email (permanent temp mail: a vault-tied address you can keep and reuse). The how-to is /guides/temp-email-for-game-signups. This comparison is only “public dump vs vault-bound inbox.”'
        ],
        links: [
          { href: '/temporary-email', label: 'Permanent temp mail' },
          { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' }
        ]
      },
      {
        heading: 'Longevity is the product',
        paragraphs: [
          'The first verification email is easy. The failure mode is months later: the public inbox is gone, the launcher wants a reset, and you cannot prove which Epic user used which throwaway.',
          'A vault does not make a public dump last longer. It makes the address you used searchable. If you stay on Free, paste the public address onto the card. If you want LoginScout to host the mailbox, that is Premium.',
          'Keepers should still move recovery to a real inbox the launcher allows while they still can. Roblox and some stores block disposable domains.'
        ]
      },
      {
        heading: 'What not to do',
        paragraphs: [
          'Do not use a random public temp-mail site and never write down which one. Do not mix five alts into one note titled “games.” Do not use throwaway mail for money, identity, or the one Roblox user with Robux.',
          'LoginScout is for accounts you own. A private inbox will not make a bought login yours.'
        ]
      }
    ]
  }
};

export const compareRows = [
  {
    label: 'Primary job',
    loginscout: 'Library of game/service logins you own, with notes and optional signup tools',
    other: 'General password manager for sites, apps, and (often) identities'
  },
  {
    label: 'Browser autofill',
    loginscout: 'No. You copy from the vault.',
    other: 'Yes, via official extensions and apps on those products’ sites'
  },
  {
    label: 'Temporary email',
    loginscout: 'Premium private inbox in the vault',
    other: 'Not a core LoginScout-style temp-mail product; check their current features'
  },
  {
    label: 'Burner SMS',
    loginscout: 'Premium, via 5sim, monthly quota',
    other: 'Not LoginScout’s 5sim flow; do not assume they sell numbers'
  },
  {
    label: 'TOTP authenticator',
    loginscout: 'Yes, secrets you import, codes rotate in the vault',
    other: 'Typically yes — confirm on their feature list'
  },
  {
    label: 'Encryption model (LoginScout)',
    loginscout: 'PIN vaults encrypt in the browser; Google or Discord convenience mode is not zero-knowledge',
    other: 'See their security whitepapers; we will not paraphrase them here'
  },
  {
    label: 'Account limit (LoginScout)',
    loginscout: 'Free: 5. Premium: 100.',
    other: 'See their current plans'
  },
  {
    label: 'Pricing',
    loginscout: 'Free forever at 5 accounts; Premium $4.99/mo or $49/year as shown on /pricing',
    other: 'Not listed here — prices change. Open their official pricing page.'
  }
];

export const compareRelatedLinks = compareHub.links.map((link) => ({
  href: link.href,
  label: link.title
}));

export const comparePageList = Object.values(comparePages);
export const comparePagePaths = comparePageList.map((page) => page.path);
