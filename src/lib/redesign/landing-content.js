/** Marketing copy and fixtures for the landing + blog. */

export const trustedPlatforms = [
  { name: 'Steam', logo: '/brands/steam.png' },
  { name: 'Epic Games', logo: '/brands/fortnite.png' },
  { name: 'PlayStation', logo: '/brands/playstation.png' },
  { name: 'Xbox', logo: '/brands/xbox.png' },
  { name: 'Battle.net', logo: '/brands/battle-net.png' },
  { name: 'Roblox', logo: '/brands/roblox.png' },
  { name: 'Nintendo', logo: '/brands/nintendo.png' },
  { name: 'Minecraft', logo: '/brands/minecraft.png' }
];

export const showcaseFeatures = [
  {
    id: 'library',
    label: 'Library',
    title: 'Every login in one flat library',
    body: 'Search, filter by platform, and open accounts without digging through folders.',
    video: '/demos/library.mp4',
    path: '/app'
  },
  {
    id: 'temp-mail',
    label: 'Temp mail',
    title: 'Disposable inboxes for sign-ups',
    body: 'Create a private address, catch verification codes, and keep spam out of your real email.',
    video: '/demos/temp-mail.mp4',
    path: '/app/temp-mail'
  },
  {
    id: 'mfa',
    label: 'MFA',
    title: 'Authenticator codes that refresh live',
    body: 'Import secrets, export backups, and copy 6-digit codes as they rotate.',
    video: '/demos/mfa.mp4',
    path: '/app/mfa'
  },
  {
    id: 'notes',
    label: 'Notes',
    title: 'Sticky pads beside your vault',
    body: 'Color-coded notes for recovery steps, PINs you trust, and setup reminders.',
    video: '/demos/notes.mp4',
    path: '/app/notes'
  },
  {
    id: 'burner',
    label: 'Burner',
    title: 'Burner numbers for SMS checks',
    body: 'Generate a disposable line when a site wants a phone — preview UI ready for real carriers.',
    video: '/demos/burner.mp4',
    path: '/app/burner'
  },
  {
    id: 'themes',
    label: 'Themes',
    title: 'Appearance that matches your desk',
    body: 'Mix mint accents, glass surfaces, grids, and CTA styles until it feels like yours.',
    video: '/demos/themes.mp4',
    path: '/app/settings'
  }
];

export const testimonials = [
  {
    id: 't1',
    quote:
      'I finally stopped bouncing between Notes, a spreadsheet, and three password apps. The library view is stupidly calm.',
    name: 'Maya R.',
    role: 'PC collector · 80+ accounts'
  },
  {
    id: 't2',
    quote:
      'Temp mail + MFA in the same vault is the combo. Sign up, grab the code, save the login — done in one place.',
    name: 'Jonah K.',
    role: 'Console trader'
  },
  {
    id: 't3',
    quote:
      'Themes aren’t just skins. Glass + mint on a dark desk makes the vault feel intentional, not like another SaaS admin.',
    name: 'Priya S.',
    role: 'Indie studio ops'
  }
];

export const blogPosts = [
  {
    slug: 'organize-gaming-logins',
    title: 'How to organize gaming logins without a messy spreadsheet',
    excerpt:
      'A simple library model beats nested folders when you manage Steam, Epic, consoles, and recovery emails together.',
    date: '2026-07-12',
    readTime: '5 min',
    tag: 'Guides',
    cover: 'library'
  },
  {
    slug: 'temp-mail-for-signups',
    title: 'Why disposable inboxes belong next to your password vault',
    excerpt:
      'Keep verification codes close to the account they unlock — and keep marketing spam out of your real inbox.',
    date: '2026-07-18',
    readTime: '4 min',
    tag: 'Product',
    cover: 'mail'
  },
  {
    slug: 'local-encryption-basics',
    title: 'Local encryption basics for account collectors',
    excerpt:
      'What “encrypted on this device” means in practice, when cloud sync helps, and how PIN unlock fits the model.',
    date: '2026-07-24',
    readTime: '6 min',
    tag: 'Security',
    cover: 'lock'
  },
  {
    slug: 'mfa-import-checklist',
    title: 'Moving authenticator codes without losing access',
    excerpt:
      'A checklist for exporting TOTP secrets, verifying codes, and retiring your old authenticator safely.',
    date: '2026-07-28',
    readTime: '5 min',
    tag: 'Guides',
    cover: 'mfa'
  }
];

/** @param {string} slug */
export function getBlogPost(slug) {
  return blogPosts.find((p) => p.slug === slug) || null;
}

/** Longer bodies for blog post pages. */
export const blogBodies = {
  'organize-gaming-logins': [
    'Most collectors start with a notes app, then a sheet, then a password manager that was never designed for linked consoles and recovery emails.',
    'Account Vault treats every login as a library card: platform, credentials, status, and the links that matter — tracker pages, Discord tags, recovery inboxes.',
    'Start with three categories you already use (Gaming, Email, Social). Tag the rest later. Favorites should be the five accounts you open every week, not everything you own.',
    'When a season pass expires, mark the account Expired instead of deleting it. Future-you will thank present-you when the store email still matters.'
  ],
  'temp-mail-for-signups': [
    'Throwaway inboxes used to live in a separate tab farm. That friction is why people reuse personal email for every launch title.',
    'Keeping temp mail beside the vault means the verification code and the saved password share the same workspace.',
    'Use a fresh address for launches you do not trust yet. Promote the inbox to “kept” only when the account is worth keeping long-term.',
    'Still use your real email for banks, stores, and anything tied to identity. Disposable mail is for curiosity, not payroll.'
  ],
  'local-encryption-basics': [
    '“Encrypted on this device” means the readable vault never sits in plain localStorage. A PIN-derived key unlocks ciphertext in the browser.',
    'Cloud sync, when enabled, moves the encrypted blob — not your unlocked password list — so a sync target without your PIN stays opaque.',
    'Export a backup before you change devices. Import restores the encrypted package; you unlock with the same PIN you used when you exported.',
    'If you forget the PIN, there is no backdoor. That is the tradeoff of a vault that cannot be reset by a support inbox.'
  ],
  'mfa-import-checklist': [
    'Before you leave an authenticator app, export or photograph every otpauth secret you still need. Codes stop working the moment the old app is wiped.',
    'In Account Vault MFA, paste otpauth:// URIs or import a JSON export. Confirm each 6-digit code matches the old app before you remove anything.',
    'Keep a printed or offline backup of recovery codes from the original services. TOTP apps fail; recovery codes are the spare key.',
    'When migration checks out, retire the old authenticator. One source of truth beats two half-updated lists.'
  ]
};
