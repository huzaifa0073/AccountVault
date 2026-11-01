import { defineSecurityGuide } from '../define.js';

const MS_2SV =
  'https://support.microsoft.com/en-us/accounts-billing/security/how-to-use-two-step-verification-with-your-microsoft-account';
const MS_SECURITY_INFO =
  'https://support.microsoft.com/en-us/accounts-billing/manage/microsoft-account-security-info-verification-codes';
const MS_AUTHENTICATOR =
  'https://support.microsoft.com/en-us/authenticator/how-to-add-your-accounts-to-microsoft-authenticator';
const MS_AUTH_BACKUP = 'https://support.microsoft.com/en-us/authenticator/back-up-your-accounts-in-microsoft-authenticator';
const MS_RECOVERY_CODE =
  'https://support.microsoft.com/en-us/accounts-billing/manage/how-to-get-a-microsoft-account-recovery-code';
const MS_SMS =
  'https://support.microsoft.com/en-us/accounts-billing/manage/microsoft-to-stop-sending-sms-codes-for-personal-accounts';
const MS_PASSKEY = 'https://support.microsoft.com/en-us/accounts-billing/security/create-save-passkey';
const MS_PASSWORDLESS =
  'https://support.microsoft.com/en-us/accounts-billing/security/how-to-go-passwordless-with-your-microsoft-account';
const MS_APP_PASSWORDS = 'https://support.microsoft.com/en-us/accounts-billing/manage/how-to-get-and-use-app-passwords';
const XBOX_TURN_OFF_2SV =
  'https://support.xbox.com/en-US/help/account-profile/signin-security/turn-off-two-step-verification';
const XBOX_360_APP_PASSWORD = 'https://support.xbox.com/en-US/help/xbox-360/security/set-up-app-password';
const XBOX_SIGNIN_PREFS = 'https://support.xbox.com/en-US/help/account-profile/signin-security/change-signin-preferences';
const XBOX_PIN =
  'https://support.xbox.com/en-US/help/family-online-safety/passkey-guest-key/create-and-manage-xbox-one-passkey';
const XBOX_PROFILE = 'https://support.xbox.com/en-US/help/account-profile/manage-account/add-remove-account-xbox-one';
const XBOX_FIND_EMAIL =
  'https://support.xbox.com/en-US/help/account-profile/manage-account/forgot-microsoft-account-solution';
const MC_SECURITY =
  'https://help.minecraft.net/hc/en-us/articles/360034754192-Account-Security-and-Passwords-for-Your-Microsoft-Account';

export default defineSecurityGuide({
  path: '/guides/enable-xbox-2fa',
  reviewed: '2026-11-01',
  kicker: 'Xbox 2FA',
  title: 'How to enable 2FA on Xbox: Microsoft two-step verification, step by step',
  metaTitle: 'How to Enable 2FA on Xbox (Microsoft Two-Step Verification)',
  description:
    'Xbox 2FA lives on your Microsoft account. Turn on two-step verification, add Microsoft Authenticator, print the recovery code and sign back in on your console.',
  cardBlurb: 'Two-step verification for your gamertag: Authenticator, recovery code, console sign-in.',
  lede:
    'There is no two-step switch in your Xbox settings. Your gamertag sits on a Microsoft account, so Xbox 2FA means turning on Microsoft’s two-step verification in a web browser. Below are the exact menus, the methods worth adding now that Microsoft is retiring text codes, the recovery code almost nobody prints, and what changes the next time you sign in on a Series X|S, an Xbox One or an old Xbox 360.',
  facts: {
    heading: 'Xbox two-step verification at a glance',
    intro: 'Each row links to the Microsoft or Xbox support page it comes from.',
    rows: [
      {
        label: 'Where to switch it on',
        value: 'account.microsoft.com/security, then Manage how I sign in, then Turn on under Two-step verification.',
        source: MS_2SV
      },
      {
        label: 'Ways to verify',
        value: 'An email address, an authenticator app such as Microsoft Authenticator, or a passkey (face, fingerprint or device PIN). Up to 10 in total.',
        source: MS_SECURITY_INFO
      },
      {
        label: 'Text message codes',
        value: 'Being phased out for sign-in and recovery on personal Microsoft accounts, in favor of passkeys and a verified email.',
        source: MS_SMS
      },
      {
        label: 'When you get asked for a code',
        value: 'Every time you sign in on a device that isn’t trusted. With two-step off, Microsoft only checks when something looks risky.',
        source: MS_2SV
      },
      {
        label: 'Recovery code',
        value: 'A 25-digit code you generate yourself. Each new code cancels the last, and Microsoft can’t show you an existing one again.',
        source: MS_RECOVERY_CODE
      },
      {
        label: 'Xbox Series X|S and Xbox One',
        value: 'A passwordless account signs in through Use another device: enter the console’s code on the microsoft.com link page.',
        source: MS_PASSWORDLESS
      },
      {
        label: 'Xbox 360',
        value: 'Can’t ask for a security code, so once two-step is on it needs an app password instead of your normal one.',
        source: MS_APP_PASSWORDS
      }
    ]
  },
  stepsHeading: 'How to turn on two-step verification for Xbox',
  steps: [
    {
      title: 'Find the email behind your gamertag',
      body: 'Xbox Support says it can’t tell you this, even if you know your gamertag. Try signing in at xbox.com with the address you think it is: if it works, your gamertag shows in the top-right corner.'
    },
    {
      title: 'Add backup ways to verify first',
      body: 'At account.microsoft.com/security, select Manage how I sign in, then Add a new way to sign in or verify. Add a second email you can always open and, if your phone or PC supports it, a passkey under Face, Fingerprint, PIN, or Security Key.'
    },
    {
      title: 'Set up Microsoft Authenticator',
      body: 'Choose Use an app on the security page. In Authenticator, tap the plus icon, pick Personal account and Scan a QR Code. If the camera won’t scan, select I can’t scan the bar code on your PC and enter the code manually.'
    },
    {
      title: 'Switch two-step verification on',
      body: 'Find Two-step verification under Additional security, select Turn on and follow the prompts. Microsoft shows a QR code during setup as one way to confirm the phone is physically yours.'
    },
    {
      title: 'Generate the recovery code and print it',
      body: 'Scroll to Recovery code and select Generate a new code. Microsoft says to print it and keep it off any device you sign in with. A newer code cancels this one, so only the latest printout counts.'
    },
    {
      title: 'Sign back in on the console and set a PIN',
      body: 'When your Xbox asks you to verify, use Authenticator or your email. Then press the Xbox button, open Profile & system > Settings > Account > Sign-in, security & PIN > Change my sign-in & security preferences, and pick No barriers, Ask for my PIN, Lock it down or Custom.'
    }
  ],
  benefitsHeading: 'What two-step verification covers on Xbox',
  benefits: [
    {
      title: 'Every console and app at once',
      body: 'Xbox Support treats two-step as an account setting that applies to all the devices, consoles and apps you use. Turn it on once and your Series X|S, the PC Xbox app and your phone are all behind it.'
    },
    {
      title: 'A leaked password stops short',
      body: 'Even if someone finds your password, Microsoft says they are stopped without your security info. That matters for anyone who has typed their password on a friend’s console.'
    },
    {
      title: 'Less typing on the TV',
      body: 'With a passwordless account, Xbox One and Series X|S let you approve sign-in from your phone instead of spelling out a password with a controller while the room watches.'
    }
  ],
  sections: [
    {
      id: 'methods',
      heading: 'Which methods to add now that SMS is fading',
      paragraphs: [
        'Microsoft strongly recommends keeping three pieces of security info. With two-step on you always need two forms of identification, so a password plus one method leaves you no spare.',
        'Text messages are on the way out. Microsoft is phasing out SMS for sign-in and recovery on personal accounts, calling it vulnerable to phishing and SIM-swap attacks, and adding a new phone number may not even be offered. If an old number is your only backup, replace it:'
      ],
      items: [
        {
          title: 'Microsoft Authenticator',
          body: 'Codes or approvals on your phone. Microsoft notes an authenticator app still lets you verify when the phone is offline.'
        },
        {
          title: 'A passkey',
          body: 'Your face, fingerprint or device PIN. Microsoft calls passkeys phish-resistant: they can’t be guessed or stolen like a password.'
        },
        {
          title: 'A second email',
          body: 'It doesn’t have to be yours, only one you can open. Microsoft suggests a partner or family member for emergencies.'
        }
      ],
      links: [{ href: '/authenticator', label: 'Authenticator codes in LoginScout' }]
    },
    {
      id: 'console',
      heading: 'What changes on your Xbox after you turn it on',
      paragraphs: [
        'Microsoft asks for a code whenever you sign in on a device it doesn’t trust yet, so expect a prompt when you add your profile to a new console, a friend’s Xbox or a replacement for a broken one.',
        'Xbox 360 is the exception. It can’t show a code prompt, so after you turn on two-step it calls your password wrong even when it isn’t. Create an app password under App passwords in Advanced security options, type it on the 360 instead, and tick Remember me. Xbox says its own 360 help is no longer maintained.',
        'The console has its own lock too. A forgotten Xbox PIN falls back to your Microsoft password, and Xbox warns that anyone in your family group who knows that password can reset your PIN. Lost or sold a console? You can’t remove your profile from it remotely, but changing your Microsoft password cuts it off.'
      ],
      links: [{ href: '/how-to-recover-a-hacked-xbox-account', label: 'Recover a hacked Xbox account' }]
    },
    {
      id: 'recovery-code',
      heading: 'The recovery code: print it before you need it',
      paragraphs: [
        'Microsoft’s 25-digit recovery code gets you back in if you forget your password or the account is compromised. Microsoft can’t retrieve an existing code, so if the printout is gone, generate a new one while you can still sign in.',
        'To use it, choose Other ways to sign in, then Use my password, Forgot password?, Use a different verification option and I don’t have any of these. Type the code at the recovery code prompt. It isn’t case-sensitive, and spaces and dashes are optional.',
        'One catch: with two-step on, Microsoft says changes made this way take 30 days to take effect. Three working methods beat leaning on the code.'
      ]
    },
    {
      id: 'new-phone',
      heading: 'Switching phones without locking yourself out',
      paragraphs: [
        'Move your codes while the old phone still works. Authenticator backups only restore to the same kind of phone. On Android, turn on Cloud Backup in Authenticator’s settings; Microsoft says Android backups move to Google One from January 2027. On iPhone, the backup uses iCloud Drive, iCloud Keychain and iCloud Backup. If your account signs in passwordless through Authenticator, only the account name comes back and you sign in again.',
        'If the old phone is lost or replaced, remove its sign-in method under Security > Advanced security options. Lost every method? A password reset needs two contact methods while two-step is on, and Microsoft’s support agents can’t send reset links or change account details. That is when the recovery code and Microsoft’s recovery form come in.'
      ],
      links: [{ href: '/blog/minecraft-account-recovery', label: 'Filling in Microsoft’s recovery form' }]
    },
    {
      id: 'minecraft',
      heading: 'Minecraft uses the same Microsoft account',
      paragraphs: [
        'Minecraft Help says you need a Microsoft account to sign in to Minecraft, and for two-step verification it points you to Microsoft’s own pages. There is no separate Minecraft setting to hunt for: turn on two-step for your gamertag and Java, Bedrock and your Realms are covered too.'
      ],
      links: [
        { href: '/games/minecraft', label: 'Minecraft account security hub' },
        { href: '/how-to-recover-a-hacked-minecraft-account', label: 'Recover a hacked Minecraft account' }
      ]
    },
    {
      id: 'vault-card',
      heading: 'What to keep on your Xbox vault card',
      paragraphs: [
        'Xbox Support can’t look up your Microsoft email from a gamertag, so keep that link yourself. In LoginScout, each encrypted card holds a login, notes and authenticator codes. A useful Xbox card has:'
      ],
      items: [
        'The Microsoft account email and your gamertag, side by side.',
        'Which methods are on, which phone runs Authenticator, and where your passkey is saved.',
        'The date of your current recovery code and where the printout is kept, not the code itself.',
        'Every console your profile is saved on, so you know what to cut off if one goes missing.'
      ],
      links: [{ href: '/gaming-password-manager', label: 'Gaming password manager' }]
    }
  ],
  hubLinksHeading: 'More Xbox and Microsoft account help',
  hubLinks: [
    {
      href: '/how-to-recover-a-hacked-xbox-account',
      label: 'Recover a hacked Xbox account',
      body: 'When someone else changed the password or security info.'
    },
    {
      href: '/games/minecraft',
      label: 'Minecraft account security',
      body: 'Java and Bedrock sign-in, Realms, PSN links and Minecraft scams.'
    },
    {
      href: '/how-to-recover-a-hacked-minecraft-account',
      label: 'Recover a hacked Minecraft account',
      body: 'The same Microsoft account, with Minecraft-specific checks.'
    },
    {
      href: '/blog/minecraft-account-recovery',
      label: 'Minecraft account recovery',
      body: 'Finding the right Microsoft login and filling in the recovery form.'
    },
    {
      href: '/guides/back-up-2fa-codes',
      label: 'Backup codes on every platform',
      body: 'Where each gaming platform keeps its recovery and backup codes.'
    },
    {
      href: '/gamertag-generator',
      label: 'Gamertag generator',
      body: 'Ideas for a new Xbox gamertag.'
    }
  ],
  faqs: [
    {
      question: 'How do I turn on 2FA for my Xbox account?',
      answer: 'In a browser, sign in at account.microsoft.com/security with the Microsoft account your gamertag uses. Select Manage how I sign in, then Turn on under Two-step verification. It covers your consoles, PC and phone at once.'
    },
    {
      question: 'Can I use Microsoft Authenticator with Xbox?',
      answer: 'Yes. Choose Use an app under Add a new way to sign in or verify, then scan the QR code in Authenticator with Personal account selected. Microsoft says any authenticator app works, so Google Authenticator is fine too.'
    },
    {
      question: 'Why does my Xbox 360 say my password is wrong after turning on 2FA?',
      answer: 'The 360 can’t ask for a security code, so it rejects your normal password once two-step is on. Create an app password in Advanced security options, enter it on the console and tick Remember me.'
    },
    {
      question: 'Where do I find my Microsoft recovery code?',
      answer: 'You generate it: Manage how I sign in, Recovery code, Generate a new code. Microsoft can’t show you an old code, and each new one cancels the previous one, so print it the moment it appears.'
    },
    {
      question: 'Does Xbox two-step verification also protect Minecraft?',
      answer: 'Yes, if Minecraft is on the same Microsoft account. Minecraft signs in with that account and has no two-step setting of its own.'
    },
    {
      question: 'Can LoginScout recover my Xbox account if I lose my phone?',
      answer: 'No. Only Microsoft can restore access to a Microsoft account. LoginScout keeps your account email, gamertag and notes on your verification methods in one encrypted place, so Microsoft’s recovery steps are easier to get through.'
    }
  ],
  sources: [
    { label: 'Microsoft: How to use two-step verification with your Microsoft account', href: MS_2SV },
    { label: 'Microsoft: Security info and verification codes', href: MS_SECURITY_INFO },
    { label: 'Microsoft: How to add your accounts to Microsoft Authenticator', href: MS_AUTHENTICATOR },
    { label: 'Microsoft: Back up your accounts in Microsoft Authenticator', href: MS_AUTH_BACKUP },
    { label: 'Microsoft: How to get a Microsoft account recovery code', href: MS_RECOVERY_CODE },
    { label: 'Microsoft: Microsoft to stop sending SMS codes for personal accounts', href: MS_SMS },
    { label: 'Microsoft: Create and save a passkey', href: MS_PASSKEY },
    { label: 'Microsoft: How to go passwordless with your Microsoft account', href: MS_PASSWORDLESS },
    { label: 'Microsoft: How to get and use app passwords', href: MS_APP_PASSWORDS },
    { label: 'Xbox Support: Turn off two-step verification', href: XBOX_TURN_OFF_2SV },
    { label: 'Xbox Support: App password for the Xbox 360', href: XBOX_360_APP_PASSWORD },
    { label: 'Xbox Support: Change sign-in preferences on your Xbox console', href: XBOX_SIGNIN_PREFS },
    { label: 'Xbox Support: Manage a PIN for your Xbox profile', href: XBOX_PIN },
    { label: 'Xbox Support: Add or remove an Xbox profile', href: XBOX_PROFILE },
    { label: 'Xbox Support: Find your Microsoft account email address', href: XBOX_FIND_EMAIL },
    { label: 'Minecraft Help: Account security and passwords for your Microsoft account', href: MC_SECURITY }
  ],
  related: [
    { href: '/games', label: 'Account security for every game' },
    { href: '/guides', label: 'All guides' },
    { href: '/guides/enable-psn-2fa', label: 'How to enable 2FA on PS5 and PSN' },
    { href: '/2fa-code-generator', label: '2FA code generator' }
  ]
});
