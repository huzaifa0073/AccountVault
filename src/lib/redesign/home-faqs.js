/** Homepage FAQ. Lives apart from seo-pages.js so the homepage does not load every guide catalog. */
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
