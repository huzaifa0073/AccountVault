/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'ea-app-cant-log-in',
  title: 'EA app can’t log in? Fix expired credentials and error 10000',
  excerpt:
    'EA app won’t let you log in? Here is what "credentials expired", error 10000 and error 10500 actually mean, and the fixes EA lists for each, in order.',
  keyword: 'ea app can’t login',
  date: '2026-12-13',
  tag: 'Guides',
  imageAlt: 'The EA app login screen showing an authentication error, next to a short list of fixes',
  body: [
    {
      type: 'p',
      text: 'You double-click the EA app, type the same password you have used for years, and it bounces you. Maybe it says your login credentials have expired. Maybe it throws an error code like 10000 and nothing else. Either way, the EA app can’t log you in and you have no idea if the problem is your password, your internet or EA itself. Here is the quick test: read the exact message on screen. Each one points to a different fix, and EA’s own help pages spell most of them out. This guide puts them in the order that wastes the least time.'
    },
    { type: 'h2', text: 'Read the message before you touch anything' },
    {
      type: 'p',
      text: 'Most people hammer the login button, reset their password three times and then wonder why it got worse. Before you do anything, match what you see to one of these:'
    },
    {
      type: 'ul',
      items: [
        '"Your login credentials have expired" or similar: this is a password problem on EA’s side. Jump to the password reset section.',
        'EC: 10000: EA describes this as "Your EA Account can’t be authenticated." It is usually your connection or your login details.',
        'EC: 10500: EA calls this an authentication error that might be caused by a service outage. Clear the cache, and if that fails, wait.',
        'A verification code that never arrives: that is a two-factor problem, not a login problem. Our guide on [EA verification codes not sending](/blog/ea-verification-code-not-sending) covers it.',
        'Your password stopped working and the email on the account looks different: treat it as a hack and go straight to [recovering a hacked EA account](/how-to-recover-a-hacked-ea-account).'
      ]
    },
    {
      type: 'p',
      text: 'If you see a code that is not on this list, look it up on EA’s official help site before trying random fixes from a forum. A fix someone posted for one game or one error can do nothing for yours.'
    },
    { type: 'h2', text: 'Login credentials expired: reset the password, then wait' },
    {
      type: 'p',
      text: 'This one sounds scary but it is the most fixable. EA says resetting your EA Account password helps in most cases. Do it like this:'
    },
    {
      type: 'ol',
      items: [
        'On the EA login screen, select "Forgot your password, or need to create a new one?"',
        'Enter the email address or EA ID on your account.',
        'Open the email EA sends you and follow the link to set a new password.',
        'Go back to the EA app and sign in with the new password.'
      ]
    },
    {
      type: 'p',
      text: 'If the reset does not work, stop. EA’s advice is to wait 90 minutes and then try again, because you may have tried to reset your password too many times, too fast. Every extra reset during that window only keeps the block going. Make a drink, go do something else, and come back once the 90 minutes are up.'
    },
    {
      type: 'tip',
      text: 'Set your new password once, save it somewhere you trust, then wait the full 90 minutes before trying again. One clean reset beats five rushed ones.'
    },
    {
      type: 'p',
      text: 'Need a new password that you will not reuse anywhere else? The [password generator](/password-generator) makes one in your browser. A unique password matters because a password reused on another site can leak there and get tried on your EA Account.'
    },
    { type: 'h3', text: 'You normally sign in with Steam, Xbox or PlayStation' },
    {
      type: 'p',
      text: 'A lot of players never typed an EA password in their life because they always signed in through a linked platform. If that is you, the reset email may be going to an address you forgot about. EA says you can log in through a linked account, like a console account, and then check which email your EA Account uses under Account Information, or reset the password from your security settings. Once you know the email and password, the EA app on PC is much easier to get into.'
    },
    { type: 'h2', text: 'Error 10000: check your connection and your details' },
    {
      type: 'p',
      text: 'EA’s fix list for EC: 10000 is short: make sure your internet connection is stable, check that your login details are correct, and if you cannot access your email or have forgotten your password, go through the account access steps. In practice that breaks down into a few checks.'
    },
    {
      type: 'ol',
      items: [
        'Check the email or EA ID you typed. If you have more than one EA Account (one from an old Origin install, one made through a console), you may be typing the right password for the wrong account.',
        'Restart your router. EA’s connection guide says to power it off, unplug it for about a minute, plug it back in and try again.',
        'Try a wired connection if you are on Wi-Fi. EA says an ethernet cable usually gives a more stable connection.',
        'Turn off any VPN or proxy, then restart the EA app and test again. EA lists this as a standard connection fix.',
        'Make sure your firewall or antivirus is not blocking the EA app. EA names EADesktop.exe, EALauncher.exe and EABackgroundService.exe as the files to add to your allow list.'
      ]
    },
    {
      type: 'p',
      text: 'If all of that is fine and 10000 keeps coming back, your login details are the likely culprit. Do the password reset from the section above, and if the reset email never reaches you, read the locked out section below.'
    },
    { type: 'h2', text: 'Error 10500 or the app stuck offline: clear the cache' },
    {
      type: 'p',
      text: 'EA says EC: 10500 might be caused by a service outage and suggests clearing your cache first. If that does not work, try again later, since you might have to wait for EA to fix it. Clearing the cache is also EA’s answer when the app is stuck in offline mode or will not update itself. Here is where it lives:'
    },
    {
      type: 'ul',
      items: [
        'Windows: select the three dashes in the far-left corner of the EA app, then Help, then App recovery, then Clear cache.',
        'Windows, if the app will not even open: open the Start menu, go to All apps, expand the EA folder and select App Recovery.',
        'Mac: select Help at the top of the screen, then App Recovery. Your Mac may ask for a password so EALaunchHelper can clear the cache. That is the password you use to log in to your Mac, not your EA Account password.'
      ]
    },
    {
      type: 'p',
      text: 'One honest limit: EA points out that clearing the cache cannot fix outages or servers going down. If the cache clear did nothing and your friends are getting the same error, check EA’s server status page on its official help site and wait it out. No setting on your PC will fix a server that is down.'
    },
    { type: 'h2', text: 'Signed in, but the game still says you are not' },
    {
      type: 'p',
      text: 'Sometimes the EA app logs in fine and the game itself throws a login or account error. In its Battlefield 6 troubleshooting, EA suggests a few checks that apply to most EA games on PC:'
    },
    {
      type: 'ul',
      items: [
        'Make sure you are signed in to the right EA Account, the one that actually owns the game.',
        'Sign out of other devices, especially if you recently played on another console or PC.',
        'Restart your platform and the EA app.',
        'Turn on two-factor authentication to secure the account while you are in there.'
      ]
    },
    {
      type: 'p',
      text: 'The wrong account problem is more common than it sounds. If you bought a game on Steam and linked it to an EA Account years ago, then later made a fresh EA Account in the app, your library will look empty and the game will refuse to start. Signing in through the platform you bought on usually shows you which EA Account it is tied to.'
    },
    { type: 'h2', text: 'Locked out completely: the routes EA gives you' },
    {
      type: 'p',
      text: 'If the reset email goes to an inbox you cannot open, the EA app is not your problem anymore. Your email is. EA’s guidance, in order:'
    },
    {
      type: 'ol',
      items: [
        'Recover the email account first. EA suggests contacting your email provider, since most providers let you get back in by resetting the password, answering security questions or verifying through an alternative email.',
        'Try signing in through a linked platform account, then check the account email and reset the password from there.',
        'Use a backup code if you saved them. EA says backup codes are the only way to sign in from a new device if you lose your phone or cannot reach your email.',
        'Look for a recognized device option. EA says you might be able to verify by signing in on a device you use often, but notes it is not available to everyone and may not appear every time.',
        'Contact EA Help through the official help site.'
      ]
    },
    {
      type: 'p',
      text: 'When you contact EA, have this ready: the original email address on your EA Account, any usernames linked to it (your EA ID, Xbox gamertag or PlayStation account), and invoice numbers from games you bought. The more of that you can hand over, the easier it is to prove the account is yours. Only use EA’s official help site. Anyone in a Discord server or a DM who offers to "fix" your EA Account is after it.'
    },
    {
      type: 'p',
      text: 'Not sure where your backup codes went, or never saved any? Our guide to [where every platform keeps 2FA backup codes](/guides/back-up-2fa-codes) shows where EA puts them (Security settings, then Backup Codes) so you can grab a set the moment you are back in.'
    },
    { type: 'h2', text: 'Make the next login problem a two minute fix' },
    {
      type: 'p',
      text: 'Nearly every lockout above comes down to a missing detail: which email the account uses, which platform it is linked to, where the backup codes are. Once you are back in, spend five minutes on this:'
    },
    {
      type: 'ul',
      items: [
        'Add a secondary email to your EA Account. EA recommends one you will always have access to, not a school or work address.',
        'Remember that EA only lets you change your email address once every 30 days, so pick an address you plan to keep.',
        'Save a fresh set of backup codes and note which two-factor method the account uses.',
        'Write down every platform linked to the EA Account: Steam, Xbox, PlayStation or anything else.',
        'Store the password, EA ID and email together so you are never guessing which account is which.'
      ]
    },
    {
      type: 'p',
      text: 'That last point is what LoginScout is for. Each login sits with its username, email, password, 2FA codes and recovery notes, encrypted on your device, so the next time the EA app acts up you open one entry instead of five inboxes. You can [create a free vault](/signup) for up to five accounts and start with your EA Account.'
    }
  ],
  faqs: [
    {
      question: 'Why does the EA app say my login credentials have expired?',
      answer:
        'EA treats it as a password issue and says resetting your EA Account password fixes it in most cases. If the reset does not help, wait 90 minutes and try again, because too many resets in a short time can keep you blocked.'
    },
    {
      question: 'What is EA error code 10000?',
      answer:
        'EA describes EC: 10000 as "Your EA Account can’t be authenticated." Its fixes are to make sure your internet connection is stable, check your login details, and use EA’s account access steps if you forgot your password or lost your email.'
    },
    {
      question: 'How do I clear the EA app cache?',
      answer:
        'On Windows, open the menu with the three dashes in the far-left corner, then Help, App recovery and Clear cache. If the app will not open, use App Recovery from the EA folder in the Start menu, and on a Mac choose Help and then App Recovery.'
    },
    {
      question: 'Can I log in to the EA app with my Steam or console account?',
      answer:
        'You can log in to your EA Account through a linked platform account, then check which email it uses under Account Information or reset the password in your security settings. Knowing the real email and password makes signing in to the EA app on PC much easier.'
    },
    {
      question: 'What do I need to contact EA about a locked EA Account?',
      answer:
        'EA asks for the original email on the account, any linked usernames like your EA ID, Xbox gamertag or PlayStation account, and invoice numbers from games you bought. Only contact EA through its official help site.'
    }
  ],
  related: [
    { href: '/blog/ea-verification-code-not-sending', label: 'EA verification code not sending' },
    { href: '/how-to-recover-a-hacked-ea-account', label: 'Recover a hacked EA account' },
    { href: '/blog/ea-account-hacked-email-changed', label: 'EA account hacked and email changed' },
    { href: '/guides/back-up-2fa-codes', label: 'Where every platform keeps 2FA backup codes' }
  ]
};
