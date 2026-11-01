import { defineSecurityGuide } from '../define.js';

const DISCORD_MFA =
  'https://support.discord.com/hc/en-us/articles/219576828-Setting-up-Multi-Factor-Authentication';
const DISCORD_AUTH_APP =
  'https://support.discord.com/hc/en-us/articles/26304482627095-Using-an-Authenticator-App-on-Discord';
const DISCORD_PASSKEYS =
  'https://support.discord.com/hc/en-us/articles/25966860846231-Security-Keys-Passkeys-and-Passwordless-Login-on-Discord';
const DISCORD_LOCKED_OUT =
  'https://support.discord.com/hc/en-us/articles/115001221072-How-to-Recover-Your-Discord-Account-When-Locked-Out-of-Multi-Factor-Authentication-MFA';
const DISCORD_MFA_BLOG = 'https://discord.com/blog/keeping-discord-safe-and-sound';
const DISCORD_WEBAUTHN_BLOG = 'https://discord.com/blog/how-discord-modernized-mfa-with-webauthn';
const DISCORD_SAFER_SERVER = 'https://discord.com/safety/360043653152-four-steps-to-a-super-safe-server';

export default defineSecurityGuide({
  path: '/guides/enable-discord-2fa',
  reviewed: '2026-11-01',
  kicker: 'Discord 2FA',
  title: 'How to enable 2FA on Discord: authenticator app, SMS backup, passkeys and backup codes',
  metaTitle: 'How to Enable 2FA on Discord and Save Your Backup Codes',
  description:
    'Turn on Discord 2FA step by step: authenticator app setup, SMS as a backup, passkeys, the 8-digit backup codes, server 2FA for mods, and what to do about lost codes.',
  cardBlurb: 'Discord 2FA setup, SMS backup, passkeys and the 8-digit backup codes.',
  lede:
    'Discord calls it multi-factor authentication, or MFA, and you will see both names in the app. Switching it on is quick on desktop or mobile. The step that decides whether it saves you or locks you out comes right after: saving your backup codes, because Discord’s support team cannot remove MFA from an account for you later.',
  facts: {
    heading: 'Discord 2FA at a glance',
    intro: 'Each row links to the Discord Help Center or Discord page it comes from.',
    rows: [
      {
        label: 'Methods Discord supports',
        value: 'Security keys and passkeys, an authenticator app, and SMS. Discord recommends a security key, and every setup comes with backup codes.',
        source: DISCORD_MFA
      },
      {
        label: 'Where to set it up',
        value: 'Desktop: User Settings, My Account, under Password and Authentication. Mobile: tap your avatar, then the cogwheel, then Account.',
        source: DISCORD_AUTH_APP
      },
      {
        label: 'Authenticator codes',
        value: 'A new code every 30 seconds. Discord warns that anyone with your password and a recently generated code can log in.',
        source: DISCORD_MFA
      },
      {
        label: 'SMS',
        value: 'Only available after an authenticator app is set up. Supported but not recommended, because texts can be intercepted and numbers stolen in SIM swaps.',
        source: DISCORD_MFA
      },
      {
        label: 'Backup codes',
        value: 'One-time 8-digit codes. View them under User Settings, My Account, View Backup Codes; Discord asks for your password first.',
        source: DISCORD_LOCKED_OUT
      },
      {
        label: 'A fresh set of codes',
        value: 'My Account, View Backup Codes, Generate New Backup Codes, as long as you can still sign in.',
        source: DISCORD_MFA_BLOG
      },
      {
        label: 'Passkeys and security keys',
        value: 'Up to 16 per account. A passkey can log you in with no password; a physical security key usually works as the second step after your password.',
        source: DISCORD_PASSKEYS
      },
      {
        label: 'If every method is gone',
        value: 'Discord cannot remove MFA from your account or issue you new backup codes.',
        source: DISCORD_LOCKED_OUT
      },
      {
        label: 'Server 2FA requirement',
        value: 'Owners can require moderators and admins to have 2FA before they take admin actions such as deleting messages. The owner needs 2FA on first.',
        source: DISCORD_SAFER_SERVER
      },
      {
        label: 'Login verification emails',
        value: 'Accounts with a verified email get these for logins from new places. Turning on any MFA method switches them off.',
        source: DISCORD_MFA_BLOG
      }
    ]
  },
  stepsHeading: 'How to turn on Discord 2FA, step by step',
  steps: [
    {
      title: 'Open your account settings',
      body: 'On desktop, click the cogwheel next to your username; the MFA options sit on the My Account page under Password and Authentication. On mobile, tap your avatar in the bottom-right corner, then the cogwheel, then Account.'
    },
    {
      title: 'Press Enable Authenticator App',
      body: 'You need an authenticator on your phone, or a password manager that can generate codes. Discord’s own steps mention Google Authenticator and Authy.'
    },
    {
      title: 'Scan the QR code and enter the 6-digit code',
      body: 'Point the authenticator at the QR code Discord shows, or on mobile copy the secret key into the app by hand. Type the 6-digit code it generates into the code box and press Activate.'
    },
    {
      title: 'Download your backup codes before you close anything',
      body: 'Discord lists backup codes as soon as MFA is on. Download them or write them down right away. If you skip this, View Backup Codes in My Account brings them back, but only while you are still signed in.'
    },
    {
      title: 'Add your phone as an SMS backup (optional)',
      body: 'Press Add to enter a phone number, confirm it with the code Discord texts you, then press Enable SMS Authentication and approve with an MFA code. At login you then get a link to request a text code as a fallback.'
    },
    {
      title: 'Register a passkey or security key',
      body: 'On desktop choose Register a Security Key; on mobile tap Security Keys, then Add. Your device saves the passkey, often in a password manager, and you can name it.'
    }
  ],
  benefitsHeading: 'What Discord 2FA protects, and where it stops',
  benefits: [
    {
      title: 'Your login after a password leak',
      body: 'Discord points out that passwords get stolen, guessed and leaked in breaches constantly. With MFA on, a leaked password alone is not enough.'
    },
    {
      title: 'Mod powers on servers that require it',
      body: 'If a server turns on the 2FA requirement for moderation, your mod or admin role cannot take actions like deleting messages until your own account has 2FA.'
    },
    {
      title: 'Entry to phone-verified servers',
      body: 'Servers set to the Highest verification level need a verified phone number on your account. Discord notes that adding SMS backup helps meet that requirement.'
    },
    {
      title: 'Not QR code logins',
      body: 'Discord’s QR Code Login signs a computer in without your password, a one-time code or even your passkey. Handy on your own PC, and the reason you never scan a login QR code someone else sends you.'
    }
  ],
  sections: [
    {
      id: 'which-method',
      heading: 'Which Discord 2FA method to set up first',
      paragraphs: [
        'Discord ranks its own options. It recommends a passkey or security key first because they are phishing resistant: Discord’s engineering blog explains the keys are bound to discord.com, so a look-alike login page has nothing it can ask you for.',
        'An authenticator app is the standard choice, and Discord’s advice is to use one if you can’t use passkeys. Check whether your app backs up or syncs its codes. Discord warns that not all of them do, and that losing the phone without your backup codes might mean you can’t log in.',
        'SMS comes last. In Discord’s words, SMS MFA is better than no MFA, but not by a lot, because attackers can intercept texts or move your number to their own SIM. Discord also says linking a phone makes the account less secure, even as it makes a lost authenticator less scary.',
        'Our pick for most players: an authenticator app, a passkey on the phone you use every day, and backup codes saved somewhere off that phone. Add SMS only if you want a phone number on the account, for example for servers that require one.'
      ],
      links: [
        { href: '/authenticator', label: 'Keep authenticator codes in LoginScout' },
        { href: '/2fa-code-generator', label: 'How 6-digit 2FA codes are made' }
      ]
    },
    {
      id: 'backup-codes',
      heading: 'Discord backup codes: what they look like and where they live',
      paragraphs: [
        'Discord backup codes are 8-digit, one-time codes. Each one gets you past the MFA prompt once, then it is spent. The View Backup Codes screen marks which ones you have already used, and Discord’s help pages do not say how many come in a set, so count yours and generate a new set before you run low.',
        'If you saved them during setup, look for a file named discord_backup_codes.txt or a screenshot in your photos. Those are the two places Discord tells people to check.',
        'A few limits are worth knowing. Viewing the codes asks for your password. They work for logging in and managing your account identity, but not for everything: Discord gives registering a passkey as an example where a backup code is not accepted. And if the backup code option disappears from the login prompt, you have used them all.',
        'Discord recommends keeping the codes in a password manager, or printing them and hiding the paper. Do not keep the only copy on the phone that runs your authenticator.'
      ]
    },
    {
      id: 'lost-codes',
      heading: 'Lost your phone or your backup codes?',
      paragraphs: ['What you can do depends on what you still have. Work down this list in order.'],
      items: [
        {
          title: 'You are still logged in somewhere',
          body: 'Open User Settings, My Account, View Backup Codes and enter your password. Copy an unused code, press Remove Authenticator App, choose Verify with something else and enter it. Then set MFA up on your new phone and generate a new set of codes.'
        },
        {
          title: 'You saved your backup codes',
          body: 'At the login prompt, press Verify with something else, choose Use a backup code and enter one of the 8-digit codes. Once in, remove the old authenticator under My Account and add the new phone.'
        },
        {
          title: 'You set up SMS backup',
          body: 'Press Verify with something else and choose Use a code sent to your phone. Enter the code from the text, then rebuild your MFA from My Account.'
        },
        {
          title: 'You have none of these',
          body: 'Discord’s help center is direct: without your backup codes, it cannot remove MFA or issue new ones. That is why saving the codes on day one matters more than any other step here.'
        }
      ],
      links: [
        { href: '/how-to-recover-a-hacked-discord-account', label: 'Recover a hacked Discord account' },
        { href: '/blog/discord-account-hacked-with-2fa-enabled', label: 'Hacked even with 2FA on?' }
      ]
    },
    {
      id: 'server-2fa',
      heading: 'Server owners and mods: the 2FA requirement',
      paragraphs: [
        'A server owner can require 2FA for moderation. With it on, every moderator and administrator needs 2FA on their own account before they can take admin actions, such as deleting messages. Discord says this protects the server from someone who takes over a mod’s or admin’s account and then tries to make unwanted changes.',
        'The owner switches it on in the Safety Setup section of Server Settings, and needs 2FA on their own account first. If you just got a mod role and some actions are blocked, set up 2FA with the steps above.',
        'Safety Setup also holds the server’s verification level. At the highest level, members need a verified phone number on their Discord account before they can chat.'
      ]
    },
    {
      id: 'vault-card',
      heading: 'Keeping your Discord 2FA details safe',
      paragraphs: [
        'Discord suggests a password manager for backup codes, and its MFA blog notes that some credential managers can hold passkeys and authenticator codes too. LoginScout is an encrypted vault built for gaming logins: one card per account, holding the login, notes and authenticator (TOTP) codes.',
        'Keeping the password and the authenticator secret in one vault is convenient, but it puts both factors behind one unlock. If that bothers you, keep the authenticator on your phone and only the backup codes in the vault.'
      ],
      items: [
        'Your Discord username and the email you log in with.',
        'Which methods are on: authenticator app, passkeys and the devices that hold them, and the SMS backup number.',
        'The backup codes, crossed off as you use them, and the date you last generated a new set.',
        'The servers where you hold a mod or admin role that requires 2FA.'
      ]
    }
  ],
  hubLinksHeading: 'More Discord guides on LoginScout',
  hubLinks: [
    {
      href: '/how-to-recover-a-hacked-discord-account',
      label: 'Recover a hacked Discord account',
      body: 'Stop the scam links spreading, reset the password and get back in.'
    },
    {
      href: '/blog/discord-account-hacked-with-2fa-enabled',
      label: 'Hacked with 2FA enabled',
      body: 'How stolen sessions and QR codes get past the code.'
    },
    {
      href: '/blog/discord-alt-account-same-email',
      label: 'Discord alt with the same email?',
      body: 'Why it fails, and how to run a second account cleanly.'
    },
    {
      href: '/discord-username-generator',
      label: 'Discord username generator',
      body: 'Ideas for a new username or an alt.'
    },
    {
      href: '/guides/back-up-2fa-codes',
      label: 'Back up every 2FA code',
      body: 'Where Discord and other platforms keep backup codes, side by side.'
    }
  ],
  faqs: [
    {
      question: 'How do I enable 2FA on Discord?',
      answer: 'Open User Settings, My Account, and press Enable Authenticator App (on mobile: your avatar, the cogwheel, then Account). Scan the QR code with an authenticator app, enter the 6-digit code, press Activate, then save the backup codes Discord shows you.'
    },
    {
      question: 'How many backup codes does Discord give you?',
      answer: 'Discord’s help pages do not give a number. They describe 8-digit, one-time codes, and the View Backup Codes screen lists your set and marks the used ones. Generate a new set whenever you are running low.'
    },
    {
      question: 'Can I use SMS as my only Discord 2FA method?',
      answer: 'No. SMS can only be switched on after you set up an authenticator app, and it acts as a backup at login. Discord supports it but does not recommend it.'
    },
    {
      question: 'What happens if I lose my Discord backup codes?',
      answer: 'If you can still log in, view them again or generate a new set from My Account. If you are locked out with no codes and no SMS backup, Discord says it cannot remove MFA or issue new codes.'
    },
    {
      question: 'Does Discord support passkeys and security keys?',
      answer: 'Yes, up to 16 of them. Passkeys can sign you in without a password, while physical security keys usually work as the second step after your password.'
    },
    {
      question: 'Why can’t I delete messages on a server where I am a mod?',
      answer: 'The server probably requires 2FA for moderation. Discord blocks admin actions like deleting messages until a moderator has 2FA on their own account. Turn it on, then try again.'
    },
    {
      question: 'Can LoginScout recover a Discord account I am locked out of?',
      answer: 'No. Only Discord can help with a locked account, and it cannot remove MFA without your backup codes. LoginScout keeps those codes and your account details encrypted in one place, so you are less likely to end up locked out.'
    }
  ],
  sources: [
    { label: 'Discord Help Center: Setting up Multi-Factor Authentication', href: DISCORD_MFA },
    { label: 'Discord Help Center: Using an authenticator app on Discord', href: DISCORD_AUTH_APP },
    { label: 'Discord Help Center: Security keys, passkeys and passwordless login', href: DISCORD_PASSKEYS },
    { label: 'Discord Help Center: Locked out of multi-factor authentication', href: DISCORD_LOCKED_OUT },
    { label: 'Discord Blog: How multi-factor authentication helps keep your account safe', href: DISCORD_MFA_BLOG },
    { label: 'Discord Blog: How Discord modernized MFA with WebAuthn', href: DISCORD_WEBAUTHN_BLOG },
    { label: 'Discord Safety: Four steps to a safer server', href: DISCORD_SAFER_SERVER }
  ],
  related: [
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/authenticator', label: 'Authenticator codes in LoginScout' },
    { href: '/2fa-code-generator', label: '2FA code generator' },
    { href: '/guides/back-up-2fa-codes', label: 'Where every platform keeps 2FA backup codes' }
  ]
});
