/** Core commercial/trust landings. Claims match the live product and legal pages. */

export const corePages = {
  features: {
    path: '/features',
    kicker: 'Features',
    title: 'LoginScout features: vault, temp email, MFA, and burner numbers',
    metaTitle: 'Features — vault, temp email, MFA, burner numbers | LoginScout',
    description:
      'See what LoginScout actually includes: an encrypted account library, authenticator codes, notes, optional Premium temp mail and burner SMS, and appearance controls.',
    lede:
      'LoginScout is a private library for logins you own. The features below are in the product today — not a roadmap dressed up as a feature list.',
    primaryCta: 'Create a free vault',
    primaryHref: '/signup',
    secondaryCta: 'See pricing',
    secondaryHref: '/pricing',
    image: '/og/loginscout.jpg',
    ogImage: '/og/loginscout.jpg',
    breadcrumbs: [
      { href: '/', name: 'Home' },
      { href: '/features', name: 'Features' }
    ],
    benefitsHeading: 'What you can keep in one place',
    howTo: {
      name: 'How to use LoginScout features',
      description: 'Create a vault, add logins, then use notes, authenticators, and Premium tools when you need them.'
    },
    benefits: [
      {
        title: 'Account library',
        body: 'Search and filter logins by platform. Each card can hold credentials, status, tags, recovery notes, and linked profiles.'
      },
      {
        title: 'Authenticator (TOTP)',
        body: 'Import otpauth secrets, watch 6-digit codes rotate, and keep backups next to the login they protect.'
      },
      {
        title: 'Notes beside the password',
        body: 'Color-coded notes for recovery steps, PINs you trust, and setup reminders — not a separate app.'
      },
      {
        title: 'Premium temp mail and burner SMS',
        body: 'Disposable inboxes and short-lived 5sim numbers for verification on accounts you own. Usage is limited; providers can be unavailable.'
      }
    ],
    steps: [
      {
        title: 'Create a free vault',
        body: 'Sign up with a username and PIN, or continue with Google. The free plan holds up to five accounts with local encryption, notes, authenticator codes, and encrypted backups.'
      },
      {
        title: 'Add the logins you already have',
        body: 'Save platform, username, password, and the recovery context you would otherwise lose in Discord or a spreadsheet.'
      },
      {
        title: 'Turn on extra tools when you need them',
        body: 'Use MFA for logins that already have TOTP. Upgrade to Premium if you need a larger library, a private temp mailbox, or burner numbers.'
      }
    ],
    sections: [
      {
        heading: 'What LoginScout is not',
        paragraphs: [
          'It is not a browser extension that auto-fills Steam or Chrome. It is not a shop that generates or sells game accounts. It does not claim SOC 2, ISO, or insurance certifications on this site.',
          'Use a general password manager for banks and identity if you already have one. LoginScout is built for the pile of gaming and service logins, plus optional Premium temp mail and SMS checks those signups demand.'
        ],
        links: [
          { href: '/account-generator', label: 'Account generator (signup kit)' },
          { href: '/security', label: 'How encryption works' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Is temp mail on the free plan?',
        answer:
          'No. A LoginScout-issued disposable inbox and burner numbers are Premium. The free vault still stores logins, notes, authenticator codes, and the recovery email you put on each library card — it does not issue a vault-tied temp mailbox. See Pricing for current plans.'
      },
      {
        question: 'Does LoginScout auto-fill passwords in games?',
        answer:
          'No. You copy from the library. That is intentional — the vault is a place you open on purpose.'
      },
      {
        question: 'Is LoginScout a replacement for 1Password, Bitwarden, or Proton Pass?',
        answer:
          'No. Those are general password managers. LoginScout is a gaming login library with optional Premium temp mail and burner SMS. Keep the manager you already audit for banks. See the compare pages for Proton Pass hide-my-email vs a vault inbox, and for 1Password or Bitwarden.'
      },
      {
        question: 'Is LoginScout the same as Guerrilla Mail or Temp-Mail.org?',
        answer:
          'No. Public temp-mail dumps are shared and short-lived. A LoginScout-issued inbox is Premium and tied to your vault next to the login. Free can still store whichever address you used.'
      }
    ],
    related: [
      { href: '/how-it-works', label: 'How it works' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/authenticator', label: 'Authenticator' },
      { href: '/temporary-email', label: 'Permanent temp mail' },
      { href: '/burner-numbers', label: 'Burner numbers' },
      { href: '/integrations', label: 'Integrations' },
      { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alts' },
      { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
      { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
      { href: '/compare/loginscout-vs-proton-pass', label: 'LoginScout vs Proton Pass' },
      { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' }
    ]
  },
  'how-it-works': {
    path: '/how-it-works',
    kicker: 'How it works',
    title: 'How LoginScout works: create a vault, save logins, unlock on this device',
    metaTitle: 'How LoginScout works: create a vault and save logins',
    description:
      'Create a PIN-protected vault, add gaming and service logins, then search them later. The vault is encrypted on your device before it syncs. There is no PIN reset inbox.',
    lede:
      'LoginScout is a browser vault you unlock locally. You add accounts you own. You search them when you need them. Your vault is encrypted on your device with AES-256-GCM before it is saved to your account.',
    primaryCta: 'Create a free vault',
    primaryHref: '/signup',
    secondaryCta: 'Security details',
    secondaryHref: '/security',
    image: '/og/loginscout.jpg',
    ogImage: '/og/loginscout.jpg',
    breadcrumbs: [
      { href: '/', name: 'Home' },
      { href: '/how-it-works', name: 'How it works' }
    ],
    benefitsHeading: 'The loop',
    howTo: {
      name: 'How LoginScout works',
      description: 'Create a vault, store logins with notes and MFA, unlock on this device, and sync the encrypted vault.'
    },
    benefits: [
      {
        title: 'Unlock on the device in front of you',
        body: 'Username and PIN vaults derive a key from your PIN in the browser, then encrypt the vault with AES-256-GCM. We do not reset forgotten PINs.'
      },
      {
        title: 'Google convenience mode is different',
        body: 'If you sign in with Google convenience mode, we store a vault key and release it only to your authenticated Google session on this site. That mode is not zero-knowledge. Privacy Policy has the exact wording.'
      },
      {
        title: 'Sync stores the encrypted vault',
        body: 'Every vault, free or paid, is saved to your account in encrypted form so it can sync. 2FA codes and quick notes are saved only on this device.'
      },
      {
        title: 'You bring the accounts',
        body: 'Nothing here creates Steam, Epic, or Roblox accounts. The vault stores credentials you add.'
      }
    ],
    steps: [
      {
        title: 'Create a vault',
        body: 'Pick a username and 4-digit PIN, or continue with Google. No card is required for the free plan.'
      },
      {
        title: 'Add library cards',
        body: 'Platform, credentials, notes, tags, linked profiles, and optional authenticator secrets sit on one card.'
      },
      {
        title: 'Find it later',
        body: 'Search and filters beat a spreadsheet. Favorites should be the few logins you open every week.'
      },
      {
        title: 'Export a backup before you change devices',
        body: 'Import restores the encrypted package. You unlock with the same PIN. If you forget the PIN, we do not reset it.'
      }
    ],
    sections: [
      {
        heading: 'Free vs Premium in this flow',
        paragraphs: [
          'Free: up to five accounts, local encryption, encrypted cloud sync, quick links, notes and authenticator codes, recovery email stored on each card, encrypted backups. Premium: up to 100 accounts, a private vault-tied disposable inbox, and burner numbers via 5sim with a monthly quota.',
          'Prices are on the pricing page. Features and limits can change; Terms says so explicitly.'
        ],
        links: [
          { href: '/pricing', label: 'Pricing' },
          { href: '/features', label: 'Feature list' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Where is my data stored?',
        answer:
          'Your vault is encrypted on your device with AES-256-GCM, then saved to your account on our servers so it can sync. Google convenience mode also stores a vault key for that Google session. 2FA codes and quick notes are saved only on this device. See Privacy and Security.'
      },
      {
        question: 'Can support recover my PIN?',
        answer:
          'No. That is the tradeoff of a vault that cannot be reset by email.'
      },
      {
        question: 'Does Free issue a LoginScout temp inbox?',
        answer:
          'No. Free stores notes, authenticator codes, and the recovery email you type on each card. A LoginScout-issued disposable inbox and burner SMS are Premium.'
      }
    ],
    related: [
      { href: '/security', label: 'Security' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/faq', label: 'FAQ' },
      { href: '/help', label: 'Help center' },
      { href: '/integrations', label: 'Integrations' },
      { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alts' },
      { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
      { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
      { href: '/compare/loginscout-vs-proton-pass', label: 'LoginScout vs Proton Pass' },
      { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' }
    ]
  },
  security: {
    path: '/security',
    kicker: 'Security',
    title: 'LoginScout security: on-device encryption, PIN unlock, and its limits',
    metaTitle: 'Security and encryption | LoginScout',
    description:
      'How LoginScout encrypts vault contents in the browser, what Google convenience mode changes, and which claims we do not make. No invented certifications.',
    lede:
      'This page restates what Privacy, Help, and the encryption guide already say. We do not list SOC 2, ISO 27001, pentest badges, or insurance — those are not published here.',
    primaryCta: 'Read the encryption guide',
    primaryHref: '/blog/local-encryption-basics',
    secondaryCta: 'Privacy Policy',
    secondaryHref: '/privacy',
    image: '/og/loginscout.jpg',
    ogImage: '/og/loginscout.jpg',
    breadcrumbs: [
      { href: '/', name: 'Home' },
      { href: '/security', name: 'Security' }
    ],
    benefitsHeading: 'What we can honestly say',
    stepsHeading: 'How the vault is protected',
    steps: [
      {
        title: 'Vault items encrypt on your device',
        body: 'Your vault (logins, card notes, recovery details, and profile) is encrypted on your device with AES-256-GCM before it is saved to your account.'
      },
      {
        title: 'A 4-digit PIN has limits',
        body: 'To sign you in, we store a check value made from your username and PIN. A 4-digit PIN is short, so someone with our database could guess it. There is no PIN-reset email.'
      },
      {
        title: 'Every vault syncs encrypted',
        body: 'Free and paid vaults are saved to your account in encrypted form so they can sync. 2FA codes and quick notes are not in the vault; they are saved only on this device.'
      },
      {
        title: 'Google convenience mode is not zero-knowledge',
        body: 'We store a random vault key and release it only to your authenticated Google session on this site.'
      }
    ],
    benefits: [
      {
        title: 'Payments',
        body: 'Billing goes through Stripe. We do not store full card numbers. That is in the Privacy Policy.'
      },
      {
        title: 'Temp mail and burners',
        body: 'Disposable inboxes store messages sent to addresses we issue. Burner numbers are purchased through 5sim; we keep order identifiers to show SMS and enforce quota.'
      },
      {
        title: 'What this is not',
        body: 'Not a guarantee against phishing, malware, or a stolen unlocked session. Lock the vault. Do not paste cookies or share logins you do not own.'
      },
      {
        title: 'Open questions',
        body: 'Independent audit reports are not published on this site. If that changes, this page should link the real report — not a placeholder badge.'
      }
    ],
    sections: [
      {
        heading: 'Related reading',
        paragraphs: [
          'The blog post on local encryption is the longer explanation of PIN-derived keys and backups. Privacy is the legal version. Terms covers Premium and third-party providers.'
        ],
        links: [
          { href: '/blog/local-encryption-basics', label: 'Local encryption basics' },
          { href: '/privacy', label: 'Privacy Policy' },
          { href: '/terms', label: 'Terms' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Is LoginScout zero-knowledge?',
        answer:
          'No. Vaults are encrypted on your device before they are saved, but we store a check value made from your username and 4-digit PIN, and Google convenience mode stores a vault key on our servers. So neither mode is zero-knowledge.'
      },
      {
        question: 'Do you have a bug bounty?',
        answer:
          'No public bounty program is listed on this site. Email hello@loginscout.com for security issues. Do not file a fake CVE page here.'
      }
    ],
    related: [
      { href: '/how-it-works', label: 'How it works' },
      { href: '/privacy', label: 'Privacy' },
      { href: '/integrations', label: 'Integrations' },
      { href: '/blog/mfa-import-checklist', label: 'MFA import checklist' }
    ]
  },
  faq: {
    path: '/faq',
    kicker: 'FAQ',
    title: 'LoginScout FAQ: vaults, Premium, temp email, and “login scout” search',
    metaTitle: 'FAQ — vault, temp email, and encryption | LoginScout',
    description:
      'Answers about LoginScout vaults, encryption, Premium limits, temporary email, burner numbers, and why Google rewrites LoginScout to Login Scout.',
    lede:
      'Short answers for the questions that show up in search and in the product. Help Center is the getting-started version of the same facts.',
    primaryCta: 'Create a free vault',
    primaryHref: '/signup',
    secondaryCta: 'Help Center',
    secondaryHref: '/help',
    image: '/og/loginscout.jpg',
    ogImage: '/og/loginscout.jpg',
    breadcrumbs: [
      { href: '/', name: 'Home' },
      { href: '/faq', name: 'FAQ' }
    ],
    benefitsHeading: 'Start here',
    steps: [
      {
        title: 'What is LoginScout?',
        body: 'A private library for gaming and service logins you own, with notes, authenticator codes, and optional Premium temp mail and burner numbers.'
      },
      {
        title: 'Is this Scouts Canada?',
        body: 'No. LoginScout is software at loginscout.com. Google, Bing, and DuckDuckGo often rewrite the name to “login scout.” Bookmark the one-word domain.'
      },
      {
        title: 'Do I need a card?',
        body: 'No. Create a free vault first. Premium is optional.'
      }
    ],
    benefits: [
      {
        title: 'Free plan',
        body: 'Up to five saved accounts, local encryption, notes, authenticator codes, recovery email stored on each card, and encrypted backups. A LoginScout-issued disposable inbox is Premium.'
      },
      {
        title: 'Premium',
        body: '$4.99 per month or $49 per year as shown on the pricing page. Yearly billing currently advertises a 3-day free trial. Up to 100 accounts, private temp mailbox, burner SMS quota via 5sim.'
      },
      {
        title: 'Account generator?',
        body: 'It is a signup kit and a vault — not a shop of Steam or Fortnite accounts.'
      },
      {
        title: 'Still stuck?',
        body: 'Help Center, Contact, or Instagram @login_scout. Email hello@loginscout.com for billing.'
      }
    ],
    sections: [
      {
        heading: 'Where to go next',
        paragraphs: [
          'Product depth lives on Features, Security, and the keyword guides. This FAQ is for the questions people type, not a second homepage.'
        ],
        links: [
          { href: '/what-is-loginscout', label: 'What is LoginScout' },
          { href: '/features', label: 'Features' },
          { href: '/help', label: 'Help Center' }
        ]
      }
    ],
    faqs: [
      {
        question: 'What is LoginScout?',
        answer:
          'LoginScout is a private library for gaming and service logins. It stores accounts on your device with encryption, and optional Premium tools add temporary email, burner numbers, and a larger library.',
        /** Android app (Google Play): burner numbers are not in the app. */
        appAnswer:
          'LoginScout is a private library for gaming and service logins. It stores accounts on your device with encryption, and optional Premium tools add temporary email and a larger library.'
      },
      {
        question: 'I searched “login scout” — is this Scouts Canada?',
        answer:
          'No. LoginScout is account-storage software at loginscout.com. Scouts Canada, Scoutbook, and Skout are unrelated. Search engines often split the name into two words.'
      },
      {
        question: 'Is there a temporary email address I can use for signups?',
        answer:
          'Premium vaults include a private disposable inbox so you can sign up without handing every launcher your real email. Free still lets you store the recovery address you already use on the library card. Do not use disposable inboxes for banks or identity.'
      },
      {
        question: 'Is temp mail on the free plan?',
        answer:
          'No. A LoginScout-issued disposable inbox and burner numbers are Premium. The free vault still stores logins, notes, authenticator codes, and the recovery email you put on each library card.',
        appAnswer:
          'No. A LoginScout-issued disposable inbox is Premium. The free vault still stores logins, notes, authenticator codes, and the recovery email you put on each library card.'
      },
      {
        question: 'Can I get a burner number for SMS verification?',
        answer:
          'Premium includes a monthly burner-number quota for SMS codes through 5sim. Numbers are short-lived verification lines, not a personal phone plan, and they are meant for accounts you own.',
        /** Android app: burner numbers are not in the app, so this question is left out. */
        appHidden: true
      },
      {
        question: 'Is LoginScout an account generator?',
        answer:
          'It is a signup kit and a vault — passwords, temp email, optional SMS, and storage — not a shop that generates or sells Steam, Fortnite, or streaming accounts.',
        appAnswer:
          'It is a signup kit and a vault — passwords, temp email, and storage — not a shop that generates or sells Steam, Fortnite, or streaming accounts.'
      },
      {
        question: 'Is my vault encrypted?',
        answer:
          'Yes. Your vault is encrypted on your device with AES-256-GCM before it is saved to your account. It is not zero-knowledge: a 4-digit PIN can be guessed by someone with our database, and Google convenience mode keeps a vault key for that Google session. 2FA codes and quick notes are saved only on this device.'
      },
      {
        question: 'Does LoginScout auto-fill Steam or the browser?',
        answer: 'No. You copy from the library. It is not a browser extension.'
      },
      {
        question: 'Where is LoginScout based?',
        answer: 'LoginScout is made in Toronto, Canada. Contact: hello@loginscout.com and Instagram @login_scout.'
      },
      {
        question: 'Is LoginScout the same as Proton Hide my email or Guerrilla Mail?',
        answer:
          'No. Proton Pass hide-my-email aliases typically forward into Proton Mail. Guerrilla Mail and Temp-Mail.org are public dumps. LoginScout Premium issues a private vault-tied inbox; Free only stores the address you type. See the Proton Pass and public temp-mail compare pages.',
        /** Android app: the compare pages are not in the app. */
        appAnswer:
          'No. Proton Pass hide-my-email aliases typically forward into Proton Mail. Guerrilla Mail and Temp-Mail.org are public dumps. LoginScout Premium issues a private vault-tied inbox; Free only stores the address you type.'
      }
    ],
    related: [
      { href: '/help', label: 'Help Center' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/what-is-loginscout', label: 'What is LoginScout' },
      { href: '/integrations', label: 'Integrations' },
      { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alts' },
      { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
      { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
      { href: '/compare/loginscout-vs-proton-pass', label: 'LoginScout vs Proton Pass' },
      { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' },
      { href: '/glossary', label: 'Glossary' }
    ]
  },
  'use-cases': {
    path: '/use-cases',
    kicker: 'Use cases',
    title: 'Who LoginScout is for: gaming logins, alts you own, and signup kits',
    metaTitle: 'Use cases — organize gaming alts and signups | LoginScout',
    description:
      'LoginScout is for people who keep many game and service logins they own — plus temp email and SMS checks for new signups. Not for stolen accounts or every industry vertical.',
    lede:
      'We are not going to publish “LoginScout for plumbers” pages. These are the jobs the product actually does.',
    primaryCta: 'Create a free vault',
    primaryHref: '/signup',
    secondaryCta: 'See features',
    secondaryHref: '/features',
    image: '/og/loginscout.jpg',
    ogImage: '/og/loginscout.jpg',
    breadcrumbs: [
      { href: '/', name: 'Home' },
      { href: '/use-cases', name: 'Use cases' }
    ],
    benefitsHeading: 'Fits',
    steps: [
      {
        title: 'Gaming account collectors',
        body: 'Steam, Epic, consoles, trackers, and recovery inboxes on one card instead of a spreadsheet.'
      },
      {
        title: 'Alts you are allowed to use',
        body: 'Separate library cards per identity you own. Sharing one Social Club login with strangers is still a bad idea — the vault will not make that legitimate.'
      },
      {
        title: 'New signups with verification',
        body: 'Premium temp mail and burner SMS for launches you do not want on your real inbox, then save the password beside the inbox that received the code.'
      }
    ],
    benefits: [
      {
        title: 'Not a fit',
        body: 'Banks and payroll should stay in a general password manager if you already audit one. LoginScout does not auto-fill the web.'
      },
      {
        title: 'Not a fit',
        body: 'Buying, selling, or stuffing stolen game accounts. Terms and the account-generator page say no.'
      },
      {
        title: 'Not a fit',
        body: 'Under-13 workarounds. Game how-tos tell parents to use official family tools.'
      },
      {
        title: 'Related guides',
        body: 'How-to pages for Fortnite, GTA, Minecraft, Roblox, and ARK explain official signup, then storage — not generators.'
      }
    ],
    sections: [
      {
        heading: 'Keep reading',
        paragraphs: [
          'If you manage a pile of launchers, start with the gaming password manager page. If you only needed temp mail, start there. If you thought this was Scouts Canada, read What is LoginScout.'
        ],
        links: [
          { href: '/gaming-password-manager', label: 'Gaming password manager' },
          { href: '/guides', label: 'Guides' },
          { href: '/what-is-loginscout', label: 'What is LoginScout' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Can teams use LoginScout as a company password manager?',
        answer:
          'The product is a personal vault with PIN or Google unlock, not a documented SSO admin console for enterprises. Do not treat it as 1Password Business.'
      },
      {
        question: 'Can I keep Proton Hide my email or a public temp-mail address in LoginScout?',
        answer:
          'Yes. Free stores the recovery email you put on each card — including a Proton alias or a public dump you already used. A LoginScout-issued mailbox is Premium. See LoginScout vs Proton Pass and LoginScout vs public temp-mail.'
      }
    ],
    related: [
      { href: '/features', label: 'Features' },
      { href: '/guides', label: 'Guides' },
      { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' },
      { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
      { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
      { href: '/compare', label: 'Compare' },
      { href: '/compare/loginscout-vs-proton-pass', label: 'LoginScout vs Proton Pass' },
      { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' }
    ]
  },
  authenticator: {
    path: '/authenticator',
    kicker: 'Authenticator',
    title: 'Authenticator codes in LoginScout: TOTP in the same app',
    metaTitle: 'Authenticator and TOTP codes | LoginScout',
    description:
      'Keep TOTP authenticator codes in the same app as your logins. Codes in the 2FA tab are saved only on this device. Store recovery codes in card notes.',
    lede:
      'LoginScout MFA is for secrets you import. It is not Google Authenticator as a downloadable mobile OS app, and it will not log you into Steam by itself.',
    primaryCta: 'Create a free vault',
    primaryHref: '/signup',
    secondaryCta: 'MFA import checklist',
    secondaryHref: '/blog/mfa-import-checklist',
    image: '/blog/mfa-import-checklist.jpg',
    ogImage: '/og/loginscout.jpg',
    breadcrumbs: [
      { href: '/', name: 'Home' },
      { href: '/features', name: 'Features' },
      { href: '/authenticator', name: 'Authenticator' }
    ],
    howTo: {
      name: 'How to move authenticator codes into LoginScout',
      description: 'Export otpauth secrets, import them, match codes, and keep a copy.'
    },
    benefitsHeading: 'Why keep TOTP in LoginScout',
    benefits: [
      {
        title: 'Codes in the same app',
        body: 'You are not hunting a second app named something you forgot while the login is in a spreadsheet.'
      },
      {
        title: 'Import, then verify',
        body: 'Paste otpauth:// URIs or import JSON. Confirm the 6-digit code matches the old app before you delete anything.'
      },
      {
        title: 'Recovery codes still matter',
        body: 'Keep printed or offline backup codes from the original service. TOTP apps fail; recovery codes are the spare key.'
      },
      {
        title: 'Not a replacement for platform 2FA setup',
        body: 'You still enable 2FA on Epic, Steam, Microsoft, or Roblox using their official settings. LoginScout stores the secret you already created.'
      }
    ],
    steps: [
      {
        title: 'Export or photograph secrets you still need',
        body: 'Codes stop working the moment the old authenticator is wiped. The checklist post walks through this.'
      },
      {
        title: 'Import into LoginScout MFA',
        body: 'Paste otpauth URIs or use a JSON export. Name each entry so search works.'
      },
      {
        title: 'Match codes, and keep a copy',
        body: '2FA codes are saved only on this device and are not in your vault backup. Use Export in the 2FA tab, or keep your old app, before you rely on LoginScout alone.'
      }
    ],
    sections: [
      {
        heading: 'Related',
        paragraphs: [
          'Gaming password manager explains the library. Security explains encryption. The blog checklist is the operational version of this page.'
        ],
        links: [
          { href: '/blog/mfa-import-checklist', label: 'MFA import checklist' },
          { href: '/gaming-password-manager', label: 'Gaming password manager' },
          { href: '/security', label: 'Security' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Can I import from Google Authenticator?',
        answer:
          'If you can export otpauth URIs or a compatible JSON backup from your current app, you can paste them in. We do not publish a guaranteed one-click importer for every vendor’s proprietary format.'
      },
      {
        question: 'Does this work offline on a phone?',
        answer:
          'LoginScout is a web app. Use it when you can open the vault. It is not marketed as an iOS/Android store authenticator with offline OS widgets.'
      },
      {
        question: 'Where should recovery codes go?',
        answer:
          'Keep the service’s printed or downloaded recovery codes in vault notes next to that login. TOTP in LoginScout is the rotating code, not a replacement for the spare keys Steam, Epic, or Roblox give you.'
      }
    ],
    related: [
      { href: '/features', label: 'Features' },
      { href: '/blog/mfa-import-checklist', label: 'MFA checklist' },
      { href: '/security', label: 'Security' },
      { href: '/integrations', label: 'Integrations' }
    ]
  },
  integrations: {
    path: '/integrations',
    kicker: 'Integrations',
    title: 'LoginScout integrations: AI apps, Google sign-in, Stripe, and 5sim',
    metaTitle: 'Integrations: AI apps, Google sign-in, Stripe, and 5sim | LoginScout',
    description:
      'Connect AI apps like Claude and ChatGPT to your vault, sign in with Google, pay with Stripe, and get burner numbers through 5sim. No fake marketplace.',
    lede:
      'This is the honest list — not a fake integrations directory. If a provider is down, burner SMS or billing can fail; Terms already says third-party numbers and inboxes are not guaranteed.',
    primaryCta: 'See pricing',
    primaryHref: '/pricing',
    secondaryCta: 'Burner numbers',
    secondaryHref: '/burner-numbers',
    image: '/og/loginscout.jpg',
    ogImage: '/og/loginscout.jpg',
    breadcrumbs: [
      { href: '/', name: 'Home' },
      { href: '/integrations', name: 'Integrations' }
    ],
    benefitsHeading: 'What is wired today',
    steps: [
      {
        title: 'AI apps (MCP connector)',
        body: 'Claude, ChatGPT, Claude Code, Cursor, VS Code and other MCP apps can search, read and save your logins after you allow them. See the setup guide.'
      },
      {
        title: 'Google sign-in',
        body: 'Optional convenience login. Convenience mode stores a vault key for that Google session and is not zero-knowledge.'
      },
      {
        title: 'Stripe',
        body: 'Premium is billed through Stripe. We do not store full card numbers.'
      },
      {
        title: '5sim',
        body: 'Premium burner numbers are purchased through 5sim. We keep order identifiers to show SMS codes and enforce quota.'
      }
    ],
    benefits: [
      {
        title: 'Not listed',
        body: 'No Steam Web API login, no Epic partner integration, no 1Password import button documented as a productized integration. You type or paste credentials you have.'
      },
      {
        title: 'Instagram',
        body: 'Support and contact, not an in-app login. @login_scout'
      },
      {
        title: 'Temp mail',
        body: 'Addresses are issued by LoginScout for your vault — not a public Guerrilla Mail clone branded as an “integration.”'
      },
      {
        title: 'Want another integration?',
        body: 'Email hello@loginscout.com. Do not assume a logo wall means a live API.'
      }
    ],
    sections: [
      {
        heading: 'What you will actually see in the product',
        paragraphs: [
          'Google is an optional sign-in button when you create a vault. It is not a Chrome password importer and it does not read Gmail. Convenience mode stores a vault key for that Google session — Security and Privacy spell out that this is not zero-knowledge.',
          'Stripe appears only when you upgrade to Premium. Checkout is Stripe-hosted. We do not keep the full card number; billing identifiers are what Privacy already lists.',
          '5sim is how Premium burner SMS is purchased. The short-lived number and inbound texts show in the vault so you can finish a signup you own. There is no 5sim account screen inside LoginScout, and availability follows that provider.',
          'Temp mail is issued by LoginScout for Premium vaults. It is listed here so nobody mistakes it for a Guerrilla Mail or Temp-Mail.org API. Free still stores whichever recovery address you type on the card.'
        ],
        links: [
          { href: '/features', label: 'Features' },
          { href: '/temporary-email', label: 'Permanent temp mail' },
          { href: '/burner-numbers', label: 'Burner numbers' },
          { href: '/pricing', label: 'Pricing' }
        ]
      },
      {
        heading: 'AI apps: the LoginScout connector',
        paragraphs: [
          'LoginScout runs an MCP server at https://loginscout.com/mcp. Add it to Claude, ChatGPT, Claude Code, Cursor, VS Code or another MCP app, sign in to LoginScout and click Allow. The AI can then search your logins, read one when you ask, and save or update logins. It cannot delete anything.',
          'Every connected app is listed in Settings, Connected AI apps, with a log of each password it read and each login it changed. Disconnect cuts it off at once. Each app can read at most 30 passwords an hour. Username and PIN vaults cannot be connected, because LoginScout never has their PIN.'
        ],
        links: [{ href: '/guides/connect-ai-apps', label: 'Connect LoginScout to Claude, ChatGPT and other AI apps' }]
      },
      {
        heading: 'Policies',
        paragraphs: [
          'Privacy describes what we keep for billing and optional tools. Terms covers provider outages.'
        ],
        links: [
          { href: '/privacy', label: 'Privacy' },
          { href: '/terms', label: 'Terms' },
          { href: '/contact', label: 'Contact' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Can I connect LastPass or Bitwarden with one click?',
        answer:
          'No documented one-click import from those products is on this site. You can copy items you own into LoginScout manually.'
      },
      {
        question: 'Is Guerrilla Mail or Proton Hide my email an integration?',
        answer:
          'No. Those are other products. LoginScout Premium issues its own vault inbox; Free can store an address you already have. See the Proton Pass and public temp-mail compare pages — we do not wrap those APIs.'
      }
    ],
    related: [
      { href: '/features', label: 'Features' },
      { href: '/security', label: 'Security' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/temporary-email', label: 'Permanent temp mail' },
      { href: '/burner-numbers', label: 'Burner numbers' },
      { href: '/authenticator', label: 'Authenticator' },
      { href: '/resources', label: 'Resources' },
      { href: '/compare/loginscout-vs-proton-pass', label: 'LoginScout vs Proton Pass' },
      { href: '/compare/loginscout-vs-temp-mail', label: 'LoginScout vs public temp-mail' }
    ]
  }
};
