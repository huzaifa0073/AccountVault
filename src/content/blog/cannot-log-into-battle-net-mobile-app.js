/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'cannot-log-into-battle-net-mobile-app',
  title: "Cannot log into the Battle.net mobile app? Fix it in this order",
  excerpt:
    'Battle.net mobile app stuck on Connecting, throwing Oops, or rejecting your password? Here are the fixes Blizzard lists, in the order that saves the most time.',
  keyword: 'cannot log into battle.net mobile app',
  date: '2026-12-18',
  tag: 'Guides',
  imageAlt: 'A phone showing the Battle.net mobile app login screen next to a short fix checklist',
  body: [
    {
      type: 'p',
      text: "You cannot log into the Battle.net mobile app, and it is the one app you actually need right now. It holds your Authenticator, so if it will not let you in, approving a login on your PC suddenly feels impossible. Before you panic, know this: Blizzard treats a broken mobile app login as mostly a phone problem (cache, browser, network, app version), not an account problem. That means you can usually fix it yourself in a few minutes."
    },
    {
      type: 'p',
      text: 'This guide starts with a quick test that tells you which kind of problem you have, then goes through what Blizzard Support says about the common mobile app symptoms: the login that fails, the app stuck on Connecting, the Oops, Something Went Wrong error and the login codes that point at your Authenticator.'
    },
    { type: 'h2', text: 'The quick test: phone problem or account problem?' },
    {
      type: 'p',
      text: 'Open a browser on any device and sign in to your Battle.net account on the Blizzard website. The result tells you where to look.'
    },
    {
      type: 'ul',
      items: [
        'The website lets you in, but the mobile app does not. Your account is fine. The problem is the app, its stored data, the browser it leans on, or your connection. Keep reading.',
        'The website refuses your email and password too. That is an account or credentials issue, not an app issue. Skip ahead to the section on wrong credentials.',
        'The website says the account is locked, or your password stopped working and you did not change it. Read our guide to a [locked Battle.net account](/blog/battle-net-account-locked), and if anything looks like a break in, follow the steps to [recover a hacked Battle.net account](/how-to-recover-a-hacked-battle-net-account).'
      ]
    },
    {
      type: 'p',
      text: 'One more check before you change anything on your phone. Blizzard suggests looking at its BlizzardCS support account on social media for news about outages. If Battle.net is down, no amount of reinstalling will help, so wait it out.'
    },
    { type: 'h2', text: 'The fixes Blizzard lists for a failed mobile login' },
    {
      type: 'p',
      text: "Blizzard has a support article called Cannot Log Into the Battle.net Mobile App. Its fixes are short, and they work best in this order. Try logging in again after each step."
    },
    {
      type: 'ol',
      items: [
        'Restart your phone and try again. It sounds too simple, but it clears a lot of stuck sessions.',
        'Clear the cookies and cache in your phone browser. That means Chrome on Android or Safari on iOS. The mobile app hands part of the sign in to the browser, so old cookies there can break it.',
        'On Android, make sure Chrome is set as your default browser. Blizzard calls this out specifically.',
        'Uninstall the Battle.net mobile app and install it again from the App Store or Google Play.',
        'Check any ad blocker or antivirus app on the phone. Blizzard suggests configuring that security software so it allows the app to work.'
      ]
    },
    {
      type: 'tip',
      text: 'Before you uninstall anything, open the Authenticator in the app if you still can and write down the Serial Number and Restore Code (your profile, Authenticator, the cogwheel icon, Serial and Restore Codes). That pair is what lets you restore the Authenticator later. It takes one minute now and saves a support ticket later.'
    },
    { type: 'h2', text: 'Stuck on Connecting or keeps disconnecting' },
    {
      type: 'p',
      text: 'If the app never gets as far as the login screen, or it sits on Connecting forever, Blizzard has separate articles for that. The steps overlap, and the order looks like this.'
    },
    {
      type: 'ol',
      items: [
        'Update the Battle.net mobile app to the latest version.',
        'If you are on Wi-Fi, switch to your mobile network and try again. That rules out your router or a network that blocks the app.',
        'Close the other apps running on your phone.',
        'On Android, open the app settings for Battle.net and press Clear Cache, then relaunch the app.',
        'If that does not help, press Clear Data. Blizzard says this resets the app to its default state and you will not lose any information.',
        'Restart your device.',
        'Uninstall the app and reinstall it.'
      ]
    },
    {
      type: 'p',
      text: 'A school, office or hotel Wi-Fi network can be the whole problem. Switching to mobile data is the fastest way to find out.'
    },
    { type: 'h2', text: 'The Oops, Something Went Wrong error' },
    {
      type: 'p',
      text: 'This one usually shows up while you are setting up or using the Authenticator, not at the login screen itself. Blizzard says it often happens when you try to attach the Authenticator in the mobile app while an old physical authenticator (a keychain fob) is still tied to your account. Remove the physical one from your account first, then attach the mobile one.'
    },
    {
      type: 'p',
      text: 'The other fixes Blizzard lists for this error:'
    },
    {
      type: 'ul',
      items: [
        'Make sure you are using the current Battle.net mobile app. The old standalone Battle.net Authenticator app is no longer supported.',
        'Close background apps, check your internet connection and free up some storage on the phone.',
        'Detach the Authenticator and attach it again.',
        'Uninstall the app, restart your phone and reinstall it, or clear the app data and cache and try again.'
      ]
    },
    {
      type: 'p',
      text: 'Our full guide to [setting up the Battle.net Authenticator](/guides/set-up-battle-net-authenticator) walks through attaching it cleanly, including the old fob and why the standalone app stopped working.'
    },
    { type: 'h2', text: 'When the app says your details are wrong' },
    {
      type: 'p',
      text: "If the app is reaching Blizzard but refusing you, the issue is usually what you typed or what got autofilled. Blizzard has an article for the We Can't Find That Battle.net Account error, and it says that message appears when the email or password entered is wrong."
    },
    {
      type: 'ol',
      items: [
        'Fully close the app and open it again.',
        'Clear any saved or autofilled email and password, and type both by hand. A keyboard that adds a space or capital letter at the start is a classic cause.',
        'If it still fails, reset your Battle.net password. If the reset email never arrives, Blizzard notes that the email address you entered is probably not the one on the account.'
      ]
    },
    {
      type: 'p',
      text: 'Blizzard also points out one special case: accounts created in mainland China sign in through a separate China account site, so a login on the global app will not find them.'
    },
    { type: 'h3', text: 'BLZBNTTAS00000002 and Authenticator codes' },
    {
      type: 'p',
      text: 'Blizzard says this error means the login servers received invalid information. That can be a wrong email, password or Authenticator code, or an Authenticator that is out of sync with Battle.net. The steps it lists:'
    },
    {
      type: 'ul',
      items: [
        'Re-enter your email and password, and reset the password if that fails.',
        'Use the code currently on screen. Authenticator codes refresh every 30 seconds, so an older code will be rejected.',
        'Resync the mobile Authenticator. In the app, go to Authenticator, choose Enter Code Manually and tap Resync.',
        'If resyncing fails, Blizzard describes removing the current mobile Authenticator and attaching a new one. Write down the current Serial Number and Restore Code first.',
        'An old physical keychain authenticator cannot be resynced by you. Blizzard says to contact customer support for that.'
      ]
    },
    { type: 'h2', text: 'If the real problem is a lost phone' },
    {
      type: 'p',
      text: 'Sometimes the mobile app is not the issue at all. The phone with the Authenticator is gone, broken or reset, and the desktop app keeps asking for a code you cannot get. On the login screen, choose the option for when you cannot log in. If you have SMS protection on the account, Blizzard lets you verify with a text and remove the old Authenticator. If you do not, you will need to contact Blizzard Support.'
    },
    {
      type: 'p',
      text: 'We cover that path step by step in [Battle.net authenticator lost phone](/blog/battle-net-authenticator-lost-phone). If you saved your Serial Number and Restore Code, you can restore the Authenticator on a new phone yourself with Restore my Authenticator in the app.'
    },
    {
      type: 'p',
      text: 'And if the desktop app is the one failing with a BLZBNTBNA code, that is a different set of fixes, mostly network ones. Our guide to the [Battle.net can\'t log in error](/blog/battle-net-cant-log-in-error) goes through them in order.'
    },
    { type: 'h2', text: 'Save the details that get you back in' },
    {
      type: 'p',
      text: 'Most mobile app lockouts end with the same question: which email is on this account, and where are the Authenticator codes? Players with two or three Battle.net accounts from different years hit this all the time. The fix is boring but it works. Write down the login email, the phone number on the account, and the Serial Number and Restore Code for each Authenticator, and keep them somewhere other than the phone that runs the Authenticator.'
    },
    {
      type: 'p',
      text: 'LoginScout gives each account its own card with the login, password, recovery email, 2FA backup codes and a notes field, encrypted on your device. Put the Serial Number and Restore Code in the notes and you will never have to guess. The free plan holds 5 accounts and Premium holds 100. Our page on [backing up 2FA codes](/guides/back-up-2fa-codes) explains what to save for every launcher, not just Battle.net.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'Test the website first. If the website works, the problem is the phone: check for an outage, restart, clear your browser cookies and cache, set Chrome as default on Android, switch from Wi-Fi to mobile data, clear the app cache and data, and reinstall. If you see Oops, Something Went Wrong, remove any old physical authenticator. If the app says your details are wrong, retype them by hand, resync the Authenticator, or reset your password. When you are back in, [create a free LoginScout vault](/signup) and save your Serial Number, Restore Code and login email, so the next lockout is a two minute fix.'
    }
  ],
  faqs: [
    {
      question: 'Why can I log into the Battle.net website but not the mobile app?',
      answer:
        'Your account is working, so the problem is on the phone. Blizzard suggests restarting the phone, clearing cookies and cache in Chrome or Safari, setting Chrome as default on Android, reinstalling the app and allowing it in any ad blocker or antivirus app.'
    },
    {
      question: 'Will clearing the Battle.net app data delete my Authenticator?',
      answer:
        'Blizzard says Clear Data resets the app to its default state and that you will not lose any information. Still, write down your Serial Number and Restore Code before you clear or reinstall anything, so you can restore the Authenticator if needed.'
    },
    {
      question: 'Why is the Battle.net mobile app stuck on Connecting?',
      answer:
        'It usually points to the app version, your network or stored app data. Blizzard suggests updating the app, switching from Wi-Fi to mobile data, closing other apps, clearing the cache and then the data on Android, restarting and reinstalling.'
    },
    {
      question: 'What does BLZBNTTAS00000002 mean on Battle.net?',
      answer:
        'Blizzard says the login servers received invalid information, such as a wrong email, password or Authenticator code, or an Authenticator that is out of sync. Use the current code, resync the Authenticator in the app, or reset your password.'
    },
    {
      question: 'Does the old Battle.net Authenticator app still work?',
      answer:
        'No. Blizzard says the standalone Battle.net Authenticator app is no longer supported. The Authenticator now lives inside the Battle.net mobile app, so install that instead.'
    }
  ],
  related: [
    { href: '/blog/battle-net-cant-log-in-error', label: "Battle.net can't log in error" },
    { href: '/blog/battle-net-authenticator-lost-phone', label: 'Battle.net authenticator lost phone' },
    { href: '/guides/set-up-battle-net-authenticator', label: 'Set up the Battle.net Authenticator' },
    { href: '/how-to-recover-a-hacked-battle-net-account', label: 'Recover a hacked Battle.net account' }
  ]
};
