import { defineGameHub } from '../define.js';

const ATVI_2FA = 'https://support.activision.com/articles/using-two-factor-authentication-with-an-activision-account';
const ATVI_MANAGE = 'https://support.activision.com/articles/managing-your-activision-profile';
const ATVI_SECURE = 'https://support.activision.com/articles/keeping-your-activision-account-secure';
const ATVI_EMAIL_VERIFY = 'https://support.activision.com/articles/activision-account-email-verification';
const ATVI_TPM = 'https://support.activision.com/articles/trusted-platform-module-and-secure-boot';
const ATVI_ENFORCEMENT = 'https://support.activision.com/articles/call-of-duty-security-and-enforcement-policy';
const ATVI_BAN_APPEAL = 'https://support.activision.com/ban-appeal';
const ATVI_SUPPORT_RULES = 'https://support.activision.com/articles/activision-support-guidelines-and-policies';
const COD_MW4 = 'https://www.callofduty.com/blog/2026/05/call-of-duty-modern-warfare-4-announcement';
const COD_COMMUNITY_UPDATE = 'https://www.callofduty.com/blog/2025/01/call-of-duty-black-ops-6-warzone-community-update';
const BNET_ATVI_LINK = 'https://us.support.blizzard.com/en/help/article/186422';
const BNET_ATVI_LINK_HELP = 'https://us.support.blizzard.com/en/help/article/260357';
const BNET_ATVI_2FA = 'https://us.support.blizzard.com/en/help/article/289136';

export default defineGameHub({
  path: '/games/call-of-duty',
  game: 'Call of Duty',
  publisher: 'Activision',
  reviewed: '2026-11-01',
  kicker: 'Call of Duty account security',
  title: 'Call of Duty account security: Activision 2FA, backup codes, linked platforms and PC checks',
  metaTitle: 'Call of Duty Account Security: Activision 2FA & Linking',
  description:
    'Protect the Activision account behind Call of Duty: 2FA methods, ten backup codes, the 12-month unlink rule, SMS for free-to-play PC, TPM 2.0 and ban scams.',
  cardBlurb: 'Activision 2FA, ten backup codes, platform links, PC SMS rules and TPM 2.0.',
  lede:
    'Call of Duty ties your play to an Activision account, from Warzone to Modern Warfare 4. Your PlayStation, Xbox, Steam or Battle.net account just links to it, and in cross-progression games your progress is stored on the Activision side. So the Activision login is the one to protect. This page collects what Activision’s support pages say right now about 2FA, linking, phone numbers, PC security checks and bans.',
  facts: {
    heading: 'Call of Duty account facts at a glance',
    intro: 'Each row links to the Activision or Call of Duty page it comes from.',
    rows: [
      {
        label: 'Account you sign in with',
        value: 'An Activision account. Games with cross-progression store progress on it, not on your platform account.',
        source: ATVI_MANAGE
      },
      {
        label: '2FA methods',
        value: 'Authenticator app (Activision names Authy, Duo Mobile, Google Authenticator and Microsoft Authenticator), SMS, or email. Activision recommends the app.',
        source: ATVI_2FA
      },
      {
        label: 'Backup codes',
        value: 'Ten single-use codes when you set up an authenticator app, also sent by email. SMS 2FA has no backup codes.',
        source: ATVI_2FA
      },
      {
        label: 'New accounts',
        value: '2FA is mandatory for accounts created after August 18, 2026. They start on email 2FA, which cannot be switched off.',
        source: ATVI_2FA
      },
      {
        label: 'SMS on free-to-play PC',
        value: 'Required on any PC platform account that does not own a Call of Duty title released in the last two years.',
        source: ATVI_2FA
      },
      {
        label: 'Platforms you can link',
        value: 'Xbox (including Game Pass and Microsoft Store), PlayStation, Steam, Blizzard, Nintendo and Ubisoft. One account per provider.',
        source: ATVI_MANAGE
      },
      {
        label: 'Unlinking',
        value: 'Each platform once every 12 months. Accounts with an active enforcement may be restricted from unlinking.',
        source: ATVI_MANAGE
      },
      {
        label: 'Changing the email',
        value: 'Once every 12 months, and only with authenticator app or SMS 2FA turned on.',
        source: ATVI_MANAGE
      },
      {
        label: 'PC security checks',
        value: 'TPM 2.0 and Secure Boot are required to play Modern Warfare 4, Warzone and Black Ops 7 on PC.',
        source: ATVI_TPM
      },
      {
        label: 'Selling or sharing',
        value: 'Transferring or selling accounts violates Activision’s Terms of Use. The owner answers for anything done on a shared account.',
        source: ATVI_SECURE
      }
    ]
  },
  stepsHeading: 'Secure your Activision account before your next Warzone drop',
  steps: [
    {
      title: 'Use an email address you will keep',
      body: 'Activision warns against work or school addresses, because losing the inbox can block account changes and even logins. It also emails you a security challenge whenever you link an account or change credentials.'
    },
    {
      title: 'Set a long, unique password',
      body: 'Activision passwords can be 8 to 30 characters, and Activision recommends using all 30. Never reuse one from another site or game.'
    },
    {
      title: 'Turn on authenticator app 2FA',
      body: 'Open the Privacy & Security tab, go to Two-Factor Authentication and select Enable in the Authenticator App row. Add Activision to your app, enter the 6-digit code and your password, then select Activate.'
    },
    {
      title: 'Store the ten backup codes away from the phone',
      body: 'Activision shows them after setup and also emails them with the subject “Two-Factor Authentication Enabled”. Each works once, and Activision says to keep them off the device running your authenticator.'
    },
    {
      title: 'Make the app your primary method',
      body: 'If email or SMS 2FA is on too, open the three dots in the Authenticator App row and select Set As Primary Method.'
    },
    {
      title: 'Audit your linked accounts',
      body: 'Open Linked Accounts. If an account is not yours, unlink it and update your password. Each unlink uses that platform’s once-a-year allowance, so leave alone anything you will want back.'
    }
  ],
  benefitsHeading: 'What one Activision login controls',
  benefits: [
    {
      title: 'Progress on every platform',
      body: 'Cross-progression keeps your progress on the Activision account, so whoever holds the login holds your progress on PC and console alike.'
    },
    {
      title: 'Your standing in future games',
      body: 'Active enforcements follow the Activision account to every linked device, and permanent bans can reach past, present and future Call of Duty titles.'
    },
    {
      title: 'Your PC’s online access',
      body: 'Hardware bans attach to the device, not the account, and can stay on a machine after the person who earned them moves on. Activision says to be careful with secondhand, borrowed or shared PCs.'
    },
    {
      title: 'A way back in through your platform',
      body: 'A linked PlayStation, Xbox, Steam or Battle.net account can sign you in to fix a forgotten password or a dead email. Nintendo and social accounts can be linked but cannot be used to log in.'
    }
  ],
  sections: [
    {
      id: 'which-2fa',
      heading: 'Which Activision 2FA method should you use?',
      paragraphs: [
        'Activision offers three methods and recommends the authenticator app, because the codes are generated in the app and refresh every 30 seconds. It lists four supported apps: Authy, Duo Mobile, Google Authenticator and Microsoft Authenticator.',
        'SMS and email work, with catches. Once SMS 2FA is on, you cannot switch it off from your profile, and SMS has no backup codes. Email 2FA turns on automatically when you verify your email and cannot be disabled at all. You can still add the app on top and make it primary.',
        'New phone and no way to move the app data? Sign in with a backup code, then in the Authenticator App row choose Disable Method and Enable it again on the new phone. You get ten fresh backup codes. Run out of codes and you have to contact Activision Support.'
      ],
      links: [{ href: '/guides/back-up-2fa-codes', label: 'Where every platform keeps 2FA backup codes' }]
    },
    {
      id: 'free-to-play-pc',
      heading: 'Warzone on PC and the SMS requirement',
      paragraphs: [
        'Activision requires SMS 2FA on accounts used by free-to-play PC players, aimed at cheating and the illicit account-selling market. It applies to any PC platform account that does not own a Call of Duty title released in the last two years, checked per platform. Own the newest game on Battle.net but play Warzone through Steam, and you only need SMS on the Steam side.',
        'Existing players are asked for a text-enabled number the next time they launch Warzone, and new accounts created in game must verify one before they can play. Email 2FA does not replace this requirement.',
        'Pick the number carefully. Changing it means a request to Activision Support, which can be denied after suspicious activity, during an active enforcement, or after frequent requests. Free-to-play PC players who do not verify the new number are blocked from playing.'
      ]
    },
    {
      id: 'linking',
      heading: 'Linking and unlinking platforms: the 12-month rule',
      paragraphs: [
        'To link, sign in to the platform account and your Activision account in the same browser, open Linked Accounts and select Link Account. Activision emails a one-time code to confirm it is you, then sends you to the platform to finish.',
        'Each Activision account takes one account per provider, and each platform can be unlinked only once every 12 months. Link a platform to a different Activision account and your progress does not follow, though relinking it to the original account brings it back.',
        'One older page disagrees. Activision’s account security tips, last updated in October 2025, still say to unlink and relink everything after a break-in. With the newer once-a-year limit, unlink only the accounts you do not recognize.',
        'For Battle.net players on PC, Blizzard adds two notes: a Call of Duty profile can have only one linked Blizzard account, and unlinking and relinking can corrupt Season Pass, DLC and other entitlements. Blizzard Support also says it cannot help with Activision linking or an Activision authenticator.'
      ],
      links: [{ href: '/guides/set-up-battle-net-authenticator', label: 'Protect the Battle.net side with the authenticator' }]
    },
    {
      id: 'pc-security',
      heading: 'TPM 2.0 and Secure Boot on PC',
      paragraphs: [
        'Activision requires TPM 2.0 and Secure Boot to play Modern Warfare 4, Warzone and Black Ops 7 on PC. In Black Ops 7 and Warzone, a PC that fails the check loses access to some modes, including Ranked Play, and may only be matched with other players who also fail it. In Modern Warfare 4 it cannot play any online mode.',
        'The baseline: Windows 10 version 22H2 or later, or any Windows 11; an Intel 8th Gen or newer CPU with Intel PTT, or an AMD Ryzen 2000 series or newer with fTPM; UEFI boot mode, not Legacy; and a GPT disk, not MBR. Activision’s Secure Attestation Wizard checks it all, and tpm.msc in the Run box shows “The TPM is ready for use” when TPM is on.',
        'Activision warns that wrong UEFI or BIOS changes can stop a PC from booting, so follow your motherboard maker’s steps. Treat any download that asks you to switch these protections off as a red flag.'
      ]
    },
    {
      id: 'scams',
      heading: 'Cheat sellers, unban services and other Call of Duty scams',
      paragraphs: ['Activision’s own rules make most Call of Duty scams easy to spot.'],
      items: [
        {
          title: 'Paid unban services',
          body: 'Activision overturns a permanent ban only if the infraction came from the account being hacked. Temporary bans, limited matchmaking and hardware bans cannot be appealed, and Activision does not respond to appeals sent outside its Appeal a Ban page. An outside “unban” has no place in that process.'
        },
        {
          title: 'Report-spamming tools',
          body: 'Activision says its system counts only one report from a player against another, despite what cheat developers claim when selling report-spam software. Malicious reporting is itself penalized.'
        },
        {
          title: 'Camo and unlock services',
          body: 'Activision tells players to avoid tutorials and services that modify camos or other content. Altering memory on your console or PC to get gear counts as cheating.'
        },
        {
          title: 'Free COD Points and leveling offers',
          body: 'Activision warns these sites and services break its Terms of Use and can lead to a compromised account and exposed personal information.'
        },
        {
          title: '“Support agents” in your DMs',
          body: 'Activision asks players to use official support channels only, and warns that unofficial ones can lead to account fraud.'
        }
      ],
      links: [
        { href: '/gaming-gift-card-scams', label: 'Gift card and free item scams' },
        { href: '/ai-scams-targeting-gamers', label: 'AI scams targeting gamers' }
      ]
    },
    {
      id: 'modern-warfare-4',
      heading: 'Modern Warfare 4 and Warzone: account notes for this year',
      paragraphs: [
        'Modern Warfare 4 launched on October 23, 2026 for PlayStation 5, Xbox Series X|S, PC and Nintendo Switch 2, with no PlayStation 4 or Xbox One version. Starting with Season 1, Warzone carries Modern Warfare 4 content and seasonal progression, and Warzone on PlayStation 4 and Xbox One stops being playable.',
        'Verifying the email on your Activision account also earns the Locked Down Weapon Camo for Modern Warfare 4 weapons in Modern Warfare 4 and Warzone. Activision’s claim page is callofduty.com/verify-email.'
      ]
    },
    {
      id: 'vault-card',
      heading: 'What to keep on your Call of Duty vault card',
      paragraphs: [
        'Most Activision support questions come down to proving the account is yours. A LoginScout card keeps that proof and the codes below together, encrypted on your device.'
      ],
      items: [
        'The Activision login email and your Activision ID.',
        'Which 2FA methods are on, which one is primary, and which authenticator app you used.',
        'The ten backup codes, crossed off as you use them.',
        'The phone number used for SMS 2FA, and a note that changing it needs a support request.',
        'Every linked platform account, and the date you last unlinked each one.',
        'Receipts for games and COD Points, with the platform each was bought on.'
      ]
    }
  ],
  hubLinksHeading: 'Every Call of Duty and Activision guide on LoginScout',
  hubLinks: [
    {
      href: '/how-to-make-a-call-of-duty-account',
      label: 'How to make a Call of Duty account',
      body: 'Create the Activision account and link your platforms.'
    },
    {
      href: '/how-to-recover-a-hacked-activision-account',
      label: 'Recover a hacked Activision account',
      body: 'Activision’s recovery request and the proof to have ready.'
    },
    {
      href: '/guides/set-up-battle-net-authenticator',
      label: 'Battle.net Authenticator for PC players',
      body: 'Protect the Battle.net login you launch Call of Duty from.'
    },
    {
      href: '/how-to-recover-a-hacked-battle-net-account',
      label: 'Recover a hacked Battle.net account',
      body: 'If the Battle.net side was taken instead.'
    },
    {
      href: '/guides/back-up-2fa-codes',
      label: 'Backup codes on every platform',
      body: 'Where Activision’s ten codes fit next to every other platform’s.'
    },
    {
      href: '/gamertag-generator',
      label: 'Gamertag generator',
      body: 'Name ideas for a console account or a fresh Activision ID.'
    }
  ],
  faqs: [
    {
      question: 'What 2FA methods does Activision support?',
      answer: 'Three: an authenticator app (Activision names Authy, Duo Mobile, Google Authenticator and Microsoft Authenticator), SMS, and email. Activision recommends the app, and with more than one on you pick a primary method.'
    },
    {
      question: 'How many Activision backup codes do I get?',
      answer: 'Ten, when you set up an authenticator app. Each works once, and they are also emailed to you. Resetting 2FA on a new phone gives you ten new ones; if you use them all, contact Activision Support.'
    },
    {
      question: 'Why does Warzone on PC ask for my phone number?',
      answer: 'Activision requires SMS 2FA for free-to-play PC accounts that do not own a Call of Duty title from the last two years on that PC platform. It is checked per platform, so owning the game on Battle.net does not cover Warzone on Steam.'
    },
    {
      question: 'Do I need TPM 2.0 and Secure Boot for Call of Duty?',
      answer: 'On PC, yes, for Modern Warfare 4, Warzone and Black Ops 7. Without them you cannot play online in Modern Warfare 4, and you lose modes like Ranked Play in Black Ops 7 and Warzone.'
    },
    {
      question: 'Can someone pay to get my Call of Duty ban removed?',
      answer: 'Not through any outside service. Activision reviews appeals only through its Appeal a Ban page and overturns permanent bans only when the infraction came from a hacked account. Temporary and hardware bans cannot be appealed.'
    },
    {
      question: 'Can LoginScout recover a hacked Activision account?',
      answer: 'No. Only Activision can, through its Hacked Account Recovery request. LoginScout keeps your login, backup codes and linked-platform notes in one encrypted place, so the proof is ready when you need it.'
    }
  ],
  sources: [
    { label: 'Activision Support: Using two-factor authentication with an Activision account', href: ATVI_2FA },
    { label: 'Activision Support: Managing your Activision account', href: ATVI_MANAGE },
    { label: 'Activision Support: Keeping your Activision account secure', href: ATVI_SECURE },
    { label: 'Activision Support: Activision account email verification', href: ATVI_EMAIL_VERIFY },
    { label: 'Activision Support: TPM 2.0 and Secure Boot for Call of Duty', href: ATVI_TPM },
    { label: 'Activision Support: Call of Duty Security and Enforcement Policy', href: ATVI_ENFORCEMENT },
    { label: 'Activision Support: Appeal a ban', href: ATVI_BAN_APPEAL },
    { label: 'Activision Support: Support guidelines and policies', href: ATVI_SUPPORT_RULES },
    { label: 'Call of Duty: Announcing Modern Warfare 4', href: COD_MW4 },
    { label: 'Call of Duty: Community update, January 2025 (RICOCHET Anti-Cheat)', href: COD_COMMUNITY_UPDATE },
    { label: 'Blizzard Support: Linking an Activision account to a Battle.net account', href: BNET_ATVI_LINK },
    { label: 'Blizzard Support: Can’t link Battle.net account to Activision account', href: BNET_ATVI_LINK_HELP },
    { label: 'Blizzard Support: Removing Google Authenticator from an Activision account', href: BNET_ATVI_2FA }
  ],
  related: [
    { href: '/games', label: 'Account security for every game' },
    { href: '/games/overwatch-2', label: 'Overwatch account security' },
    { href: '/authenticator', label: 'Authenticator codes in LoginScout' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' }
  ]
});
