/**
 * Comparison copy. Competitor pricing is not copied here — it changes.
 * Feature claims about LoginScout match Help, Pricing, and Security.
 */

export const compareHub = {
  title: 'Compare LoginScout to password managers, temp-mail, and receive-SMS',
  metaTitle: 'Compare LoginScout vs Password Managers, Temp Mail & SMS | LoginScout',
  description:
    'Compare LoginScout with 1Password, Bitwarden, Proton Pass, public temp-mail, and receive-SMS sites. Premium issues inbox and burner SMS; Free does not.',
  intro:
    'These pages compare LoginScout to tools people already know: general password managers, hide-my-email aliases, public disposable inboxes, and public receive-SMS dumps. They are not “we win every row” scorecards. Check the other product’s site for its current price and plans.',
  whoThisIsFor:
    'Use a compare page when you already trust another tool and you are trying to decide whether a gaming login library — with optional Premium vault-tied inbox and burner SMS — is a second tool, not a replacement for banks, family sharing, browser autofill, a public 10-minute mailbox, or a shared SMS inbox.',
  howToRead:
    'LoginScout’s job is a private web vault for Steam, Epic, Roblox, and other logins you own. Free stores notes, authenticator codes, and the recovery email you put on each card. Premium can add a private disposable inbox and burner SMS. 1Password, Bitwarden, and Proton Pass are general password managers. Guerrilla Mail and Temp-Mail.org are public mail dumps. Sites such as SMS24 and Quackr are public SMS dumps. Many people should keep the manager they already audit, and only add LoginScout for the gaming pile.',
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
    },
    {
      href: '/compare/loginscout-vs-receive-sms',
      title: 'LoginScout vs public receive-SMS',
      body: 'Shared “receive SMS online” inboxes vs a Premium 5sim burner number that lands next to the saved login.'
    },
    {
      href: '/compare/loginscout-vs-spreadsheet',
      title: 'LoginScout vs a spreadsheet',
      body: 'Google Sheets or Excel full of game logins vs an encrypted vault with 2FA codes on each card.'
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
    },
    {
      question: 'Is LoginScout a public receive-SMS website?',
      answer:
        'No. Sites such as SMS24 and Quackr are shared SMS inboxes. LoginScout Premium can order a 5sim burner number and show the text next to the login. Free does not include burner SMS.'
    }
  ]
};

export const comparePages = {
  'loginscout-vs-1password': {
    path: '/compare/loginscout-vs-1password',
    competitor: '1Password',
    competitorUrl: 'https://1password.com',
    title: 'LoginScout vs 1Password',
    metaTitle: 'LoginScout vs 1Password for Gamers | LoginScout',
    description:
      'LoginScout is a gaming login vault with optional temp mail and SMS. 1Password is a general password manager. Not a replacement — check 1password.com for pricing.',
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
    ],
    faqs: [
      {
        question: 'Is LoginScout a 1Password alternative for gamers?',
        answer:
          'Only for the gaming pile. 1Password is a general password manager with browser autofill. LoginScout is a web vault for launcher alts, recovery notes, TOTP, and — on Premium — temp mail and burner SMS. Keep 1Password for banks and identity if that is what you already trust.'
      },
      {
        question: 'Does 1Password include a LoginScout-style temp inbox?',
        answer:
          '1Password is not a temp-mail product. LoginScout Premium issues a vault-tied disposable inbox next to the login. Free LoginScout stores a recovery email you type — it does not issue a mailbox. Check 1password.com for their current features; we do not copy their list.'
      },
      {
        question: 'Who publishes 1Password pricing?',
        answer: '1Password does. We do not copy their prices here because they change. Open 1password.com.'
      }
    ]
  },
  'loginscout-vs-bitwarden': {
    path: '/compare/loginscout-vs-bitwarden',
    competitor: 'Bitwarden',
    competitorUrl: 'https://bitwarden.com',
    title: 'LoginScout vs Bitwarden',
    metaTitle: 'LoginScout vs Bitwarden for Gamers | LoginScout',
    description:
      'Bitwarden is an open-source password manager. LoginScout is a gaming login vault with Premium temp mail and burner SMS — not a drop-in Bitwarden replacement.',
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
    ],
    faqs: [
      {
        question: 'Can I use Bitwarden and LoginScout together?',
        answer:
          'Yes. A practical split is Bitwarden (or another manager you already audit) for banks, email, and identity, and LoginScout for Steam, Epic, Roblox alts plus — on Premium — a vault inbox or burner SMS. LoginScout does not autofill the browser.'
      },
      {
        question: 'Does Bitwarden include burner SMS like LoginScout?',
        answer:
          'Bitwarden is a password manager, not LoginScout’s 5sim burner flow. LoginScout burner SMS is Premium, with a monthly quota. Free LoginScout still stores notes and authenticator codes. Check bitwarden.com for their current features; we do not copy them.'
      },
      {
        question: 'Who publishes Bitwarden pricing?',
        answer: 'Bitwarden does. We do not copy their prices here because they change. Open bitwarden.com.'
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
  },
  'loginscout-vs-receive-sms': {
    path: '/compare/loginscout-vs-receive-sms',
    competitor: 'public receive-SMS',
    competitorUrl: 'https://sms24.me',
    competitorLinks: [
      { label: 'SMS24', href: 'https://sms24.me' },
      { label: 'Quackr', href: 'https://quackr.io' },
      { label: 'Receive-SMSS', href: 'https://receive-smss.com' }
    ],
    title: 'LoginScout vs public receive-SMS (SMS24, Quackr, Receive-SMSS)',
    metaTitle: 'LoginScout vs Receive SMS Online Sites | LoginScout',
    description:
      'Public receive-SMS sites are shared inboxes. LoginScout Premium orders a 5sim burner number next to the login; Free does not include SMS.',
    lede:
      'Public “receive SMS online” pages are useful when you need one throwaway code you will never see again. They are a weak recovery plan for a Discord, Steam, or Epic user you might reopen next season. LoginScout Premium can buy a short-lived 5sim line and show the text on the same library card as the password.',
    rows: [
      {
        label: 'Primary job',
        loginscout: 'Private vault for logins you own; Premium can order a burner SMS line beside the card',
        other: 'Public disposable SMS inbox for one-off codes (confirm current behavior on their sites)'
      },
      {
        label: 'Who can read the text',
        loginscout: 'Inbound SMS is shown in your LoginScout vault, not listed on a public homepage',
        other: 'Public dumps are typically shared. Anyone who opens the same number can often read the code.'
      },
      {
        label: 'Tied to the login',
        loginscout: 'The number sits on the same library card as the password and notes',
        other: 'Another tab. Easy to forget which Discord or Fortnite alt used which line.'
      },
      {
        label: 'Burner SMS on Free',
        loginscout: 'No. Burner numbers are Premium, with a monthly 5sim quota. Free still stores which number you used.',
        other: 'Public sites are usually free in the sense of a shared dump — not a private vault number.'
      },
      {
        label: 'Temporary email',
        loginscout: 'Premium issues a private vault inbox. Free stores a recovery email you type — it does not issue a mailbox.',
        other: 'Not LoginScout’s temp-mail product. Some SMS sites also offer public mail dumps.'
      },
      {
        label: 'Pricing',
        loginscout: 'Free forever at 5 accounts; Premium $4.99/mo or $49/year as shown on /pricing',
        other: 'Not listed here. Open their official sites. We do not invent their ads, limits, or paid tiers.'
      }
    ],
    faqs: [
      {
        question: 'Is LoginScout a public receive-SMS website?',
        answer:
          'No. A LoginScout burner number is a Premium vault tool with a monthly 5sim quota. The SMS lands next to the saved login, not on a shared homepage. Free can still store which number you used.'
      },
      {
        question: 'Can I keep using SMS24 or Quackr with LoginScout?',
        answer:
          'Yes. Create the launcher account yourself, then store that public number on the library card so you remember it. Premium is only required if you want LoginScout to order and host the SMS line.'
      },
      {
        question: 'Does Free include burner SMS?',
        answer:
          'No. Burner SMS is Premium. Free stores notes, authenticator codes, and the recovery email you put on each card. A LoginScout-issued mailbox is also Premium — Free does not issue one.'
      },
      {
        question: 'Who publishes SMS24, Quackr, or Receive-SMSS pricing?',
        answer:
          'They do. We do not copy their prices, ads, or how long a number stays listed, because they change. Open their official sites.'
      }
    ],
    choiceHeading: 'How to choose',
    choiceParagraphs: [
      'Use a public receive-SMS dump when the code does not matter and you will never need a second text. Use LoginScout Premium when the number is part of an account you own and you want the SMS sitting next to the password instead of in another tab.',
      'Free LoginScout is still useful with a public SMS site: save the number on the card so you do not lose it. Upgrading is what orders a LoginScout burner line. Do not use either tool to attack other people, bypass bans on accounts you do not own, or stuff generated accounts.'
    ],
    sections: [
      {
        heading: 'Public SMS dumps vs a vault-bound number',
        paragraphs: [
          'Sites such as SMS24, Quackr, and Receive-SMSS (and similar “receive SMS online” pages) solve one verification by publishing a phone number anyone can open. That is the feature and the bug: the inbox is not yours in the way a vault is yours. Confirm how those sites work today on their homepages — we will not invent their retention timers.',
          'LoginScout Premium buys a short-lived line through 5sim for your vault so the Discord or game code for an account you created is next to that login. It is not a personal phone plan, it is not unlimited, and Terms already says third-party numbers are not guaranteed.',
          'This page is not a second burner-numbers product URL. The product landing is /burner-numbers. The how-to is /guides/burner-sms-for-game-signups. This comparison is only “public SMS dump vs vault-bound number.”'
        ],
        links: [
          { href: '/burner-numbers', label: 'Burner numbers' },
          { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' }
        ]
      },
      {
        heading: 'The second text is the product',
        paragraphs: [
          'The first verification SMS is easy. The failure mode is weeks later: the public number is gone or reused, the launcher wants another code, and you cannot prove which Epic user used which throwaway.',
          'A vault does not make a public dump last longer. It makes the number you used searchable. If you stay on Free, paste the public number onto the card. If you want LoginScout to host the SMS line, that is Premium.',
          'Keepers should still move recovery to a phone they control while the launcher still allows it. Many stores block virtual numbers. If the form rejects the line, stop retrying with random countries.'
        ]
      },
      {
        heading: 'What not to do',
        paragraphs: [
          'Do not use a random public receive-SMS site and never write down the number. Do not mix five Discord alts into one note titled “phones.” Do not use a shared dump for money, identity, or the one Steam wallet with purchases.',
          'LoginScout is for accounts you own. A private SMS line will not make a bought login yours.'
        ]
      }
    ]
  },
  'loginscout-vs-spreadsheet': {
    path: '/compare/loginscout-vs-spreadsheet',
    competitor: 'Spreadsheet',
    competitorLinks: [
      { label: 'Google Sheets', href: 'https://www.google.com/sheets/about/' },
      { label: 'Microsoft Excel', href: 'https://www.microsoft.com/microsoft-365/excel' }
    ],
    title: 'LoginScout vs a spreadsheet for game logins',
    metaTitle: 'LoginScout vs a Spreadsheet for Game Logins | LoginScout',
    description:
      'Keeping game logins in Google Sheets or Excel? Where a password spreadsheet fails (sharing, version history, 2FA) and when a vault is worth switching to.',
    lede:
      'A spreadsheet is free, flexible and already open in another tab, which is why so many players keep their Steam, Epic and Roblox logins in one. Here is when that is fine, when it quietly puts every account at risk, and what LoginScout does differently.',
    rows: [
      {
        label: 'Primary job',
        loginscout: 'One card per login you own, with the platform, email, password, 2FA and recovery notes together',
        other: 'Rows and columns you design yourself, for anything'
      },
      {
        label: 'Who can read it',
        loginscout: 'Encrypted in your browser (AES-256-GCM) before it syncs. Not zero-knowledge: see /security for how the PIN and Google sign-in modes work.',
        other: 'Anyone who can open the file: your Google or Microsoft account, a share link, or a synced laptop'
      },
      {
        label: '2FA codes',
        loginscout: 'Generates authenticator (TOTP) codes from secrets you import, saved on this device',
        other: 'Stores text only. It cannot make a code, and a pasted 2FA secret sits in plain text.'
      },
      {
        label: 'Old passwords',
        loginscout: 'Editing a password replaces it. There is no file history to share or leak.',
        other: 'Version history can keep a password after you overwrite the cell'
      },
      {
        label: 'Account limit',
        loginscout: 'Free: 5. Premium: 100.',
        other: 'As many rows as you like'
      },
      {
        label: 'Moving in or out',
        loginscout: 'Imports a CSV with name, URL, username, password, notes and TOTP columns; exports encrypted backups',
        other: 'Exports to CSV'
      },
      {
        label: 'Browser autofill',
        loginscout: 'No. You copy from the vault.',
        other: 'No'
      },
      {
        label: 'Pricing',
        loginscout: 'Free at 5 accounts; Premium $4.99/mo or $49/year as shown on /pricing',
        other: 'Not listed here. Check Google’s and Microsoft’s own pages for current plans.'
      }
    ],
    sections: [
      {
        heading: 'Why so many gamers keep logins in a spreadsheet',
        paragraphs: [
          'It starts with three accounts and a notes app, and ends with a sheet called “accounts” with columns for game, email, password and “which phone has the 2FA”. It costs nothing, you can sort it, and you can add a column for anything: the region of a Valorant account, the console linked to an Epic login, the date you made an alt.',
          'For a small list that only you can open, that is a reasonable system. The trouble is that game libraries rarely stay small, and the sheet slowly becomes the most valuable file you own without being protected like one.'
        ]
      },
      {
        heading: 'Where a password spreadsheet lets you down',
        paragraphs: [
          'Everything in it is readable text. Whoever gets into the Google or Microsoft account that owns the file, or the laptop that keeps a synced copy, can read every login at once. One phished email password becomes every game account you have.',
          'Sharing is one click away. “Anyone with the link” is a normal setting in Google Sheets, and links end up in Discord chats and screenshots. Version history is another leak people forget: changing a password in a cell does not erase the old one from earlier versions of the file.',
          'A sheet also cannot do the part that protects accounts today: it cannot generate 2FA codes, and pasting an authenticator secret or a list of backup codes into it hands the second factor to whoever reads the first.'
        ],
        links: [
          { href: '/guides/back-up-2fa-codes', label: 'Where to keep 2FA backup codes' },
          { href: '/password-strength-checker', label: 'Check how strong your passwords are' }
        ]
      },
      {
        heading: 'If you keep the spreadsheet, harden it',
        paragraphs: [
          'Turn on 2FA for the Google or Microsoft account that owns the file, and never use a share link for it. In Excel on the desktop you can encrypt the workbook with a password (File, Info, Protect Workbook, Encrypt with Password); lose that password and the file is gone, so store it somewhere separate.',
          'Keep authenticator secrets and backup codes out of the sheet entirely. Put them on paper or in a vault, so one leaked file is not a full set of keys. And when you retire an account, delete the row instead of leaving an old password lying around.'
        ]
      },
      {
        heading: 'Moving a spreadsheet into LoginScout',
        paragraphs: [
          'Save the sheet as a CSV file with column headers such as name, URL, username, password and notes. In LoginScout, open Import and choose Generic CSV; the importer maps those columns, plus a TOTP column if you have one, and shows a preview before anything is saved.',
          'A CSV export is plain text, so delete it (and empty the trash) once the import is done. The free plan holds 5 accounts and Premium holds 100. If your list is bigger than that, keep the spreadsheet or a general password manager for the overflow.'
        ],
        links: [
          { href: '/games', label: 'Account security by game' },
          { href: '/gaming-password-manager', label: 'Gaming password manager' }
        ]
      }
    ],
    choiceHeading: 'Spreadsheet or vault: how to choose',
    choiceParagraphs: [
      'A locked-down spreadsheet is fine for a handful of accounts that never touch 2FA secrets. Once you are juggling alts across launchers, each with its own email, authenticator and recovery details, a vault that encrypts the data and keeps the 2FA codes next to the login is the safer home.',
      'Be honest about scale. LoginScout Premium stops at 100 accounts and does not autofill your browser. If you need more than that, or you live in browser autofill, a general password manager may suit you better than either option here.'
    ],
    faqs: [
      {
        question: 'Is it safe to store passwords in Google Sheets?',
        answer:
          'Only as safe as the Google account and your sharing settings. Anyone who gets into that account, or receives a share link, can read every password, and version history keeps old ones. If you do it, turn on 2FA for the Google account and never share the file.'
      },
      {
        question: 'Can I password-protect an Excel file of passwords?',
        answer:
          'Yes. Excel on the desktop can encrypt a workbook with a password from File, Info, Protect Workbook, Encrypt with Password. If you forget that password, the file cannot be opened, so keep it somewhere safe and separate.'
      },
      {
        question: 'Can I import my password spreadsheet into LoginScout?',
        answer:
          'Yes. Save it as a CSV with columns such as name, URL, username, password and notes, then choose Import and Generic CSV. Delete the CSV afterwards, because it is plain text.'
      },
      {
        question: 'Is LoginScout free?',
        answer:
          'Free covers up to 5 accounts with notes, authenticator codes, encrypted sync and backups. Premium is $4.99/month or $49/year for up to 100 accounts, plus a private temp mailbox and burner SMS.'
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
    loginscout: 'Yes, secrets you import, saved only on this device',
    other: 'Typically yes — confirm on their feature list'
  },
  {
    label: 'Encryption model (LoginScout)',
    loginscout: 'Vault encrypted in the browser (AES-256-GCM); not zero-knowledge (4-digit PIN, Google mode keeps a key)',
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
