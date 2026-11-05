/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'discord-lost-2fa-and-backup-codes',
  title: 'Lost your Discord 2FA and backup codes? What still works',
  excerpt:
    'New phone, no authenticator, no backup codes. Here is every way back into Discord that still works, and what Discord support honestly cannot do.',
  keyword: 'discord lost 2fa and backup codes',
  date: '2026-11-05',
  tag: 'Security',
  imageAlt: 'A Discord login screen asking for a 2FA code next to a phone with no authenticator app',
  body: [
    {
      type: 'p',
      text: 'You reset your phone, open Discord on a new device, and it asks for a six digit code from an authenticator app that no longer exists. Then you remember you never saved the backup codes. If you lost your Discord 2FA and backup codes at the same time, stop and read this before you start clicking around, because the order you try things in matters.'
    },
    {
      type: 'p',
      text: 'Here is the honest picture. Discord\'s Help Center says its support team cannot remove multi-factor authentication from an account or generate new backup codes for you. So nobody is going to flip a switch on their end. The good news is that a lot of people who think they are locked out still have a way in that they have not checked yet.'
    },
    {
      type: 'p',
      text: 'This guide walks through every route Discord documents, from the most likely to work to the last resort, and then shows you how to make sure this never happens again.'
    },
    { type: 'h2', text: 'First, check if you are still signed in anywhere' },
    {
      type: 'p',
      text: 'This is the one that saves the most accounts. Discord only asks for your 2FA code when you sign in. If Discord is still open and logged in on any device, you can fix everything from there without a code.'
    },
    {
      type: 'ul',
      items: [
        'The Discord desktop app on your PC or laptop, even one you have not touched in a while.',
        'A browser tab on discord.com, including a work or school computer you used once.',
        'An old phone or tablet that still has the app installed, even without a SIM card. Connect it to Wi-Fi and open Discord.'
      ]
    },
    {
      type: 'p',
      text: 'Do not log out of any of these while you are fixing things. A live session is the only key you have right now.'
    },
    { type: 'h2', text: 'Signed in somewhere? Get your backup codes now' },
    {
      type: 'p',
      text: 'According to Discord\'s article on being locked out of MFA, a signed in session can view your backup codes. You will need your password for this step, so make sure you know it before you start.'
    },
    {
      type: 'ol',
      items: [
        'Open User Settings (the gear icon next to your name).',
        'Go to My Account.',
        'Select View Backup Codes and enter your password.',
        'Save the codes somewhere that is not the phone you just lost. Discord lets you download them as a file too.',
        'While you are still signed in, remove the old authenticator app from your account, then set it up again on your new phone.',
        'After turning 2FA back on, grab the fresh set of backup codes and save those as well.'
      ]
    },
    {
      type: 'p',
      text: 'Discord\'s setup article notes that each backup code works only once, and the backup codes screen shows which ones you have already used. If you are down to one or two unused codes, refreshing your setup is worth the two minutes.'
    },
    {
      type: 'tip',
      text: 'If you are not sure of your password, look it up in your browser\'s saved passwords before you touch anything else. A signed in session plus your password is everything you need to fix this.'
    },
    { type: 'h2', text: 'Logged out everywhere? Search for codes you already saved' },
    {
      type: 'p',
      text: 'When you turned on 2FA, Discord showed you a list of backup codes and offered a download. A lot of people grabbed them on autopilot and forgot. Discord\'s own Help Center suggests looking in two places:'
    },
    {
      type: 'ul',
      items: [
        'A text file named discord_backup_codes.txt. Search every computer you have used for that exact name, including the Downloads folder and any synced cloud drive.',
        'A screenshot in your photo gallery. Search your photos for "backup" or scroll back to the date you set up 2FA. Cloud photo backups count too.',
        'Old notes apps, emails you sent yourself, and any password manager you tried once. People forget they pasted the codes somewhere.'
      ]
    },
    {
      type: 'p',
      text: 'If you find a code, you can type it at the login prompt where Discord asks for your 2FA code. Once you are in, follow the steps in the section above: view your codes, remove the old authenticator, set it up again on your current phone, and save the new codes.'
    },
    { type: 'h2', text: 'Did you ever add SMS backup?' },
    {
      type: 'p',
      text: 'Discord lets you add your phone number as a backup 2FA method on top of an authenticator app. If you did that at some point, Discord\'s MFA recovery article says you can get a code by text message at the login prompt instead of using the app. Look for the option to verify with something else when Discord asks for your code.'
    },
    {
      type: 'p',
      text: 'This only helps if SMS backup was already turned on before you lost the authenticator, and only if you still have that phone number. If you kept your number when you switched phones, it is worth a try. Once you are back in, remove the old authenticator, add it to your new phone and save fresh backup codes.'
    },
    {
      type: 'p',
      text: 'Same idea with passkeys and security keys. Discord supports them as sign in methods, so if you registered one on a laptop or a hardware key, try that before giving up.'
    },
    { type: 'h2', text: 'Still locked out? What Discord support can and cannot do' },
    {
      type: 'p',
      text: 'If you have no live session, no backup codes, no SMS backup and no passkey, you have hit the wall that Discord is upfront about. Its Help Center says support cannot remove MFA or issue new backup codes when you do not have them, and that in this case you would need to make a new account.'
    },
    {
      type: 'p',
      text: 'That is frustrating, but it is also the reason 2FA works. If support would remove 2FA for anyone who wrote in with a sad story, attackers would write in with sad stories. The rule protects you from that, even when it hurts.'
    },
    {
      type: 'ul',
      items: [
        'Do not pay anyone online who claims they can remove Discord 2FA for you. That is a scam, and handing over your email or password to them can cost you more accounts.',
        'Do not try to get around the lock through tricks you saw in a video. You risk making things worse and breaking Discord\'s rules.',
        'If your account was actually hacked and someone else added 2FA, that is a different situation. Read our guide on [how to recover a hacked Discord account](/how-to-recover-a-hacked-discord-account) and our post on [Discord accounts hacked even with 2FA](/blog/discord-account-hacked-with-2fa-enabled), which covers the email change recovery link.'
      ]
    },
    { type: 'h2', text: 'Starting over with a new account, the smart way' },
    {
      type: 'p',
      text: 'If you really are out of options, a fresh account is the clean path. It stings to lose your friends list and server roles, but you can rebuild most of it faster than you think.'
    },
    {
      type: 'ol',
      items: [
        'Message friends on another app and tell them your new username so they know it is really you and not an impersonator.',
        'Ask server owners or mods to re-add any roles your old account had.',
        'Turn on 2FA on the new account right away, and this time save the backup codes before you close the setup screen.',
        'Add SMS backup if you are comfortable with it, so you have a second way in.',
        'Write down which email the new account uses. Our guide to [setting up Discord 2FA](/guides/enable-discord-2fa) walks through the full setup.'
      ]
    },
    { type: 'h2', text: 'Make sure this never happens again' },
    {
      type: 'p',
      text: 'Losing 2FA is almost never about the phone. It is about the backup codes living in only one place, usually the same phone. Fixing that takes five minutes per account.'
    },
    {
      type: 'ul',
      items: [
        'Save backup codes the moment a platform shows them, for every account, not just Discord. Our guide on [backing up 2FA codes](/guides/back-up-2fa-codes) covers the habit across Steam, Epic, Riot and the rest.',
        'Keep them away from the device that holds your authenticator. One lost phone should never take both.',
        'Before you wipe or trade in a phone, open every account that uses that authenticator and move it to the new phone first.',
        'Add a second method where the platform allows it, like SMS backup or a passkey on Discord.',
        'Write a short note next to each login saying how 2FA is set up and where the codes are.'
      ]
    },
    {
      type: 'p',
      text: 'That last point is where LoginScout helps. Each account gets one card with the login, password, recovery email, 2FA backup codes and notes like "authenticator on new phone, SMS backup on", encrypted on your device. It works as a [gaming password manager](/gaming-password-manager) for Discord and every launcher you play on, so your codes are not stuck in a screenshot on a phone you no longer have.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'Check every device for a live Discord session first. If you find one, view your backup codes with your password, remove the old authenticator and set it up again. If you are logged out, search for discord_backup_codes.txt and screenshots, then try SMS backup or a passkey. If none of that exists, Discord support cannot remove 2FA, so start a fresh account and protect it properly. You can [create a free vault](/signup) for up to five accounts and put your new Discord codes in it today.'
    }
  ],
  faqs: [
    {
      question: 'Can Discord support remove 2FA if I lost my backup codes?',
      answer:
        'No. Discord\'s Help Center says support cannot remove MFA from an account or generate new backup codes for you. Your options are a signed in session, saved backup codes, SMS backup or a passkey you set up earlier.'
    },
    {
      question: 'How do I get new Discord backup codes?',
      answer:
        'While signed in, open User Settings, then My Account, select View Backup Codes and enter your password. Each code works once, so if you have used most of them, set 2FA up again and save the new list.'
    },
    {
      question: 'Can I log into Discord with SMS instead of my authenticator app?',
      answer:
        'Only if you added SMS backup to your account before losing the authenticator. In that case, choose the option to verify with something else at the login prompt and Discord can text you a code.'
    },
    {
      question: 'What is the discord_backup_codes.txt file?',
      answer:
        'It is the file Discord gives you when you download your backup codes during 2FA setup. Search every computer and cloud drive you use for that exact file name before you give up on your account.'
    },
    {
      question: 'Will getting a new phone break my Discord 2FA?',
      answer:
        'It can if the authenticator only lived on the old phone. Before you reset or trade in a phone, sign in to Discord, remove the authenticator, set it up on the new phone and save fresh backup codes.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-discord-account', label: 'Recover a hacked Discord account' },
    { href: '/guides/enable-discord-2fa', label: 'Set up Discord 2FA' },
    { href: '/guides/back-up-2fa-codes', label: 'Back up your 2FA codes' },
    { href: '/blog/discord-account-hacked-with-2fa-enabled', label: 'Discord hacked even with 2FA' }
  ]
};
