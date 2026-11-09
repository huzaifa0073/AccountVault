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
    image: '/product-previews/library.webp?v=20260928',
    animation: '/product-previews/library-animated.webp?v=20260928',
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
    image: '/product-previews/mfa.webp?v=20260928',
    animation: '/product-previews/mfa-animated.webp?v=20260928',
    path: '/app/mfa'
  },
  {
    id: 'notes',
    label: 'Notes',
    title: 'Sticky pads beside your vault',
    body: 'Color-coded notes for recovery steps, PINs you trust, and setup reminders.',
    image: '/product-previews/notes.webp?v=20260928',
    animation: '/product-previews/notes-animated.webp?v=20260928',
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
    id: 't2',
    quote:
      'Temp mail + MFA in the same vault is the combo. Sign up, grab the code, save the login — done in one place.',
    name: 'Jonah K.',
    role: 'Console trader',
    avatar: '/avatars/jonas.jpg'
  },
  {
    id: 't3',
    quote:
      'Themes aren’t just skins. Glass + mint on a dark desk makes the vault feel intentional, not like another SaaS admin.',
    name: 'Priya S.',
    role: 'Indie studio ops',
    avatar: '/avatars/priya.jpg'
  }
];
