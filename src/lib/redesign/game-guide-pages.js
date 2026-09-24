/**
 * Game-specific search landings: account how-tos, hacked/locked-out recovery,
 * and timely launch/season guides. Rendered by KeywordLanding like seo-pages.js.
 * Keep claims aligned with the product: LoginScout stores logins you own. It
 * never creates, sells, generates, or recovers platform accounts for you.
 */

const IMAGE = '/blog/organize-gaming-logins.jpg';
const OG_IMAGE = '/og-image.jpg';

/** @typedef {'make' | 'fix' | 'timely'} GuideKind */

/**
 * @param {GuideKind} kind
 * @param {Record<string, any>} page
 */
function guide(kind, page) {
  return {
    kind,
    primaryCta: 'Create a free vault',
    primaryHref: '/signup',
    secondaryCta: 'Gaming password manager',
    secondaryHref: '/gaming-password-manager',
    image: IMAGE,
    ogImage: OG_IMAGE,
    howTo: { name: page.stepsHeading, description: page.description },
    ...page
  };
}

const pages = [
  // ---------------------------------------------------------------- make
  guide('make', {
    path: '/how-to-make-a-valorant-account',
    kicker: 'Valorant / Riot ID',
    title: 'How to make a Valorant account — Riot ID, Vanguard, then store it',
    metaTitle: 'How to make a Valorant account (Riot ID) and keep the login | LoginScout',
    description:
      'Create a free Valorant account with a Riot ID, verify email, turn on 2FA, and install Vanguard. Then save the Riot login, tagline, and backup codes in LoginScout.',
    lede:
      'A Valorant account is a Riot account. The same Riot ID signs you into League of Legends, Teamfight Tactics, and 2XKO, so losing it costs more than one game. Make it on Riot’s site, secure it, and keep the details somewhere you will find them again.',
    stepsHeading: 'How to make a Valorant account and save it',
    steps: [
      {
        title: 'Sign up at playvalorant.com or riotgames.com',
        body: 'Choose “Sign up”, enter an email you will keep for years, your date of birth, and a password you do not reuse anywhere else.'
      },
      {
        title: 'Pick your Riot ID and tagline',
        body: 'Your Riot ID is the name#tag other players see. Your sign-in username is separate and private — write both down, because people mix them up at login.'
      },
      {
        title: 'Verify email and turn on multi-factor sign-in',
        body: 'Confirm the email Riot sends, then enable Riot’s email code or authenticator sign-in in account settings. Stolen Riot accounts are usually ones without it.'
      },
      {
        title: 'Install the Riot Client and Vanguard (PC)',
        body: 'Download only from Riot. Vanguard, Riot’s anti-cheat, runs at boot and needs a restart. On console, sign in with the same Riot account from the PlayStation or Xbox app.'
      },
      {
        title: 'Save it in LoginScout',
        body: 'Store the Riot username, Riot ID#tag, email, password, region, and 2FA notes on one card. Add alts as separate cards with a status so smurfs never overwrite your main.'
      }
    ],
    benefitsHeading: 'Why a Riot login deserves its own card',
    benefits: [
      {
        title: 'One login, several games',
        body: 'Valorant skins, League champions, and TFT progress all hang off the same Riot account. Lose it once and you lose all three.'
      },
      {
        title: 'Username ≠ Riot ID',
        body: 'The name you sign in with is not the name#tag on the scoreboard. A vault card keeps both so you stop resetting passwords by accident.'
      },
      {
        title: 'Region matters',
        body: 'Accounts are tied to a region shard. Note it on the card so a friend invite or a new PC does not send you hunting.'
      },
      {
        title: 'Alts without chaos',
        body: 'Many players run a main and a practice account. Separate cards, tags, and statuses keep them from blending together.'
      }
    ],
    sections: [
      {
        heading: 'Valorant alts and Riot’s rules',
        paragraphs: [
          'Riot allows more than one account, but buying, selling, or sharing accounts breaks its terms and gets accounts banned. Only store accounts you created yourself.',
          'Rank manipulation and boosting are also against the rules. LoginScout is a vault, not a smurf shop — it does not create, sell, or level Riot accounts.'
        ],
        links: [
          { href: '/how-to-make-a-league-of-legends-account', label: 'How to make a League of Legends account' },
          { href: '/how-to-recover-a-hacked-riot-account', label: 'Recover a hacked Riot account' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Is a Valorant account free?',
        answer: 'Yes. Valorant is free to play. You only need a free Riot account; skins and battle passes are optional purchases.'
      },
      {
        question: 'Can I use my League of Legends account for Valorant?',
        answer: 'Yes. Both use the same Riot account, so sign in with your existing League login instead of making a new one.'
      },
      {
        question: 'Do I need Vanguard to play Valorant?',
        answer: 'On PC, yes. Vanguard is Riot’s required anti-cheat and needs a restart after install. Consoles do not use it.'
      },
      {
        question: 'Does LoginScout sell Valorant accounts?',
        answer: 'No. You create the account at Riot. LoginScout only stores the login and recovery details for accounts you own.'
      }
    ]
  }),
  guide('make', {
    path: '/how-to-make-a-battlefield-6-account',
    kicker: 'Battlefield 6 / EA account',
    title: 'How to make a Battlefield 6 account — EA login, Secure Boot, and console links',
    metaTitle: 'How to make a Battlefield 6 account (EA login) and store it | LoginScout',
    description:
      'Battlefield 6 runs on an EA account. Create it, link Steam, PlayStation, or Xbox, enable Secure Boot on PC, and keep the EA ID and backup codes in LoginScout.',
    lede:
      'Battlefield 6 needs an EA account no matter where you bought it — Steam, the EA app, Epic, PlayStation, or Xbox. The storefront launches the game, but your progress, unlocks, and bans live on the EA account.',
    stepsHeading: 'How to make a Battlefield 6 account and save it',
    steps: [
      {
        title: 'Create or reuse an EA account at ea.com',
        body: 'If you played Apex, FC, or an older Battlefield, you already have one — sign in instead of making a second account.'
      },
      {
        title: 'Verify email and turn on login verification',
        body: 'Confirm your email, then enable EA’s login verification (email or authenticator app) in account security settings.'
      },
      {
        title: 'Link your storefront',
        body: 'Launching on Steam, Epic, PlayStation, or Xbox will ask you to link that account to EA. Pick the right EA login the first time — relinking later is painful.'
      },
      {
        title: 'On PC, turn on TPM 2.0 and Secure Boot',
        body: 'EA’s Javelin anti-cheat requires Secure Boot. It is a BIOS/UEFI setting; follow EA’s Secure Boot guide or your motherboard manual.'
      },
      {
        title: 'Save it in LoginScout',
        body: 'Store the EA ID, email, password, linked Steam/console profile, and backup codes on one card so the next EA game is a sign-in, not a reset.'
      }
    ],
    benefitsHeading: 'Why the EA login matters more than the store',
    benefits: [
      {
        title: 'One EA account, many games',
        body: 'Battlefield, Apex Legends, EA Sports FC, and The Sims share it. Unlocks follow the EA account, not the launcher.'
      },
      {
        title: 'Linking is sticky',
        body: 'A Steam or console account links to one EA account. Linking the wrong one strands progress — write down which one you used.'
      },
      {
        title: 'Backup codes save launch day',
        body: 'Login verification codes go to email. If that inbox is gone, backup codes on your vault card are your way back in.'
      },
      {
        title: 'Keep the PC setup notes',
        body: 'Note that Secure Boot and TPM are on for this PC. After a BIOS update resets them, you will know why the game stopped launching.'
      }
    ],
    sections: [
      {
        heading: 'Battlefield 6 Secure Boot errors',
        paragraphs: [
          'If Battlefield 6 says Secure Boot is not enabled, the fix is in your PC firmware settings, not your EA account. Check System Information in Windows: “Secure Boot State” should read On.',
          'This is also why Battlefield 6 does not run on Linux or Steam Deck. It is an anti-cheat requirement, not an account problem.'
        ],
        links: [
          { href: '/how-to-make-an-apex-legends-account', label: 'How to make an Apex Legends account' },
          { href: '/how-to-make-a-call-of-duty-account', label: 'How to make a Call of Duty account' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Do I need an EA account for Battlefield 6 on Steam?',
        answer: 'Yes. Steam launches the game, but it asks you to sign in to or create an EA account and link the two.'
      },
      {
        question: 'Can I use my Apex Legends account for Battlefield 6?',
        answer: 'Yes, if it is an EA account. Sign in with the same EA login instead of creating a new one.'
      },
      {
        question: 'Why does Battlefield 6 need Secure Boot?',
        answer: 'EA’s Javelin anti-cheat requires Secure Boot and TPM 2.0 on PC to block kernel-level cheats.'
      },
      {
        question: 'Can LoginScout fix a wrong EA link?',
        answer: 'No — only EA Help can change account links. LoginScout helps you record which EA account is linked so it does not happen twice.'
      }
    ]
  }),
  guide('make', {
    path: '/how-to-make-a-call-of-duty-account',
    kicker: 'Call of Duty / Activision account',
    title: 'How to make a Call of Duty account — Activision ID for Warzone and Black Ops',
    metaTitle: 'How to make a Call of Duty (Activision) account and store it | LoginScout',
    description:
      'Make an Activision account for Call of Duty, Warzone, and Black Ops. Link Battle.net, Steam, PlayStation, or Xbox, add 2FA, and save the Activision ID in LoginScout.',
    lede:
      'Every Call of Duty — Warzone, Black Ops, Modern Warfare — uses an Activision account. Your storefront account (Battle.net, Steam, PlayStation, or Xbox) links to it, and your unlocks and cross-progression follow the Activision ID.',
    stepsHeading: 'How to make a Call of Duty account and save it',
    steps: [
      {
        title: 'Sign up at callofduty.com or activision.com',
        body: 'Use a lasting email, your real date of birth, and a unique password. If you played older CoD titles, sign in instead.'
      },
      {
        title: 'Verify email and turn on 2-factor authentication',
        body: 'Enable Activision 2FA in account security. Save the backup codes the moment they appear.'
      },
      {
        title: 'Link Battle.net, Steam, PlayStation, or Xbox',
        body: 'In Linked Accounts, connect every platform you play on. Cross-progression only works when they point to the same Activision ID.'
      },
      {
        title: 'Add a phone number if asked',
        body: 'Some modes require SMS verification. Use a number you will keep — this is not the account for a throwaway number.'
      },
      {
        title: 'Save it in LoginScout',
        body: 'Store the Activision ID#number, email, password, linked platforms, and backup codes on one card.'
      }
    ],
    benefitsHeading: 'Why your Activision ID needs a safe home',
    benefits: [
      {
        title: 'Cross-progression lives here',
        body: 'Operators, camos, and battle pass progress follow the Activision account across PC and console.'
      },
      {
        title: 'Platforms link one-to-one',
        body: 'A console account can only link to one Activision ID. Recording which one avoids lost progress.'
      },
      {
        title: 'Phone-verified accounts are valuable',
        body: 'That makes them a target. Unique passwords and 2FA backup codes are the difference between a lock and a loss.'
      },
      {
        title: 'Every new CoD reuses it',
        body: 'Each yearly release signs into the same Activision account. Store it once, find it every November.'
      }
    ],
    sections: [
      {
        heading: 'Call of Duty on PC needs Secure Boot too',
        paragraphs: [
          'Recent Call of Duty releases, including Black Ops 7, joined Battlefield 6 in requiring TPM 2.0 and Secure Boot on PC for anti-cheat.',
          'If the game refuses to start after a BIOS update, check that Secure Boot is still on before blaming your account.'
        ],
        links: [
          { href: '/how-to-make-a-battlefield-6-account', label: 'How to make a Battlefield 6 account' },
          { href: '/burner-numbers', label: 'When a burner number is (and is not) a fit' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Do I need an Activision account for Warzone?',
        answer: 'Yes. Warzone is free, but it links your platform account to an Activision account for progression.'
      },
      {
        question: 'Can I play Call of Duty on PC and console with one account?',
        answer: 'Yes. Link both platforms to the same Activision ID for cross-progression.'
      },
      {
        question: 'Should I use a burner number for Call of Duty?',
        answer: 'No. Use a number you will keep for your main account. Losing that number can make recovery much harder.'
      },
      {
        question: 'Does LoginScout make Call of Duty accounts?',
        answer: 'No. You create it at Activision. LoginScout stores the login, links, and backup codes you already own.'
      }
    ]
  }),
  guide('make', {
    path: '/how-to-make-an-apex-legends-account',
    kicker: 'Apex Legends / EA account',
    title: 'How to make an Apex Legends account — free EA login on any platform',
    metaTitle: 'How to make an Apex Legends account (EA) and keep it safe | LoginScout',
    description:
      'Apex Legends is free and runs on an EA account. Create it, link Steam, PlayStation, Xbox, or Switch, turn on login verification, and store your EA ID in LoginScout.',
    lede:
      'Apex Legends is free, but it still needs an EA account. Your legends, skins, and ranked history follow that EA login, so set it up once and keep it where you can find it.',
    stepsHeading: 'How to make an Apex Legends account and save it',
    steps: [
      {
        title: 'Install Apex from Steam, the EA app, or your console store',
        body: 'It is free everywhere. Avoid “Apex account” shops — those are stolen or shared logins that get banned.'
      },
      {
        title: 'Create or sign in to your EA account',
        body: 'On first launch you are asked to link an EA account. If you play any other EA game, reuse that one.'
      },
      {
        title: 'Turn on EA login verification',
        body: 'Enable email or authenticator verification in EA account security and keep the backup codes.'
      },
      {
        title: 'Check cross-progression links',
        body: 'Apex supports cross-progression between platforms when they link to the same EA account. Confirm each link before you buy anything.'
      },
      {
        title: 'Save it in LoginScout',
        body: 'Store the EA ID, email, password, linked platforms, and backup codes on one card.'
      }
    ],
    benefitsHeading: 'Why track the EA login behind Apex',
    benefits: [
      {
        title: 'Your skins are on EA, not Steam',
        body: 'Heirlooms and battle passes are tied to the EA account. The storefront just launches the game.'
      },
      {
        title: 'Same login as Battlefield and FC',
        body: 'One EA account covers several games. Protect it like the hub it is.'
      },
      {
        title: 'Ranked alts get messy fast',
        body: 'If you run a second account for practice, give it its own card and status so logins never swap.'
      },
      {
        title: 'Recovery needs details',
        body: 'EA Help will ask for the email, platform IDs, and purchase info. A vault card has them ready.'
      }
    ],
    sections: [
      {
        heading: 'Apex accounts and EA’s rules',
        paragraphs: [
          'Buying, selling, or sharing EA accounts breaks EA’s terms and is a common way to lose everything to a chargeback or recovery claim.',
          'LoginScout never sells or generates Apex accounts. It stores credentials for accounts you created.'
        ],
        links: [
          { href: '/how-to-make-a-battlefield-6-account', label: 'How to make a Battlefield 6 account' },
          { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Is Apex Legends free?',
        answer: 'Yes. Apex Legends is free to play on PC and consoles. You need a free EA account.'
      },
      {
        question: 'Can I use one Apex account on PC and console?',
        answer: 'Yes, with cross-progression. Link each platform to the same EA account.'
      },
      {
        question: 'Is my Apex account the same as my Steam account?',
        answer: 'No. Steam launches the game, but progress is stored on the EA account linked to it.'
      },
      {
        question: 'Can LoginScout store Apex alts?',
        answer: 'Yes. Each account you own gets its own card with notes, tags, and status.'
      }
    ]
  }),
  guide('make', {
    path: '/how-to-make-a-league-of-legends-account',
    kicker: 'League of Legends / Riot ID',
    title: 'How to make a League of Legends account — Riot ID and region',
    metaTitle: 'How to make a League of Legends account and store it | LoginScout',
    description:
      'Create a free League of Legends account with a Riot ID, pick the right region, enable 2FA, and keep the Riot username, tagline, and region in LoginScout.',
    lede:
      'League of Legends uses a Riot account — the same one as Valorant and TFT. Choose your region carefully, secure the login, and store the details so your champions and skins stay yours.',
    stepsHeading: 'How to make a League of Legends account and save it',
    steps: [
      {
        title: 'Sign up at leagueoflegends.com',
        body: 'Use a lasting email, your date of birth, and a unique password. If you play Valorant, sign in with that Riot account instead.'
      },
      {
        title: 'Choose your Riot ID and region',
        body: 'Pick the region where you and your friends play. Moving regions later is a paid transfer, so note it on your card.'
      },
      {
        title: 'Verify email and enable multi-factor sign-in',
        body: 'Confirm the email, then turn on Riot’s sign-in verification in account settings.'
      },
      {
        title: 'Install the Riot Client and Vanguard',
        body: 'League on PC now uses Riot Vanguard anti-cheat. Download only from Riot and restart when asked.'
      },
      {
        title: 'Save it in LoginScout',
        body: 'Store the Riot username, Riot ID#tag, region, email, password, and 2FA notes on one card.'
      }
    ],
    benefitsHeading: 'Why League players keep a vault card',
    benefits: [
      {
        title: 'Years of skins on one login',
        body: 'Long-time League accounts hold a lot of purchases. That makes them worth protecting properly.'
      },
      {
        title: 'Region is easy to forget',
        body: 'NA, EUW, EUNE, and others are separate shards. Write it down with the login.'
      },
      {
        title: 'Same account as Valorant',
        body: 'Protecting your League login protects your Valorant and TFT progress too.'
      },
      {
        title: 'Clean alt tracking',
        body: 'Practice accounts get their own cards and statuses so you never queue on the wrong one.'
      }
    ],
    sections: [
      {
        heading: 'Leveling services and account sales',
        paragraphs: [
          'Riot bans purchased, shared, and botted accounts. “Unranked smurf” listings are often botted and get banned in waves.',
          'LoginScout does not sell or level accounts. It stores the ones you create.'
        ],
        links: [
          { href: '/how-to-make-a-valorant-account', label: 'How to make a Valorant account' },
          { href: '/how-to-recover-a-hacked-riot-account', label: 'Recover a hacked Riot account' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Is League of Legends free?',
        answer: 'Yes. League is free to play with a free Riot account.'
      },
      {
        question: 'Can I change my League region later?',
        answer: 'Yes, with a paid region transfer in the store. Picking the right region at signup avoids it.'
      },
      {
        question: 'Is my League account the same as my Valorant account?',
        answer: 'Yes. Both use the same Riot account and sign-in.'
      },
      {
        question: 'Does LoginScout sell League accounts?',
        answer: 'No. LoginScout only stores logins for accounts you own.'
      }
    ]
  }),
  guide('make', {
    path: '/how-to-make-a-counter-strike-2-account',
    kicker: 'Counter-Strike 2 / Steam',
    title: 'How to make a Counter-Strike 2 account — Steam, Prime, and Steam Guard',
    metaTitle: 'How to make a Counter-Strike 2 account on Steam and secure it | LoginScout',
    description:
      'CS2 runs on your Steam account. Create it, turn on the Steam Guard mobile authenticator, understand Prime status, and store your Steam login and recovery code in LoginScout.',
    lede:
      'Counter-Strike 2 has no separate account — it is your Steam account. Your inventory, skins, and Prime status all live there, which makes Steam Guard and your recovery code the most important things to save.',
    stepsHeading: 'How to make a CS2 account and save it',
    steps: [
      {
        title: 'Create a Steam account at store.steampowered.com',
        body: 'Use an email you will keep and a password you use nowhere else. Your Steam login name is private; your profile name is public.'
      },
      {
        title: 'Turn on the Steam Guard mobile authenticator',
        body: 'Add it in the Steam mobile app. Write down the recovery code (it starts with R) the moment Steam shows it.'
      },
      {
        title: 'Install Counter-Strike 2',
        body: 'CS2 is free to play. Prime status is an optional upgrade that gives better matchmaking and drops.'
      },
      {
        title: 'Lock down trading',
        body: 'Never sign in through “trade” or “skin giveaway” links. Real Steam sign-in happens on steampowered.com or steamcommunity.com only.'
      },
      {
        title: 'Save it in LoginScout',
        body: 'Store the Steam login name, email, password, Steam Guard recovery code, and a note on Prime status.'
      }
    ],
    benefitsHeading: 'Why CS2 accounts need extra care',
    benefits: [
      {
        title: 'Skins are real money',
        body: 'That makes CS2 accounts a top phishing target. Unique passwords and Steam Guard stop most takeovers.'
      },
      {
        title: 'The recovery code is everything',
        body: 'Lose your phone without it and you face a Steam Support queue. With it, you remove the authenticator yourself.'
      },
      {
        title: 'Login name vs profile name',
        body: 'You sign in with a private login name, not the name friends see. The vault keeps the right one.'
      },
      {
        title: 'Alts stay separate',
        body: 'Each Steam account you own gets its own card, so a practice account never shares a password with your main.'
      }
    ],
    sections: [
      {
        heading: 'Fake CS2 trade and giveaway sites',
        paragraphs: [
          'Most stolen CS2 inventories start with a fake Steam login page from a trade, gamble, or “free skins” link. Check the address bar before typing a password.',
          'A password manager only fills the password on the real domain, which is a quiet extra layer of protection.'
        ],
        links: [
          { href: '/how-to-recover-a-hacked-steam-account', label: 'Recover a hacked Steam account' },
          { href: '/lost-steam-guard-authenticator', label: 'Lost your Steam Guard phone?' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Is CS2 free?',
        answer: 'Yes. Counter-Strike 2 is free to play. Prime status is an optional purchase.'
      },
      {
        question: 'Do I need a separate account for CS2?',
        answer: 'No. CS2 uses your Steam account.'
      },
      {
        question: 'Where do I find my Steam Guard recovery code?',
        answer: 'Steam shows it when you add the mobile authenticator, and the Steam app can show it again under Steam Guard settings.'
      },
      {
        question: 'Can LoginScout store my Steam Guard recovery code?',
        answer: 'Yes. Keep it in the notes on your Steam card, next to the login it recovers.'
      }
    ]
  }),
  guide('make', {
    path: '/how-to-make-a-marvel-rivals-account',
    kicker: 'Marvel Rivals / NetEase',
    title: 'How to make a Marvel Rivals account — platform login and NetEase link',
    metaTitle: 'How to make a Marvel Rivals account and keep it safe | LoginScout',
    description:
      'Marvel Rivals is free on Steam, Epic, PlayStation, and Xbox. Learn how the account and NetEase link work, secure the platform login, and store it all in LoginScout.',
    lede:
      'Marvel Rivals is free to play, and your progress is tied to the platform you launch it from plus the game’s own account link. Secure that platform login and keep a note of how the pieces connect.',
    stepsHeading: 'How to make a Marvel Rivals account and save it',
    steps: [
      {
        title: 'Install Marvel Rivals from an official store',
        body: 'Steam, Epic Games Store, PlayStation Store, or Microsoft Store. It is free — skip any site selling “ready accounts”.'
      },
      {
        title: 'Sign in with your platform account',
        body: 'The game creates your profile on first launch through that platform account.'
      },
      {
        title: 'Set up any account link the game offers',
        body: 'If the game offers a NetEase or cross-progression link, complete it from inside the game or its official site and note which email you used.'
      },
      {
        title: 'Secure the platform login',
        body: 'Turn on Steam Guard, Epic 2FA, or console 2-step verification. That login is what protects your heroes and skins.'
      },
      {
        title: 'Save it in LoginScout',
        body: 'Store the platform login, any linked account email, and 2FA backup codes on one card.'
      }
    ],
    benefitsHeading: 'Why note how your Rivals account links',
    benefits: [
      {
        title: 'Two layers to remember',
        body: 'The platform login and any game account link are different. One card holds both.'
      },
      {
        title: 'Free games attract fake shops',
        body: 'Stolen accounts get resold. A unique password and 2FA keep yours off those lists.'
      },
      {
        title: 'Switching PCs or consoles',
        body: 'You will know exactly which login to use on the new device.'
      },
      {
        title: 'Seasons keep coming',
        body: 'Every new season brings purchases worth protecting. Keep the login current.'
      }
    ],
    sections: [
      {
        heading: 'Buying Marvel Rivals accounts',
        paragraphs: [
          'Buying or sharing accounts breaks the game’s terms and gets accounts reclaimed or banned.',
          'LoginScout stores logins for accounts you created. It does not sell or generate them.'
        ],
        links: [
          { href: '/how-to-make-a-fortnite-account', label: 'How to make a Fortnite account' },
          { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Is Marvel Rivals free?',
        answer: 'Yes. Marvel Rivals is free to play on PC, PlayStation, and Xbox.'
      },
      {
        question: 'Do I need a separate account for Marvel Rivals?',
        answer: 'You start with your platform account. The game may offer an extra account link for cross-progression.'
      },
      {
        question: 'How do I protect my Marvel Rivals account?',
        answer: 'Use a unique password and 2FA on the platform you play on, and keep the backup codes.'
      },
      {
        question: 'Can LoginScout store Marvel Rivals logins?',
        answer: 'Yes. Save the platform login, linked email, and codes on one card.'
      }
    ]
  }),
  guide('make', {
    path: '/how-to-make-a-rocket-league-account',
    kicker: 'Rocket League / Epic account',
    title: 'How to make a Rocket League account — Epic login and platform linking',
    metaTitle: 'How to make a Rocket League account (Epic) and store it | LoginScout',
    description:
      'Rocket League is free and uses an Epic Games account. Create it, link PlayStation, Xbox, or Switch, enable Epic 2FA, and keep your Epic login in LoginScout.',
    lede:
      'Rocket League is owned by Epic, so your progress and items sit on an Epic Games account — the same one you use for Fortnite. Link your console, turn on 2FA, and store it once.',
    stepsHeading: 'How to make a Rocket League account and save it',
    steps: [
      {
        title: 'Create or reuse an Epic Games account',
        body: 'Sign up at epicgames.com. If you play Fortnite, use that same account.'
      },
      {
        title: 'Turn on Epic two-factor authentication',
        body: 'Enable authenticator-app or email 2FA in Epic account settings and save the backup codes.'
      },
      {
        title: 'Install Rocket League',
        body: 'It is free on the Epic Games Store, PlayStation, Xbox, and Switch.'
      },
      {
        title: 'Link your console accounts',
        body: 'In Epic account settings, connect PlayStation, Xbox, or Nintendo so items and progress follow you.'
      },
      {
        title: 'Save it in LoginScout',
        body: 'Store the Epic email, display name, password, linked consoles, and backup codes on one card.'
      }
    ],
    benefitsHeading: 'Why your Epic login is worth protecting',
    benefits: [
      {
        title: 'Fortnite and Rocket League share it',
        body: 'One Epic account holds skins from both games. Protect it once, protect both.'
      },
      {
        title: 'Items trade hands',
        body: 'Tradeable items make accounts a target. 2FA stops most takeovers.'
      },
      {
        title: 'Console links matter',
        body: 'Knowing which console accounts are linked makes recovery much faster.'
      },
      {
        title: 'Free game, real purchases',
        body: 'Passes and item shop buys add up. The login deserves a real home.'
      }
    ],
    sections: [
      {
        heading: 'Rocket League trading scams',
        paragraphs: [
          'Scammers use fake Epic sign-in pages and “free credits” offers. Only sign in on epicgames.com.',
          'LoginScout never asks for your Epic password outside your own vault and does not trade or sell items.'
        ],
        links: [
          { href: '/how-to-make-a-fortnite-account', label: 'How to make a Fortnite account' },
          { href: '/how-to-recover-a-hacked-epic-games-account', label: 'Recover a hacked Epic account' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Is Rocket League free?',
        answer: 'Yes. Rocket League has been free to play since 2020.'
      },
      {
        question: 'Can I use my Fortnite account for Rocket League?',
        answer: 'Yes. Both use the same Epic Games account.'
      },
      {
        question: 'Do I need Epic 2FA?',
        answer: 'It is strongly recommended, and some features like trading require it.'
      },
      {
        question: 'Can LoginScout store my Epic backup codes?',
        answer: 'Yes. Keep them in the notes on your Epic card.'
      }
    ]
  }),

  // ---------------------------------------------------------------- fix
  guide('fix', {
    path: '/how-to-recover-a-hacked-steam-account',
    kicker: 'Steam account recovery',
    title: 'How to recover a hacked Steam account — step by step',
    metaTitle: 'Hacked Steam account? How to recover it fast | LoginScout',
    description:
      'Steam account hacked or password changed? Use Steam Support’s official recovery, reset the email and password, remove unknown authenticators, and lock it down so it does not happen again.',
    lede:
      'If your Steam password stopped working or items vanished, act fast and use only Steam’s official support site. Here is the order that gets most people back in, and how to stop it happening twice.',
    primaryCta: 'Secure your logins after recovery',
    stepsHeading: 'How to recover a hacked Steam account',
    steps: [
      {
        title: 'Go to help.steampowered.com',
        body: 'Choose “Help, I can’t sign in” then “My Steam account was stolen and I need help recovering it”. Never use recovery “services” from Discord or search ads.'
      },
      {
        title: 'Prove ownership',
        body: 'Steam may ask for the original email, a purchase receipt, or a card used on the account. Gather what you can before you start.'
      },
      {
        title: 'Reset the password and email',
        body: 'Once back in, set a new unique password, and secure the email account too — attackers often take the email first.'
      },
      {
        title: 'Remove unknown authenticators and devices',
        body: 'Deauthorize all other devices in Steam Guard settings and re-add the mobile authenticator on your own phone.'
      },
      {
        title: 'Save the new details somewhere safe',
        body: 'Store the new password and the Steam Guard recovery code in LoginScout so a lost phone never locks you out.'
      }
    ],
    benefitsHeading: 'How Steam accounts usually get stolen',
    benefits: [
      {
        title: 'Fake login pages',
        body: 'Trade, gambling, and “vote for my team” links imitate Steam sign-in. The URL is the tell.'
      },
      {
        title: 'Reused passwords',
        body: 'A leak from another site gets tried on Steam. A unique password per account ends that.'
      },
      {
        title: 'Hijacked email',
        body: 'If the email falls, the Steam account follows. Secure both.'
      },
      {
        title: 'No authenticator',
        body: 'Email-only Steam Guard is weaker than the mobile authenticator.'
      }
    ],
    sections: [
      {
        heading: 'Items traded away while you were locked out',
        paragraphs: [
          'Steam Support decides whether stolen items can be restored — policies differ by case. Report it through the recovery ticket, not a third party.',
          'Anyone who DMs you promising to “recover your skins” for a fee is running a second scam.'
        ],
        links: [
          { href: '/lost-steam-guard-authenticator', label: 'Lost your Steam Guard phone?' },
          { href: '/how-to-make-a-counter-strike-2-account', label: 'Secure a CS2 account' }
        ]
      }
    ],
    faqs: [
      {
        question: 'How long does Steam account recovery take?',
        answer: 'It varies. Clear proof of ownership, like the original email or a purchase receipt, usually speeds it up.'
      },
      {
        question: 'Can I recover a Steam account without the email?',
        answer: 'Often yes, with other proof like purchase details, through Steam Support.'
      },
      {
        question: 'Will Steam give my items back?',
        answer: 'Steam Support reviews each case. There is no guarantee, so securing the account early matters most.'
      },
      {
        question: 'Can LoginScout recover my Steam account?',
        answer: 'No. Only Steam Support can. LoginScout helps you keep the password and recovery code safe afterwards.'
      }
    ]
  }),
  guide('fix', {
    path: '/how-to-recover-a-hacked-epic-games-account',
    kicker: 'Epic Games / Fortnite recovery',
    title: 'How to recover a hacked Epic Games or Fortnite account',
    metaTitle: 'Hacked Fortnite or Epic Games account? How to get it back | LoginScout',
    description:
      'Fortnite account hacked or email changed? Use Epic’s official hacked-account process, secure your email, turn on 2FA, and store the new login and backup codes in LoginScout.',
    lede:
      'If someone changed your Epic email or password, your Fortnite and Rocket League items are at risk. Use Epic’s official help site, recover access, and then lock the account down.',
    primaryCta: 'Secure your logins after recovery',
    stepsHeading: 'How to recover a hacked Epic Games account',
    steps: [
      {
        title: 'Try a password reset first',
        body: 'On epicgames.com, choose “Forgot your password?” If the email still belongs to you, this is the fastest way back.'
      },
      {
        title: 'Contact Epic Player Support if the email changed',
        body: 'Go to epicgames.com/help and use the hacked-account or account-recovery form. Include your display name, original email, and purchase details.'
      },
      {
        title: 'Secure your email account',
        body: 'Change the email password and turn on its 2FA. A compromised inbox will just hand the Epic account back to the attacker.'
      },
      {
        title: 'Turn on Epic 2FA and sign out everywhere',
        body: 'Enable authenticator 2FA and use “sign out of all sessions” in account settings.'
      },
      {
        title: 'Store the new details in LoginScout',
        body: 'Save the new password, backup codes, and linked consoles on your Epic card.'
      }
    ],
    benefitsHeading: 'Common ways Fortnite accounts get taken',
    benefits: [
      {
        title: '“Free V-Bucks” sites',
        body: 'They collect Epic logins. There is no free V-Bucks generator.'
      },
      {
        title: 'Shared logins',
        body: 'Friends, sellers, and “account checkers” all end up with your password.'
      },
      {
        title: 'Reused passwords',
        body: 'A leak from another site is tried on Epic automatically.'
      },
      {
        title: 'Old email addresses',
        body: 'An abandoned inbox can be taken over. Keep the account email current.'
      }
    ],
    sections: [
      {
        heading: 'Get proof ready before contacting Epic',
        paragraphs: [
          'Epic support asks for things only the owner knows: original email, past display names, purchase receipts, and linked console IDs.',
          'Keeping those on a LoginScout card now makes any future recovery far quicker.'
        ],
        links: [
          { href: '/how-to-make-a-fortnite-account', label: 'How to make a Fortnite account' },
          { href: '/fortnite-new-season-account-checklist', label: 'Fortnite new season checklist' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Can I recover a Fortnite account if the email was changed?',
        answer: 'Often yes. Contact Epic Player Support with proof of ownership.'
      },
      {
        question: 'Will Epic restore my skins?',
        answer: 'Once you recover the account, items bought on it are usually still there. Epic reviews anything unusual case by case.'
      },
      {
        question: 'Is there a free V-Bucks generator?',
        answer: 'No. Every “free V-Bucks” site is a scam aimed at stealing accounts.'
      },
      {
        question: 'Can LoginScout get my Epic account back?',
        answer: 'No. Only Epic can. LoginScout keeps your recovery details ready for next time.'
      }
    ]
  }),
  guide('fix', {
    path: '/how-to-recover-a-hacked-roblox-account',
    kicker: 'Roblox account recovery',
    title: 'How to recover a hacked Roblox account',
    metaTitle: 'Hacked Roblox account? How to recover it | LoginScout',
    description:
      'Roblox account hacked or locked? Reset the password, contact Roblox Support with proof, enable 2-step verification, and keep your Roblox login and backup codes safe in LoginScout.',
    lede:
      'Lost your Roblox account to a scam or a changed password? Use Roblox’s own support pages — never a “recovery” service — and then secure the account so your Robux and items stay put.',
    primaryCta: 'Secure your logins after recovery',
    stepsHeading: 'How to recover a hacked Roblox account',
    steps: [
      {
        title: 'Try “Forgot password or username”',
        body: 'On the Roblox login page, reset via the email or phone on the account.'
      },
      {
        title: 'Contact Roblox Support',
        body: 'At roblox.com/support, choose account hacked or can’t log in. Include the username, the original email, and any purchase receipts.'
      },
      {
        title: 'Turn on 2-step verification',
        body: 'In Security settings, enable authenticator-app 2-step verification and save the backup codes.'
      },
      {
        title: 'Sign out of all other sessions',
        body: 'Use “Log out of all other sessions” in settings and review linked emails and phones.'
      },
      {
        title: 'Save it in LoginScout',
        body: 'Store the username, email, new password, and backup codes on one card. Parents can keep a child’s login safe here too.'
      }
    ],
    benefitsHeading: 'How Roblox accounts get stolen',
    benefits: [
      {
        title: '“Free Robux” offers',
        body: 'They ask for your password or a browser script. Both hand over the account.'
      },
      {
        title: 'Fake trade links',
        body: 'Phishing pages copy the Roblox login. Check you are on roblox.com.'
      },
      {
        title: 'Shared with friends',
        body: 'Shared passwords get passed on. Keep yours private.'
      },
      {
        title: 'No 2-step verification',
        body: 'Without it, a password is all an attacker needs.'
      }
    ],
    sections: [
      {
        heading: 'Stolen Robux and limited items',
        paragraphs: [
          'Roblox Support decides what can be restored. Report it through official support only.',
          'Anyone asking for payment to recover a Roblox account is running another scam.'
        ],
        links: [
          { href: '/how-to-make-a-roblox-account', label: 'How to make a Roblox account' },
          { href: '/authenticator', label: 'Keep authenticator codes in the vault' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Can I recover a Roblox account without the email?',
        answer: 'Sometimes. Roblox Support may accept other proof, like purchase receipts.'
      },
      {
        question: 'Will Roblox give back stolen items?',
        answer: 'Roblox reviews each case. There is no guarantee, so prevention matters.'
      },
      {
        question: 'Is there a free Robux generator?',
        answer: 'No. Every free Robux generator is a scam.'
      },
      {
        question: 'Can LoginScout recover Roblox accounts?',
        answer: 'No. Only Roblox Support can. LoginScout keeps the login and backup codes safe.'
      }
    ]
  }),
  guide('fix', {
    path: '/how-to-recover-a-hacked-riot-account',
    kicker: 'Riot / Valorant / League recovery',
    title: 'How to recover a hacked Riot account for Valorant or League',
    metaTitle: 'Hacked Valorant or League account? Riot account recovery | LoginScout',
    description:
      'Riot account hacked? Recover your Valorant and League of Legends login through Riot Support, secure your email, turn on multi-factor sign-in, and store the details in LoginScout.',
    lede:
      'Your Riot account covers Valorant, League, and TFT, so a takeover hits all of them. Recover through Riot’s own support site, then lock it down.',
    primaryCta: 'Secure your logins after recovery',
    stepsHeading: 'How to recover a hacked Riot account',
    steps: [
      {
        title: 'Try Riot’s account recovery',
        body: 'At recovery.riotgames.com, use “Forgot username” or “Forgot password” with the email on the account.'
      },
      {
        title: 'Submit a ticket if the email changed',
        body: 'Open a ticket at support-valorant.riotgames.com or support-leagueoflegends.riotgames.com with your Riot ID, region, original email, and purchase history.'
      },
      {
        title: 'Secure your email',
        body: 'Change its password and enable 2FA before touching the Riot account again.'
      },
      {
        title: 'Turn on multi-factor sign-in',
        body: 'Enable Riot’s sign-in verification and change your password to a unique one.'
      },
      {
        title: 'Save it in LoginScout',
        body: 'Store the Riot username, Riot ID#tag, region, email, and new password on one card.'
      }
    ],
    benefitsHeading: 'Why Riot accounts get targeted',
    benefits: [
      {
        title: 'Skins across games',
        body: 'One takeover grabs Valorant and League collections at once.'
      },
      {
        title: 'Ranked accounts resell',
        body: 'High-rank accounts are resold, so attackers want them.'
      },
      {
        title: 'Username confusion',
        body: 'People forget their private sign-in username. Recovery gets easier if it is written down.'
      },
      {
        title: 'Region details matter',
        body: 'Support asks for the region. Keep it on the card.'
      }
    ],
    sections: [
      {
        heading: 'What Riot Support needs from you',
        paragraphs: [
          'Have your Riot ID, region, original email, creation date estimate, and a recent purchase ready.',
          'Riot will never ask for your password in a ticket or DM.'
        ],
        links: [
          { href: '/how-to-make-a-valorant-account', label: 'How to make a Valorant account' },
          { href: '/how-to-make-a-league-of-legends-account', label: 'How to make a League account' }
        ]
      }
    ],
    faqs: [
      {
        question: 'Does recovering my Riot account fix Valorant and League?',
        answer: 'Yes. It is one account for both.'
      },
      {
        question: 'How long does Riot account recovery take?',
        answer: 'It depends on the case and how much proof you provide.'
      },
      {
        question: 'Will my account be banned for what the hacker did?',
        answer: 'Explain it in your Riot ticket. Riot reviews compromised-account cases.'
      },
      {
        question: 'Can LoginScout recover Riot accounts?',
        answer: 'No. Only Riot Support can. LoginScout stores the details that make recovery easier.'
      }
    ]
  }),
  guide('fix', {
    path: '/lost-steam-guard-authenticator',
    kicker: 'Steam Guard recovery',
    title: 'Lost your phone with Steam Guard? How to get back into Steam',
    metaTitle: 'Lost Steam Guard phone or authenticator? How to fix it | LoginScout',
    description:
      'Lost or reset the phone with your Steam Guard mobile authenticator? Use your R-code recovery code or Steam Support to remove it, then store the new recovery code in LoginScout.',
    lede:
      'A new phone, a factory reset, or a broken screen can lock you out of Steam if the mobile authenticator was on the old device. Here is how to get back in and make sure it never happens again.',
    primaryCta: 'Store your recovery codes',
    stepsHeading: 'How to get back in after losing Steam Guard',
    steps: [
      {
        title: 'Find your recovery code',
        body: 'Steam gave you a recovery code starting with “R” when you set up the authenticator. Check your notes, screenshots, or password manager.'
      },
      {
        title: 'Remove the authenticator with the code',
        body: 'On the sign-in screen, choose that you no longer have access to the authenticator, then enter the R-code to remove it.'
      },
      {
        title: 'No code? Use Steam Support',
        body: 'At help.steampowered.com, choose that you deleted or lost your authenticator and follow the ownership checks. It can take longer.'
      },
      {
        title: 'Re-add the authenticator on your new phone',
        body: 'In the Steam mobile app, set up Steam Guard again. Steam will show a new recovery code.'
      },
      {
        title: 'Save the new code in LoginScout',
        body: 'Paste the new R-code into the notes on your Steam card straight away.'
      }
    ],
    benefitsHeading: 'Why keep the recovery code in a vault',
    benefits: [
      {
        title: 'Phones break',
        body: 'The code on your phone is useless if the phone is the thing you lost.'
      },
      {
        title: 'Screenshots vanish',
        body: 'Camera rolls get cleaned up. A vault card does not.'
      },
      {
        title: 'Seconds, not days',
        body: 'With the code you fix it yourself. Without it you wait on support.'
      },
      {
        title: 'Next to the login',
        body: 'The password and recovery code stay on the same card, where you will look.'
      }
    ],
    sections: [
      {
        heading: 'Trade holds after removing Steam Guard',
        paragraphs: [
          'Removing or changing the authenticator can trigger a temporary trade and market hold. That is normal and protects you.',
          'Plan phone switches before big trades so the hold does not catch you out.'
        ],
        links: [
          { href: '/how-to-recover-a-hacked-steam-account', label: 'Recover a hacked Steam account' },
          { href: '/authenticator', label: 'Authenticator codes in LoginScout' }
        ]
      }
    ],
    faqs: [
      {
        question: 'What is a Steam Guard recovery code?',
        answer: 'A code starting with R that removes the mobile authenticator if you lose your phone.'
      },
      {
        question: 'Can I get my Steam recovery code again?',
        answer: 'Yes, while you still have the authenticator, from Steam Guard settings in the mobile app.'
      },
      {
        question: 'How long without Steam Guard means a trade hold?',
        answer: 'Steam applies holds after security changes. The exact length is shown in your account.'
      },
      {
        question: 'Should I store my R-code in LoginScout?',
        answer: 'Yes. Keep it in the notes on your Steam card, encrypted in your vault.'
      }
    ]
  }),

  // ---------------------------------------------------------------- timely
  guide('timely', {
    path: '/can-you-get-gta-6-for-free',
    linkLabel: 'Can you get GTA 6 for free?',
    kicker: 'GTA 6 / GTA VI',
    title: 'Can you get GTA 6 for free? The honest answer (and scams to avoid)',
    metaTitle: 'How to get GTA 6 for free? What is real and what is a scam | LoginScout',
    description:
      'Is there a way to get GTA 6 for free? No legit free download exists. Here are the real ways to save on Grand Theft Auto VI and the free GTA 6 scams that steal Rockstar accounts.',
    lede:
      'No. There is no legitimate way to get Grand Theft Auto VI for free at launch. GTA 6 comes out November 19, 2026 on PS5 and Xbox Series X|S, and every “free GTA 6 download”, “beta key”, or “account generator” is a scam. Here is how to spot them — and the real ways to pay less.',
    primaryCta: 'Protect your Rockstar login',
    secondaryCta: 'How to make a GTA 6 account',
    secondaryHref: '/how-to-make-a-gta-6-account',
    stepsHeading: 'How to get GTA 6 safely for less',
    steps: [
      {
        title: 'Buy only from official stores',
        body: 'PlayStation Store, Microsoft Store, the Rockstar Store, or real retailers. Nothing else can sell a working copy.'
      },
      {
        title: 'Watch for real discounts',
        body: 'Retailer pre-order deals, console bundles, store credit, and gift card promotions are the legit ways to save.'
      },
      {
        title: 'Use gift cards you already have',
        body: 'PlayStation and Xbox gift cards, rewards points, and trade-in credit all cut the price.'
      },
      {
        title: 'Set up your Rockstar account early',
        body: 'Create or secure your Rockstar Games account before launch so launch day is not a password reset.'
      },
      {
        title: 'Store the login in LoginScout',
        body: 'Save your Rockstar login, console link, and backup codes on one card.'
      }
    ],
    benefitsHeading: 'Free GTA 6 scams to avoid',
    benefits: [
      {
        title: '“Free GTA 6 download” sites',
        body: 'There is no PC version at launch, so any PC download is malware.'
      },
      {
        title: 'Beta and early access keys',
        body: 'Fake key giveaways ask you to “verify” with your Rockstar or console login. That is how accounts get stolen.'
      },
      {
        title: 'Account generators',
        body: 'No generator can create a GTA 6 copy. They harvest logins or push surveys.'
      },
      {
        title: 'Cheap “GTA 6 accounts”',
        body: 'Shared or stolen accounts get reclaimed. You lose the money and the game.'
      }
    ],
    sections: [
      {
        heading: 'Will GTA 6 ever be free?',
        paragraphs: [
          'Rockstar has not announced any free version, trial, or subscription deal for GTA VI. If that changes, it will come from Rockstar, PlayStation, or Xbox — not a YouTube comment or Discord DM.',
          'GTA Online-style free weekends or subscription offers can happen for older games years after launch, but nothing like that has been announced for GTA 6.'
        ],
        links: [
          { href: '/how-to-make-a-gta-6-account', label: 'How to make a GTA 6 account' },
          { href: '/how-to-make-a-gta-5-account', label: 'How to make a GTA 5 account' }
        ]
      },
      {
        heading: 'If you already typed your login into a free GTA 6 site',
        paragraphs: [
          'Change your Rockstar and console passwords right away, turn on 2-step verification, and sign out of all sessions.',
          'Change the same password anywhere else you reused it. A password manager makes unique passwords painless.'
        ]
      }
    ],
    faqs: [
      {
        question: 'Can I get GTA 6 for free?',
        answer: 'No. GTA 6 is a paid game and there is no official free version. Free download or key sites are scams.'
      },
      {
        question: 'When does GTA 6 come out?',
        answer: 'Grand Theft Auto VI launches November 19, 2026 on PlayStation 5 and Xbox Series X|S.'
      },
      {
        question: 'Is GTA 6 on PC?',
        answer: 'Not at launch. Any “GTA 6 PC download” is fake.'
      },
      {
        question: 'Is GTA 6 on Game Pass or PlayStation Plus?',
        answer: 'Rockstar has not announced it for any subscription service.'
      },
      {
        question: 'Does LoginScout give away GTA 6?',
        answer: 'No. LoginScout is a private vault that keeps your Rockstar and console logins safe.'
      }
    ]
  }),
  guide('timely', {
    path: '/fortnite-new-season-account-checklist',
    kicker: 'Fortnite new season',
    title: 'Fortnite new season checklist — secure your Epic account before launch day',
    metaTitle: 'Fortnite new season: account checklist before you log in | LoginScout',
    description:
      'A new Fortnite season means crowded servers, new battle passes, and a wave of free V-Bucks scams. Run this quick Epic account checklist before the season drops.',
    lede:
      'Every new Fortnite season and chapter brings server queues, a new battle pass — and a spike in “free V-Bucks” and fake skin giveaways. Five minutes of account prep keeps your locker safe.',
    primaryCta: 'Secure your Epic login',
    secondaryCta: 'How to make a Fortnite account',
    secondaryHref: '/how-to-make-a-fortnite-account',
    stepsHeading: 'Fortnite new season account checklist',
    steps: [
      {
        title: 'Check you can sign in',
        body: 'Sign in at epicgames.com before launch day, not during the queue.'
      },
      {
        title: 'Turn on or check Epic 2FA',
        body: 'Confirm your authenticator still works and your backup codes are saved.'
      },
      {
        title: 'Review linked accounts',
        body: 'Check PlayStation, Xbox, Nintendo, and Discord links in Epic account settings. Remove anything you do not recognise.'
      },
      {
        title: 'Update your email and password if needed',
        body: 'Use a current email and a password you do not use anywhere else.'
      },
      {
        title: 'Save it in LoginScout',
        body: 'Keep the Epic login, display name, linked consoles, and backup codes on one card.'
      }
    ],
    benefitsHeading: 'New season scams to watch for',
    benefits: [
      {
        title: 'Free V-Bucks generators',
        body: 'They do not exist. Every one of them steals logins or pushes malware.'
      },
      {
        title: 'Early battle pass “leaks”',
        body: 'Fake leak pages ask you to sign in to “unlock” skins early.'
      },
      {
        title: 'Account “checkers”',
        body: 'Sites that ask for your login to show your locker value are phishing.'
      },
      {
        title: 'Gifting scams',
        body: 'Real gifts come through the in-game item shop, never an outside website.'
      }
    ],
    sections: [
      {
        heading: 'Running more than one Fortnite account',
        paragraphs: [
          'Creators and competitive players often run a main and a second account. Each needs its own email, password, and 2FA.',
          'Give each one its own LoginScout card with a status and tags so you always sign into the right one.'
        ],
        links: [
          { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' },
          { href: '/how-to-recover-a-hacked-epic-games-account', label: 'Recover a hacked Epic account' }
        ]
      }
    ],
    faqs: [
      {
        question: 'When does the next Fortnite season start?',
        answer: 'Epic announces dates in-game and on fortnite.com. New seasons usually start right after the previous season’s live event and downtime.'
      },
      {
        question: 'Do I need 2FA to gift in Fortnite?',
        answer: 'Yes. Epic requires two-factor authentication for gifting.'
      },
      {
        question: 'Are free V-Bucks real?',
        answer: 'Only through Epic itself, like battle pass rewards. Outside websites offering free V-Bucks are scams.'
      },
      {
        question: 'Can LoginScout store more than one Fortnite account?',
        answer: 'Yes. Free covers five cards, and Premium covers up to 100.'
      }
    ]
  })
];

const KIND_LINKS = {
  make: 'How to make a game account',
  fix: 'Hacked or locked out',
  timely: 'New releases and seasons'
};

/** @type {Record<GuideKind, { href: string, label: string }[]>} */
export const gameGuideLinksByKind = { make: [], fix: [], timely: [] };
for (const page of pages) {
  gameGuideLinksByKind[/** @type {GuideKind} */ (page.kind)].push({
    href: page.path,
    label: page.linkLabel || page.title.split(' — ')[0]
  });
}
export const gameGuideKindLabels = KIND_LINKS;

/** Related links: siblings of the same kind first, then a couple from each other kind. */
function relatedFor(page) {
  const same = gameGuideLinksByKind[page.kind].filter((link) => link.href !== page.path);
  const others = Object.entries(gameGuideLinksByKind)
    .filter(([kind]) => kind !== page.kind)
    .flatMap(([, links]) => links.slice(0, 2));
  return [
    { href: '/', label: 'LoginScout home' },
    { href: '/guides', label: 'All guides' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    ...same,
    ...others
  ];
}

/** Keyed by slug (path without the leading slash), same shape as keywordPages. */
export const gameGuidePages = Object.fromEntries(
  pages.map((page) => [page.path.slice(1), { ...page, related: relatedFor(page) }])
);
