import { contentPosts } from '../../content/blog/index.js';

/** Original hand-written posts; their bodies live in blogBodies below. */
const legacyBlogPosts = [
  {
    slug: 'organize-gaming-logins',
    title: 'How to organize gaming logins without a messy spreadsheet',
    excerpt:
      'A simple library model beats nested folders when you manage Steam, Epic, consoles, and recovery emails together.',
    date: '2026-07-12',
    updated: '2026-09-15',
    readTime: '6 min',
    tag: 'Guides',
    image: '/blog/organize-gaming-logins.jpg',
    imageWebp: '/blog/organize-gaming-logins.webp',
    imageAlt: 'Laptop on a desk showing an organized gaming account library',
    faqs: [
      {
        question: 'Is a spreadsheet enough for Steam and Epic alts?',
        answer:
          'A sheet can list usernames. It usually cannot keep recovery email, MFA, and status on the same record without turning into another mess. A vault card is that record.'
      },
      {
        question: 'Does this replace the alt-accounts checklist?',
        answer:
          'No. This post is the library model versus a spreadsheet. The practical per-alt checklist lives on the organize gaming alt accounts guide — same site, different job.'
      },
      {
        question: 'Should banks go in the same library?',
        answer:
          'Keep payroll and banking in a general password manager if you already audit one. LoginScout is for the gaming pile you own.'
      }
    ]
  },
  {
    slug: 'temp-mail-for-signups',
    title: 'Why disposable inboxes belong next to your password vault',
    excerpt:
      'Keep verification codes close to the account they unlock — and keep marketing spam out of your real inbox.',
    date: '2026-07-18',
    updated: '2026-09-15',
    readTime: '5 min',
    tag: 'Product',
    image: '/blog/temp-mail-for-signups.jpg',
    imageWebp: '/blog/temp-mail-for-signups.webp',
    imageAlt: 'Phone and laptop with a clean disposable inbox interface',
    faqs: [
      {
        question: 'Is a LoginScout-issued inbox on the free plan?',
        answer:
          'No. Premium issues the vault mailbox. Free still lets you store whichever recovery address you used — including a public dump or a Proton alias — on the card.'
      },
      {
        question: 'How is this different from Guerrilla Mail?',
        answer:
          'Public dumps are shared and short-lived. A LoginScout inbox is tied to your vault next to the login. See LoginScout vs public temp-mail for the honest split.'
      },
      {
        question: 'Should I use disposable mail for every game?',
        answer:
          'No. Keep a real inbox for purchases and accounts you cannot replace. Temp mail is for launches and alts you own.'
      }
    ]
  },
  {
    slug: 'local-encryption-basics',
    title: 'Local encryption basics for account collectors',
    excerpt:
      'What “encrypted on this device” means in practice, when cloud sync helps, and how PIN unlock fits the model.',
    date: '2026-07-24',
    updated: '2026-09-15',
    readTime: '7 min',
    tag: 'Security',
    image: '/blog/local-encryption-basics.jpg',
    imageWebp: '/blog/local-encryption-basics.webp',
    imageAlt: 'Lock and key beside a laptop representing on-device encryption',
    faqs: [
      {
        question: 'Can LoginScout reset a forgotten PIN?',
        answer:
          'No. There is no PIN-reset email. Export a backup while you still remember the PIN.'
      },
      {
        question: 'Is Google sign-in zero-knowledge?',
        answer:
          'No. Google convenience mode stores a vault key for that Google session. PIN vaults are not zero-knowledge either, because a 4-digit PIN is short. Security and Privacy have the exact wording.'
      },
      {
        question: 'Do you publish SOC 2 or ISO badges?',
        answer:
          'Not on this site. Do not invent certifications. If an audit report is published later, the security page should link the real document.'
      }
    ]
  },
  {
    slug: 'mfa-import-checklist',
    title: 'Moving authenticator codes without losing access',
    excerpt:
      'A checklist for exporting TOTP secrets, verifying codes, and retiring your old authenticator safely.',
    date: '2026-07-28',
    updated: '2026-09-15',
    readTime: '6 min',
    tag: 'Guides',
    image: '/blog/mfa-import-checklist.jpg',
    imageWebp: '/blog/mfa-import-checklist.webp',
    imageAlt: 'Phone showing an authenticator code on a dark desk',
    faqs: [
      {
        question: 'What if I delete Google Authenticator before codes match?',
        answer:
          'The rotating codes stop. Export or photograph otpauth secrets first, confirm LoginScout matches, and keep a copy. 2FA codes in LoginScout are saved only on this device.'
      },
      {
        question: 'Where do Steam Guard backup codes go?',
        answer:
          'In vault notes next to that Steam login. TOTP is the live code; recovery codes are the spare key.'
      },
      {
        question: 'Is LoginScout an offline phone authenticator?',
        answer:
          'It is a web vault. Open it when you can reach the browser. The authenticator product page explains the limits.'
      }
    ]
  }
];

/** Every blog post, newest first: data-driven posts (src/content/blog) then the originals. */
export const blogPosts = [...contentPosts, ...legacyBlogPosts].sort((a, b) => b.date.localeCompare(a.date));

/** @param {string} slug */
export function getBlogPost(slug) {
  return blogPosts.find((p) => p.slug === slug) || null;
}

/** Longer bodies for blog post pages. */
export const blogBodies = {
  'organize-gaming-logins': [
    'Most collectors start with a notes app, then a sheet, then a password manager that was never designed for linked consoles and recovery emails.',
    'LoginScout treats every login as a library card: platform, credentials, status, and the links that matter — tracker pages, Discord tags, recovery inboxes.',
    'Start with three categories you already use (Gaming, Email, Social). Tag the rest later. Favorites should be the five accounts you open every week, not everything you own.',
    'When a season pass expires, mark the account Expired instead of deleting it. Future-you will thank present-you when the store email still matters.',
    'A spreadsheet usually grows extra columns until nobody trusts it: “which Roblox was the SMS one,” “this Epic is the old laptop.” Identical fields on every card are what make search work. That is the library model — not nested folders named after moods.',
    'If you need a tick-box pass over every alt, use the organize gaming alt accounts guide. This article stays on why a sheet fails and what one card should hold. Do not clone the checklist here.',
    'Keep 1Password, Bitwarden, or Proton Pass for money if that is what you already audit. Split the gaming pile into LoginScout so recovery mail and MFA sit beside the launcher login you actually type.'
  ],
  'temp-mail-for-signups': [
    'Throwaway inboxes used to live in a separate tab farm. That friction is why people reuse personal email for every launch title.',
    'Keeping temp mail beside the vault means the verification code and the saved password share the same workspace.',
    'Use a fresh address for launches you do not trust yet. Promote the inbox to “kept” only when the account is worth keeping long-term.',
    'Still use your real email for banks, stores, and anything tied to identity. Disposable mail is for curiosity, not payroll.',
    'Public dumps such as Guerrilla Mail or Temp-Mail.org are fine for a file you will never see again. They are a weak Steam Guard reset plan months later. LoginScout Premium issues a private inbox tied to the vault; Free still lets you paste whichever address you used onto the card.',
    'Hide-my-email aliases that forward into Proton Mail are a different product. If you already like those aliases, store them on Free cards. Upgrade only if you want LoginScout to host the mailbox. The Proton Pass and public temp-mail compare pages stay factual and do not invent their prices.',
    'Launchers can still block disposable domains. If the verify message never arrives, switch to a real inbox while you still can, and keep the vault card so you remember which address the account used.'
  ],
  'local-encryption-basics': [
    '“Encrypted on this device” means your vault is encrypted with AES-256-GCM before it is saved, so the readable vault never sits in plain localStorage. A PIN-derived key unlocks it in the browser.',
    'Every vault, free or paid, is saved to your account in that encrypted form so it can sync. Be realistic about a 4-digit PIN: we store a check value made from your username and PIN to sign you in, and someone with our database could guess a PIN that short.',
    'Export a backup before you change devices. Import restores the encrypted package; you unlock with the same PIN you used when you exported.',
    'If you forget the PIN, we do not reset it. That is the tradeoff of a vault that cannot be reset by a support inbox.',
    'Google convenience mode is a different contract: we store a vault key and release it only to your authenticated Google session on this site. Neither mode is zero-knowledge. Privacy and Security use that wording on purpose.',
    'The 2FA codes and quick notes tabs are different again: they are saved only on this device, without encryption, and are not part of the vault or its backup.',
    'This is not a SOC 2, ISO, or insurance page. Those claims are not published here. If that changes, link a real report — not a placeholder badge.'
  ],
  'mfa-import-checklist': [
    'Before you leave an authenticator app, export or photograph every otpauth secret you still need. Codes stop working the moment the old app is wiped.',
    'In LoginScout MFA, paste otpauth:// URIs or import a JSON export. Confirm each 6-digit code matches the old app before you remove anything.',
    'Keep a printed or offline backup of recovery codes from the original services. TOTP apps fail; recovery codes are the spare key.',
    'When migration checks out, keep a copy anyway. 2FA codes in LoginScout are saved only on this device and are not in your vault backup, so use Export in the 2FA tab or keep the old app.',
    'Steam Guard, Epic 2FA, and Roblox 2-step each have a spare-key moment. Photographing the code in a camera roll is how it disappears. Put recovery codes on the same library card as the password.',
    'LoginScout will not auto-fill the Steam client. You copy the rotating code from the vault. That is the same “open on purpose” rule as the rest of the library.',
    'If you cannot export from a vendor’s proprietary format, do not factory-reset the old phone until you still have matching codes somewhere. The authenticator product page is the feature list; this post is the move-without-lockout order of operations.'
  ]
};
