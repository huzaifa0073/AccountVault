/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'discord-passkey-not-working',
  title: 'Discord passkey not working? How to sign in and fix it',
  excerpt:
    'Your Discord passkey prompt fails or never shows up. Here is the fallback Discord recommends, how to replace a broken passkey, and what to save first.',
  keyword: 'discord passkey not working',
  date: '2026-12-28',
  tag: 'Security',
  imageAlt: 'A Discord login screen with a passkey prompt that failed next to a phone asking for a fingerprint',
  body: [
    {
      type: 'p',
      text: 'You hit sign in, your phone asks for your fingerprint, and then nothing. Or the passkey prompt never shows up at all, and Discord just sits on the login screen. When your Discord passkey is not working, the instinct is to start deleting things until it works. Do not do that yet. One wrong delete, with no backup codes saved, can lock you out of the account for good.'
    },
    {
      type: 'p',
      text: 'The good news is that Discord has a documented fallback for exactly this, and most people get back in within a couple of minutes. This guide walks through it in the safe order: get in first, save your codes, then fix or replace the passkey.'
    },
    { type: 'h2', text: 'How Discord passkeys are supposed to work' },
    {
      type: 'p',
      text: 'It helps to know what a working passkey looks like, so you can tell which part broke. Discord\'s Help Center describes passkeys as encrypted digital keys you create with your fingerprint, face or screen lock. They can be stored in your password manager or on your device.'
    },
    {
      type: 'ul',
      items: [
        'Passwordless login. When you sign in, your device should prompt you to pick the passkey and confirm with something like Face ID or a fingerprint. If that prompt does not appear, Discord says you can choose the "Or, sign in with Passkey" option on the login screen.',
        'Second factor. A passkey or security key also works as a multi-factor authentication (MFA) method. You type your username and password, then confirm with the key on the MFA screen.',
        'Hardware keys are different. Discord notes that physical security keys generally cannot be used for one step login. They act as a second factor after your password.',
        'You can have more than one. Discord allows up to 16 security keys and passkeys on an account at the same time.'
      ]
    },
    {
      type: 'p',
      text: 'That last point matters later. Because you can register several keys, you never have to delete the old one before you add a new one.'
    },
    { type: 'h2', text: 'Step 1: sign in with your password, then use the passkey' },
    {
      type: 'p',
      text: 'This is the first thing Discord\'s own troubleshooting section tells you to try. Passwordless login and the MFA check are two different paths, and sometimes only one of them is having a bad day.'
    },
    {
      type: 'ol',
      items: [
        'On the Discord login screen, ignore the passkey option and type your email or phone number and your password.',
        'When Discord asks you to verify with MFA, choose your passkey or security key.',
        'Confirm on your device with your fingerprint, face or screen lock.',
        'If you are in, do not log out. Go straight to the next section and save your backup codes.'
      ]
    },
    {
      type: 'p',
      text: 'Forgot the password because you have been using the passkey for months? Check your browser or password manager for a saved Discord password first. If there is nothing, Discord\'s forgotten password flow sends a reset link to your account email. Keep in mind you will still need to pass MFA after the reset, so it does not get you around a broken passkey on its own.'
    },
    {
      type: 'tip',
      text: 'Before you change anything, check whether Discord is still logged in somewhere: the desktop app, an old browser tab, a tablet. A live session lets you fix your security settings without passing the login screen at all.'
    },
    { type: 'h2', text: 'Step 2: use another MFA method or a backup code' },
    {
      type: 'p',
      text: 'If the passkey fails on the MFA screen too, Discord says to complete the challenge with a different method. Its MFA setup article lists three types: security keys (including passkeys), an authenticator app and SMS. Backup codes are always there as a last resort.'
    },
    {
      type: 'ul',
      items: [
        'Authenticator app. If you set one up as well, look for the option to verify with something else and type the six digit code from the app.',
        'SMS. If you turned on SMS backup earlier, you will see a link on the MFA screen to request a code by text. Discord only lets you enable SMS after MFA is already on, so this only helps if you added it before.',
        'Backup code. These are one time codes Discord gave you when you set up MFA. Type one where Discord asks for your code. Each one works once.'
      ]
    },
    {
      type: 'p',
      text: 'No codes saved, no app, no SMS? Search your computers for a file named discord_backup_codes.txt and check your photo gallery for a screenshot from the day you set up MFA. Our post on what to do when you have [lost your Discord 2FA and backup codes](/blog/discord-lost-2fa-and-backup-codes) covers every place they tend to hide. Be ready for the hard part: Discord\'s Help Center says that if you do not have your backup codes, it is unable to remove MFA or issue new ones for you.'
    },
    { type: 'h2', text: 'Step 3: once you are in, save your backup codes' },
    {
      type: 'p',
      text: 'Discord\'s troubleshooting steps tell you to keep your backup codes handy before you touch your passkeys. Do it now, while you have a working session.'
    },
    {
      type: 'ol',
      items: [
        'Open User Settings (the gear icon next to your name) and go to My Account.',
        'Select View Backup Codes and confirm with your password.',
        'Save them somewhere that is not the phone holding your passkey. A printed copy or a separate encrypted note both work.',
        'Count how many are unused. If you are down to a few, plan to refresh them once your passkey is sorted.'
      ]
    },
    { type: 'h2', text: 'Step 4: replace the broken passkey the safe way' },
    {
      type: 'p',
      text: 'If the passkey still fails after all that, Discord says the fix is to remove it from both your device and your Discord account, then set it up again. The order is what keeps you safe. Add the new one before you delete the old one.'
    },
    {
      type: 'ol',
      items: [
        'Register a new passkey first. On mobile, tap your avatar, then the gear icon, then Account, then Security Keys, then Add. On desktop, go to User Settings, then My Account, then Register a Security Key. Discord may ask for your password or an MFA check before it lets you add one.',
        'Test the new passkey by signing out on a second device and signing back in with it, while your main session stays open.',
        'Delete the old passkey from the security keys list in your Discord account settings.',
        'Remove the old Discord passkey from your password manager or device keychain too, so your device stops offering a key Discord no longer accepts. Your password manager\'s own help pages explain where its passkeys live.'
      ]
    },
    {
      type: 'p',
      text: 'Discord says following these steps keeps your remaining saved backup codes working while you enroll the new passkey. That is the whole point of doing it in this order. If you delete the only key first and something goes wrong, you are depending on codes you may not have.'
    },
    {
      type: 'p',
      text: 'This is also why Discord tells you to clean up the password manager side. If an old Discord passkey is still saved on your phone after you removed it from your account, your device may keep offering it. Clearing that leftover entry means the only key your device offers is the one Discord actually has on file.'
    },
    { type: 'h2', text: 'Mistakes that turn a glitch into a lockout' },
    {
      type: 'ul',
      items: [
        'Deleting your only passkey before saving backup codes. If the new one fails to register, you have nothing left to pass MFA with.',
        'Wiping or trading in a phone that holds your passkey without adding a second method first.',
        'Paying anyone who claims they can remove Discord MFA for you. Discord support cannot do it, so nobody else can either. Those offers are scams.',
        'Assuming your account was hacked because the passkey failed. A broken passkey prompt is usually a device or password manager issue. If you do see logins you do not recognize or an email change you did not make, follow our guide to [recover a hacked Discord account](/how-to-recover-a-hacked-discord-account) instead.'
      ]
    },
    { type: 'h2', text: 'Set up a second way in so this never locks you out' },
    {
      type: 'p',
      text: 'Passkeys are great, and Discord recommends security keys as a strong MFA option. The weak spot is having only one. A phone dies, a password manager gets reset, and suddenly your easiest login is gone.'
    },
    {
      type: 'ul',
      items: [
        'Register a passkey on two devices, like your phone and your laptop. With room for 16 keys, there is no reason to stop at one.',
        'Add an authenticator app as a backup method. Our guide to [setting up Discord 2FA](/guides/enable-discord-2fa) walks through it.',
        'Keep your password working even if you mostly use the passkey. The password plus MFA route is your first fallback.',
        'Save backup codes away from the device that holds your passkey. Our guide on [backing up 2FA codes](/guides/back-up-2fa-codes) covers the habit for every platform.',
        'Write down which methods you set up. Future you will not remember whether SMS backup is on.'
      ]
    },
    {
      type: 'p',
      text: 'That last one is where LoginScout helps. Each account gets one card with the login, password, recovery email, 2FA backup codes and notes like "passkey on phone and laptop, authenticator backup on", encrypted on your device. It works as a [gaming password manager](/gaming-password-manager) for Discord, Steam, Epic, Riot and the rest, so the info you need when a passkey fails is not stuck on the phone that just failed.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'Sign in with your password and use the passkey on the MFA screen. If that fails, use an authenticator code, SMS or a backup code. Once you are in, save your backup codes, register a new passkey, test it, then delete the old one from Discord and from your password manager. Then add a second method so one broken key never locks you out again. You can [create a free vault](/signup) for up to five accounts and keep your Discord backup codes and MFA notes in it today.'
    }
  ],
  faqs: [
    {
      question: 'Why is my Discord passkey not working?',
      answer:
        'Discord does not list one single cause, but it does give a fix. Sign in with your username and password first and use the passkey on the MFA screen. If that fails, delete the passkey from your device and your Discord account and set it up again.'
    },
    {
      question: 'Can I log into Discord without my passkey?',
      answer:
        'Yes, if you have another MFA method. On the MFA screen you can use an authenticator app, SMS if you turned it on, or one of your backup codes instead of the passkey.'
    },
    {
      question: 'How do I delete and re-add a passkey on Discord?',
      answer:
        'While signed in, add a new passkey under Account, then Security Keys on mobile, or My Account, then Register a Security Key on desktop. Test it, then delete the old passkey from your Discord settings and remove it from your password manager.'
    },
    {
      question: 'How many passkeys can I add to Discord?',
      answer:
        'Discord allows up to 16 security keys and passkeys on one account at the same time. Registering one on more than one device is the easiest way to avoid a lockout.'
    },
    {
      question: 'Can I use a hardware security key to log into Discord without a password?',
      answer:
        'Discord says physical security keys generally cannot be used for one step login. They work as a second factor after you enter your password, while passkeys on your phone or password manager can sign you in without one.'
    }
  ],
  related: [
    { href: '/blog/discord-lost-2fa-and-backup-codes', label: 'Lost your Discord 2FA and backup codes' },
    { href: '/guides/enable-discord-2fa', label: 'Set up Discord 2FA' },
    { href: '/how-to-recover-a-hacked-discord-account', label: 'Recover a hacked Discord account' },
    { href: '/guides/back-up-2fa-codes', label: 'Back up your 2FA codes' }
  ]
};
