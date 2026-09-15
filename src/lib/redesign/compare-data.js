/**
 * Comparison copy. Competitor pricing is not copied here — it changes.
 * Feature claims about LoginScout match Help, Pricing, and Security.
 */

export const compareHub = {
  intro:
    'These pages compare LoginScout to general password managers people already know. They are not “we win every row” scorecards. Check the other product’s site for its current price and plans.',
  links: [
    {
      href: '/compare/loginscout-vs-1password',
      title: 'LoginScout vs 1Password',
      body: 'Consumer password manager vs a gaming login library with temp mail and burner SMS.'
    },
    {
      href: '/compare/loginscout-vs-bitwarden',
      title: 'LoginScout vs Bitwarden',
      body: 'Open-source password manager vs LoginScout’s vault-plus-signup-tools model.'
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
      'LoginScout is a gaming-oriented login library with optional temp email and burner SMS. 1Password is a general password manager with browser autofill. Different jobs — check 1Password.com for their pricing.',
    lede:
      'If you need autofill in the browser and a mature family or business vault, look at 1Password. If you need a library for game logins plus disposable mail and SMS checks, look at LoginScout. Many people can use both.',
    sections: [
      {
        heading: 'When a gaming library is the missing piece',
        paragraphs: [
          '1Password is a general password manager. LoginScout is a web vault for launcher alts, recovery notes, TOTP, and — on Premium — a disposable inbox or SMS line for a signup you own.',
          'Do not migrate payroll or banking here to “replace” 1Password. Check 1password.com for their current plans. We do not invent their prices.'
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
