/** Short definitions for the glossary hub. One page — not a thin URL per synonym. */

export const glossaryTerms = [
  {
    id: 'gaming-alt',
    term: 'Gaming alt',
    definition:
      'A second (or third) game or launcher identity you own — a Steam, Epic, or Roblox user besides your main. Each alt should have its own vault card with login, recovery, and MFA. Not someone else’s account.',
    href: '/guides/organize-gaming-alt-accounts',
    linkLabel: 'Organize gaming alt accounts'
  },
  {
    id: 'steam-guard-backup',
    term: 'Steam Guard backup',
    definition:
      'The spare codes or recovery options Steam gives you when you turn on Steam Guard. Store them next to the Steam login. Losing the authenticator without backups is how an alt gets locked out.',
    href: '/authenticator',
    linkLabel: 'Authenticator page'
  },
  {
    id: 'launcher-recovery-email',
    term: 'Launcher recovery email',
    definition:
      'The inbox a store (Steam, Epic, Xbox, PlayStation, Roblox) will use to reset a password or send a Guard code. If you used temp mail for signup, that inbox is the recovery email until you change it.',
    href: '/guides/temp-email-for-game-signups',
    linkLabel: 'Temp email for game signups'
  },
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
      'A disposable inbox for verification messages so a new site does not have to learn your real address. LoginScout Premium can issue a vault-tied address you keep and reuse — permanent temp mail versus a public 10-minute dump. Free stores a recovery email you type; it does not issue the mailbox.',
    href: '/temporary-email',
    linkLabel: 'Permanent temp mail'
  },
  {
    id: 'hide-my-email',
    term: 'Hide my email',
    definition:
      'An alias that typically forwards into your real inbox (Proton Pass documents this on proton.me/pass). It is not the same as a LoginScout-issued disposable mailbox, which is Premium and sits in the vault next to the login.',
    href: '/compare/loginscout-vs-proton-pass',
    linkLabel: 'LoginScout vs Proton Pass'
  },
  {
    id: 'public-temp-mail',
    term: 'Public temp-mail',
    definition:
      'A shared disposable inbox on a site such as Guerrilla Mail or Temp-Mail.org. Anyone with the address can often read it, and the mailbox is short-lived. LoginScout Premium issues a private vault-tied inbox instead; Free can still store whichever address you used.',
    href: '/compare/loginscout-vs-temp-mail',
    linkLabel: 'LoginScout vs public temp-mail'
  },
  {
    id: 'public-receive-sms',
    term: 'Public receive-SMS',
    definition:
      'A shared disposable phone inbox on a site such as SMS24, Quackr, or Receive-SMSS. Anyone who opens the same number can often read the code. LoginScout Premium can order a private 5sim burner line in the vault instead; Free can still store whichever number you used.',
    href: '/compare/loginscout-vs-receive-sms',
    linkLabel: 'LoginScout vs public receive-SMS'
  },
  {
    id: 'burner-number',
    term: 'Burner number',
    definition:
      'A short-lived phone line used to receive one SMS verification code. LoginScout buys these through 5sim for Premium vaults, with a monthly quota. Not a personal phone plan.',
    href: '/guides/burner-sms-for-game-signups',
    linkLabel: 'Burner SMS for game signups'
  },
  {
    id: 'totp',
    term: 'TOTP / authenticator code',
    definition:
      'A 6-digit code that rotates from a shared secret (often an otpauth:// URI). LoginScout can keep those secrets in its Authenticator tab, saved only on this device. Recovery codes from the original site are still the spare key.',
    href: '/authenticator',
    linkLabel: 'Authenticator page'
  },
  {
    id: 'pin-vault',
    term: 'PIN vault',
    definition:
      'A LoginScout vault unlocked with a username and 4-digit PIN. Contents are encrypted in the browser with a key made from the PIN. We store a check value made from the username and PIN to sign you in, and support cannot reset the PIN.'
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
      'Every LoginScout vault, free or paid, is saved to your account in encrypted form so you can use it on another device. It is not an unlocked password list in the cloud. 2FA codes and quick notes are not synced; they stay on the device.'
  },
  {
    id: 'account-generator',
    term: 'Account generator',
    definition:
      'In search, this often means a site that spits out stolen logins. LoginScout’s account-generator page is a signup kit: password storage, optional Premium temp mail, optional SMS — you still create the account on the real platform.',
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
