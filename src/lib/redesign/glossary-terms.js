/** Short definitions for the glossary hub. One page — not a thin URL per synonym. */

export const glossaryTerms = [
  {
    id: 'account-library',
    term: 'Account library',
    definition:
      'LoginScout’s list of logins you saved: platform, credentials, status, notes, and related context on one card per account.'
  },
  {
    id: 'temporary-email',
    term: 'Temporary email',
    definition:
      'A disposable inbox for verification messages so a new site does not have to learn your real address. In LoginScout this is a Premium vault inbox, not a public dump.',
    href: '/temporary-email',
    linkLabel: 'Temporary email guide'
  },
  {
    id: 'burner-number',
    term: 'Burner number',
    definition:
      'A short-lived phone line used to receive one SMS verification code. LoginScout buys these through 5sim for Premium vaults, with a monthly quota. Not a personal phone plan.',
    href: '/burner-numbers',
    linkLabel: 'Burner numbers guide'
  },
  {
    id: 'totp',
    term: 'TOTP / authenticator code',
    definition:
      'A 6-digit code that rotates from a shared secret (often an otpauth:// URI). LoginScout can store those secrets next to the login. Recovery codes from the original site are still the spare key.',
    href: '/authenticator',
    linkLabel: 'Authenticator page'
  },
  {
    id: 'pin-vault',
    term: 'PIN vault',
    definition:
      'A LoginScout vault unlocked with a username and PIN. Contents are encrypted in the browser. The PIN does not leave the browser, and support cannot reset it.'
  },
  {
    id: 'google-convenience-mode',
    term: 'Google convenience mode',
    definition:
      'Optional Google sign-in where LoginScout stores a vault key and releases it only to your authenticated Google session on this site. It is not zero-knowledge. See Privacy and Security.',
    href: '/security',
    linkLabel: 'Security'
  },
  {
    id: 'ciphertext-sync',
    term: 'Encrypted cloud sync',
    definition:
      'Premium option that stores the encrypted vault blob so you can use another device. It is not an unlocked password list in the cloud.'
  },
  {
    id: 'account-generator',
    term: 'Account generator',
    definition:
      'In search, this often means a site that spits out stolen logins. LoginScout’s account-generator page is a signup kit: password storage, optional temp mail, optional SMS — you still create the account on the real platform.',
    href: '/account-generator',
    linkLabel: 'Account generator page'
  },
  {
    id: 'loginscout-vs-login-scout',
    term: 'LoginScout vs “login scout”',
    definition:
      'LoginScout is one word and a software product. “Login scout” as two words is usually Scouts Canada, Skout, or Help Scout. Search engines often rewrite the brand.',
    href: '/what-is-loginscout',
    linkLabel: 'What is LoginScout'
  }
];
