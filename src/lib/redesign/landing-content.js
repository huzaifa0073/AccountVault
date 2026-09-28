/**
 * Marketing copy and fixtures for the landing + blog.
 *
 * Sitemap lastmod for `/blog/{slug}` uses `updated` if set, otherwise `date`.
 * Set `updated` (YYYY-MM-DD) when the substance of a post changes.
 */

// Marks are the /brands logos with their transparent padding trimmed off, so the
// marquee can size each one by its real shape. width/height are the file's pixels.
export const trustedPlatforms = [
  { name: 'Steam', logo: '/brands/marks/steam.webp', width: 96, height: 96 },
  { name: 'Fortnite', logo: '/brands/marks/fortnite.webp', width: 96, height: 96 },
  { name: 'PlayStation', logo: '/brands/marks/playstation.webp', width: 124, height: 96 },
  { name: 'Xbox', logo: '/brands/marks/xbox.webp', width: 120, height: 96 },
  { name: 'Battle.net', logo: '/brands/marks/battle-net.webp', width: 173, height: 96 },
  { name: 'Roblox', logo: '/brands/marks/roblox.webp', width: 240, height: 45 },
  { name: 'Nintendo', logo: '/brands/marks/nintendo.webp', width: 240, height: 83 },
  { name: 'Minecraft', logo: '/brands/marks/minecraft.webp', width: 240, height: 42 },
  { name: 'Valorant', logo: '/brands/marks/valorant.webp', width: 145, height: 96 },
  { name: 'Warframe', logo: '/brands/marks/warframe.webp', width: 238, height: 96 },
  { name: 'Apex Legends', logo: '/brands/marks/apex-legends.webp', width: 144, height: 96 },
  { name: 'Call of Duty', logo: '/brands/marks/call-of-duty.webp', width: 240, height: 42 },
  { name: 'Counter-Strike', logo: '/brands/marks/csgo.webp', width: 231, height: 96 },
  { name: 'Overwatch', logo: '/brands/marks/overwatch.webp', width: 173, height: 96 },
  { name: 'World of Warcraft', logo: '/brands/marks/world-of-warcraft.webp', width: 204, height: 96 },
  { name: 'Genshin Impact', logo: '/brands/marks/genshin-impact.webp', width: 240, height: 86 },
  { name: 'Rocket League', logo: '/brands/marks/rocket-league.webp', width: 238, height: 94 },
  { name: 'Dota 2', logo: '/brands/marks/dota-2.webp', width: 240, height: 48 },
  { name: 'Halo', logo: '/brands/marks/halo.webp', width: 195, height: 96 },
  { name: 'Elden Ring', logo: '/brands/marks/elden-ring.webp', width: 236, height: 37 },
  { name: 'Cyberpunk 2077', logo: '/brands/marks/cyberpunk-2077.webp', width: 240, height: 59 },
  { name: 'Rainbow Six Siege', logo: '/brands/marks/rainbow-six-siege.webp', width: 240, height: 72 },
  { name: 'PUBG', logo: '/brands/marks/pubg.webp', width: 119, height: 96 },
  { name: 'Diablo', logo: '/brands/marks/diablo-3.webp', width: 148, height: 96 },
  { name: "Assassin's Creed", logo: '/brands/marks/assassins-creed.webp', width: 240, height: 67 },
  { name: 'Dead by Daylight', logo: '/brands/marks/dead-by-daylight.webp', width: 160, height: 96 },
  { name: 'RuneScape', logo: '/brands/marks/runescape.webp', width: 240, height: 70 },
  { name: 'Pokémon', logo: '/brands/marks/pokemon.webp', width: 240, height: 88 },
  { name: 'FIFA', logo: '/brands/marks/fifa.webp', width: 216, height: 71 },
  { name: 'Battlefield', logo: '/brands/marks/battlefield.webp', width: 102, height: 96 },
  { name: 'Terraria', logo: '/brands/marks/terraria.webp', width: 240, height: 70 },
  { name: 'Super Mario', logo: '/brands/marks/super-mario.webp', width: 240, height: 91 }
];

export const showcaseFeatures = [
  {
    id: 'library',
    label: 'Library',
    title: 'Every login in one flat library',
    body: 'Search, filter by platform, and open accounts without digging through folders.',
    image: '/product-previews/library.webp?v=20260824',
    animation: '/product-previews/library-animated.webp?v=20260824',
    path: '/app'
  },
  {
    id: 'temp-mail',
    label: 'Temp mail',
    title: 'Disposable inboxes for sign-ups',
    body: 'Create a private address, catch verification codes, and keep spam out of your real email.',
    image: '/product-previews/temp-mail.webp?v=20260824',
    animation: '/product-previews/temp-mail-animated.webp?v=20260824',
    path: '/app/temp-mail'
  },
  {
    id: 'mfa',
    label: 'MFA',
    title: 'Authenticator codes that refresh live',
    body: 'Import secrets, export backups, and copy 6-digit codes as they rotate.',
    image: '/product-previews/mfa.webp?v=20260824',
    animation: '/product-previews/mfa-animated.webp?v=20260824',
    path: '/app/mfa'
  },
  {
    id: 'notes',
    label: 'Notes',
    title: 'Sticky pads beside your vault',
    body: 'Color-coded notes for recovery steps, PINs you trust, and setup reminders.',
    image: '/product-previews/notes.webp?v=20260824',
    animation: '/product-previews/notes-animated.webp?v=20260824',
    path: '/app/notes'
  },
  {
    id: 'burner',
    label: 'Burner',
    title: 'Burner numbers for SMS checks',
    body: 'Buy a disposable line via 5sim when a site wants a phone, then catch the verification SMS in Vault.',
    image: '/product-previews/burner.webp?v=20260824',
    animation: '/product-previews/burner-animated.webp?v=20260824',
    path: '/app/burner'
  },
  {
    id: 'themes',
    label: 'Themes',
    title: 'Appearance that matches your desk',
    body: 'Mix mint accents, glass surfaces, grids, and CTA styles until it feels like yours.',
    image: '/product-previews/themes.webp?v=20260824',
    animation: '/product-previews/themes-animated.webp?v=20260824',
    path: '/app/settings'
  }
];

export const testimonials = [
  {
    id: 't1',
    quote:
      'I finally stopped bouncing between Notes, a spreadsheet, and three password apps. The library view is stupidly calm.',
    name: 'Maya R.',
    role: 'PC collector · 80+ accounts',
    avatar: '/avatars/maya.jpg'
  },
  {
    id: 't-ninja',
    quote:
      'When you’ve got alts across every battle pass season, you need one vault that actually finds the right login. This does.',
    name: 'Ninja',
    role: 'Streamer · Fortnite',
    avatar: '/avatars/ninja.jpg'
  },
  {
    id: 't-tfue',
    quote:
      'Temp mail for throwaway signups, MFA when it matters — keep the grind accounts separate without losing them.',
    name: 'Tfue',
    role: 'Competitor · content creator',
    avatar: '/avatars/tfue.jpg'
  },
  {
    id: 't-speed',
    quote:
      'BRO the codes land in the same place as the password. No more digging through Discord DMs for a 6-digit.',
    name: 'Speed',
    role: 'Streamer · IShowSpeed',
    avatar: '/avatars/speed.jpg'
  },
  {
    id: 't2',
    quote:
      'Temp mail + MFA in the same vault is the combo. Sign up, grab the code, save the login — done in one place.',
    name: 'Jonah K.',
    role: 'Console trader',
    avatar: '/avatars/jonas.jpg'
  },
  {
    id: 't-pokimane',
    quote:
      'Clean enough that I don’t dread opening it. Themes, notes, and the library feel like one desk — not five apps.',
    name: 'Pokimane',
    role: 'Streamer · creator',
    avatar: '/avatars/pokimane.jpg'
  },
  {
    id: 't-shroud',
    quote:
      'I keep launcher logins, trackers, and recovery notes side by side. Less alt-tabbing between random tools.',
    name: 'Shroud',
    role: 'FPS · streamer',
    avatar: '/avatars/shroud.jpg'
  },
  {
    id: 't3',
    quote:
      'Themes aren’t just skins. Glass + mint on a dark desk makes the vault feel intentional, not like another SaaS admin.',
    name: 'Priya S.',
    role: 'Indie studio ops',
    avatar: '/avatars/priya.jpg'
  },
  {
    id: 't-xqc',
    quote:
      'Chat asked where I stash the 40th Battle.net alt. Here. Search it, copy it, move on with the stream.',
    name: 'xQc',
    role: 'Streamer · variety',
    avatar: '/avatars/xqc.jpg'
  }
];

export const blogPosts = [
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
          'No. Google convenience mode stores a vault key for that Google session. Use a PIN vault if you need the stricter model. Security and Privacy have the exact wording.'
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
          'The rotating codes stop. Export or photograph otpauth secrets first, confirm LoginScout matches, then retire the old app.'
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
    '“Encrypted on this device” means the readable vault never sits in plain localStorage. A PIN-derived key unlocks ciphertext in the browser.',
    'Cloud sync, when enabled, moves the encrypted blob — not your unlocked password list — so a sync target without your PIN stays opaque.',
    'Export a backup before you change devices. Import restores the encrypted package; you unlock with the same PIN you used when you exported.',
    'If you forget the PIN, there is no backdoor. That is the tradeoff of a vault that cannot be reset by a support inbox.',
    'Google convenience mode is a different contract: we store a vault key and release it only to your authenticated Google session on this site. Say which mode you use before calling the product zero-knowledge. Privacy and Security use that wording on purpose.',
    'Premium encrypted sync is optional ciphertext for another device, not an unlocked password folder in our dashboard. Turn it off if you only want this browser.',
    'This is not a SOC 2, ISO, or insurance page. Those claims are not published here. If that changes, link a real report — not a placeholder badge.'
  ],
  'mfa-import-checklist': [
    'Before you leave an authenticator app, export or photograph every otpauth secret you still need. Codes stop working the moment the old app is wiped.',
    'In LoginScout MFA, paste otpauth:// URIs or import a JSON export. Confirm each 6-digit code matches the old app before you remove anything.',
    'Keep a printed or offline backup of recovery codes from the original services. TOTP apps fail; recovery codes are the spare key.',
    'When migration checks out, retire the old authenticator. One source of truth beats two half-updated lists.',
    'Steam Guard, Epic 2FA, and Roblox 2-step each have a spare-key moment. Photographing the code in a camera roll is how it disappears. Put recovery codes on the same library card as the password.',
    'LoginScout will not auto-fill the Steam client. You copy the rotating code from the vault. That is the same “open on purpose” rule as the rest of the library.',
    'If you cannot export from a vendor’s proprietary format, do not factory-reset the old phone until you still have matching codes somewhere. The authenticator product page is the feature list; this post is the move-without-lockout order of operations.'
  ]
};
