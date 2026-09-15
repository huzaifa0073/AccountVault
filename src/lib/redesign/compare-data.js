/**
 * Comparison copy. Competitor pricing is not copied here — it changes.
 * Feature claims about LoginScout match Help, Pricing, and Security.
 */

export const compareHub = {
  intro:
    'These pages compare LoginScout to general password managers people already know. They are not “we win every row” scorecards. Check the other product’s site for its current price and plans.',
  whoThisIsFor:
    'Use a compare page when you already trust a password manager and you are trying to decide whether a gaming login library is a second tool — not a replacement for banks, family sharing, or browser autofill.',
  howToRead:
    'LoginScout’s job is a private web vault for Steam, Epic, Roblox, and other logins you own, plus optional Premium temp mail and burner SMS. 1Password and Bitwarden’s job is general passwords with official apps and autofill. Many people should keep both.',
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
    }
  ],
  related: [
    { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' },
    { href: '/guides/temp-email-for-game-signups', label: 'Temp email for game signups' },
    { href: '/guides/burner-sms-for-game-signups', label: 'Burner SMS for game signups' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/use-cases', label: 'Who LoginScout is for' },
    { href: '/pricing', label: 'LoginScout pricing' }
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
      'LoginScout is a gaming-oriented login library with optional temp email and burner SMS. 1Password is a general password manager with browser autofill. Different jobs — check 1Password.com for their pricing.',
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
      'Bitwarden is a well-known open-source password manager. LoginScout is a web vault for gaming logins, authenticator codes, and Premium temp mail / burner numbers. Not a drop-in replacement.',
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
    loginscout: 'PIN vaults encrypt in the browser; Google convenience mode is not zero-knowledge',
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
