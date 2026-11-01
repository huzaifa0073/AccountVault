import { defineSecurityGuide } from '../define.js';

const STEAM_AUTH = 'https://help.steampowered.com/en/faqs/view/7EFD-3CAE-64D3-1C31';
const STEAM_SETUP = 'https://help.steampowered.com/en/faqs/view/6891-E071-C9D9-0134';
const STEAM_PROOF = 'https://help.steampowered.com/en/faqs/view/40A0-8B4B-B54B-C51A';
const EPIC_LOCKED_OUT =
  'https://www.epicgames.com/help/account-c-45487929/account-security-c-38978022/my-authenticator-app-or-sms-two-factor-authentication-2fa-has-locked-me-out-of-my-account-a22922707';
const PSN_SETUP = 'https://www.playstation.com/en-us/support/account/2sv-login/';
const PSN_ISSUES = 'https://www.playstation.com/en-us/support/account/2sv-issues/';
const MS_RECOVERY_CODE =
  'https://support.microsoft.com/en-us/accounts-billing/manage/how-to-get-a-microsoft-account-recovery-code';
const MS_AUTH_BACKUP = 'https://support.microsoft.com/en-us/authenticator/back-up-your-accounts-in-microsoft-authenticator';
const EA_2FA = 'https://help.ea.com/en/articles/security-and-rules/two-factor-authentication/';
const NINTENDO_SETUP =
  'https://en-americas-support.nintendo.com/app/answers/detail/a_id/27496/~/how-to-set-up-2-step-verification-for-a-nintendo-account';
const NINTENDO_REVIEW =
  'https://en-americas-support.nintendo.com/app/answers/detail/a_id/62202/~/how-to-review-2-step-verification-backup-codes-for-a-nintendo-account';
const RIOT_MFA = 'https://support.riotgames.com/en-us/riot/account/multi-factor-authentication-how-to-faq';
const BNET_AUTH = 'https://us.support.blizzard.com/en/help/article/24520';
const BNET_CODES = 'https://us.support.blizzard.com/en/help/article/336366';
const ACTIVISION_2FA = 'https://support.activision.com/articles/using-two-factor-authentication-with-an-activision-account';
const ROBLOX_2SV = 'https://en.help.roblox.com/hc/en-us/articles/212459863-Add-2-Step-Verification-to-Your-Account';
const DISCORD_MFA = 'https://support.discord.com/hc/en-us/articles/219576828-Setting-up-Multi-Factor-Authentication';
const DISCORD_LOCKED_OUT =
  'https://support.discord.com/hc/en-us/articles/115001221072-How-to-Recover-Your-Discord-Account-When-Locked-Out-of-Multi-Factor-Authentication-MFA';
const ROCKSTAR_APPS =
  'https://support.rockstargames.com/articles/78CvnQUAGAE9KPRth6bESM/2-step-verification-authenticator-apps-for-use-with-rockstar-games-accounts';
const ROCKSTAR_LOST =
  'https://support.rockstargames.com/articles/4VUQ2Su7dsuNXlW1cSFTJD/no-longer-have-access-to-phone-or-authenticator-to-complete-2-step-verification';
const HOYO_2FA = 'https://support.hoyoverse.com/hc/en-us/articles/49686152602393-How-to-enable-two-factor-authentication-2FA';
const HOYO_LOST =
  'https://support.hoyoverse.com/hc/en-us/articles/49686152401817-My-account-has-been-hacked-or-lost-what-should-I-do';

export default defineSecurityGuide({
  path: '/guides/back-up-2fa-codes',
  reviewed: '2026-11-01',
  kicker: '2FA backup codes',
  title: '2FA backup codes for gaming accounts: where every platform keeps them',
  metaTitle: '2FA Backup Codes: Steam, Epic, PSN, Xbox, Discord & More',
  description:
    'Where Steam, Epic, PlayStation, Xbox, EA, Nintendo, Discord, Roblox and more keep 2FA backup or recovery codes, how many you get, and how to store them safely.',
  cardBlurb: 'Every platform’s backup or recovery codes side by side, plus a printable checklist.',
  lede:
    'Your authenticator app is one dropped phone away from gone. Backup codes are the spare key, and every gaming platform hides them in a different menu, calls them something different and treats them differently. This page lines them up, straight from each platform’s own help pages, with a checklist you can finish in one sitting.',
  facts: {
    heading: 'Backup and recovery codes, platform by platform',
    intro:
      'What each platform gives you, how many, and where to find it. Each row links to that platform’s own page. When a detail is missing here, the official page does not state it.',
    rows: [
      {
        label: 'Steam',
        value:
          'Backup codes from Account Details, Manage Steam Guard, Get Backup Codes, confirmed with a text to your number; Steam emails you when a set is made and when one is used. Separately, a recovery code starting with R is shown when you add the mobile authenticator.',
        source: STEAM_AUTH
      },
      {
        label: 'Epic Games',
        value:
          '8-digit backup codes, given when you first turn on 2FA with an authenticator app. At the 2FA prompt, Try another way leads to the option for entering one.',
        source: EPIC_LOCKED_OUT
      },
      {
        label: 'PlayStation',
        value:
          '10 backup codes, each usable once. Shown when you finish 2-step setup, and later under Security, Backup Codes, but only while you can sign in. For a fresh set, turn 2-step off and on again.',
        source: PSN_ISSUES
      },
      {
        label: 'Microsoft (Xbox, Minecraft)',
        value:
          'One recovery code, not a list. Generating a new one makes every older code stop working, and Microsoft cannot show you an existing code again.',
        source: MS_RECOVERY_CODE
      },
      {
        label: 'EA',
        value:
          'Backup codes under View backup codes in your EA Account’s two-factor settings. EA calls them the only way into your account from a new device if your 2FA method is out of reach.',
        source: EA_2FA
      },
      {
        label: 'Nintendo',
        value:
          'Backup codes listed right after 2-step setup with a Copy button; each one works once. Review them, or generate a new set, from Sign-in and security settings.',
        source: NINTENDO_REVIEW
      },
      {
        label: 'Discord',
        value:
          '8-digit backup codes, each usable once. Shown when you turn on MFA, and later under User Settings, My Account, View Backup Codes, where you can also generate a new set. Discord support cannot make new codes for you.',
        source: DISCORD_LOCKED_OUT
      },
      {
        label: 'Roblox',
        value:
          'Recovery codes from Settings, Security, Generate (your password is required). Shown only once, each works once, and generating a new set switches off the old one.',
        source: ROBLOX_2SV
      },
      {
        label: 'Battle.net (Blizzard)',
        value:
          'No code list. Each authenticator has a Serial Number and Restore Code pair, found in the Battle.net app under your profile, Authenticator, the cog, Serial and Restore Codes. Restore Authenticator on a new phone takes both.',
        source: BNET_CODES
      },
      {
        label: 'Activision (Call of Duty)',
        value:
          'Ten backup codes, each usable once, given when you set up an authenticator app and also emailed to you. Resetting 2FA gives ten new ones. SMS 2FA comes with no backup codes.',
        source: ACTIVISION_2FA
      },
      {
        label: 'Riot Games',
        value:
          'No backup codes described. Riot MFA starts with email codes, and Riot Mobile or an authenticator app can be added on top, so the inbox stays the fallback; if MFA emails go to an inbox you have lost, Riot says your only option is player support.',
        source: RIOT_MFA
      },
      {
        label: 'Rockstar Games (GTA)',
        value:
          'No backup codes described. Rockstar strongly recommends turning on your authenticator app’s cloud backup, and points you to the app maker’s own recovery steps if the phone is lost.',
        source: ROCKSTAR_APPS
      },
      {
        label: 'HoYoverse (Genshin Impact)',
        value:
          'No backup codes described. Verification codes go to the email or phone linked to the account; lose both and you are on the Account Issues Application Form, and HoYoverse makes no promise that it gets the account back.',
        source: HOYO_LOST
      }
    ]
  },
  stepsHeading: 'Back up every gaming account’s codes in one sitting',
  steps: [
    {
      title: 'List every account that has 2FA switched on',
      body: 'Launchers, console accounts, Discord, and the email accounts behind all of them. The email deserves the most care: on most platforms it is the fallback once your codes and phone are gone.'
    },
    {
      title: 'Open each security page while you can still sign in',
      body: 'You usually need to be signed in to see or make codes. PlayStation shows backup codes only while you are signed in, and Microsoft cannot display an old recovery code at all, so this is a job for a calm evening, not a lockout.'
    },
    {
      title: 'Save every set the moment it appears',
      body: 'Copy each set into one labelled place per account and note the date. A new code can cancel the old one (Microsoft says so for its recovery code), so the date tells you which copy is current.'
    },
    {
      title: 'Keep one copy off your phone',
      body: 'Steam’s advice is to print the codes and not keep them as screenshots or files on your computer. A printed sheet at home survives a lost phone and a compromised laptop alike.'
    },
    {
      title: 'Cross codes off as you use them',
      body: 'PlayStation and Nintendo backup codes each work once. When you are down to the last few, generate a new set while you can still get in.'
    },
    {
      title: 'Check again before you wipe an old phone',
      body: 'Moving an authenticator to a new phone is exactly when people discover their codes went missing. Run this list before the factory reset, not after.'
    }
  ],
  benefitsHeading: 'What one saved code saves you',
  benefits: [
    {
      title: 'A lost or broken phone',
      body: 'One code gets you past the 2FA prompt so you can move the authenticator yourself, instead of waiting in a support queue.'
    },
    {
      title: 'A reset that ate your authenticator',
      body: 'Authenticator backups have limits. Microsoft, for example, only restores Authenticator backups to the same type of phone, so an Android to iPhone switch can leave codes behind.'
    },
    {
      title: 'A changed phone number',
      body: 'SMS codes follow the number. A new number with no backup codes can turn a routine sign-in into a support ticket.'
    },
    {
      title: 'Days of proving it is yours',
      body: 'Without codes, recovery means proof of ownership, such as payment details or product keys on Steam. A saved code takes ten seconds.'
    }
  ],
  sections: [
    {
      id: 'names',
      heading: 'Backup codes, recovery codes and restore codes are not the same thing',
      paragraphs: [
        'Most platforms give you a list of backup codes: spare one-off codes you type instead of the authenticator’s code. Epic, PlayStation, EA, Nintendo, Activision and Discord all work this way, with different counts and menus. Roblox calls its list recovery codes, but they work the same way.',
        'Steam has two separate things. Backup codes stand in for the Steam Guard code at sign-in. The recovery code, which starts with R and appears when you add the mobile authenticator, is for taking the authenticator off the account when Steam cannot reach you by text. People mix them up constantly, so label both.',
        'Microsoft has a single recovery code instead of a list. It covers the whole Microsoft account, which means Xbox and Minecraft too, and making a new one cancels the old one.',
        'Battle.net works differently again: there is no list of codes, just a Serial Number and Restore Code pair that moves the authenticator to a new phone. Lose the pair and the fallback is a text to the phone number on the account.'
      ],
      links: [
        { href: '/guides/steam-guard-backup-codes', label: 'Steam backup codes vs the R-code' },
        { href: '/guides/enable-xbox-2fa', label: 'The Microsoft recovery code, explained' }
      ]
    },
    {
      id: 'no-codes',
      heading: 'When a platform gives you no backup codes',
      paragraphs: [
        'HoYoverse’s help center describes its two-factor protection as codes sent to the email or phone linked to your account, with no backup codes or authenticator app. Riot’s MFA is built on email codes too (Riot Mobile or an authenticator app can sit on top), and Riot describes no backup codes. On both, the linked email is the real key to the account.',
        'Rockstar takes another route. Its 2-step verification pages describe no backup codes; instead Rockstar strongly recommends switching on your authenticator app’s cloud backup, and if the phone is gone it sends you to that app’s own recovery steps. So for GTA, the backup that matters lives inside your authenticator app.',
        'Wherever codes are missing, the email account carries the weight. Give it a strong unique password, turn on app-based 2FA for it, and save its own backup codes. A gaming account is never safer than the inbox that can reset it.'
      ],
      links: [{ href: '/games/genshin-impact', label: 'Genshin Impact account security' }]
    },
    {
      id: 'storage',
      heading: 'Where to keep backup codes, and where not to',
      paragraphs: [
        'Good places are ones that survive losing your phone and do not leak if one device is compromised: a printed sheet kept at home, or an encrypted password vault. Keeping both is even better.',
        'Bad places are the obvious ones: a screenshot in a photo library that syncs to the cloud, a note on the same phone as the authenticator, an email draft, or a shared spreadsheet that anyone with the link can open.'
      ],
      items: [
        'Printed copy: Steam recommends it, and nothing can phish paper.',
        'Encrypted vault: LoginScout keeps codes in the notes on each account’s card, encrypted in your browser before it syncs.',
        'Screenshots: Steam says no, while Blizzard suggests one for the Battle.net serial and restore code. If you take one, move it off the phone you are protecting and out of auto-synced photos.',
        'Not a spreadsheet: one leaked sheet would hand over the password and the second factor together.'
      ],
      links: [{ href: '/compare/loginscout-vs-spreadsheet', label: 'Why a spreadsheet is a risky place for codes' }]
    },
    {
      id: 'refresh',
      heading: 'Running low, or worried a set leaked?',
      paragraphs: [
        'Generate a new set while you can still sign in, then destroy the old copies. On Nintendo, Review backup codes has a Generate new codes button. On PlayStation, a fresh set comes from turning 2-step verification off and back on. On Microsoft, generating a new recovery code cancels the old one immediately.',
        'Discord has a Generate New Backup Codes button next to View Backup Codes, and Roblox switches off the old recovery codes when you generate new ones. Activision gives you ten fresh codes when you reset 2FA; if you run out, it sends you to support.',
        'Steam lets you create new backup codes from the same Manage Steam Guard page and emails you each time, which doubles as an alarm: a “new backup codes” email you did not trigger means someone is in your account.'
      ]
    },
    {
      id: 'no-phone-no-codes',
      heading: 'Lost the phone and the codes?',
      paragraphs: [
        'There is usually still a way back, just a slower one. Epic and Nintendo can send a code to your account email instead. PlayStation points you to its Online Assistant. Steam Support can restore access when you prove the account is yours with details such as the payment method used on it.',
        'Expect questions about purchases and the original email, and expect to wait. Then, once you are back in, set up the authenticator again and save the new codes before doing anything else.'
      ],
      links: [
        { href: '/lost-steam-guard-authenticator', label: 'Lost your Steam Guard phone' },
        { href: '/blog/nintendo-account-2-step-verification-lost-phone', label: 'Nintendo 2-step and a lost phone' }
      ]
    }
  ],
  checklistHeading: 'Printable backup-code checklist',
  checklistIntro: 'Work down this list once, and again every time you change phones.',
  checklist: [
    { title: 'Steam', body: 'Mobile authenticator on, the R-code written down, a printed set of backup codes.' },
    { title: 'Epic Games', body: 'Authenticator app as primary method, the 8-digit backup codes saved, email still on as a second method.' },
    { title: 'PlayStation', body: 'All 10 backup codes saved, with used ones crossed off.' },
    { title: 'Microsoft (Xbox and Minecraft)', body: 'A current recovery code printed, and every older copy thrown away.' },
    { title: 'EA', body: 'Backup codes from View backup codes, saved somewhere off the phone.' },
    { title: 'Nintendo', body: 'Backup codes copied after setup, and a new set generated when they run low.' },
    { title: 'Battle.net', body: 'The Serial Number and Restore Code pair written down, and a phone number on the account for the SMS fallback.' },
    { title: 'Activision', body: 'The ten backup codes from your authenticator setup saved, not just left in the email Activision sent.' },
    { title: 'Riot', body: 'Email MFA on, Riot Mobile added, and the email account behind it locked down, since Riot has no backup codes.' },
    { title: 'Discord', body: 'The 8-digit backup codes downloaded or printed, with used ones crossed off.' },
    { title: 'Roblox', body: 'A fresh set of recovery codes saved the moment it appears, because Roblox only shows it once.' },
    { title: 'Rockstar', body: 'Cloud backup switched on inside the authenticator app you use for your Rockstar Games account.' },
    { title: 'Every email account behind them', body: 'Its own 2FA switched on and its own recovery codes saved, because it can reset everything else.' }
  ],
  hubLinksHeading: 'Turn on 2FA, platform by platform',
  hubLinks: [
    { href: '/guides/enable-steam-guard', label: 'How to enable Steam Guard', body: 'The mobile authenticator, the R-code and trade holds.' },
    { href: '/guides/steam-guard-backup-codes', label: 'Steam Guard backup codes', body: 'Getting, using and replacing Steam’s backup codes.' },
    { href: '/guides/enable-fortnite-2fa', label: 'How to enable 2FA on Fortnite', body: 'Every Epic method, plus the Boogie Down emote.' },
    { href: '/guides/enable-psn-2fa', label: 'PlayStation 2-step verification', body: 'Setup on PS5, PS4 and the web, and the 10 backup codes.' },
    { href: '/guides/enable-xbox-2fa', label: 'Xbox and Microsoft two-step verification', body: 'Authenticator setup and the single recovery code.' },
    { href: '/guides/set-up-battle-net-authenticator', label: 'Set up the Battle.net Authenticator', body: 'Serial and restore codes, SMS Protect and passkeys.' },
    { href: '/guides/enable-riot-2fa', label: 'Riot Games MFA', body: 'Email codes, Riot Mobile and what ranked Valorant now needs.' },
    { href: '/guides/enable-discord-2fa', label: 'How to enable 2FA on Discord', body: 'Authenticator, SMS backup, passkeys and the 8-digit codes.' },
    { href: '/games', label: 'Account security by game', body: 'Each game’s account system, 2FA and scams in one place.' }
  ],
  faqs: [
    {
      question: 'What are 2FA backup codes?',
      answer: 'Spare codes a platform gives you when you turn on two-factor authentication, for when your authenticator or phone is not available. You type one in at the sign-in prompt instead of the usual code.'
    },
    {
      question: 'Can each backup code be used more than once?',
      answer: 'PlayStation, Nintendo, Activision, Discord and Roblox all say each code works once. The others do not say either way, so the safe habit is to treat every code as single-use and cross it off after using it.'
    },
    {
      question: 'Is it safe to keep backup codes as a screenshot?',
      answer: 'Steam advises against screenshots and files on your computer, while Blizzard suggests a screenshot of the Battle.net serial and restore code. Either way, a copy that only lives on the phone you are protecting is not a backup. Print it, or keep it in an encrypted vault.'
    },
    {
      question: 'Do backup codes expire?',
      answer: 'Most platforms do not publish an expiry. What does happen is replacement: a new Microsoft recovery code makes the old one stop working. Treat your newest set as the only valid one and destroy older copies.'
    },
    {
      question: 'Can LoginScout store my backup codes?',
      answer: 'Yes. Keep them in the notes on each account’s card; the vault is encrypted in your browser before it syncs. If you would rather keep the second factor apart from your passwords, keep a printed copy as well.'
    }
  ],
  sources: [
    { label: 'Steam Support: Steam Guard Mobile Authenticator FAQ', href: STEAM_AUTH },
    { label: 'Steam Support: How to set up my mobile authenticator', href: STEAM_SETUP },
    { label: 'Steam Support: Providing proof of ownership', href: STEAM_PROOF },
    { label: 'Epic Games: Authenticator app or SMS 2FA has locked me out', href: EPIC_LOCKED_OUT },
    { label: 'PlayStation: How to set up 2-step verification', href: PSN_SETUP },
    { label: 'PlayStation: Help with 2-step verification issues', href: PSN_ISSUES },
    { label: 'Microsoft: How to get a Microsoft account recovery code', href: MS_RECOVERY_CODE },
    { label: 'Microsoft: Back up your accounts in Microsoft Authenticator', href: MS_AUTH_BACKUP },
    { label: 'EA Help: Enable two-factor authentication on your EA Account', href: EA_2FA },
    { label: 'Nintendo Support: Set up 2-step verification for a Nintendo Account', href: NINTENDO_SETUP },
    { label: 'Nintendo Support: Review 2-step verification backup codes', href: NINTENDO_REVIEW },
    { label: 'Blizzard Support: Battle.net Authenticator', href: BNET_AUTH },
    { label: 'Blizzard Support: Battle.net Mobile App, serial and restore codes', href: BNET_CODES },
    { label: 'Activision Support: Using two-factor authentication with an Activision account', href: ACTIVISION_2FA },
    { label: 'Riot Games Support: Multi-Factor Authentication how-to and FAQ', href: RIOT_MFA },
    { label: 'Discord Help Center: Setting up multi-factor authentication', href: DISCORD_MFA },
    { label: 'Discord Help Center: Locked out of multi-factor authentication', href: DISCORD_LOCKED_OUT },
    { label: 'Roblox Support: Add 2-Step Verification to your account', href: ROBLOX_2SV },
    { label: 'Rockstar Support: Authenticator apps for Rockstar Games accounts', href: ROCKSTAR_APPS },
    { label: 'Rockstar Support: No longer have access to phone or authenticator', href: ROCKSTAR_LOST },
    { label: 'HoYoverse Help Center: How to enable two-factor authentication', href: HOYO_2FA },
    { label: 'HoYoverse Help Center: My account has been hacked or lost', href: HOYO_LOST }
  ],
  related: [
    { href: '/guides', label: 'All guides' },
    { href: '/authenticator', label: 'Authenticator codes in LoginScout' },
    { href: '/2fa-code-generator', label: '2FA code generator' }
  ]
});
