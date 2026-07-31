/**
 * Password-manager / backup import sources with guided export steps.
 * @typedef {'select' | 'guide' | 'preview' | 'done'} ImportStep
 */

/**
 * @typedef {object} ImportSource
 * @property {string} id
 * @property {string} label
 * @property {string} blurb
 * @property {string} accent
 * @property {string} logo
 * @property {string} [logoBg]
 * @property {'csv' | 'json' | 'auto'} kind
 * @property {string} accept
 * @property {string} [openUrl]
 * @property {string} [openLabel]
 * @property {string[]} steps
 * @property {string} tip
 */

/** @type {ImportSource[]} */
export const IMPORT_SOURCES = [
  {
    id: 'google',
    label: 'Google Password Manager',
    blurb: 'Chrome / passwords.google.com CSV export',
    accent: '#4285F4',
    logo: '/import-brands/google-g.png',
    logoBg: '#ffffff',
    kind: 'csv',
    accept: '.csv,text/csv',
    openUrl: 'https://passwords.google.com/options?ep=1',
    openLabel: 'Open Google Password Manager',
    steps: [
      'Click “Open Google Password Manager” — it jumps straight to export options.',
      'Under Export, choose Download file and unlock with your device password.',
      'Drop the downloaded CSV here. We’ll map name, URL, username, and password automatically.'
    ],
    tip: 'If the page doesn’t open export controls, use Chrome → Passwords and autofill → Google Password Manager → Settings → Export.'
  },
  {
    id: 'apple',
    label: 'Apple Passwords',
    blurb: 'macOS Passwords app or iCloud Keychain CSV',
    accent: '#111111',
    logo: '/import-brands/apple.svg',
    logoBg: '#f4f4f5',
    kind: 'csv',
    accept: '.csv,text/csv',
    openUrl: 'https://support.apple.com/guide/passwords/welcome/mac',
    openLabel: 'Open Apple Passwords help',
    steps: [
      'On a Mac, open the Passwords app (or System Settings → Passwords).',
      'Choose File → Export All Passwords… (or the ••• menu → Export Passwords).',
      'Authenticate with Touch ID / password, save the CSV, then drop it here.'
    ],
    tip: 'Export is available on recent macOS versions. Delete the CSV after importing — it is plaintext.'
  },
  {
    id: 'onepassword',
    label: '1Password',
    blurb: '1Password unencrypted CSV export',
    accent: '#0094FF',
    logo: '/import-brands/1password.svg',
    logoBg: '#E8F4FF',
    kind: 'csv',
    accept: '.csv,text/csv',
    openUrl: 'https://start.1password.com/',
    openLabel: 'Open 1Password',
    steps: [
      'Open 1Password (app or start.1password.com).',
      'Select the items or vault to export → Export → CSV (unencrypted).',
      'Save the file and drop it here. Title, username, password, and URL are detected.'
    ],
    tip: 'Prefer exporting a single vault first if you have a large account — easier to review before import.'
  },
  {
    id: 'dashlane',
    label: 'Dashlane',
    blurb: 'Dashlane CSV export (Dashlane / “Dashpass”)',
    accent: '#0E353D',
    logo: '/import-brands/dashlane.svg',
    logoBg: '#E8F0F1',
    kind: 'csv',
    accept: '.csv,text/csv',
    openUrl: 'https://app.dashlane.com/',
    openLabel: 'Open Dashlane',
    steps: [
      'Sign in at app.dashlane.com (or open the Dashlane desktop app).',
      'Go to My account → Export data → Export to CSV.',
      'Confirm, download the file, and drop it here.'
    ],
    tip: 'Dashlane may email a confirmation link before the download starts.'
  },
  {
    id: 'bitwarden',
    label: 'Bitwarden',
    blurb: 'Bitwarden .csv export',
    accent: '#175DDC',
    logo: '/import-brands/bitwarden.svg',
    logoBg: '#E8EEFB',
    kind: 'csv',
    accept: '.csv,text/csv',
    openUrl: 'https://vault.bitwarden.com/#/tools/export',
    openLabel: 'Open Bitwarden export',
    steps: [
      'Click “Open Bitwarden export” (or Tools → Export vault in the app).',
      'Choose File format → .csv and confirm with your master password.',
      'Drop the CSV here — login items are imported; secure notes without passwords are skipped.'
    ],
    tip: 'JSON exports are not required — CSV is enough for logins.'
  },
  {
    id: 'lastpass',
    label: 'LastPass',
    blurb: 'LastPass CSV export',
    accent: '#D32D27',
    logo: '/import-brands/lastpass.svg',
    logoBg: '#FDECEC',
    kind: 'csv',
    accept: '.csv,text/csv',
    openUrl: 'https://lastpass.com/export.php',
    openLabel: 'Open LastPass export',
    steps: [
      'Open LastPass and go to Advanced Options → Export.',
      'Authenticate, then copy/save the CSV when prompted.',
      'Drop the file here. URL, username, password, and name columns are mapped.'
    ],
    tip: 'If export opens as a browser page, use Save As → .csv before importing.'
  },
  {
    id: 'keepass',
    label: 'KeePass / KeePassXC',
    blurb: 'CSV export from KeePass-family apps',
    accent: '#6CAC4D',
    logo: '/import-brands/keepassxc.svg',
    logoBg: '#EEF7E9',
    kind: 'csv',
    accept: '.csv,text/csv',
    openUrl: 'https://keepass.info/help/base/importexport.html',
    openLabel: 'Open KeePass export help',
    steps: [
      'In KeePassXC: Database → Export → CSV…',
      'In classic KeePass: File → Export → CSV.',
      'Drop the CSV here. Account / Login Name / Password / URL columns are supported.'
    ],
    tip: 'Export only the group you need if the database is large.'
  },
  {
    id: 'csv',
    label: 'Generic CSV',
    blurb: 'Any spreadsheet with username & password columns',
    accent: '#16A34A',
    logo: '/import-brands/csv.svg',
    logoBg: '#F0FDF4',
    kind: 'csv',
    accept: '.csv,text/csv',
    steps: [
      'Export or save your passwords as a .csv file.',
      'Include a header row. Useful columns: name/title, url, username, email, password, notes.',
      'Drop the file here — we auto-detect common header names.'
    ],
    tip: 'Minimum useful columns: username (or email) and password. Name/URL make nicer vault cards.'
  },
  {
    id: 'vault',
    label: 'Account Vault backup',
    blurb: 'Encrypted JSON backup from this app',
    accent: '#0a0a0a',
    logo: '/import-brands/account-vault.svg',
    logoBg: '#f4f4f5',
    kind: 'json',
    accept: 'application/json,.json',
    steps: [
      'Choose an Account Vault backup file (account-vault-backup-….json).',
      'Import replaces the encrypted vault on this device.',
      'You’ll unlock with the PIN that was used when that backup was created.'
    ],
    tip: 'This is a full vault restore — not a merge. Export your current vault first if you need it.'
  }
];

/** @param {string} id */
export function getImportSource(id) {
  return IMPORT_SOURCES.find((s) => s.id === id) || null;
}
