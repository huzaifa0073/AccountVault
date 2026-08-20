/** Static fixtures for redesign screens. No vault logic — real state gets wired in later. */

import { buildCustomGameCatalog, platformOptions } from '../../app/catalog.js';

export const categoryOptions = [
  'Gaming',
  'Email',
  'VPN & subscriptions',
  'Social',
  'Shopping',
  'Work & productivity',
  'Other'
];

export const statusOptions = ['Active', 'Obsolete', 'Expired'];

export const linkedAccountTypes = [
  'Discord',
  'Gmail',
  'Xbox',
  'PlayStation',
  'Epic Games',
  'Steam',
  'Twitch',
  'YouTube',
  'Facebook',
  'Other'
];

export const quickLinkTypes = ['Website link', 'Fortnite Tracker'];

const popularPlatformNames = new Set(
  platformOptions.filter((p) => p.name !== 'Other / Custom').map((p) => p.name)
);

/** Platform catalog powering the add-panel combobox and component demos. */
export const platformCatalog = buildCustomGameCatalog()
  .map((platform) => ({
    name: platform.name,
    logo: platform.logoUrl || '',
    aliases: platform.aliases || [],
    caption: popularPlatformNames.has(platform.name) ? 'Popular platform' : 'Game or platform'
  }))
  .sort((left, right) => {
    const leftPopular = popularPlatformNames.has(left.name) ? 0 : 1;
    const rightPopular = popularPlatformNames.has(right.name) ? 0 : 1;
    if (leftPopular !== rightPopular) return leftPopular - rightPopular;
    return left.name.localeCompare(right.name);
  });

export const demoAccounts = [
  {
    id: '1',
    title: 'Steam',
    platform: 'Steam',
    logo: '/brands/steam.png',
    email: 'player@steam.example',
    username: 'hatchyyyyy',
    password: 'w8Tq-2Lm9-Vc4X',
    category: 'Gaming',
    status: 'Active',
    expiresAt: '',
    favorite: true,
    tags: ['pc', 'main'],
    recovery: 'Backup codes are in my secure drive folder.',
    notes: 'Family library sharing is enabled for this account.',
    linkedAccounts: [
      { id: 'l1', type: 'Gmail', label: 'Recovery inbox', value: 'steam.recovery@example.com' },
      { id: 'l2', type: 'Discord', label: 'Main Discord', value: 'hatch#4821' }
    ],
    links: [
      { id: 'q1', label: 'Steam profile', url: 'https://steamcommunity.com/id/hatchyyyyy' }
    ],
    updatedAt: '2h ago'
  },
  {
    id: '2',
    title: 'Fortnite',
    platform: 'Epic Games',
    logo: '/brands/fortnite.png',
    email: 'epic@priv.example',
    username: 'hatch.fn',
    password: 'Kd3p-9Xv2-Qw7L',
    category: 'Gaming',
    status: 'Active',
    expiresAt: '',
    favorite: false,
    tags: ['console'],
    recovery: '',
    notes: '',
    linkedAccounts: [
      { id: 'l3', type: 'PlayStation', label: 'Linked console', value: 'hatch_psn' }
    ],
    links: [{ id: 'q2', label: 'Fortnite Tracker', url: 'https://fortnitetracker.com/profile/all/hatch.fn' }],
    updatedAt: '1d ago'
  },
  {
    id: '3',
    title: 'PlayStation',
    platform: 'PlayStation',
    logo: '/brands/playstation.png',
    email: 'psn@mail.example',
    username: 'hatch_psn',
    password: 'Bz6r-4Tn8-Hs1D',
    category: 'Gaming',
    status: 'Expired',
    expiresAt: '2026-09-14',
    favorite: true,
    tags: ['console'],
    recovery: 'Recovery email is the Gmail account below.',
    notes: 'PS Plus renews in September.',
    linkedAccounts: [],
    links: [],
    updatedAt: '3d ago'
  },
  {
    id: '4',
    title: 'Battle.net',
    platform: 'Battle.net',
    logo: '/brands/battle-net.png',
    email: 'bnet@mail.example',
    username: 'hatch#1420',
    password: 'Yq2w-7Fj5-Mn3P',
    category: 'Gaming',
    status: 'Obsolete',
    expiresAt: '',
    favorite: false,
    tags: ['pc'],
    recovery: '',
    notes: 'Old account, kept for legacy game licences.',
    linkedAccounts: [],
    links: [],
    updatedAt: '1w ago'
  }
];

export const demoCategories = [
  { id: 'Gaming', label: 'Gaming', count: 4 },
  { id: 'Email', label: 'Email', count: 0 },
  { id: 'Social', label: 'Social', count: 0 }
];

export const demoPlatforms = [
  { id: 'Steam', label: 'Steam', count: 1, logo: '/brands/steam.png' },
  { id: 'Epic Games', label: 'Epic Games', count: 1, logo: '/brands/fortnite.png' },
  { id: 'PlayStation', label: 'PlayStation', count: 1, logo: '/brands/playstation.png' },
  { id: 'Battle.net', label: 'Battle.net', count: 1, logo: '/brands/battle-net.png' }
];

export const demoProfile = {
  name: 'Hatchyyyyy',
  identity: 'hatchyyyyy',
  signInMethod: 'Username + password',
  planName: 'Free',
  accountCount: 4,
  accountLimit: 5,
  cloudBackup: {
    label: 'Up to date',
    detail: 'Your vault backs up to the cloud when you save.'
  }
};

export const demoFeatures = [
  {
    title: 'Encrypted on device',
    body: 'Your password encrypts the vault in the browser. Secrets never leave plaintext for the server.'
  },
  {
    title: 'Built for libraries',
    body: 'Platforms, status, linked emails, recovery notes, and tags — organized like a real library.'
  },
  {
    title: 'Temp mail included',
    body: 'Spin up disposable inboxes for sign-ups and verification codes, then save them to an account.'
  },
  {
    title: 'Optional cloud sync',
    body: 'Back up a ciphertext blob to the cloud. Unlock still happens locally on your device.'
  }
];

export const demoPlans = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    period: 'forever',
    features: ['Up to 5 accounts', 'Local encryption', 'Temp mail', 'Encrypted backups'],
    featured: false
  },
  {
    id: 'premium',
    name: 'Premium',
    price: '$4.99',
    period: '/month',
    note: 'or $49/year',
    features: [
      'Up to 100 accounts',
      'Encrypted cloud sync',
      'Unlimited temporary mailboxes',
      'Burner number access'
    ],
    featured: true
  }
];

export const billingOptions = [
  {
    id: 'yearly',
    name: 'Yearly',
    badge: '3 days free',
    detail: 'Then $49 billed once a year',
    price: '$4.17/mo',
    save: 'Save 17%'
  },
  {
    id: 'monthly',
    name: 'Monthly',
    detail: 'Pay month to month with no trial',
    price: '$4.99/mo'
  }
];

export const paywallFeatures = [
  'Store up to 100 accounts',
  'Encrypted cloud sync',
  'Unlimited temporary mailbox addresses',
  'Burner number access',
  'Quick links and reminders'
];

export const onboardingSteps = [
  {
    id: 'welcome',
    kicker: 'Your private account library',
    title: 'Every account. Always within reach.',
    body: 'Organize gaming, email, social, and subscription logins without losing the details that matter.'
  },
  {
    id: 'benefits',
    kicker: 'Less searching, more playing',
    title: 'One calm place for the details you forget.',
    body: 'Find usernames, recovery notes, linked accounts, and renewal dates in seconds.',
    cards: [
      { title: 'Unlock quickly', body: 'Your password opens the vault on trusted devices.' },
      { title: 'Keep context together', body: 'Store recovery details and connected profiles beside each login.' },
      { title: 'Reach it anywhere', body: 'Your encrypted library stays synced across your devices.' }
    ]
  },
  {
    id: 'usecase',
    kicker: 'Make it yours',
    title: 'What will you keep in your vault?',
    body: 'Pick everything that fits. You can organize more later.',
    choices: [
      { id: 'gaming', label: 'Gaming', detail: 'Launchers, consoles, and game accounts' },
      { id: 'email', label: 'Email', detail: 'Personal and recovery inboxes' },
      { id: 'social', label: 'Social', detail: 'Communities and connected profiles' },
      { id: 'other', label: 'Everything else', detail: 'Subscriptions, work, and custom logins' }
    ]
  },
  {
    id: 'security',
    kicker: 'Security you control',
    title: 'Your vault is encrypted before it syncs.',
    body: 'Login Scout protects your library with device-side encryption and a password only you know.',
    bullets: ['AES-GCM encryption', 'Password-derived vault key', 'Encrypted cloud backup']
  },
  {
    id: 'setup',
    kicker: 'Quick setup',
    title: 'Create your private vault.',
    body: 'Choose a vault username or Google sign-in, then protect it with your password.',
    bullets: ['Takes about one minute', 'No card required', 'Five accounts included free']
  },
  {
    id: 'library',
    kicker: 'Everything in one place',
    title: 'Your first win starts here.',
    body: 'Add an account once, then find every detail without digging through inboxes or reset screens.',
    cards: [
      { title: 'Fast search', body: 'Find any login in seconds.' },
      { title: 'Secure backup', body: 'Encrypted before it leaves the device.' },
      { title: 'Easy recovery', body: 'Keep recovery notes beside each account.' }
    ]
  },
  {
    id: 'plan',
    kicker: 'Choose your plan',
    title: 'Keep your whole account library together.',
    body: 'Upgrade once you need more room. Your existing vault stays private and ready to use.'
  }
];

export const demoMailboxes = [
  {
    id: 'm1',
    address: 'hatch.4821@vaultmail.test',
    kept: true,
    latestCode: '482193',
    latestSubject: 'Verify your email'
  },
  {
    id: 'm2',
    address: 'hatch.7710@vaultmail.test',
    kept: false,
    latestCode: '',
    latestSubject: ''
  }
];

export const demoMessages = [
  {
    id: 'msg1',
    from: 'noreply@epicgames.com',
    subject: 'Verify your email',
    preview: 'Your verification code is 482193 and expires in 10 minutes.',
    body: 'Your verification code is 482193 and expires in 10 minutes. If you did not request this, ignore this email.',
    code: '482193',
    time: '2m'
  },
  {
    id: 'msg2',
    from: 'steam@steampowered.com',
    subject: 'Steam Guard code',
    preview: 'Use code H4TCH to sign in to your account.',
    body: 'Use code H4TCH to sign in to your account. This code is valid for a single sign-in attempt.',
    code: 'H4TCH',
    time: '1h'
  }
];
