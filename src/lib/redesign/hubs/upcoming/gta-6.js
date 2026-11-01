import { defineUpcomingGame } from '../define.js';

const NEWSWIRE_PREORDER = 'https://www.rockstargames.com/newswire/article/5171972o3ak5oa/pre-order-grand-theft-auto-vi-on-june-25';
const NEWSWIRE_DATE =
  'https://www.rockstargames.com/newswire/article/ak3ak31a49a221/grand-theft-auto-vi-is-now-set-to-launch-november-19-2026';
const SUPPORT_EDITIONS =
  'https://support.rockstargames.com/articles/4QfG4FmZCf5W1gS8jy4UVT/grand-theft-auto-vi-platform-editions-and-versions';
const SUPPORT_PREORDER =
  'https://support.rockstargames.com/articles/46YkMi4rHxYXMeIHtZiKaE/grand-theft-auto-vi-pre-order-details';
const SUPPORT_GTA_PLUS =
  'https://support.rockstargames.com/articles/3SZF8cy8dG7lHsLf38uWK1/redeeming-the-one-month-gta-membership-included-with-your-grand-theft-auto-vi-pre-order';
const SUPPORT_PURCHASE =
  'https://support.rockstargames.com/articles/40DHWEDBnq5jUuWJqKcH02/grand-theft-auto-vi-pre-order-purchase-support-faq';
const OFFICIAL_SITE = 'https://www.rockstargames.com/VI';

export default defineUpcomingGame({
  path: '/games/upcoming/gta-6',
  game: 'GTA 6',
  reviewed: '2026-11-01',
  kicker: 'GTA 6 launch',
  title: 'GTA 6 release date, pre-load, editions and account prep: only what Rockstar has confirmed',
  metaTitle: 'GTA 6 Release Date (Nov 19), Pre-Load, Editions & Account Prep',
  description:
    'GTA 6 launches November 19, 2026 on PS5 and Xbox Series X|S, with pre-load from November 12. Editions, bonuses, region rules and account prep, from Rockstar.',
  cardBlurb: 'Nov 19 launch, Nov 12 pre-load, editions, no-disc boxes and account prep.',
  about: {
    '@type': 'VideoGame',
    name: 'Grand Theft Auto VI',
    alternateName: ['GTA 6', 'GTA VI'],
    gamePlatform: ['PlayStation 5', 'Xbox Series X|S'],
    publisher: { '@type': 'Organization', name: 'Rockstar Games' }
  },
  lede:
    'Grand Theft Auto VI comes out on Thursday, November 19, 2026, on PlayStation 5 and Xbox Series X|S. Everything on this page comes from Rockstar’s own Newswire and support articles, with a link next to each fact. No leaks, no file-size guesses, no rumored PC dates. We update it when Rockstar does.',
  facts: {
    heading: 'What Rockstar has confirmed about GTA 6',
    intro: 'Each row links to the Rockstar page it comes from. Checked November 1, 2026.',
    rows: [
      { label: 'Release date', value: 'Thursday, November 19, 2026.', source: NEWSWIRE_DATE },
      { label: 'Platforms', value: 'PlayStation 5 and Xbox Series X|S. Rockstar’s platforms page lists no other systems.', source: SUPPORT_EDITIONS },
      { label: 'What kind of game', value: 'Rockstar calls Grand Theft Auto VI “a single player experience”.', source: NEWSWIRE_PREORDER },
      { label: 'Pre-load', value: 'Starts at local midnight on November 12, 2026, for digital pre-orders and for physical codes redeemed before launch.', source: SUPPORT_EDITIONS },
      { label: 'Editions', value: 'Standard Edition and Ultimate Edition. Standard owners can buy the Ultimate Edition Upgrade later from the PlayStation or Microsoft store.', source: SUPPORT_EDITIONS },
      { label: 'Physical copies', value: 'The box holds a download code, not a disc. Boxes ship or go on sale from November 12 so you can pre-load.', source: SUPPORT_EDITIONS },
      { label: 'Bonus deadline', value: 'Pre-orders and purchases before November 20 get the Vintage Vice City Pack. Digital ones also include one month of GTA+.', source: NEWSWIRE_PREORDER },
      { label: 'Where to buy', value: 'PlayStation Store, Xbox Store, the Rockstar Store, and select retailers in countries where the game is sold.', source: SUPPORT_PREORDER },
      { label: 'Region rules', value: 'Codes follow the region of your platform account. PlayStation codes are locked to regional groups; Xbox codes are not region-locked.', source: SUPPORT_EDITIONS }
    ]
  },
  stepsHeading: 'Get your accounts ready before pre-load on November 12',
  steps: [
    {
      title: 'Pick the console account you will actually play on',
      body: 'Your purchase, pre-load, bonuses and GTA+ month all attach to a PlayStation Network or Xbox account. If the family shares a console, decide now whose account buys the game, because the copy and the bonuses follow that account.'
    },
    {
      title: 'Make sure you can sign in to it, with 2FA on',
      body: 'Confirm you know the password, turn on two-step verification, and save the backup codes now. Doing it before November 12 beats discovering a forgotten password at midnight on launch day, with a queue of scam “claim your bonus” emails in your inbox.'
    },
    {
      title: 'Buy in the same region as your platform account',
      body: 'Rockstar says codes must match the region of your platform account, and recommends buying from a retailer in that same country. A cheap code from another region can fail to activate, especially on PlayStation.'
    },
    {
      title: 'Redeem a physical code as soon as you have it',
      body: 'The box contains a download code, not a disc. Codes redeemed before launch start pre-loading on November 12, so redeem it the day it arrives and let the download run before the 19th.'
    },
    {
      title: 'Decide what happens after the free GTA+ month',
      body: 'The month included with digital pre-orders renews automatically at the regular monthly price until you cancel. Put a reminder in your calendar, and note the redemption deadline for your platform.'
    },
    {
      title: 'Store the details in one place',
      body: 'Write down which account bought the game, the edition, the store, the order number and any code from the box. If a purchase or bonus goes missing, that is exactly what support will ask you for.'
    }
  ],
  benefitsHeading: 'Launch-week mistakes we expect to see',
  benefits: [
    {
      title: 'A code from the wrong region',
      body: 'PlayStation codes are locked to regional groups. Buying from a store in another country to save a few dollars is an easy way to end up with a code that will not redeem.'
    },
    {
      title: 'Waiting for a disc',
      body: 'There is no disc in the box. If you were planning to play offline from a disc, you still need to redeem the code and download the game.'
    },
    {
      title: 'Missing the November 20 cutoff',
      body: 'The Vintage Vice City Pack is for orders before November 20, and the GTA+ month is only for digital ones bought before then. A late order still gets the game, just not those extras.'
    },
    {
      title: 'Falling for a “PC download”',
      body: 'Rockstar lists PS5 and Xbox Series X|S only. Any site offering a GTA 6 PC download, early access key or free copy is after your account or your card.'
    }
  ],
  sections: [
    {
      id: 'release-date',
      heading: 'GTA 6 release date and pre-load times',
      paragraphs: [
        'Rockstar’s current date is Thursday, November 19, 2026, after earlier delays. The pre-order announcement and the support articles all use that date, and so does the official site at rockstargames.com/VI.',
        'Pre-load opens at local midnight on November 12, 2026. That covers digital pre-orders on PlayStation and Xbox, and physical copies whose code you redeem before launch. Rockstar has not published an unlock time for launch day on its support pages, so treat any exact hour you see elsewhere as unconfirmed until Rockstar or the platform stores post it.'
      ]
    },
    {
      id: 'editions',
      heading: 'Standard vs Ultimate Edition',
      paragraphs: [
        'The Standard Edition is the game. The Ultimate Edition adds the Ultimate Edition Upgrade, which Rockstar says is spread through Jason and Lucia’s story, with new items unlocked in each chapter.',
        'You do not have to choose now. Standard owners can buy the Ultimate Edition Upgrade separately at any time from the PlayStation or Microsoft store, and physical owners can do it once their download code is redeemed. There is no physical Ultimate Edition.'
      ],
      items: [
        'Vehicles: ’95 Grotti Cheetah, Shitzu Squalo, ’67 Vapid Dominator Buggy and Garage, Jason’s Safehouse Vehicles, a Ganado Retro Build and a Classic Car Collection.',
        'Weapons: the Hawk & Little Morgan Revolvers and Personalized Weapon Variants.',
        'Places and shops: Rideout Customs Mod Shop, One-Eyed Willie’s Mod Shop, Sara’s Unisex Salon, Stock 305 Clothing Store, Electric Fang Tattoo Parlor, Goodtime Gear and the PTT Youngin$ Compound.',
        'Style: Vice City Styles.'
      ]
    },
    {
      id: 'bonuses',
      heading: 'Pre-order bonuses and the free GTA+ month',
      paragraphs: [
        'Every pre-order or purchase before November 20 gets the Vintage Vice City Pack: the ’55 Vapid Stanier sedan and garage, outfits and hairstyles, and an exclusive weapon pattern. Physical copies include the pack on the same code as the game.',
        'Digital copies bought before November 20 also come with one month of GTA+, which you redeem from your platform’s store, not from Rockstar. On PlayStation, the offer must be redeemed by March 31, 2027. On Xbox, it must be redeemed within 180 days of your purchase, from Offers & Credits in the Microsoft Store.',
        'After the free month, GTA+ renews monthly at the regular price until you cancel. It is one redemption per platform account, and refunding and pre-ordering again does not give you a second month.'
      ]
    },
    {
      id: 'physical',
      heading: 'Physical copies, codes and regions',
      paragraphs: [
        'The physical version is a box with a download code inside. Rockstar says there is no disc. Retailers are expected to ship or hand them out from November 12, and you can redeem the code as soon as you have it so the pre-load starts on time.',
        'The code works by region. It has to match the region of the PlayStation or Xbox account you redeem it on. Rockstar lists the PlayStation regional groups (for example, Canada and the United States share one group, and the United Kingdom has its own), while Xbox codes are not region-locked. PlayStation codes sold in Japan expire 170 days after the November 19 launch date because of local rules.',
        'Purchase problems go to whoever sold you the game: PlayStation or Xbox support for store purchases, the retailer for everything else, and Xsolla for physical pre-orders from the Rockstar Store, including cancellations.'
      ]
    },
    {
      id: 'pc-and-online',
      heading: 'PC and online: what has not been announced',
      paragraphs: [
        'Rockstar’s platforms page, last updated August 18, 2026, lists PlayStation 5 and Xbox Series X|S only. There is no announced PC version and no PC date. If a PC release is announced, it will be on rockstargames.com/VI and the Newswire first, and this page will change the same day.',
        'Rockstar describes Grand Theft Auto VI as “a single player experience”. Rockstar has not announced an online mode or a date for one on the pages we checked, so we are not repeating any of the predictions floating around.',
        'Accounts are the other open question. None of the GTA 6 support articles we checked say you need a Rockstar Games account to play. What they do make clear is that the purchase, pre-load, region and GTA+ month all run through your PlayStation or Xbox account. If you already have a Rockstar account from GTA V or Red Dead, it is still worth securing now.'
      ],
      links: [
        { href: '/games/gta-5', label: 'Secure your Rockstar account (GTA V hub)' },
        { href: '/how-to-make-a-gta-6-account', label: 'How to make a GTA 6 account' }
      ]
    },
    {
      id: 'scams',
      heading: 'Scams to expect around launch',
      paragraphs: [
        'The biggest game launch in years brings the biggest wave of fake offers. They all want one of two things: your account login or your card.'
      ],
      items: [
        { title: 'Free GTA 6 or early access keys', body: 'There is no free copy and no public beta key. Sites promising one usually ask you to sign in with your PlayStation, Xbox or Rockstar login first.' },
        { title: 'GTA 6 PC downloads', body: 'There is no PC version to download. A “GTA 6 PC” file is malware or a survey trap.' },
        { title: '“GTA 6 accounts” for sale', body: 'A marketplace “GTA 6 account” is someone else’s account, and you never really control an account someone else created. Buy the game from a real store on your own account.' },
        { title: 'Fake support and bonus emails', body: 'Your bonuses and GTA+ month are redeemed in your platform store. A message asking you to log in somewhere else to “claim” them is phishing.' }
      ],
      links: [
        { href: '/can-you-get-gta-6-for-free', label: 'Can you get GTA 6 for free?' },
        { href: '/gaming-gift-card-scams', label: 'Gift card and free item scams' }
      ]
    },
    {
      id: 'vault-card',
      heading: 'What to keep on your GTA 6 vault card',
      paragraphs: [
        'One card in your vault saves you a search through old emails if a code fails, a bonus is missing or the console account gets taken.'
      ],
      items: [
        'Which PlayStation or Xbox account bought the game, and its sign-in email.',
        'The edition, the store, the order number and the date you ordered (before November 20 matters for bonuses).',
        'The download code from the box, marked as redeemed once used.',
        'Your GTA+ redemption deadline and whether you cancelled the renewal.',
        'Your Rockstar Games account, if you have one, with its 2-step verification and linked accounts.'
      ]
    },
    {
      id: 'updates',
      heading: 'Page updates',
      paragraphs: [
        'We check Rockstar’s Newswire and support articles and update this page when they change. Facts we cannot confirm on an official Rockstar or platform page do not go on it.'
      ],
      items: [
        'November 1, 2026: page published. Facts checked against the June 24, 2026 pre-order Newswire post and Rockstar support articles updated June 24 to August 18, 2026.'
      ]
    }
  ],
  hubLinksHeading: 'More GTA guides on LoginScout',
  hubLinks: [
    { href: '/how-to-make-a-gta-6-account', label: 'How to make a GTA 6 account', body: 'Set up the accounts you will use, and what not to buy.' },
    { href: '/can-you-get-gta-6-for-free', label: 'Can you get GTA 6 for free?', body: 'The real ways to pay less, and the scams that pretend otherwise.' },
    { href: '/games/gta-5', label: 'GTA V and GTA Online account security', body: 'Rockstar account 2-step verification, linked platforms and scams.' },
    { href: '/guides/enable-psn-2fa', label: 'Turn on 2-step verification for PlayStation', body: 'Protect the PSN account your copy belongs to.' },
    { href: '/guides/enable-xbox-2fa', label: 'Turn on two-step verification for Xbox', body: 'Protect the Microsoft account your copy belongs to.' },
    { href: '/how-to-make-a-gta-5-account', label: 'How to make a GTA 5 account', body: 'The Rockstar sign-up flow for GTA V and GTA Online.' }
  ],
  faqs: [
    {
      question: 'When does GTA 6 come out?',
      answer: 'Thursday, November 19, 2026, on PlayStation 5 and Xbox Series X|S. Pre-load starts at local midnight on November 12.'
    },
    {
      question: 'Is GTA 6 coming to PC?',
      answer: 'Not announced. Rockstar’s platforms page lists PS5 and Xbox Series X|S only. Any site offering a GTA 6 PC download is a scam.'
    },
    {
      question: 'Does the physical copy of GTA 6 have a disc?',
      answer: 'No. Rockstar says the box contains a download code and no disc. Redeem it as soon as you get it so the pre-load can start on November 12.'
    },
    {
      question: 'What is the difference between the Standard and Ultimate Edition?',
      answer: 'Ultimate adds the Ultimate Edition Upgrade: extra vehicles, weapons, shops and styles spread through the story. Standard owners can buy that upgrade later from the PlayStation or Microsoft store.'
    },
    {
      question: 'Do I still get the pre-order bonus if I buy on launch day?',
      answer: 'Yes, if you buy before November 20. Rockstar says pre-orders and purchases before November 20 get the Vintage Vice City Pack, and digital ones also get a month of GTA+.'
    },
    {
      question: 'Do I need a Rockstar Games account to play GTA 6?',
      answer: 'Rockstar’s GTA 6 support articles do not say so as of November 1, 2026. The purchase, pre-load and GTA+ month all go through your PlayStation or Xbox account. We will update this answer if Rockstar announces otherwise.'
    },
    {
      question: 'Does GTA 6 have online multiplayer?',
      answer: 'Rockstar calls Grand Theft Auto VI a single player experience and has not announced an online mode or date on the pages we checked.'
    },
    {
      question: 'Can LoginScout get me GTA 6 early or for free?',
      answer: 'No. LoginScout is a vault for logins you own. It does not sell games, keys or accounts. Buy GTA 6 from the PlayStation Store, Xbox Store, Rockstar Store or a real retailer.'
    }
  ],
  sources: [
    { label: 'Rockstar Newswire: Pre-order Grand Theft Auto VI on June 25', href: NEWSWIRE_PREORDER },
    { label: 'Rockstar Newswire: Grand Theft Auto VI is now set to launch November 19, 2026', href: NEWSWIRE_DATE },
    { label: 'Rockstar Support: Grand Theft Auto VI platforms, editions, and versions', href: SUPPORT_EDITIONS },
    { label: 'Rockstar Support: Grand Theft Auto VI pre-order details', href: SUPPORT_PREORDER },
    { label: 'Rockstar Support: Redeeming the one-month GTA+ membership', href: SUPPORT_GTA_PLUS },
    { label: 'Rockstar Support: Pre-order purchase support FAQ', href: SUPPORT_PURCHASE },
    { label: 'Rockstar Games: Grand Theft Auto VI official site', href: OFFICIAL_SITE }
  ],
  related: [
    { href: '/games', label: 'Account security for every game' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/guides/back-up-2fa-codes', label: 'Where every platform keeps 2FA backup codes' }
  ]
});
