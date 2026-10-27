/** Static fixtures for redesign screens. No vault logic — real state gets wired in later. */

import { buildCustomGameCatalog, platformOptions } from '../../app/catalog.js';
import { PREMIUM_YEARLY_PRICE, formatMoney, premiumPricing } from './pricing.js';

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
    logo: '/brands/fortnite-f-lettermark.png',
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
  { id: 'Epic Games', label: 'Epic Games', count: 1, logo: '/brands/fortnite-f-lettermark.png' },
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
    body: 'Your vault is encrypted on your device with AES-256-GCM before it is saved to your account.'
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
    title: 'Encrypted cloud sync',
    body: 'Your vault syncs to your account in encrypted form, and unlocks on your device.'
  }
];

const yearlyPricing = premiumPricing('yearly');
const monthlyPricing = premiumPricing('monthly');

/** Plan choices for the paywall and the onboarding plan step; every figure comes from pricing.js. */
export const billingOptions = [
  {
    id: 'yearly',
    name: 'Yearly',
    badge: `${yearlyPricing.trialDays} days free`,
    detail: `Then ${formatMoney(PREMIUM_YEARLY_PRICE, { trimZeros: true })} billed once a year`,
    price: `${yearlyPricing.perMonthLabel}/mo`,
    save: yearlyPricing.savingsLabel
  },
  {
    id: 'monthly',
    name: 'Monthly',
    badge: 'No trial',
    detail: 'Pay month to month with no trial',
    price: `${monthlyPricing.perMonthLabel}/mo`
  }
];

/** Premium highlights for the in-app paywall. Keep in step with pricingPlans in pricing.js. */
export const paywallFeatures = [
  'Room for 100 accounts, every alt included',
  'A private inbox for verification emails',
  'Burner numbers for SMS verification codes'
];

/**
 * The /onboarding tour (also the Android app's welcome). Security wording mirrors the
 * homepage, /security and /privacy: the vault is encrypted on the device before it is
 * saved, Google sign-in keeps the vault key on our servers, and 2FA codes and quick
 * notes stay on the device. Never claim "zero-knowledge" or "we cannot read it".
 * `icon` keys are mapped to icons in OnboardingScreen.
 */
export const onboardingSteps = [
  {
    id: 'welcome',
    label: 'Welcome',
    kicker: 'Welcome to LoginScout',
    title: 'Every gaming login. Always within reach.',
    body: 'Keep each Steam, Epic, Roblox, and Riot login with its 2FA codes and recovery notes, in one private library.'
  },
  {
    id: 'benefits',
    label: 'Why LoginScout',
    kicker: 'Less searching, more playing',
    title: 'One calm place for the details you forget.',
    body: 'Usernames, recovery notes, linked accounts, and 2FA codes, found in seconds.',
    cards: [
      { icon: 'search', title: 'Find it fast', body: 'Search by platform, email, tag, or note.' },
      { icon: 'notes', title: 'Keep the context', body: 'Recovery details and linked profiles sit beside each login.' },
      { icon: 'key', title: '2FA in one place', body: 'Authenticator codes sit in the same app as your logins.' }
    ]
  },
  {
    id: 'security',
    label: 'Security',
    kicker: 'Security you control',
    title: 'Encrypted on your device before it is saved.',
    body: 'Your vault is encrypted on your device with AES-256-GCM before it is saved to your account. 2FA codes and quick notes are saved only on this device.',
    bullets: [
      { icon: 'lock', text: 'AES-256-GCM encryption, done on your device' },
      { icon: 'key', text: 'Unlock with your PIN or Google sign-in' },
      { icon: 'shield', text: 'Your vault syncs to your account only in encrypted form' }
    ],
    note: 'Google sign-in is a convenience mode: we keep your vault key on our servers. A 4-digit PIN is short, so use one you do not use anywhere else.'
  },
  {
    id: 'setup',
    label: 'Create vault',
    kicker: 'Quick setup',
    title: 'Create your private vault.',
    body: 'Pick a vault username and a 4-digit PIN, or continue with Google.',
    bullets: [
      { icon: 'check', text: 'Takes about a minute' },
      // Left out in the Android app: it hints at a paid plan (Google Play rules).
      { icon: 'check', text: 'No card required', appHidden: true },
      { icon: 'check', text: '5 accounts free, forever' }
    ]
  },
  {
    id: 'library',
    label: 'First account',
    kicker: 'Your first win',
    title: 'Add one account. Find it every time.',
    body: 'Save a login once, then find every detail without digging through inboxes or reset screens.',
    cards: [
      { icon: 'search', title: 'Fast search', body: 'Find any login in seconds.' },
      { icon: 'lock', title: 'Secure backup', body: 'Encrypted before it leaves the device.' },
      { icon: 'notes', title: 'Easy recovery', body: 'Keep recovery notes beside each account.' }
    ]
  },
  {
    id: 'plan',
    label: 'Choose plan',
    kicker: 'Choose your plan',
    title: 'Start free. Upgrade when your library grows.',
    body: 'Your vault stays private either way. Premium adds room and the connected tools.'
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
